import { localPointer, observePointer } from './pointer';

const selector = '[data-motion-card], [data-pointer-surface]';
let view: AbortController | undefined;

function connect() {
  view?.abort();
  const surfaces = Array.from(document.querySelectorAll<HTMLElement>(selector));
  if (!surfaces.length) return;
  view = new AbortController();
  const glowing = new Set<HTMLElement>();

  observePointer((pointer) => {
    const samples = surfaces.map((element) => {
      const bounds = element.getBoundingClientRect();
      const dragging = element.parentElement?.hasAttribute('data-dragging');
      return { element, bounds, input: dragging ? undefined : localPointer(pointer, bounds, 74) };
    });
    for (const { element, bounds, input } of samples) {
      const style = element.style;
      if (!input) {
        if (glowing.delete(element)) {
          style.setProperty('--pointer-light', '0');
          style.setProperty('--pointer-dx', '0');
          style.setProperty('--pointer-dy', '0');
        }
        continue;
      }

      const x = input.x / bounds.width;
      const y = input.y / bounds.height;
      const lateral = Math.max(-1, Math.min(1, x * 2 - 1)) * input.strength;
      const vertical = Math.max(-1, Math.min(1, y * 2 - 1)) * input.strength;
      style.setProperty('--pointer-x', `${(x * 100).toFixed(2)}%`);
      style.setProperty('--pointer-y', `${(y * 100).toFixed(2)}%`);
      style.setProperty('--pointer-light', input.strength.toFixed(3));
      style.setProperty('--pointer-dx', lateral.toFixed(3));
      style.setProperty('--pointer-dy', vertical.toFixed(3));
      glowing.add(element);
    }
  }, view.signal);
}

document.addEventListener('astro:before-swap', () => view?.abort());
document.addEventListener('astro:page-load', connect);
