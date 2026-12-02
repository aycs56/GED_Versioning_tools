export const parseDescriptionSitVersion = (consoleText: string): number | undefined => {
  const lines = consoleText.replace(/\u001b\[[0-9;]*m/g, '').split(/\r?\n/);
  const line = lines.reverse().find(value => /\[description-setter\]\s*Description set:/i.test(value));
  const match = /\[\s*build\s+no\.?\s*\]/i.test(line || '')
    ? line?.match(/\[\s*build\s+no\.?\s*\]\s*(\d+)(?=\s*(?:[,;]|$))/i)
    : line?.match(/(?:【\s*(\d+)\s*】|\[\s*(\d+)\s*\])\s*$/);
  const number = match ? Number(match[1] ?? match[2]) : NaN;
  return Number.isSafeInteger(number) && number > 0 ? number : undefined;
};

export const sitVersionGap = (current: number, sit: string): { delta: number; warning: boolean } | undefined => {
  if (!Number.isSafeInteger(current) || current < 0 || !/^\d+$/.test(sit.trim()) || !Number.isSafeInteger(Number(sit))) return undefined;
  const delta = Number(sit) - current;
  return { delta, warning: delta >= 5 || delta < 1 };
};
