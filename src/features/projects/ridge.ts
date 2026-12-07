import { pressure, type PointerField } from '../motion/pointer';

export interface Grain {
  x: number;
  y: number;
  radius: number;
  hue: number;
  opacity: number;
  blur: number;
}

export const grainColors = [
  [37, 162, 151], [51, 192, 146], [57, 219, 181], [109, 255, 211], [197, 255, 223],
] as const;

function ridgeHeight(x: number) {
  const rise = Math.max(0, x - 0.62);
  const bank = 0.071 * Math.exp(-(((x - 0.145) / 0.11) ** 2));
  const shelf = 0.105 * Math.exp(-(((x - 0.794) / 0.092) ** 2));
  return 0.755 - bank - shelf - 1.52 * rise ** 1.52;
}

function makeGrains() {
  let seed = 216747;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const grains: Grain[] = [];
  for (let row = 0; row < 83; row += 1) {
    const depth = (row / 82) ** 1.7;
    const width = 1.05 + depth * 0.31;
    const focus = Math.min(1, Math.max(0, (depth - 0.48) / 0.48));
    for (let column = 0; column < 198; column += 1) {
      if (random() < 0.25 + 0.34 * focus) continue;
      const x = 0.5 + (column / 197 - 0.5) * width + (random() - 0.5) * 0.008;
      if (x < -0.025 || x > 1.025) continue;
      const ripple = 0.026 * Math.sin(x * 19 + depth * 16) + 0.013 * Math.cos(x * 41 - depth * 12);
      const y = ridgeHeight(x) + 0.365 * depth + ripple * (0.54 + depth) + (random() - 0.5) * 0.018;
      const shine = random() ** 1.5;
      const highlight = Math.exp(-((depth - 0.125) ** 2) / 0.024);
      grains.push({
        x, y,
        radius: 0.32 + 0.64 * shine + 1.05 * depth + 4.85 * focus * (0.26 + 0.74 * random()),
        hue: Math.min(4, Math.floor(shine * 4.45 + 0.42 * highlight)),
        opacity: (0.19 + 0.64 * shine) * (0.48 + 0.52 * highlight) * (1 - 0.74 * focus),
        blur: focus,
      });
    }
  }

  for (let index = 0; index < 195; index += 1) {
    const x = random();
    const y = ridgeHeight(x) - random() ** 1.75 * (0.28 + 0.14 * x);
    const light = random();
    grains.push({
      x, y, radius: 0.45 + light ** 2 * 1.05,
      hue: Math.floor(random() * 5), opacity: 0.1 + 0.54 * light ** 2,
      blur: light > 0.95 ? 0.6 : 0,
    });
  }
  return grains;
}

export const grains = makeGrains();

export function ridgeRadius(width: number, height: number) {
  return Math.max(78, Math.min(166, Math.min(width, height) * 0.37));
}

export function createRidgePainter(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (!context) return;

  let width = 0;
  let height = 0;
  let scale = 1;
  let radiusSquared = 1;
  const colors = grainColors.map(([r, g, b]) => `rgb(${r} ${g} ${b})`);
  const halo = document.createElement('canvas');
  halo.width = halo.height = 48;
  const brush = halo.getContext('2d');
  if (brush) {
    const gradient = brush.createRadialGradient(24, 24, 1, 24, 24, 24);
    gradient.addColorStop(0, '#54e6b9');
    gradient.addColorStop(0.45, '#41cfa5aa');
    gradient.addColorStop(1, '#41cfa500');
    brush.fillStyle = gradient;
    brush.fillRect(0, 0, 48, 48);
  }

  function resize(nextWidth: number, nextHeight: number) {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.7);
    width = nextWidth;
    height = nextHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context?.setTransform(ratio, 0, 0, ratio, 0, 0);
    scale = Math.max(0.66, Math.min(width / 680, 1.5));
    radiusSquared = ridgeRadius(width, height) ** 2;
  }

  function draw(pointer?: PointerField) {
    if (!context || !width || !height) return;
    context.clearRect(0, 0, width, height);
    const sweepX = pointer ? Math.max(-52, Math.min(52, pointer.x - pointer.trailX)) : 0;
    const sweepY = pointer ? Math.max(-52, Math.min(52, pointer.y - pointer.trailY)) : 0;
    const tiltX = pointer ? (0.5 - Math.max(0, Math.min(1, pointer.x / width))) * 13 * pointer.strength : 0;
    const tiltY = pointer ? (0.5 - Math.max(0, Math.min(1, pointer.y / height))) * 9 * pointer.strength : 0;
    let lastHue = -1;

    for (const grain of grains) {
      let x = grain.x * width + tiltX * (0.55 + grain.blur);
      let y = grain.y * height + tiltY * (0.55 + grain.blur);
      let push = 0;
      if (pointer) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        push = pressure(dx, dy, radiusSquared, pointer.strength);
        const wake = pressure(x - pointer.trailX, y - pointer.trailY, radiusSquared * 1.45, pointer.strength);
        x += (dx * 0.40 - dy * 0.17 + sweepX * 0.42) * push + sweepX * wake * 0.14;
        y += (dy * 0.31 + dx * 0.16 + sweepY * 0.42 - 14) * push + sweepY * wake * 0.14;
      }
      const radius = grain.radius * scale * (1 + push * 0.33);
      context.globalAlpha = Math.min(1, grain.opacity * (1 + push * 1.08));
      if (grain.blur > 0.15 && brush) {
        context.drawImage(halo, x - radius, y - radius, 2 * radius, 2 * radius);
      } else {
        if (lastHue !== grain.hue) {
          context.fillStyle = colors[grain.hue];
          lastHue = grain.hue;
        }
        context.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
      }
    }
    context.globalAlpha = 1;
  }

  return { resize, draw };
}
