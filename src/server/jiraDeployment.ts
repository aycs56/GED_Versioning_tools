import fs from 'node:fs';
import path from 'node:path';
import { appDataDir } from './paths.js';
import { jiraBase, JiraError, jiraIssueKey, requestJira } from './jira.js';

const endpoint = (part: string) => new URL('rest/api/2/' + part, jiraBase);
type ProjectItem = { id: string; name: string };
type Link = { type?: { name?: string }; inwardIssue?: { key?: string }; outwardIssue?: { key?: string } };
type Receipt = { key: string; url: string; sources: string[] };
const string = (v: unknown) => typeof v === 'string' ? v.trim() : '';

function description(value: unknown) {
  if (typeof value !== 'string' || !value.trim()) throw new JiraError(400, '請加入有輸出內容的 Farm。');
  return value;
}

function issueTitle(value: unknown) {
  const title = string(value);
  if (!title || title.length > 255) throw new JiraError(400, '請填寫 255 字元以內的工單標題。');
  return title;
}

function ticketKey(value: unknown) {
  const key = jiraIssueKey(string(value));
  if (!/^TRM-[1-9]\d*$/.test(key)) throw new JiraError(400, '請指定 TRM 專案的工單。');
  return key;
}

function issueKeys(value: unknown): string[] {
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string')) throw new JiraError(400, '問題連結格式有誤。');
  return [...new Set(value.map(v => v.trim()).filter(Boolean).map(jiraIssueKey))];
}

function deploymentTime(value: unknown) {
  const local = string(value);
  const date = new Date(local + ':00Z');
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(local) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0,16) !== local)
    throw new JiraError(400, '請選擇有效的 Deployment Time（台北時間）。');
  return local + ':00.000+0800';
}

const addLink = (key: string) => ({ issuelinks: [{ add: { type: { name: 'Relates' }, outwardIssue: { key } } }] });
const uncertain = () => new JiraError(409, '上次建立尚未取得確定結果。請先到 Jira 依標題核對，確認沒有建立後才另開草稿。');

export async function createDeployment(body: Record<string, unknown>, token: string): Promise<Receipt> {
  const id = string(body.id);
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) throw new JiraError(400, '無效的工單草稿識別碼。');
  const directory = path.join(appDataDir(), 'jira-trm');
  fs.mkdirSync(directory, { recursive:true });
  const marker = path.join(directory, id + '.json');
  const previous = (): Receipt => {
    const record = fs.readFileSync(marker,'utf8');
    if (!record.startsWith('{')) throw uncertain();
    return JSON.parse(record) as Receipt;
  };
  if (fs.existsSync(marker)) return previous();
  const issueType = body.type === 'PRD' ? 'PRD Release Ticket' : body.type === 'SIT' ? 'SIT Release Ticket' : '';
  const summary = issueTitle(body.title);
  const content = description(body.description);
  if (!issueType) throw new JiraError(400, '請選擇議題類型。');
  const time = deploymentTime(body.time);
  const sources = issueKeys(body.sources);
  if (body.type === 'PRD' && !sources.length) throw new JiraError(400, '正式工單至少需要一個問題連結。');
  const project = await requestJira<{ issueTypes: ProjectItem[]; components: ProjectItem[] }>(endpoint('project/TRM'), token);
  const type = project.issueTypes.find(t => t.name === issueType);
  const component = project.components.find(c => c.name === 'GED.LGS');
  if (!type || !component) throw new JiraError(422, 'TRM 專案缺少指定的議題類型或 GED.LGS 模塊。');
  for (const key of sources) {
    try { await requestJira(endpoint('issue/' + key + '?fields=project'), token); }
    catch (e) {
      if (e instanceof JiraError && (e.status === 403 || e.status === 404)) throw new JiraError(e.status, '無法讀取關聯單 ' + key + '，請確認單號與權限。');
      throw e;
    }
  }
  try { fs.writeFileSync(marker, 'pending', { flag:'wx', mode:0o600 }); }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'EEXIST') return previous(); throw e; }
  // Jira accepts only one link during issue creation. Attach the first (required for PRD)
  // atomically, then return the key before attempting the remaining links.
  let created: { key: string };
  try {
    created = await requestJira<{ key: string }>(endpoint('issue'), token, 'POST', {
      fields: { project:{ key:'TRM' }, issuetype:{ id:type.id }, components:[{ id:component.id }],
        summary, description:content, customfield_10200:time, customfield_10700:{ value:'PROD' } },
      ...(sources.length ? { update:addLink(sources[0]) } : {})
    });
    if (!/^TRM-[1-9]\d*$/.test(created.key)) throw uncertain();
  } catch (e) {
    if (e instanceof JiraError && [400,401,403,404,422].includes(e.status)) { fs.unlinkSync(marker); throw e; }
    throw uncertain();
  }
  const receipt = { key:created.key, url:new URL('browse/' + created.key, jiraBase).href, sources };
  try {
    fs.writeFileSync(marker + '.tmp', JSON.stringify(receipt), { mode:0o600 });
    fs.renameSync(marker + '.tmp', marker);
  } catch {
    // The pending marker still prevents another POST. Deliver the known key so the
    // operator can open it and save it in the release document despite the disk error.
  }
  return receipt;
}

export async function updateDeployment(body: Record<string, unknown>, token: string) {
  const key = ticketKey(body.key);
  const fields: { description: string; summary?: string; customfield_10200?: string } = { description:description(body.description) };
  // Older clients only send a description. New clients update all three fields atomically.
  if ('title' in body || 'time' in body) {
    fields.summary = issueTitle(body.title);
    fields.customfield_10200 = deploymentTime(body.time);
  }
  await requestJira(endpoint('issue/' + key), token, 'PUT', { fields });
  return { key, url:new URL('browse/' + key, jiraBase).href };
}

// Serialize retries for the same issue so both requests see the latest Jira links.
const linking = new Map<string, Promise<void>>();
export async function completeDeploymentLinks(body: Record<string, unknown>, token: string) {
  const key = ticketKey(body.key), wanted = issueKeys(body.sources);
  const issue = endpoint('issue/' + key);
  const sync = async () => {
    const current = await requestJira<{ fields: { issuelinks: Link[] } }>(new URL(issue.href + '?fields=issuelinks'), token);
    if (!Array.isArray(current.fields?.issuelinks)) throw new JiraError(422, '無法核對 Jira 的問題連結。');
    const linked = new Set(current.fields.issuelinks.filter(l => l.type?.name === 'Relates')
      .flatMap(l => [l.inwardIssue?.key, l.outwardIssue?.key]));
    for (const target of wanted) {
      if (!linked.has(target)) await requestJira(issue, token, 'PUT', { update:addLink(target) });
    }
  };
  const work = (linking.get(key) || Promise.resolve()).catch(() => {}).then(sync);
  linking.set(key,work);
  try { await work; return { key }; }
  finally { if (linking.get(key) === work) linking.delete(key); }
}
