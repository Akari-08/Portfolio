export interface PointerField {
  x: number;
  y: number;
  trailX: number;
  trailY: number;
  heading: number;
  strength: number;
}

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(any-pointer: fine) and (any-hover: hover)');
const listeners = new Set<(pointer: PointerField | undefined) => void>();
const field: PointerField = { x: 0, y: 0, trailX: 0, trailY: 0, heading: -0.28, strength: 0 };
let target: { x: number; y: number } | undefined;
let scheduled = 0;
let lastFrame = 0;

function schedule() {
  if (!scheduled) scheduled = requestAnimationFrame(update);
}

function update(now: number) {
  scheduled = 0;
  const dt = Math.min(60, lastFrame ? now - lastFrame : 16);
  lastFrame = now;
  const follow = 1 - Math.exp(-dt / 35);
  const trail = 1 - Math.exp(-dt / 105);
  if (target) {
    field.x += (target.x - field.x) * follow;
    field.y += (target.y - field.y) * follow;
  }
  field.trailX += (field.x - field.trailX) * trail;
  field.trailY += (field.y - field.trailY) * trail;
  const dx = field.x - field.trailX;
  const dy = field.y - field.trailY;
  if (dx * dx + dy * dy > 0.85) {
    const turn = Math.atan2(dy, dx) - field.heading;
    field.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt / 49));
  }
  field.strength += ((target ? 1 : 0) - field.strength) * follow;

  if (field.strength < 0.012) field.strength = 0;
  if (target && field.strength > 0.988) field.strength = 1;
  const active = currentPointer();
  for (const listener of listeners) listener(active);

  if ((target && (Math.hypot(target.x - field.x, target.y - field.y) > 0.25 || field.strength < 1)) ||
      (field.strength > 0 && Math.hypot(field.x - field.trailX, field.y - field.trailY) > 0.3) ||
      (!target && field.strength > 0)) {
    schedule();
  } else {
    lastFrame = 0;
  }
}

function release() {
  if (!target && field.strength === 0) return;
  target = undefined;
  schedule();
}

function changePreference() {
  if (finePointer.matches && !reducedMotion.matches) return;
  target = undefined;
  field.strength = 0;
  for (const listener of listeners) listener(undefined);
}

document.addEventListener('pointermove', (event) => {
  if ((event.pointerType !== 'mouse' && event.pointerType !== 'pen') || !finePointer.matches || reducedMotion.matches) return;
  if (!target && !field.strength) {
    field.x = field.trailX = event.clientX;
    field.y = field.trailY = event.clientY;
  }
  target = { x: event.clientX, y: event.clientY };
  schedule();
}, { passive: true });
document.addEventListener('pointerout', (event) => {
  if (!event.relatedTarget && event.pointerType !== 'touch') release();
});
document.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'touch') release();
}, { passive: true });
window.addEventListener('blur', release);
window.addEventListener('scroll', () => { if (field.strength) schedule(); }, { passive: true, capture: true });
window.addEventListener('resize', () => { if (field.strength) schedule(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
reducedMotion.addEventListener('change', changePreference);
finePointer.addEventListener('change', changePreference);

export function currentPointer() {
  return field.strength > 0 && finePointer.matches && !reducedMotion.matches ? field : undefined;
}

export function observePointer(listener: (pointer: PointerField | undefined) => void, signal: AbortSignal) {
  if (signal.aborted) return;
  listeners.add(listener);
  signal.addEventListener('abort', () => listeners.delete(listener), { once: true });
  listener(currentPointer());
}

export function watchMedia(query: MediaQueryList, listener: () => void, signal: AbortSignal) {
  if (signal.aborted) return;
  query.addEventListener('change', listener);
  signal.addEventListener('abort', () => query.removeEventListener('change', listener), { once: true });
}

export function localPointer(pointer: PointerField | undefined, bounds: DOMRectReadOnly, reach: number): PointerField | undefined {
  if (!pointer || !bounds.width || !bounds.height) return;
  const x = pointer.x - bounds.left;
  const y = pointer.y - bounds.top;
  const outside = Math.hypot(Math.max(0, -x, x - bounds.width), Math.max(0, -y, y - bounds.height));
  if (outside >= reach) return;

  return {
    x, y,
    trailX: pointer.trailX - bounds.left,
    trailY: pointer.trailY - bounds.top,
    heading: pointer.heading,
    strength: (1 - outside / reach) ** 2 * pointer.strength,
  };
}

export function pressure(dx: number, dy: number, radiusSquared: number, strength: number) {
  const weight = Math.max(0, 1 - (dx * dx + dy * dy) / radiusSquared);
  return weight * weight * strength;
}
