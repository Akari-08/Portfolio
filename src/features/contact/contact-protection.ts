export interface ContactProtectionEnv {
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
}

const windowMs = 10 * 60 * 1000;
const maxAttempts = 5;
const recent = new Map<string, { attempts: number; expires: number }>();

export function retryAfter(request: Request) {
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return 0;

  const now = Date.now();
  const record = recent.get(ip);
  if (!record || record.expires <= now) {
    for (const [key, value] of recent) {
      if (value.expires > now) break;
      recent.delete(key);
    }
    if (recent.size >= 2048) {
      const oldest = recent.keys().next().value;
      if (oldest) recent.delete(oldest);
    }
    recent.set(ip, { attempts: 1, expires: now + windowMs });
    return 0;
  }
  if (record.attempts >= maxAttempts) return Math.max(1, Math.ceil((record.expires - now) / 1000));
  record.attempts += 1;
  return 0;
}

export async function verifyTurnstile(request: Request, secret: string, token: string) {
  if (!token || token.length > 2048) return false;
  const body = new URLSearchParams({ secret, response: token });
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) body.set('remoteip', ip);
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', body, signal: AbortSignal.timeout(5500),
  });
  if (!response.ok) return false;
  const result = await response.json() as { success?: boolean; hostname?: string; action?: string };
  return result.success === true && result.action === 'contact' && result.hostname === new URL(request.url).hostname;
}

export function plainText(value: string) {
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069]/g, '')
    .replace(/\b(https?|ftp|file|javascript|data|mailto):/gi, '$1[:]')
    .replace(/\b(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+(?:[a-z]{2,63}|\d{1,3})\b/gi,
      (host) => host.replaceAll('.', '[.]'));
}
