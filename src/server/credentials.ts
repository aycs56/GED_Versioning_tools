export type JenkinsCred = { user: string; token: string };

// Credentials are scoped to the incoming browser request. Never read a host fallback.
export function requestCredential(body: { credential?: unknown }): JenkinsCred | undefined {
  const {user,token} = (body?.credential || {}) as {user?: unknown; token?: unknown};
  if (typeof user !== 'string' || !user.trim() || /[:\r\n]/.test(user) || user.length > 1024 ||
      typeof token !== 'string' || !/^[\x21-\x7e]{1,8192}$/.test(token)) return undefined;
  return {user:user.trim(), token};
}
