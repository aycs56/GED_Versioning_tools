import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec, execFile } from 'node:child_process';
import { requestCredential } from './credentials.js';
import { clearJiraToken, hasJiraToken, readJiraToken, saveJiraToken } from './jiraCredentials.js';
import { fetchReleaseTrm, jiraIssueKey, JiraError } from './jira.js';
import { checkDeploymentBuilds, completeDeploymentLinks, createDeployment, progressDeployment, updateDeployment } from './jiraDeployment.js';
import { HistoryError, listHistory, openHistory, saveHistory } from './versionHistory.js';
import { fetchDeployedSitVersion, fetchLastBuild, fetchUatBuilds, resolveJobUrl, triggerFolderUat, triggerUat, validJenkinsBase } from './jenkins.js';
import { pickFile } from './pickFile.js';
import { isLoopback, newCsrf } from './security.js';
import { startOpenVpn } from './openvpn.js';
import { tplDir } from './paths.js';
import { isUnderTplDir, loadLibrary, saveLibrary, type TplLibrary } from './templates.js';
import { loadOfficialHosts } from './seed.js';
import { loadSettings, saveSettings } from './settings.js';
import { importXlsx } from './xlsxImport.js';
import { downloadGoogleSheet, TEMPLATE_GOOGLE_SHEET_URL } from './googleSheet.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const appDir = path.join(root, 'app');
const localCsrf = newCsrf();
const vpnCsrf = newCsrf();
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

const sharedLibrary = (library: TplLibrary) => ({
  ...library, tpls: library.tpls.map(t => ({ ...t, folder: path.basename(t.folder) }))
});
const deploymentRoutes = {
  create:createDeployment, update:updateDeployment, links:completeDeploymentLinks, progress:progressDeployment,
  'prod-builds':checkDeploymentBuilds
};

