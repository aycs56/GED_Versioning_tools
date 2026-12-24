export const parseDescriptionSitVersion = (consoleText: string): number | undefined => {
  const lines = consoleText.replace(/\u001b\[[0-9;]*m/g, '').split(/\r?\n/);
  const marker = /\[description-setter\]\s*Description set:\s*/i;
  const description = lines.reverse().find(line => marker.test(line))?.split(marker)[1];
  if (!description) return undefined;

  // Only the field immediately after a deployment label can supply its version.
  const deployment = /^SIT\s+(?:ICS|-\s*CBS)\s+Server\s+Deployment\s*:\s*(.*)$/i.exec(description);
  const value = deployment?.[1] ?? description;
  const tag = /^\[\s*sit\s*\]|\[\s*build\s+no\.?\s*\]/i.exec(value);
  const integer = /^\s*(\d+)\s*(?:[,;]|$)/;
  let match;
  if (tag && (!deployment || tag.index === 0)) {
    match = value.slice(tag.index + tag[0].length).match(integer);
  } else if (deployment && /^\d/.test(value)) {
    match = value.match(integer);
  } else {
    match = value.match(/(?:【\s*(\d+)\s*】|\[\s*(\d+)\s*\])\s*$/);
    if (deployment && match?.index !== 0) return undefined;
  }
  const number = match ? Number(match[1] ?? match[2]) : NaN;
  return Number.isSafeInteger(number) && number > 0 ? number : undefined;
};

export const sitVersionGap = (current: number, sit: string): { delta: number; warning: boolean } | undefined => {
  if (!Number.isSafeInteger(current) || current < 0 || !/^\d+$/.test(sit.trim()) || !Number.isSafeInteger(Number(sit))) return undefined;
  const delta = Number(sit) - current;
  return { delta, warning: delta >= 5 || delta < 0 };
};
