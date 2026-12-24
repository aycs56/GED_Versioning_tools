import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec, execFile } from 'node:child_process';
import { clearCred, credStatus, saveCred } from './credentials.js';
import { clearJiraToken, hasJiraToken, readJiraToken, saveJiraToken } from './jiraCredentials.js';
import { fetchReleaseTrm, jiraIssueKey, JiraError } from './jira.js';
import { completeDeploymentLinks, createDeployment, progressDeployment, updateDeployment } from './jiraDeployment.js';
import { HistoryError, listHistory, openHistory, saveHistory } from './versionHistory.js';
import { fetchDeployedSitVersion, fetchLastBuild, resolveJobUrl, triggerUat, validJenkinsBase } from './jenkins.js';
import { pickFile } from './pickFile.js';
import { isLoopback, newCsrf } from './security.js';
import { tplDir } from './paths.js';
import { isUnderTplDir, loadLibrary, saveLibrary } from './templates.js';
import { loadOfficialHosts } from './seed.js';
import { loadSettings, saveSettings } from './settings.js';
import { windowsSecret } from './windowsSecret.js';
import { importXlsx } from './xlsxImport.js';
import { downloadGoogleSheet, TEMPLATE_GOOGLE_SHEET_URL } from './googleSheet.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const appDir = path.join(root, 'app');
const csrf = newCsrf();
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json'
};

const json = (res: http.ServerResponse, code: number, body: unknown) => {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(body));
};

