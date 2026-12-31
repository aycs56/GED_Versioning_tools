import https from 'node:https';
import tls from 'node:tls';
import { renderedReleaseRows, wikiReleaseRows } from '../domain/jiraImport.js';

export const jiraBase = new URL('https://jira.tc-gaming.co/jira/');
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
  key?: string;
  fields?: { description?: string };
  renderedFields?: { description?: string };
  comments?: JiraComment[];
  total?: number;
};

export async function requestJira<T = JiraResponse>(url: URL, token: string, method: 'GET'|'POST'|'PUT' = 'GET', body?: object): Promise<T> {
  // Honor Windows system roots as well as Node's configured roots when supported.
  const ca = typeof tls.getCACertificates === 'function'
    ? [...tls.getCACertificates('default'), ...tls.getCACertificates('system')] : undefined;
  try {
    const res = await new Promise<import('node:http').IncomingMessage>((resolve, reject) => {
      const options = { ca, signal: AbortSignal.timeout(20000), method,
        headers: { Accept: 'application/json', Authorization: 'Bearer ' + token, 'Content-Type':'application/json' }
      };
      if (method === 'GET') https.get(url, options, resolve).on('error', reject);
      else https.request(url, options, resolve).on('error', reject).end(JSON.stringify(body));
    });
    const status = res.statusCode || 502;
    if (![200, 201, 204].includes(status)) {
      res.destroy();
      if (status === 401) throw new JiraError(401, 'Jira Token 無效或已過期，請在設定中更新。');
      if (status === 403 || status === 404) throw new JiraError(status, '找不到 Jira 工單或權限不足，請確認單號與專案權限。');
      if (status === 400) throw new JiraError(400, 'Jira 拒絕這筆資料，請確認單號、建單欄位與專案設定。');
      throw new JiraError(502, 'Jira 請求失敗（HTTP ' + status + '）。');
    }
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of res) {
      size += chunk.length;
      if (size > 8_000_000) throw new JiraError(502, 'Jira 回傳的工單內容過大。');
      chunks.push(chunk);
    }
    if (!size && method !== 'GET') return {} as T;
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!data || typeof data !== 'object') throw new Error();
    return data;
  } catch (e) {
    if (e instanceof JiraError) throw e;
    throw new JiraError(502, '無法取得 Jira 回應，請確認公司網路、Jira 連線與憑證。');
  }
}

function readTable(html?: string, wiki?: string) {
  const rendered = typeof html === 'string' ? renderedReleaseRows(html) : [];
  return rendered.length || typeof wiki !== 'string' ? rendered : wikiReleaseRows(wiki);
}

export async function fetchReleaseTrm(key: string, token: string, get: (url: URL, token: string) => Promise<JiraResponse> = requestJira) {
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
  throw new JiraError(422, '工單描述與留言中找不到包含 DEV job、DEV 版號、SIT job、SIT 版號及 Job 資料的表格。');
}