async function handleRequest(req: http.IncomingMessage, res: http.ServerResponse, shared: boolean) {
  const csrf = shared ? vpnCsrf : localCsrf;
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    if (url.pathname === '/api/session' && req.method === 'GET') {
      if (shared) {
        const templates = sharedLibrary(loadLibrary());
        return json(res, 200, {
          csrf, shared: true, live: false, templateFiles: templates.tpls.length > 0,
          jiraDraftTemplates: true, historyDir: 'version history', templates
        });
      }

      const official = loadOfficialHosts();
      const settings = loadSettings();
      return json(res, 200, {
        csrf,
        jiraTokenSet: hasJiraToken(),
        jiraDeployment: true,
        jiraDeploymentUpdateFields: true,
        jiraDeploymentSourceCheck: true,
        jiraDeploymentProgress: true,
        jiraDeploymentProdBuilds: true,
        jiraDraftTemplates: true,
        googleSheetUrlImport: true,
        templateFiles: true,
        sitVersionCheck: true,
        sitVersionCheckVersion: 4,
        folderUat: true,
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
    if (url.pathname.startsWith('/api/') && req.method !== 'GET' && req.headers['x-csrf'] !== csrf) {
      return json(res, 403, { error: 'CSRF' });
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
    const action = url.pathname.match(/^\/api\/jira\/deployment\/(create|update|links|progress|prod-builds)$/)?.[1] as keyof typeof deploymentRoutes | undefined;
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
      const history = listHistory(root);
      return json(res, 200, shared ? { ...history, directory: 'version history' } : history);
    }
    if (url.pathname === '/api/save' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req)) as { name: string; doc: import('../domain/types.js').GedDocument; overwrite?: boolean };
      const saved = saveHistory(root, body.name, body.doc, body.overwrite === true);
      return json(res, 200, shared ? { path: path.basename(saved.path) } : saved);
    }
    if (url.pathname === '/api/open' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}') as { name: string };
      const opened = openHistory(root, body.name);
      return json(res, 200, shared ? { ...opened, path: path.basename(opened.path) } : opened);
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
    if (url.pathname === '/api/release-trm/sit-builds' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}');
      const credential = requestCredential(body);
      const base = validJenkinsBase(body.base);
      if (!base || !credential) return json(res, 400, {error:'請先在瀏覽器設定 SIT Jenkins 連線與憑證。'});
      if (!Array.isArray(body.jobs) || !body.jobs.length || body.jobs.length > 6 ||
          body.jobs.some((job: unknown) => typeof job !== 'string' || !job.trim() || job.length > 1024)) {
        return json(res, 400, { error: '請輸入 SIT job 名稱。' });
      }
      const jobs = [...new Set<string>(body.jobs.map((name: string) => name.trim()))];
      const builds = await Promise.all(jobs.map(async job => {
        if (/^https?:\/\/|^\.{1,2}$/i.test(job)) return { job, error: '請填寫 SIT job 名稱。' };
        try {
          const result = await fetchLastBuild(resolveJobUrl(base, job), { credential });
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
      const body = JSON.parse(await readBody(req) || '{}') as { url?: string; base?: string; job?: string; previous?: boolean; probe?: boolean; credential?: unknown };
      const probe = body.probe === true;
      const base = probe ? validJenkinsBase(body.base) : body.base;
      const job = typeof body.job === 'string' ? body.job.trim() : '';
      if (probe && !base) return json(res, 400, { ok: false, msg: '請填入有效的 UAT Jenkins 基底網址（HTTP 或 HTTPS）' });
      if (probe && (body.url || body.previous || !job || /^https?:\/\//i.test(job))) {
        return json(res, 400, { ok: false, msg: '請在「測試用 UAT job 名稱」填入 Job 名稱' });
      }
      const options = { previous: body.previous === true, credential: requestCredential(body) };
      const result = !body.url && job.includes('/')
        ? await fetchUatBuilds(base || '', job, options)
        : await fetchLastBuild(body.url || resolveJobUrl(base || '', job), options);
      if (!result.ok) return json(res, result.status || 400, result);
      return json(res, 200, result);
    }
    if (url.pathname === '/api/sit-version' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}') as { url?: string; base?: string; job?: string; credential?: unknown };
      const jobUrl = body.url || resolveJobUrl(body.base || '', body.job || '');
      const result = await fetchDeployedSitVersion(jobUrl, requestCredential(body));
      return json(res, result.ok ? 200 : (result.status || 400), result);
    }
    if (url.pathname === '/api/push' && req.method === 'POST') {
      const {credential, ...input} = JSON.parse(await readBody(req));
      const account = requestCredential({credential});
      const result = typeof input.job === 'string' && input.job.includes('/')
        ? await triggerFolderUat(input, account)
        : await triggerUat(input, account);
      return json(res, result.ok ? 200 : (result.status || 502), result);
    }
    if (url.pathname === '/api/templates' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}') as Parameters<typeof saveLibrary>[0];
      if (shared) {
        const current = loadLibrary();
        if (body.expectedRevision !== current.revision) return json(res, 409, { error: '模板庫已更新，請重新整理後再試。' });
        if (!Array.isArray(body.tpls) || !body.tpls.length || body.tpls.some(t =>
          !t || typeof t.id !== 'string' || !/^[\w-]+$/.test(t.id) || ![t.rt, t.su, t.envs].every(Array.isArray))) {
          return json(res, 400, { error: '模板資料不完整。' });
        }
        const ids = new Set(body.tpls.map(t => t.id));
        if (ids.size !== body.tpls.length) return json(res, 400, { error: '模板編號重複。' });
        if (current.tpls.some(t => !ids.has(t.id))) return json(res, 403, { error: '只有主機能刪除模板。' });
        // Only the host chooses filesystem locations, even for new templates.
        const folders = new Map(current.tpls.map(t => [t.id, t.folder]));
        for (const t of body.tpls) t.folder = folders.get(t.id) || '';
        return json(res, 200, sharedLibrary(saveLibrary(body)));
      }
      return json(res, 200, saveLibrary(body));
    }
    if (url.pathname === '/api/templates/load' && req.method === 'POST') {
      const { id } = JSON.parse(await readBody(req)) as { id?: string };
      const library = loadLibrary();
      if (!library.tpls.some(t => t.id === id)) return json(res, 404, { error: '找不到所選模板' });
      const selected = id === library.lastTplId ? library : saveLibrary({ ...library, lastTplId:id });
      return json(res, 200, shared ? sharedLibrary(selected) : selected);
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
    if (!abs.startsWith(appDir + path.sep)) { res.writeHead(403); res.end(); return; }
    if (!fs.existsSync(abs) || fs.statSync(abs).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    const ext = path.extname(abs);
    const nonce = newCsrf();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': `default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`
    });
    if (ext === '.html') {
      res.end(fs.readFileSync(abs, 'utf8').replace('<script>', `<script nonce="${nonce}">`));
      return;
    }
    fs.createReadStream(abs).pipe(res);
  } catch (e) {
    if (e instanceof JiraError) return json(res, e.status, { error: e.message });
    if (e instanceof HistoryError) return json(res, e.status, { error: e.message, code: e.code, fileName: e.fileName });
    if (shared) return json(res, 400, { error: '無法處理共用資料，請檢查內容或聯絡主機操作者。' });
    const msg = e instanceof Error ? e.message : String(e);
    if (msg === 'cancelled') return json(res, 400, { error: '已取消' });
    json(res, 500, { error: msg });
  }
}

const server = http.createServer((req, res) => {
  const host = req.headers.host;
  const suffix = req.socket.localPort === 80 ? '' : ':' + req.socket.localPort;
  if (!isLoopback(req.socket.remoteAddress) || (host !== '127.0.0.1' + suffix && host !== 'localhost' + suffix) ||
      (req.headers.origin !== undefined && req.headers.origin !== 'http://' + host)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' }).end('只接受本機連線');
    return;
  }
  return handleRequest(req, res, false);
});

let port = Number(process.env.PORT) || 4173;
server.once('listening', () => {
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('無法取得本機服務的連接埠');
  const url = `http://127.0.0.1:${address.port}/`;
  console.log('GED 上版工具 ' + url);
  if (process.env.GED_NO_BROWSER !== '1') exec(`cmd /c start ${url}`);
  if (process.argv.includes('--openvpn')) {
    startOpenVpn(address.port, (req, res) => handleRequest(req, res, true))
      .catch(error => console.error('OpenVPN 分享未啟動，僅供本機使用。', error.message));
  }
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
