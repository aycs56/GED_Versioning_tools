import { readCred } from './credentials.js';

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

const lastBuildOf = async (jobUrl: string, auth: string): Promise<{ number: number; result: string } | undefined> => {
  const res = await fetch(jobUrl.replace(/\/+$/, '') + '/lastBuild/api/json', {
    headers: { Authorization: 'Basic ' + auth }
  });
  if (!res.ok) return undefined;
  const j = await res.json() as { number?: number; result?: string };
  return { number: Number(j.number) || 0, result: String(j.result || '') };
};

export const triggerUat = async (input: TriggerInput): Promise<TriggerResult> => {
  if (input.simulate === '401') return { ok: false, status: 401, msg: '模擬：驗證失敗（401）' };
  if (input.simulate === 'ok' || input.simulate !== 'live') {
    const rollback = Number.isFinite(Number(input.mockLast)) ? Number(input.mockLast) : 8;
    return { ok: true, status: 201, msg: '模擬觸發成功', lastBuild: { number: rollback, result: 'SUCCESS' }, newBuild: rollback + 1, rollback };
  }
  const cred = readCred();
  if (!cred) return { ok: false, status: 401, msg: '尚未設定 Jenkins 憑證' };
  if (!/^https?:\/\//i.test(input.url) || /example\.local/i.test(input.url)) {
    return { ok: false, status: 400, msg: 'UAT 網址不是可連線的真實位址；本版預設只走模擬觸發' };
  }
  if (process.env.GED_JENKINS_LIVE !== '1') {
    return { ok: false, status: 403, msg: '真實觸發未授權（需 GED_JENKINS_LIVE=1 且工作規範已確認流程）' };
  }
  const auth = Buffer.from(`${cred.user}:${cred.token}`).toString('base64');
  const last = await lastBuildOf(input.url, auth);
  const params = new URLSearchParams({ BUILD_NUMBER: input.buildNumber });
  if (input.listFile) params.set('LIST_FILE', input.listFile);
  const res = await fetch(input.url.replace(/\/+$/, '') + '/buildWithParameters', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + auth, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params
  });
  if (!res.ok) return { ok: false, status: res.status, msg: 'Jenkins 回應 ' + res.status, lastBuild: last };
  return {
    ok: true,
    status: res.status,
    msg: '已送出',
    lastBuild: last,
    rollback: last?.number,
    newBuild: last ? last.number + 1 : undefined
  };
};
