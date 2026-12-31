import fs from 'node:fs';
import path from 'node:path';
import { appDataDir } from './paths.js';
import { jiraBase, JiraError, jiraIssueKey, requestJira } from './jira.js';
import { prodBuildReport } from '../domain/jiraImport.js';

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

export async function checkDeploymentBuilds(body: Record<string, unknown>, token: string) {
  const key = ticketKey(body.key);
  const issue = await requestJira(endpoint('issue/' + key + '?fields=description&expand=renderedFields'), token);
  if (issue.key && issue.key !== key) throw new JiraError(409, 'Jira 回傳的單號不同，請先核對工單。');
  const report = prodBuildReport(string(issue.renderedFields?.description), string(issue.fields?.description));
  if (!report) throw new JiraError(422, '工單描述中找不到含 SubSystem 和 PROD BUILD # 的資料列，請到 Jira 核對表格。');
  return { key, ...report };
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

const actionNeeded = 'ACTION NEEDED';
const inProgress = 'IN PROGRESS';
const inProgressNames = new Set([inProgress, '处理中', '處理中', '进行中', '進行中']);
const statusName = (name: unknown) => string(name).replace(/\s+/g,' ').toUpperCase();

async function readStatus(key: string, token: string) {
  const issue = await requestJira<{ fields?: { status?: { name?: string } } }>(
    endpoint('issue/' + key + '?fields=status'), token);
  const status = statusName(issue.fields?.status?.name);
  if (!status) throw new JiraError(422, 'Jira 未回傳工單狀態。');
  return status;
}

async function runForIssue(queue: Map<string, Promise<void>>, key: string, action: () => Promise<void>) {
  const work = (queue.get(key) || Promise.resolve()).catch(() => {}).then(action);
  queue.set(key,work);
  try { await work; }
  finally { if (queue.get(key) === work) queue.delete(key); }
}

const statusChanges = new Map<string, Promise<void>>();
async function transitionIssue(key: string, token: string, target: typeof actionNeeded | typeof inProgress) {
  // Jira localizes both the issue status and the destination of each transition.
  const matchesTarget = (status: string) => target === inProgress ? inProgressNames.has(status) : status === target;
  // CLOSED satisfies the QA source check only. Deployment tickets must reach In Progress.
  const ready = (status: string) => matchesTarget(status) || (target === actionNeeded && status === 'CLOSED');
  let changed = false;
  await runForIssue(statusChanges, key, async () => {
    const current = await readStatus(key,token);
    if (ready(current)) return;
    const url = endpoint('issue/' + key + '/transitions');
    const data = await requestJira<{transitions?: {id: string; to?: {name?: string}}[]}>(url,token);
    const direct = data.transitions?.find(t => t.id && matchesTarget(statusName(t.to?.name)));
    const latest = await readStatus(key,token);
    if (ready(latest)) return;
    if (latest !== current) throw new JiraError(409, '工單狀態已變更為 ' + latest + '，請重試。');
    if (!direct) {
      throw new JiraError(409, '目前狀態為 ' + current + '，沒有直接到 ' + target + ' 的可用轉換。');
    }
    try {
      await requestJira(url,token,'POST',{transition:{id:direct.id}});
    } catch (error) {
      // Jira may have committed the transition even if its response was lost.
      if (!ready(await readStatus(key,token))) throw error;
      changed = true;
      return;
    }
    const after = await readStatus(key,token);
    if (!ready(after)) throw new JiraError(409, '轉換後的狀態為 ' + after + '，請核對工單再重試。');
    changed = true;
  });
  return changed;
}

export async function progressDeployment(body: Record<string, unknown>, token: string) {
  const key = ticketKey(body.key);
  const changed = await transitionIssue(key, token, inProgress);
  return { key, changed };
}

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
  if (typeof body.qaSource !== 'string') throw new JiraError(400, '請重新整理建單頁面，再確認 QA ReleaseTRM 的來源 Jira。');
  const qaSource = body.qaSource.trim() ? jiraIssueKey(body.qaSource) : '';
  if (!qaSource && body.skipEmptyQaSource !== true) throw new JiraError(400, '請填寫來源 Jira，或在提示視窗選擇「仍然建立」。');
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
  if (qaSource) {
    try { await transitionIssue(qaSource, token, actionNeeded); }
    catch (error) {
      // No create request has been sent. The same draft can retry the source check.
      fs.unlinkSync(marker);
      const message = error instanceof Error ? error.message : '無法確認來源單狀態。';
      throw new JiraError(error instanceof JiraError ? error.status : 502, '來源 Jira ' + qaSource + '：' + message + ' 尚未建單。');
    }
  }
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
  await runForIssue(linking,key,sync);
  return { key };
}
