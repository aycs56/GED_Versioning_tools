export const TEMPLATE_GOOGLE_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1ILvQp1aTp-xJlAZqD-RqLHQvsdjwhl6-GTfcgrnMBCg/edit';

export const googleSheetExportUrl = (input: string): string => {
  try {
    const url = new URL(input.trim());
    const match = url.pathname.match(/^\/spreadsheets\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]+)(?:\/(?:edit|view|preview|copy|export))?\/?$/);
    if (url.protocol === 'https:' && url.hostname === 'docs.google.com' && !url.port && !url.username && !url.password && match) {
      return 'https://docs.google.com/spreadsheets/d/' + match[1] + '/export?format=xlsx';
    }
  } catch { /* Use the same actionable message for all invalid input. */ }
  throw new Error('請貼上有效的 Google Sheet 網址（https://docs.google.com/spreadsheets/d/…）');
};

export const downloadGoogleSheet = async (input: string, fetcher: typeof fetch = fetch): Promise<Buffer> => {
  const response = await fetcher(googleSheetExportUrl(input), { redirect: 'follow', signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error('無法下載 Google Sheet（HTTP ' + response.status + '），請確認網址與分享權限；需要登入時可改用本機 xlsx 匯入。');
  const source = Buffer.from(await response.arrayBuffer());
  if (source.subarray(0, 2).toString() !== 'PK') throw new Error('Google Sheet 下載不是 xlsx（可能未公開或需要登入），請改用本機 xlsx 匯入。');
  return source;
};