const readBody = (req: http.IncomingMessage): Promise<string> =>
  new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let n = 0;
    req.on('data', c => {
      n += c.length;
      if (n > 20_000_000) { reject(new Error('payload too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });

const requireCsrf = (req: http.IncomingMessage): boolean => req.headers['x-csrf'] === csrf;
const jenkinsBase = (): string => validJenkinsBase(loadSettings().jenkinsBase);
const defaultSitBase = 'https://dev-jenkins01.tc168.cloud/';
const sitConnection = (settings: ReturnType<typeof loadSettings>) => ({
  base: validJenkinsBase(settings.releaseTrmJenkins?.sit) || defaultSitBase,
  user: settings.sitAccount?.user || '',
  set: !!settings.sitAccount?.encrypted
});
const deploymentRoutes = { create:createDeployment, update:updateDeployment, links:completeDeploymentLinks, progress:progressDeployment };

const server = http.createServer(async (req, res) => {
  const addr = req.socket.remoteAddress || '';
  if (!isLoopback(addr)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('只接受本機連線');
    return;
  }
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  try {
    if (url.pathname === '/api/session' && req.method === 'GET') {
      const c = credStatus();
      const official = loadOfficialHosts();
      const settings = loadSettings();
      return json(res, 200, {
        csrf,
        jiraTokenSet: hasJiraToken(),
        jiraDeployment: true,
        jiraDeploymentUpdateFields: true,
        jiraDeploymentSourceCheck: true,
        jiraDeploymentProgress: true,
        jiraDraftTemplates: true,
        googleSheetUrlImport: true,
        templateFiles: true,
        sitVersionCheck: true,
        sitVersionCheckVersion: 4,
        credSet: c.set,
        credUser: c.user,
        sitJenkins: sitConnection(settings),
        live: process.env.GED_JENKINS_LIVE !== '0',
        tplDir: tplDir(),
        historyDir: path.join(root, 'version history'),
        jenkinsBase: validJenkinsBase(settings.jenkinsBase),
        releaseTrmJenkins: settings.releaseTrmJenkins,
        environmentSettings: settings.environmentSettings,
        officialHosts: official,
        templates: loadLibrary()
      });
    }
    if (url.pathname.startsWith('/api/') && req.method !== 'GET' && !requireCsrf(req)) {
      return json(res, 403, { error: 'CSRF' });
    }
    if (url.pathname === '/api/cred' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req)) as { user?: string; token?: string; clear?: boolean };
      if (body.clear) { clearCred(); return json(res, 200, { set: false }); }
      saveCred(String(body.user || ''), String(body.token || ''));
      return json(res, 200, credStatus());
    }
    if (url.pathname === '/api/settings/jira-token' && req.method === 'POST') {
      let body;
      try { body = JSON.parse(await readBody(req)); }
      catch { return json(res, 400, { error: '無法讀取 Jira Token 設定。' }); }
      if (body?.clear === true) clearJiraToken();
      else {
        if (typeof body?.token !== 'string' || !/^[\x21-\x7e]{1,8192}$/.test(body.token)) {
          return json(res, 400, { error: '請輸入有效的 Jira 個人存取 Token。' });
        }
        saveJiraToken(body.token);
      }
      return json(res, 200, { set: hasJiraToken() });
    }
    const action = url.pathname.match(/^\/api\/jira\/deployment\/(create|update|links|progress)$/)?.[1] as keyof typeof deploymentRoutes | undefined;
    if (action && req.method === 'POST') {
      if (!hasJiraToken()) return json(res, 400, { code:'JIRA_TOKEN_MISSING', error:'請先到設定儲存 Jira Token。' });
      let body;
      try { body = JSON.parse(await readBody(req)); } catch { return json(res, 400, { error:'無效的 Jira 請求。' }); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return json(res, 400, { error:'無效的 Jira 工單資料。' });
      return json(res, 200, await deploymentRoutes[action](body, readJiraToken()));
    }
    if (url.pathname === '/api/jira/release-trm' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req));
      if (!hasJiraToken()) return json(res, 400, { code: 'JIRA_TOKEN_MISSING', error: '請先到設定儲存 Jira Token。' });
      const key = jiraIssueKey(typeof body?.source === 'string' ? body.source : '');
      return json(res, 200, await fetchReleaseTrm(key, readJiraToken()));
    }
    if (url.pathname === '/api/history' && req.method === 'GET') {
      return json(res, 200, listHistory(root));
    }
    if (url.pathname === '/api/save' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req)) as { name: string; doc: import('../domain/types.js').GedDocument; overwrite?: boolean };
      return json(res, 200, saveHistory(root, body.name, body.doc, body.overwrite === true));
    }
    if (url.pathname === '/api/open' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}') as { name: string };
      return json(res, 200, openHistory(root, body.name));
    }
    if (url.pathname === '/api/import' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}') as { pick?: boolean; path?: string; google?: boolean; googleUrl?: string };
      let source: string | Buffer;
      if (body.googleUrl !== undefined || body.google) {
        try {
          source = await downloadGoogleSheet(body.googleUrl !== undefined ? String(body.googleUrl) : TEMPLATE_GOOGLE_SHEET_URL);
        } catch (e) {
          return json(res, 400, { ok: false, error: e instanceof Error ? e.message : '無法下載 Google Sheet' });
        }
      } else {
        const filePath = body.path && !body.pick ? body.path : await pickFile(false, '', 'xlsx');
        source = filePath;
      }
      const result = await importXlsx(source);
      return json(res, result.ok ? 200 : 400, result);
    }
    if (url.pathname === '/api/settings/release-trm' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}') as { dev?: unknown; sit?: unknown };
      const settings = loadSettings();
      const sit = body.sit === undefined ? sitConnection(settings).base : validJenkinsBase(body.sit);
      if (settings.sitAccount && sit !== sitConnection(settings).base) {
        return json(res, 409, { error: '請到設定頁變更 SIT Jenkins 網址。' });
      }
      const releaseTrmJenkins = { dev: validJenkinsBase(body.dev), sit };
      if (!releaseTrmJenkins.dev || (body.sit !== undefined && !sit)) {
        return json(res, 400, { error: '請填入有效的 DEV 和 SIT Jenkins 基底網址' });
      }
      saveSettings({ releaseTrmJenkins });
      return json(res, 200, releaseTrmJenkins);
    }
    if (url.pathname === '/api/settings/sit-jenkins' && req.method === 'POST') {
      let body;
      try { body = JSON.parse(await readBody(req)); }
      catch { return json(res, 400, { error: '無法讀取 SIT 帳號設定。' }); }
      const clear = body?.clear === true;
      const base = clear ? defaultSitBase : validJenkinsBase(body?.base);
      const user = !clear && typeof body?.user === 'string' ? body.user.trim() : '';
      if (!clear && (!base || !user || /[:\r\n]/.test(user) || typeof body?.token !== 'string' || !/^[\x21-\x7e]{1,8192}$/.test(body.token))) {
        return json(res, 400, { error: '請填寫有效的 SIT 網址、帳號與 API Token。' });
      }
      const settings = loadSettings();
      const encrypted = clear ? '' : windowsSecret(Buffer.from(body.token, 'utf8').toString('base64'), 'Protect');
      const updated = { releaseTrmJenkins: { dev: settings.releaseTrmJenkins?.dev || '', sit: base }, sitAccount: { user, encrypted } };
      saveSettings(updated);
      return json(res, 200, sitConnection({ ...settings, ...updated }));
    }
    if (url.pathname === '/api/release-trm/sit-builds' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}');
      const settings = loadSettings(), connection = sitConnection(settings);
      if (!connection.set || !connection.base) return json(res, 400, { error: '請先到設定頁儲存 SIT Jenkins 帳號。' });
      if (body?.base !== connection.base) return json(res, 409, { error: 'SIT 設定已變更，請重新整理頁面。' });
      if (!Array.isArray(body.jobs) || !body.jobs.length || body.jobs.length > 6 ||
          body.jobs.some((job: unknown) => typeof job !== 'string' || !job.trim() || job.length > 1024)) {
        return json(res, 400, { error: '請輸入 SIT job 名稱。' });
      }
      const credential = { user: connection.user, token: Buffer.from(windowsSecret(settings.sitAccount!.encrypted, 'Unprotect'), 'base64').toString('utf8') };
      const jobs = [...new Set<string>(body.jobs.map((name: string) => name.trim()))];
      const builds = await Promise.all(jobs.map(async job => {
        if (/^https?:\/\/|^\.{1,2}$/i.test(job)) return { job, error: '請填寫 SIT job 名稱。' };
        try {
          const result = await fetchLastBuild(resolveJobUrl(connection.base, job), { credential });
          return result.ok ? { job, number: result.number } : { job, error: result.msg };
        } catch { return { job, error: '無法讀取 SIT 建置資料。' }; }
      }));
      return json(res, 200, { builds });
    }
    if (url.pathname === '/api/settings/environment' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}') as Record<string, unknown>;
      const { url: jenkinsUrl, wlL, vnL, wlS, vnS } = body;
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      if (!name || typeof jenkinsUrl !== 'string' || typeof wlL !== 'string' || typeof vnL !== 'string' ||
          typeof wlS !== 'string' || typeof vnS !== 'string') {
        return json(res, 400, { error: '環境設定資料不完整' });
      }
      const settings = { url: jenkinsUrl, wlL, vnL, wlS, vnS };
      saveSettings({ environmentSettings: { ...loadSettings().environmentSettings, [name]: settings } });
      return json(res, 200, { ok: true });
    }
    if (url.pathname === '/api/last-build' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}') as { url?: string; base?: string; job?: string; previous?: boolean; saveBase?: boolean };
      const saveBase = body.saveBase === true;
      const base = saveBase ? validJenkinsBase(body.base) : body.base;
      const job = typeof body.job === 'string' ? body.job.trim() : '';
      if (saveBase && !base) return json(res, 400, { ok: false, msg: '請填入有效的 UAT Jenkins 基底網址（HTTP 或 HTTPS）' });
      if (saveBase && (body.url || body.previous || !job || /^https?:\/\//i.test(job))) {
        return json(res, 400, { ok: false, msg: '請在「測試用 UAT job 名稱」填入 Job 名稱' });
      }
      const jobUrl = body.url || resolveJobUrl(base || jenkinsBase(), job);
      const result = await fetchLastBuild(jobUrl, { previous: body.previous === true });
      if (!result.ok) return json(res, result.status || 400, result);
      if (!saveBase || !base) return json(res, 200, result);
      try {
        saveSettings({ jenkinsBase: base });
      } catch {
        return json(res, 500, { ok: false, msg: '已讀取建置號，但無法保存網址到這台電腦' });
      }
      return json(res, 200, { ...result, jenkinsBase: base });
    }
    if (url.pathname === '/api/sit-version' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}') as { url?: string; base?: string; job?: string };
      const jobUrl = body.url || resolveJobUrl(body.base || jenkinsBase(), body.job || '');
      const result = await fetchDeployedSitVersion(jobUrl);
      return json(res, result.ok ? 200 : (result.status || 400), result);
    }
    if (url.pathname === '/api/push' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req)) as Parameters<typeof triggerUat>[0];
      const result = await triggerUat(body);
      return json(res, result.ok ? 200 : result.status, result);
    }
    if (url.pathname === '/api/templates' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}') as { lastTplId?: string; tpls?: import('./templates.js').TplBundle[] };
      return json(res, 200, saveLibrary(body));
    }
    if (url.pathname === '/api/templates/load' && req.method === 'POST') {
      const { id } = JSON.parse(await readBody(req)) as { id?: string };
      const library = loadLibrary();
      if (!library.tpls.some(t => t.id === id)) return json(res, 404, { error: '找不到所選模板' });
      return json(res, 200, id === library.lastTplId ? library : saveLibrary({ ...library, lastTplId:id }));
    }
    if (url.pathname === '/api/open-folder' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req)) as { id?: string; path?: string };
      const bundle = loadLibrary().tpls.find(t => body.id ? t.id === body.id : t.folder === body.path);
      if (!bundle || !isUnderTplDir(bundle.folder)) return json(res, 400, { error: '找不到已儲存的本機模板資料夾' });
      const requested = bundle.folder;
      execFile('explorer.exe', [requested]);
      return json(res, 200, { ok: true, path: requested });
    }

    let file = url.pathname === '/' ? '/index.html' : url.pathname;
    const abs = path.resolve(appDir, '.' + file);
    if (!abs.startsWith(appDir)) { res.writeHead(403); res.end(); return; }
    if (!fs.existsSync(abs) || fs.statSync(abs).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    const ext = path.extname(abs);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'"
    });
    fs.createReadStream(abs).pipe(res);
  } catch (e) {
    if (e instanceof JiraError) return json(res, e.status, { error: e.message });
    if (e instanceof HistoryError) return json(res, e.status, { error: e.message, code: e.code, fileName: e.fileName });
    const msg = e instanceof Error ? e.message : String(e);
    if (msg === 'cancelled') return json(res, 400, { error: '已取消' });
    json(res, 500, { error: msg });
  }
});

let port = Number(process.env.PORT) || 4173;
server.once('listening', () => {
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('無法取得本機服務的連接埠');
  const url = `http://127.0.0.1:${address.port}/`;
  console.log('GED 上版工具 ' + url);
  if (process.env.GED_NO_BROWSER !== '1') exec(`cmd /c start ${url}`);
});
server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE' && port < 4190) {
    server.listen(++port, '127.0.0.1');
    return;
  }
  console.error(err);
  process.exit(1);
});
server.listen(port, '127.0.0.1');
