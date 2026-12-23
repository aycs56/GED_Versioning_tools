export const parseDescriptionSitVersion = (consoleText: string): number | undefined => {
  const lines = consoleText.replace(/\u001b\[[0-9;]*m/g, '').split(/\r?\n/);
  const marker = /\[description-setter\]\s*Description set:\s*/i;
  const description = lines.reverse().find(line => marker.test(line))?.split(marker)[1];
  if (!description) return undefined;

  // A missing or invalid tagged version must not fall back to a trailing list number.
  const tag = /^\[\s*sit\s*\]|\[\s*build\s+no\.?\s*\]/i.exec(description);
  const match = tag
    ? description.slice(tag.index + tag[0].length).match(/^\s*(\d+)\s*(?:[,;]|$)/)
    : description.match(/(?:【\s*(\d+)\s*】|\[\s*(\d+)\s*\])\s*$/);
  const number = match ? Number(match[1] ?? match[2]) : NaN;
  return Number.isSafeInteger(number) && number > 0 ? number : undefined;
};

export const sitVersionGap = (current: number, sit: string): { delta: number; warning: boolean } | undefined => {
  if (!Number.isSafeInteger(current) || current < 0 || !/^\d+$/.test(sit.trim()) || !Number.isSafeInteger(Number(sit))) return undefined;
  const delta = Number(sit) - current;
  return { delta, warning: delta >= 5 || delta < 0 };
};
