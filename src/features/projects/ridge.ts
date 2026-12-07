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

export function paintRidge(canvas: HTMLCanvasElement, width: number, height: number) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(ratio, ratio);
  const scale = Math.max(0.66, Math.min(width / 680, 1.5));
  const colors = grainColors.map(([r, g, b]) => `rgb(${r} ${g} ${b})`);
  const halo = document.createElement('canvas');
  halo.width = halo.height = 64;
  const haloContext = halo.getContext('2d');
  if (haloContext) {
    const haloGradient = haloContext.createRadialGradient(32, 32, 1, 32, 32, 32);
    haloGradient.addColorStop(0, '#54e6b9');
    haloGradient.addColorStop(0.45, '#41cfa5aa');
    haloGradient.addColorStop(1, '#41cfa500');
    haloContext.fillStyle = haloGradient;
    haloContext.fillRect(0, 0, 64, 64);
  }
  for (const grain of grains) {
    const x = grain.x * width;
    const y = grain.y * height;
    const radius = grain.radius * scale;
    context.globalAlpha = grain.opacity;
    if (grain.blur > 0.15 && haloContext) {
      context.drawImage(halo, x - radius, y - radius, 2 * radius, 2 * radius);
    } else {
      context.fillStyle = colors[grain.hue];
      context.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
    }
  }
}
