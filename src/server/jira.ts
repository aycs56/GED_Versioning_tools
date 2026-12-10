import https from 'node:https';
import tls from 'node:tls';
import { renderedReleaseRows, wikiReleaseRows } from '../domain/jiraImport.js';

const jiraBase = new URL('https://jira.tc-gaming.co/jira/');
const keyPattern = /^[A-Z][A-Z0-9_]*-[1-9]\d*$/i;

export class JiraError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export function jiraIssueKey(source: string): string {
  const value = source.trim();
  if (keyPattern.test(value)) return value.toUpperCase();
  try {
    const url = new URL(value);
    const key = url.pathname.match(/^\/jira\/browse\/([^/]+)\/?$/i)?.[1];
    if (url.origin === jiraBase.origin && !url.username && !url.password && key && keyPattern.test(key)) return key.toUpperCase();
  } catch { /* A plain issue key was already checked above. */ }
  throw new JiraError(400, '請輸入 Jira 單號（例如 TRM-43706）或 jira.tc-gaming.co 的工單網址。');
}

type JiraComment = { body?: string; renderedBody?: string };
type JiraResponse = {
  fields?: { description?: string };
  renderedFields?: { description?: string };
  comments?: JiraComment[];
  total?: number;
};

async function requestJira(url: URL, token: string): Promise<JiraResponse> {
  // Honor Windows system roots as well as Node's configured roots when supported.
  const ca = typeof tls.getCACertificates === 'function'
    ? [...tls.getCACertificates('default'), ...tls.getCACertificates('system')] : undefined;
  try {
    const res = await new Promise<import('node:http').IncomingMessage>((resolve, reject) => {
      https.get(url, { ca, signal: AbortSignal.timeout(20000),
        headers: { Accept: 'application/json', Authorization: 'Bearer ' + token }
      }, resolve).on('error', reject);
    });
    const status = res.statusCode || 502;
    if (status !== 200) {
      res.destroy();
      if (status === 401) throw new JiraError(401, 'Jira Token 無效或已過期，請在設定中更新。');
      if (status === 403 || status === 404) throw new JiraError(status, '找不到 Jira 工單或沒有權限讀取，請確認單號與瀏覽權限。');
      throw new JiraError(502, 'Jira 讀取失敗（HTTP ' + status + '），請確認連線後重試。');
    }
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of res) {
      size += chunk.length;
      if (size > 8_000_000) throw new JiraError(502, 'Jira 回傳的工單內容過大。');
      chunks.push(chunk);
    }
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!data || typeof data !== 'object') throw new Error();
    return data;
  } catch (e) {
    if (e instanceof JiraError) throw e;
    throw new JiraError(502, '無法讀取 Jira，請確認公司網路、Jira 連線與憑證。');
  }
}

function readTable(html?: string, wiki?: string) {
  const rendered = typeof html === 'string' ? renderedReleaseRows(html) : [];
  return rendered.length || typeof wiki !== 'string' ? rendered : wikiReleaseRows(wiki);
}

export async function fetchReleaseTrm(key: string, token: string, get = requestJira) {
  const issue = new URL('rest/api/2/issue/' + jiraIssueKey(key), jiraBase);
  const data = await get(new URL(issue.href + '?fields=description&expand=renderedFields'), token);
  const rt = readTable(data.renderedFields?.description, data.fields?.description);
  if (rt.length) return { key, rt, location: '工單描述' };

  // Data Center supports descending creation order on the paginated comments API.
  let start = 0;
  do {
    const page = await get(new URL(issue.href + '/comment?expand=renderedBody&orderBy=-created&maxResults=25&startAt=' + start), token);
    const comments = page.comments || [];
    for (const comment of comments) {
      const rows = readTable(comment.renderedBody, comment.body);
      if (rows.length) return { key, rt: rows, location: '工單留言' };
    }
    start += comments.length;
    if (!comments.length || start >= (page.total ?? start)) break;
  } while (true);
  throw new JiraError(422, '工單描述與留言中找不到含 DEV job、DEV 版號、Script List、SIT job、SIT 版號及 Job 資料的表格。');
}
