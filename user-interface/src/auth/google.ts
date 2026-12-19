import { Base64 } from 'js-base64';

export type Session = { subject: string; label: string; audience: string; expires: number };
type Claims = { iss: string; aud: string; nonce: string; sub: string; exp: number; iat: number; email?: string; name?: string };
type Verify = (pem: string, message: string, signature: string) => Promise<boolean>;

export async function verifyGoogleToken(token: string, audience: string, nonce: string, verify: (kid: string, message: string, signature: string) => Promise<boolean>): Promise<Session> {
  if (!audience || !nonce || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) throw Error('Invalid sign-in');
  const [header, payload, signature] = token.split('.');
  const { kid, alg } = JSON.parse(Base64.decode(header));
  if (alg !== 'RS256' || typeof kid !== 'string' || !kid) throw Error('Invalid key');
  if (!await verify(kid, header + '.' + payload, signature)) throw Error('Invalid signature');
  const claims: Claims = JSON.parse(Base64.decode(payload));
  const now = Date.now() / 1000;
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss) ||
      claims.aud !== audience || claims.nonce !== nonce ||
      !Number.isSafeInteger(claims.exp) || claims.exp <= now ||
      !Number.isSafeInteger(claims.iat) || claims.iat > now + 60 || claims.iat >= claims.exp ||
      typeof claims.sub !== 'string' || !claims.sub.trim()) throw Error('Invalid Google claims');
  const label = [claims.email, claims.name].find(value => typeof value === 'string' && value.trim());
  return { subject: claims.sub, label: label || 'Google account', audience, expires: claims.exp * 1000 };
}

export function restoreSession(raw: string | null, audience: string): Session | null {
  if (!raw) return null;
  try {
    const session = JSON.parse(raw);
    if (session?.audience === audience && typeof session.subject === 'string' && session.subject &&
        typeof session.label === 'string' && Number.isSafeInteger(session.expires) &&
        session.expires > Date.now()) return session;
  } catch { /* Discard unreadable session data. */ }
  return null;
}

export function verifyGoogle(token: string, audience: string, nonce: string, verify: Verify) {
  return verifyGoogleToken(token, audience, nonce, async (kid, message, signature) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let pem: unknown;
    try {
      const response = await fetch('https://www.googleapis.com/oauth2/v1/certs', { signal: controller.signal });
      if (!response.ok) throw Error('Google keys unavailable');
      pem = (await response.json())[kid];
    } finally {
      clearTimeout(timer);
    }
    return typeof pem === 'string' && verify(pem, message, signature);
  });
}
