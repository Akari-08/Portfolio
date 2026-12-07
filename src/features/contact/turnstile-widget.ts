interface Turnstile {
  render(element: HTMLElement, options: { sitekey: string; action: string; size: 'normal' | 'compact' }): string;
  reset(id: string): void;
  remove(id: string): void;
}

let pending: Promise<Turnstile> | undefined;

function loadTurnstile() {
  const getWidget = () => (window as Window & { turnstile?: Turnstile }).turnstile;
  const widget = getWidget();
  if (widget) return Promise.resolve(widget);

  pending ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = window.setTimeout(() => {
      script.remove();
      reject(new Error('Verification script timed out'));
    }, 8000);
    script.async = true;
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.onerror = () => {
      clearTimeout(timeout);
      script.remove();
      reject(new Error('Verification script failed'));
    };
    script.onload = () => {
      clearTimeout(timeout);
      const api = getWidget();
      if (api) resolve(api);
      else reject(new Error('Verification script was unavailable'));
    };
    document.head.append(script);
  }).catch((error) => {
    pending = undefined;
    throw error;
  });
  return pending;
}

export async function addContactChallenge(container: HTMLElement, signal: AbortSignal) {
  const response = await fetch('/api/contact', {
    signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) return;
  const settings = await response.json() as { siteKey?: string | null };
  if (!settings.siteKey || signal.aborted) return;

  const widget = await loadTurnstile();
  if (signal.aborted) return;
  const size = (container.parentElement?.clientWidth || innerWidth) < 310 ? 'compact' : 'normal';
  const id = widget.render(container, { sitekey: settings.siteKey, action: 'contact', size });
  signal.addEventListener('abort', () => widget.remove(id), { once: true });
  return { reset: () => widget.reset(id) };
}
