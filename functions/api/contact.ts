import { profile } from '../../src/content/portfolio';
import { plainText, retryAfter, verifyTurnstile, type ContactProtectionEnv } from '../../src/features/contact/contact-protection';

interface ContactContext {
  request: Request;
  env: ContactProtectionEnv & {
    RESEND_API_KEY?: string;
    CONTACT_FROM_EMAIL?: string;
  };
}

const maxBytes = 40000;
const failed = 'Your message could not be sent. Try again or use the email link.';

function reply(request: Request, status: number, message: string, retry = 0) {
  const headers: Record<string, string> = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
  if (retry) headers['Retry-After'] = String(retry);
  if (request.headers.get('Accept')?.includes('application/json')) {
    return Response.json({ message }, { status, headers });
  }

  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Contact · Ahmad Abrar</title><main><p>${message}</p><p><a href="/contact/">Back to Contact</a></p></main></html>`,
    { status, headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' } },
  );
}

export function onRequestGet({ env }: ContactContext) {
  return Response.json(
    { siteKey: env.TURNSTILE_SECRET_KEY && env.TURNSTILE_SITE_KEY ? env.TURNSTILE_SITE_KEY : null },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

async function readForm(request: Request) {
  if (Number(request.headers.get('Content-Length')) > maxBytes) return;
  const reader = request.body?.getReader();
  if (!reader) return;

  const decoder = new TextDecoder();
  let bytesRead = 0;
  let text = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return new URLSearchParams(text + decoder.decode());
      bytesRead += value.byteLength;
      if (bytesRead > maxBytes) {
        await reader.cancel();
        return;
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export async function onRequestPost({ request, env }: ContactContext) {
  const origin = request.headers.get('Origin');
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site' || (origin && origin !== new URL(request.url).origin)) {
    return reply(request, 403, 'Open the contact page and try again.');
  }
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/x-www-form-urlencoded') {
    return reply(request, 415, 'Submit your message through the contact form.');
  }

  const form = await readForm(request).catch(() => undefined);
  if (!form) return reply(request, 413, 'Your message is too long. Please shorten it and try again.');
  if (form.get('website')) return reply(request, 400, 'This submission could not be accepted.');

  const name = plainText(form.get('name') ?? '').trim();
  const email = form.get('email')?.trim() ?? '';
  const inputMessage = form.get('message')?.trim() ?? '';
  const message = plainText(inputMessage).trim();
  if (!name || (form.get('name')?.trim().length ?? 0) > 100 || !message || inputMessage.length > 3000 ||
      email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
    return reply(request, 400, 'Enter your name, a valid email address, and a message of up to 3,000 characters.');
  }

  if (!env.RESEND_API_KEY || !env.CONTACT_FROM_EMAIL) {
    return reply(request, 503, 'The contact form is unavailable. Please use the email link.');
  }

  const wait = retryAfter(request);
  if (wait) return reply(request, 429, 'Too many attempts. Please wait a few minutes or use the email link.', wait);

  if (env.TURNSTILE_SECRET_KEY || env.TURNSTILE_SITE_KEY) {
    if (!env.TURNSTILE_SECRET_KEY || !env.TURNSTILE_SITE_KEY) {
      return reply(request, 503, 'The contact form is unavailable. Please use the email link.');
    }
    try {
      const token = form.get('cf-turnstile-response') ?? '';
      if (!await verifyTurnstile(request, env.TURNSTILE_SECRET_KEY, token)) {
        return reply(request, 403, 'Complete the verification and send your message again.');
      }
    } catch {
      return reply(request, 503, 'The verification service is temporarily unavailable. Please use the email link.');
    }
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.CONTACT_FROM_EMAIL,
        to: [profile.email],
        reply_to: email,
        subject: 'New portfolio message',
        text: `Name: ${name}\nEmail: ${plainText(email)}\n\n${message}`,
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) return reply(request, 502, failed);
    return reply(request, 200, 'Thanks, your message was sent.');
  } catch {
    return reply(request, 502, failed);
  }
}
