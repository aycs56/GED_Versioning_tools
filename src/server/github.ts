import { createHash } from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { loadDocument } from '../domain/schema.js';
import { savedHistoryPath } from './versionHistory.js';
import { loadLibrary } from './templates.js';

export class GithubError extends Error {}

type PushRequest = { kind: 'template' | 'history'; key: string; confirmation?: string };

function snapshot(root: string, request: PushRequest) {
  if (typeof request?.key !== 'string' || !request.key) throw new GithubError('請選擇本機存檔');
  if (request.kind === 'history') {
    const local = savedHistoryPath(root, request.key);
    const name = path.basename(local);
    const json = fs.readFileSync(local, 'utf8');
    loadDocument(json);
    return { name, file: 'version history/' + name, json };
  }
  if (request.kind !== 'template') throw new GithubError('請選擇模板或工作檔');
  const entry = loadLibrary().tpls.find(t => t.id === request.key);
  if (!entry) throw new GithubError('找不到已儲存的模板，請重新整理');
  const { folder, ...bundle } = entry;
  return {
    name: bundle.name,
    file: 'templates/' + path.basename(folder) + '/template.json',
    json: JSON.stringify(bundle, null, 2)
  };
}

async function github(url: string, token: string, body?: object) {
  try {
    return await fetch(url, {
      method: body ? 'PUT' : 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json'
      },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new GithubError('GitHub 連線失敗，請檢查網路及遠端版本後重試');
  }
}

async function result(response: Response) {
  if (response.status === 409 || response.status === 422) throw new GithubError('版本衝突或分支限制，請核對遠端內容與寫入權限');
  if (!response.ok) throw new GithubError('GitHub 請求失敗（HTTP ' + response.status + '），請檢查儲存庫與 Token 權限');
  return response.json().catch(() => { throw new GithubError('無法解析 GitHub 回應'); });
}

export async function pushSaved(root: string, request: PushRequest) {
  const repo = process.env.GED_GITHUB_REPO?.trim();
  const token = process.env.GED_GITHUB_TOKEN?.trim();
  if (!repo || !/^[a-zA-Z0-9-]+\/[a-zA-Z0-9_.-]+$/.test(repo) || !token) {
    throw new GithubError('請先在主機設定 GED_GITHUB_REPO（擁有者/私人庫名）及 GED_GITHUB_TOKEN，再重啟工具');
  }
  const { name, file, json } = snapshot(root, request);
  if (json.includes(token) || /"(?:password|passwd|pwd|secret|token|api[_-]?key|credential)"\s*:\s*"[^"]+|github_pat_|gh[pousr]_[a-z0-9]{30,}/i.test(json)) {
    throw new GithubError('存檔可能含有憑證，請清除後再推送');
  }
  const base = 'https://api.github.com/repos/' + repo;
  const metadata = await result(await github(base, token));
  const branch = metadata.default_branch;
  if (metadata.private !== true || metadata.full_name?.toLowerCase() !== repo.toLowerCase() || !branch) {
    throw new GithubError('請指定 GitHub 私人儲存庫並確認預設分支');
  }
  const url = base + '/contents/' + file.split('/').map(encodeURIComponent).join('/');
  const current = await github(url + '?ref=' + encodeURIComponent(branch), token);
  let sha: string | undefined;
  if (current.status !== 404) {
    const remote = await result(current);
    if (remote.type !== 'file' || !remote.sha) throw new GithubError('遠端路徑不是一般檔案');
    sha = remote.sha;
  }
  const confirmation = createHash('sha256').update(JSON.stringify([repo, branch, file, sha, json])).digest('hex');
  if (request.confirmation === undefined) return { repo, branch, file, name, confirmation, exists: !!sha };
  if (request.confirmation !== confirmation) throw new GithubError('本機存檔或遠端版本已變更，請重新確認');
  const saved = await result(await github(url, token, {
    branch, sha, message: '保存 ' + file, content: Buffer.from(json).toString('base64')
  }));
  if (!saved.commit?.sha) throw new GithubError('無法確認推送結果，請檢查 GitHub 提交紀錄');
  return { commit: saved.commit.sha };
}
