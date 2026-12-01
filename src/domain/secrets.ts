const SECRET_KEYS = /(password|passwd|pwd|secret|token|api[_-]?key|credential)/i;

export const looksLikeSecret = (header: string, value: string): boolean => {
  if (SECRET_KEYS.test(header)) return true;
  if (SECRET_KEYS.test(String(value || '')) && String(value).length <= 64) return /password|token/i.test(header + value);
  return false;
};
