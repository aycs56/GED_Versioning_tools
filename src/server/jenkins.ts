import http from 'node:http';
import https from 'node:https';
import type { JenkinsCred } from './credentials.js';
import { parseDescriptionSitVersion } from '../domain/sitVersionGap.js';
import { parseFolderJobs } from '../domain/uatJobs.js';

export type TriggerInput = {
  url: string;
  buildNumber: string;
  listFile?: string;
  simulate: 'ok' | '401' | 'live';
  mockLast?: number;
};

export type TriggerResult = {
  ok: boolean;
  status: number;
  msg: string;
  lastBuild?: { number: number; result: string };
  newBuild?: number;
  rollback?: number;
};

export type LastBuildResult = {
  ok: boolean;
  status: number;
  msg: string;
  number?: number;
  previousNumber?: number;
  deploymentNumber?: number;
  result?: string;
  url?: string;
};

export const validJenkinsBase = (value: unknown): string => {
  const base = typeof value === 'string' ? value.trim() : '';
  if (!/^https?:\/\//i.test(base) || /[?#\\]/.test(base) || /example\.local/i.test(base)) return '';
  try {
    const url = new URL(base);
    return url.username || url.password ? '' : base;
  } catch {
    return '';
  }
};

const jobPrefix = (base: string): string => {
  const b = String(base || '').trim();
  if (!b) throw new Error('缺少 Jenkins 基底網址');
  const url = new URL(b);
  return url.href.replace(/\/+$/, '') + (/\/job(?:\/|$)/i.test(url.pathname) ? '/' : '/job/');
};

export const resolveJobUrl = (base: string, job: string): string => {
  const j = String(job || '').trim();
  if (/^https?:\/\//i.test(j)) return j.replace(/\/+$/, '');
  if (!j) throw new Error('缺少 job 名稱');
  return jobPrefix(base) + encodeURIComponent(j);
};

// Only the UAT folder format gives "/" and ";" structural meaning.
const folderJobs = (base: string, job: string) => {
  if (!validJenkinsBase(base)) return;
  return parseFolderJobs(job)?.map(parts => ({
    name: parts.join('/'),
    url: jobPrefix(base) + parts.map(encodeURIComponent).join('/job/')
  }));
};

const invalidPath = { ok:false, status:400, msg:'請填寫「目錄/Upload」或「目錄/Upload;目錄/Deployment」。' };

export const lastBuildApiUrl = (jobUrl: string): string => {
  const base = String(jobUrl || '').trim().replace(/\/+$/, '');
  if (!base) throw new Error('缺少 Jenkins job 網址');
  if (/\/lastBuild\/api\/json/i.test(base)) return base;
  return `${base}/lastBuild/api/json?tree=number,result`;
};

export const listFileParam = (script?: string): string | undefined => {
  const s = String(script || '').trim();
  if (!s || /^n\/a$/i.test(s)) return undefined;
  return s;
};

const AZURE_LOGIN = /login\.microsoftonline\.com|login\.microsoft\.com/i;
const WRITE_API = /buildWithParameters|\/rebuild(?:\/|$)/i;
const TLS_NOTE = '（Jenkins HTTPS 憑證已過期或不受信任，已改以未驗證憑證連線）';

const isTlsError = (e: unknown): boolean => {
  const code = typeof e === 'object' && e && 'cause' in e
    ? String((e as { cause?: { code?: string } }).cause?.code || '')
    : '';
  const msg = e instanceof Error ? e.message : String(e);
  return /CERT_|UNABLE_TO_VERIFY|SELF_SIGNED|ERR_TLS|certificate/i.test(code + ' ' + msg);
};

const cookieHeader = (res: Response): string => {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  if (list.length) return list.map(c => c.split(';')[0]).filter(Boolean).join('; ');
  const one = res.headers.get('set-cookie') || '';
  return one.split(/,(?=[^ ;]+=)/).map(c => c.split(';')[0].trim()).filter(Boolean).join('; ');
};

type ExtraHeaders = Record<string, string>;

const insecureRequest = (
  url: string,
  auth: string,
  init: { method?: string; headers?: ExtraHeaders; body?: string } = {}
): Promise<Response> =>
  new Promise((resolve, reject) => {
    const u = new URL(url);
    const lib = u.protocol === 'https:' ? https : http;
    const method = (init.method || 'GET').toUpperCase();
    const headers: http.OutgoingHttpHeaders = {
      Authorization: 'Basic ' + auth,
      Accept: 'application/json',
      Host: u.host,
      ...(init.headers || {})
    };
    if (init.body) {
      headers['Content-Type'] = headers['Content-Type'] || 'application/x-www-form-urlencoded';
      headers['Content-Length'] = Buffer.byteLength(init.body);
    }
    const opts: https.RequestOptions = {
      hostname: u.hostname,
      port: u.port || undefined,
      path: u.pathname + u.search,
      method,
      headers,
      timeout: 20000
    };
    if (u.protocol === 'https:') opts.rejectUnauthorized = false;
    const req = lib.request(opts, res => {
      const chunks: Buffer[] = [];
      res.on('data', c => chunks.push(Buffer.from(c)));
      res.on('end', () => {
        const out = new Headers();
        for (const [k, v] of Object.entries(res.headers)) {
          if (typeof v === 'undefined') continue;
          const arr = Array.isArray(v) ? v : [v];
          arr.forEach(x => out.append(k, x));
        }
        resolve(new Response(Buffer.concat(chunks), { status: res.statusCode || 0, headers: out }));
      });
    });
    req.on('timeout', () => { req.destroy(); reject(new Error('連線逾時')); });
    req.on('error', reject);
    if (init.body) req.write(init.body);
    req.end();
  });

type JenkinsCall = { res: Response; tlsUnverified: boolean };

const jenkinsCall = async (
  url: string,
  auth: string,
  init: { method?: string; headers?: ExtraHeaders; body?: string } = {},
  tlsUnverified = false
): Promise<JenkinsCall> => {
  let unverified = tlsUnverified;
  let res: Response | undefined;
  const headers: ExtraHeaders = {
    Authorization: 'Basic ' + auth,
    Accept: 'application/json',
    ...(init.headers || {})
  };
  if (!unverified) {
    try {
      res = await fetch(url, {
        method: init.method || 'GET',
        headers,
        body: init.body,
        redirect: 'manual',
        signal: AbortSignal.timeout(20000)
      });
    } catch (e) {
      if (!isTlsError(e)) throw e;
      unverified = true;
    }
  }
  if (unverified) res = await insecureRequest(url, auth, { ...init, headers: init.headers });
  if (!res) throw new Error('沒有回應');
  return { res, tlsUnverified: unverified };
};

const jenkinsGet = async (startUrl: string, auth: string, extra: ExtraHeaders = {}, tlsUnverified = false): Promise<JenkinsCall> => {
  let url = startUrl;
  let unverified = tlsUnverified;
  for (let i = 0; i < 8; i++) {
    const got = await jenkinsCall(url, auth, { method: 'GET', headers: extra }, unverified);
    unverified = got.tlsUnverified;
    const res = got.res;
    if (res.status < 300 || res.status >= 400) return { res, tlsUnverified: unverified };
    const loc = res.headers.get('location') || '';
    if (!loc) return { res, tlsUnverified: unverified };
    const next = new URL(loc, url);
    if (AZURE_LOGIN.test(next.hostname) || AZURE_LOGIN.test(next.href)) {
      return {
        res: new Response('azure-login', { status: 401, headers: { 'x-ged-azure': '1', Location: next.href } }),
        tlsUnverified: unverified
      };
    }
    if (next.origin !== new URL(url).origin) {
      return {
        res: new Response('off-host-redirect', { status: 502, headers: { Location: next.href } }),
        tlsUnverified: unverified
      };
    }
    url = next.href;
  }
  return { res: new Response('too-many-redirects', { status: 508 }), tlsUnverified: unverified };
};

export const fetchLastBuild = async (jobUrl: string, options: { previous?: boolean; credential?: JenkinsCred } = {}): Promise<LastBuildResult> => {
  if (!/^https?:\/\//i.test(jobUrl)) return { ok: false, status: 400, msg: '網址必須是 http(s)' };
  if (/example\.local/i.test(jobUrl)) {
    return { ok: false, status: 400, msg: '這是遮罩用的示範網址，請在設定填入真實 Jenkins 基底網址' };
  }
  if (WRITE_API.test(jobUrl)) {
    return { ok: false, status: 400, msg: '只允許讀取 lastBuild，拒絕會觸發建置的網址' };
  }
  const cred = options.credential;
  if (!cred) return { ok: false, status: 401, msg: '尚未設定 Jenkins 憑證' };
  const auth = Buffer.from(`${cred.user}:${cred.token}`).toString('base64');
  const url = options.previous
    ? jobUrl.replace(/\/+$/, '') + '/api/json?tree=builds[number,result]{0,2}'
    : lastBuildApiUrl(jobUrl);
  if (WRITE_API.test(url)) return { ok: false, status: 400, msg: '只允許讀取 lastBuild，拒絕會觸發建置的網址' };
  let got: JenkinsCall;
  try {
    got = await jenkinsGet(url, auth);
  } catch (e) {
    return { ok: false, status: 0, msg: '無法連線：' + (e instanceof Error ? e.message : String(e)) };
  }
  const res = got.res;
  const note = got.tlsUnverified ? TLS_NOTE : '';
  if (res.headers.get('x-ged-azure') === '1' || AZURE_LOGIN.test(res.url) || AZURE_LOGIN.test(res.headers.get('location') || '')) {
    return { ok: false, status: 401, msg: '被導向 Azure AD 登入頁，API Token 未被 Jenkins 接受' + note };
  }
  if (res.status === 401) {
    const hint = /@/.test(cred.user) ? '。Azure AD Jenkins 帳號請填 Object ID，不要填電子郵件' : '';
    return { ok: false, status: 401, msg: '驗證失敗（401）' + hint + note };
  }
  if (res.status === 403) return { ok: false, status: 403, msg: '沒有讀取此 job 的權限（403）' + note };
  if (res.status === 404) return { ok: false, status: 404, msg: '找不到此 job 或尚無建置（404）' + note };
  if (!res.ok) return { ok: false, status: res.status, msg: 'Jenkins 回應 ' + res.status + note };
  const ct = res.headers.get('content-type') || '';
  if (!/json/i.test(ct)) return { ok: false, status: res.status, msg: '回應不是 JSON（可能是登入頁）' + note };
  type Build = { number?: number; result?: string | null };
  const data = await res.json() as Build & { builds?: Build[] };
  const j = options.previous ? (data.builds?.[0] || {}) : data;
  const number = Number(j.number);
  if (!Number.isSafeInteger(number) || number <= 0) return { ok: false, status: res.status, msg: '回應沒有建置號' + note };
  const previousNumber = options.previous ? Number(data.builds?.[1]?.number) : undefined;
  if (options.previous && (!Number.isSafeInteger(previousNumber) || previousNumber! <= 0 || previousNumber! >= number)) {
    return { ok: false, status: 404, number, msg: '最新 UAT 建置 #' + number + ' 沒有可用的上一筆建置號' + note };
  }
  return {
    ok: true,
    status: res.status,
    msg: '最新建置 #' + number + (j.result ? '　' + j.result : '') + note,
    number,
    ...(options.previous ? { previousNumber } : {}),
    result: j.result == null ? undefined : String(j.result),
    url
  };
};

export const fetchUatBuilds = async (base: string, job: string, options: { previous: boolean; credential?: JenkinsCred }): Promise<LastBuildResult> => {
  const jobs = folderJobs(base, job);
  if (!jobs) return invalidPath;
  const [upload, deployment] = jobs;
  const latest = await fetchLastBuild(upload.url, options);
  // A one-entry history still supplies G. Do not read lastBuild again and mix two snapshots.
  if (!latest.ok && !(options.previous && latest.status === 404 && latest.number)) {
    return { ...latest, msg:'Upload：' + latest.msg };
  }
  const second = deployment ? await fetchLastBuild(deployment.url, { credential: options.credential }) : undefined;
  if (second && !second.ok) return { ...second, msg:'Deployment：' + second.msg };
  const version = second ? latest.number + ';' + second.number : String(latest.number);
  const note = [latest,second].some(r => r?.msg.includes(TLS_NOTE)) ? TLS_NOTE : '';
  return {
    ...latest, ok:true, status:200, deploymentNumber:second?.number,
    result:[latest.result,second?.result].filter(Boolean).join(' / '),
    msg:'最新建置 #' + version + note
  };
};

export type DeployedSitVersionResult = {
  ok: boolean;
  status: number;
  msg: string;
  buildNumber?: number;
  sitVersion?: number;
};

export const fetchDeployedSitVersion = async (jobUrl: string, credential?: JenkinsCred): Promise<DeployedSitVersionResult> => {
  try {
    const latest = await fetchLastBuild(jobUrl, { credential });
    if (!latest.ok) return { ok: false, status: latest.status, msg: latest.msg };
    const buildNumber = latest.number;
    if (!Number.isSafeInteger(buildNumber) || buildNumber! <= 0) return { ok: false, status: 502, msg: '最新 UAT 建置號無效' };
    const cred = credential;
    if (!cred) return { ok: false, status: 401, msg: '尚未設定 Jenkins 憑證' };
    const auth = Buffer.from(`${cred.user}:${cred.token}`).toString('base64');
    // Pin the resolved build: lastBuild may advance while its console is being read.
    const url = jobUrl.replace(/\/+$/, '') + '/' + buildNumber + '/consoleText';
    const got = await jenkinsGet(url, auth, { Accept: 'text/plain' }, /未驗證憑證/.test(latest.msg));
    const res = got.res;
    if (!res.ok) return { ok: false, status: res.status, buildNumber, msg: '無法讀取 UAT 主控台（HTTP ' + res.status + '）' };
    if (!/text\/plain/i.test(res.headers.get('content-type') || '')) return { ok: false, status: 502, buildNumber, msg: '主控台回應不是純文字，可能需要登入' };
    const sitVersion = parseDescriptionSitVersion(await res.text());
    if (sitVersion === undefined) return { ok: false, status: 422, buildNumber, msg: '最新 UAT 主控台未找到 description-setter 的版本號' };
    // Console output can contain secrets. Never return or persist it.
    return { ok: true, status: 200, buildNumber, sitVersion, msg: '已讀取最新 UAT #' + buildNumber + ' 的主控台版本' };
  } catch {
    return { ok: false, status: 502, msg: '無法讀取 UAT 主控台，請確認 Jenkins 連線後重試' };
  }
};

const fetchCrumb = async (root: string, auth: string, tlsUnverified: boolean) => {
  const got = await jenkinsGet(root + '/crumbIssuer/api/json', auth, {}, tlsUnverified);
  if (!got.res.ok) return { field: 'Jenkins-Crumb', crumb: '', cookie: '', tlsUnverified: got.tlsUnverified };
  const cookie = cookieHeader(got.res);
  let crumb = '';
  let field = 'Jenkins-Crumb';
  const ct = got.res.headers.get('content-type') || '';
  if (/json/i.test(ct)) {
    const j = await got.res.json() as { crumb?: string; crumbRequestField?: string };
    crumb = String(j.crumb || '');
    field = String(j.crumbRequestField || field);
  }
  return { field, crumb, cookie, tlsUnverified: got.tlsUnverified };
};

const queueBuildNumber = async (location: string, jobUrl: string, auth: string, extra: ExtraHeaders, tlsUnverified: boolean): Promise<number | undefined> => {
  if (!location) return undefined;
  const q = new URL(location, jobUrl);
  if (q.host !== new URL(jobUrl).host) return undefined;
  if (!/\/queue\/item\//i.test(q.pathname)) return undefined;
  const api = q.href.replace(/\/+$/, '') + ( /\/api\/json/i.test(q.href) ? '' : '/api/json' );
  const got = await jenkinsGet(api, auth, extra, tlsUnverified);
  if (!got.res.ok) return undefined;
  const ct = got.res.headers.get('content-type') || '';
  if (!/json/i.test(ct)) return undefined;
  const j = await got.res.json() as { executable?: { number?: number } };
  const n = Number(j.executable?.number);
  return Number.isFinite(n) ? n : undefined;
};

const authFail = (credUser: string, note: string): TriggerResult => ({
  ok: false,
  status: 401,
  msg: '驗證失敗（401）' + (/@/.test(credUser) ? '。Azure AD Jenkins 帳號請填 Object ID，不要填電子郵件' : '') + note
});

export const triggerUat = async (input: TriggerInput, credential?: JenkinsCred): Promise<TriggerResult> => {
  if (input.simulate === '401') return { ok: false, status: 401, msg: '模擬：驗證失敗（401）' };
  if (input.simulate === 'ok' || input.simulate !== 'live') {
    const rollback = Number.isFinite(Number(input.mockLast)) ? Number(input.mockLast) : 8;
    return { ok: true, status: 201, msg: '模擬觸發成功', lastBuild: { number: rollback, result: 'SUCCESS' }, newBuild: rollback + 1, rollback };
  }
  const cred = credential;
  if (!cred) return { ok: false, status: 401, msg: '尚未設定 Jenkins 憑證' };
  if (!/^https?:\/\//i.test(input.url) || /example\.local/i.test(input.url)) {
    return { ok: false, status: 400, msg: 'UAT 網址不是可連線的真實位址' };
  }
  if (process.env.GED_JENKINS_LIVE === '0') {
    return { ok: false, status: 403, msg: '真實觸發已關閉（GED_JENKINS_LIVE=0）' };
  }
  const jobUrl = input.url.replace(/\/+$/, '');
  const last = await fetchLastBuild(jobUrl, { credential:cred });
  if (last.status === 401) return { ok: false, status: 401, msg: last.msg };
  const rollback = last.ok && last.number != null ? last.number : 0;
  const lastBuild = last.ok && last.number != null
    ? { number: last.number, result: last.result || '' }
    : undefined;
  const note = /未驗證憑證/.test(last.msg || '') ? TLS_NOTE : '';
  const auth = Buffer.from(`${cred.user}:${cred.token}`).toString('base64');
  let tlsUnverified = /未驗證憑證/.test(last.msg || '');
  const crumb = await fetchCrumb(new URL(jobUrl).origin, auth, tlsUnverified);
  tlsUnverified = crumb.tlsUnverified || tlsUnverified;
  const extra: ExtraHeaders = {};
  if (crumb.crumb) extra[crumb.field] = crumb.crumb;
  if (crumb.cookie) extra.Cookie = crumb.cookie;
  const params = new URLSearchParams({ BUILD_NUMBER: String(input.buildNumber || '') });
  const list = listFileParam(input.listFile);
  if (list) params.set('LIST_FILE', list);
  const postUrl = jobUrl + '/buildWithParameters';
  let got: JenkinsCall;
  try {
    got = await jenkinsCall(postUrl, auth, {
      method: 'POST',
      headers: extra,
      body: params.toString()
    }, tlsUnverified);
  } catch (e) {
    return { ok: false, status: 0, msg: '無法連線：' + (e instanceof Error ? e.message : String(e)), lastBuild, rollback };
  }
  const res = got.res;
  const loc = res.headers.get('location') || '';
  if (AZURE_LOGIN.test(loc) || res.headers.get('x-ged-azure') === '1') {
    return authFail(cred.user, got.tlsUnverified ? TLS_NOTE : note);
  }
  if (res.status === 401) return { ...authFail(cred.user, got.tlsUnverified ? TLS_NOTE : note), lastBuild, rollback };
  const queued = res.status === 200 || res.status === 201 || ((res.status === 302 || res.status === 303) && /\/queue\//i.test(loc));
  if (!queued) {
    return {
      ok: false,
      status: res.status,
      msg: 'Jenkins 回應 ' + res.status + (got.tlsUnverified ? TLS_NOTE : note),
      lastBuild,
      rollback
    };
  }
  let newBuild = await queueBuildNumber(loc, jobUrl, auth, extra, got.tlsUnverified);
  if (newBuild == null) newBuild = rollback + 1;
  return {
    ok: true,
    status: res.status || 201,
    msg: '已送出 UAT 建置' + (got.tlsUnverified ? TLS_NOTE : note),
    lastBuild,
    rollback,
    newBuild
  };
};

type FolderTriggerInput = Pick<TriggerInput, 'buildNumber' | 'simulate'> & {
  base: string;
  job: string;
  sitJob: string;
};

type BuildDetails = {
  number: number;
  queueId?: number;
  building: boolean;
  result: string | null;
  previousBuild?: { number: number } | null;
};

const validNumber = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) > 0;

// Poll only GETs. A missing queue identity must never fall back to lastBuild + 1.
async function pollJenkins<T>(url: string, auth: string, tls: boolean, ready: (data: T) => boolean): Promise<T> {
  const deadline = Date.now() + 10 * 60_000;
  do {
    const {res} = await jenkinsGet(url, auth, {}, tls);
    if (!res.ok || !/json/i.test(res.headers.get('content-type') || '')) {
      throw new Error('無法確認 Jenkins 建置（HTTP ' + res.status + '）');
    }
    const data = await res.json() as T;
    if (ready(data)) return data;
    await new Promise(resolve => setTimeout(resolve, 2000));
  } while (Date.now() < deadline);
  throw new Error('等待 Jenkins 逾時');
}

async function runFolderJob(url: string, params: Record<string,string>, auth: string) {
  const {origin, pathname} = new URL(url);
  const root = origin + pathname.split(/\/job\//i, 1)[0];
  const crumb = await fetchCrumb(root, auth, false);
  const headers: ExtraHeaders = {};
  if (crumb.crumb) headers[crumb.field] = crumb.crumb;
  if (crumb.cookie) headers.Cookie = crumb.cookie;
  const {res, tlsUnverified} = await jenkinsCall(url + '/buildWithParameters', auth, {
    method:'POST', headers, body:new URLSearchParams(params).toString()
  }, crumb.tlsUnverified);
  const location = res.headers.get('location');
  if (![200,201,302,303].includes(res.status) || !location || AZURE_LOGIN.test(location)) {
    throw new Error('未取得 Jenkins 排程（HTTP ' + res.status + '）');
  }
  const queue = new URL(location, url);
  const id = queue.pathname.match(/\/queue\/item\/(\d+)\/?$/)?.[1];
  if (!id || queue.origin !== origin || queue.username || queue.password) {
    throw new Error('Jenkins 排程網址無效');
  }
  type Queue = { cancelled?: boolean; executable?: { number: number } };
  const queued = await pollJenkins<Queue>(queue.origin + queue.pathname.replace(/\/$/, '') + '/api/json', auth, tlsUnverified, q => {
    if (q.cancelled) throw new Error('Jenkins 已取消排程');
    return !!q.executable;
  });
  const n = queued.executable?.number;
  if (!validNumber(n)) throw new Error('排程沒有有效的建置號');
  const fields = 'number,queueId,building,result' + ('SIT_BUILD_NUMBER' in params ? ',previousBuild[number]' : '');
  const build = await pollJenkins<BuildDetails>(
    url + '/' + n + '/api/json?tree=' + fields, auth, tlsUnverified, b => {
      if (b.number !== n || (b.queueId != null && b.queueId !== Number(id))) throw new Error('建置與本次排程不符');
      return !b.building && !!b.result;
    });
  if (build.result !== 'SUCCESS') throw new Error('建置 #' + n + ' 未成功（' + build.result + '）');
  return { build, tlsUnverified };
}

export async function triggerFolderUat(input: FolderTriggerInput, cred?: JenkinsCred): Promise<TriggerResult & {deploymentNumber?:number}> {
  if (!cred) return { ok:false, status:401, msg:'尚未設定 Jenkins 憑證' };
  if (input.simulate !== 'live' || process.env.GED_JENKINS_LIVE === '0') {
    return { ok:false, status:403, msg:'真實觸發已關閉' };
  }
  const jobs = folderJobs(input.base, input.job);
  if (!jobs) return invalidPath;
  const sit = typeof input.sitJob === 'string' ? input.sitJob.trim() : '';
  if (!sit || /^https?:\/\//i.test(sit) || !/^[1-9]\d*$/.test(input.buildNumber)) {
    return { ok:false, status:400, msg:'請確認 D 欄 SIT job 名稱及 E 欄 SIT 版號。' };
  }
  const auth = Buffer.from(cred.user + ':' + cred.token).toString('base64');
  const [upload,deployment] = jobs;
  let stage = 'Upload';
  try {
    const first = await runFolderJob(upload.url, { SIT_BUILD_NUMBER:input.buildNumber, SIT_JOB_NAME:sit }, auth);
    const newBuild = first.build.number;
    let rollback = first.build.previousBuild?.number;
    if (first.build.previousBuild === undefined) {
      // Some Jenkins jobs expose the predecessor only through job history.
      const history = await fetchLastBuild(upload.url, { previous:true, credential:cred });
      if (history.number === newBuild) rollback = history.previousNumber;
    }
    if (!validNumber(rollback) || rollback >= newBuild) rollback = undefined;
    stage = 'Upload #' + newBuild + ' 已成功，Deployment';
    const second = deployment ? await runFolderJob(deployment.url, {
      UPLOAD_JOB_NAME:upload.name, CI_BUILD_NUMBER:String(newBuild)
    }, auth) : undefined;
    const note = first.tlsUnverified || second?.tlsUnverified ? TLS_NOTE : '';
    return { ok:true, status:201, newBuild, rollback, deploymentNumber:second?.build.number,
      msg:(second ? 'Upload 和 Deployment 已成功' : 'Upload 已成功') + note };
  } catch (error) {
    const reason = error instanceof SyntaxError ? 'Jenkins 回應格式錯誤' : error instanceof Error ? error.message : '無法確認建置結果';
    return { ok:false, status:502, msg:stage + '：' + reason + '。重試前請先核對 Jenkins。' };
  }
}
