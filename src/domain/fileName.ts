export const normalizeFileName = (name: string): string => {
  let s = String(name || '').trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_');
  if (!s) s = 'untitled';
  if (!/\.gedrel$/i.test(s)) s += '.gedrel';
  return s;
};
