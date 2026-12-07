import { grainColors, grains } from '../projects/ridge';

interface FieldBox { x: number; y: number; width: number; height: number }

const colors = grainColors.map(([r, g, b]) => `rgb(${r} ${g} ${b})`);
const split = 0.59;

export const ribbonHandoff = split;

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function makeHalo() {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 24;
  const brush = sprite.getContext('2d');
  if (!brush) return;
  const halo = brush.createRadialGradient(12, 12, 0, 12, 12, 12);
  halo.addColorStop(0, '#b5ffda');
  halo.addColorStop(0.34, '#69dbb99c');
  halo.addColorStop(1, '#69dbb900');
  brush.fillStyle = halo;
  brush.fillRect(0, 0, 24, 24);
  return sprite;
}

export function createRibbonFlight(canvas: HTMLCanvasElement, source: FieldBox) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.scale(ratio, ratio);

  const startScale = Math.max(0.66, Math.min(source.width / 680, 1.5));
  const span = Math.min(1, width / 890);
  const halo = makeHalo();
  const points = grains.map((grain, index) => {
    const random = ((Math.imul(index + 17, 2654435761) >>> 12) % 1024) / 1024;
    const across = grain.x - 0.5;
    const band = (grain.y - 0.69) * (0.28 + 0.22 * span);
    const bend = Math.sin(grain.x * 7.35 - 0.85);
    const phase = grain.x * 8.9 + grain.y * 5.5 + random * 2.1;
    const centreX = width * (0.5 + across * 1.12 + 0.032 * Math.sin(phase));
    const centreY = height * (0.48 + bend * 0.147 + band + 0.038 * Math.sin(phase));
    return {
      grain, random, phase, centreX, centreY, across,
      startX: source.x + source.width * grain.x,
      startY: source.y + source.height * grain.y,
      startsVisible: grain.x >= 0 && grain.x <= 1 && grain.y >= 0 && grain.y <= 1,
    };
  });

  return (progress: number, destination?: FieldBox) => {
    context.clearRect(0, 0, width, height);
    const settling = progress > split && destination !== undefined;
    const portion = settling ? (progress - split) / (1 - split) : Math.min(progress / split, 1);
    const landing = destination ?? source;
    const endScale = Math.max(0.66, Math.min(landing.width / 680, 1.5));
    let lastHue = -1;

    for (const point of points) {
      const { grain, random, phase, centreX, centreY, across } = point;
      const lag = settling ? (1 - random) * 0.17 : (random * 0.15 + (across + 0.51) * 0.18);
      const t = ease((portion - lag) / (1 - lag));
      const curl = Math.sin(Math.PI * t);
      const angle = phase + (settling ? 1.35 + t * 2.65 : t * 3.8);
      const amount = (18 + random * 79) * span * curl;
      const ribbonX = centreX + Math.cos(angle) * amount;
      const ribbonY = centreY + Math.sin(angle) * amount * (0.61 + grain.blur * 0.42);
      const x = settling ? ribbonX + (landing.x + landing.width * grain.x - centreX) * t
        : point.startX + (ribbonX - point.startX) * t;
      const y = settling ? ribbonY + (landing.y + landing.height * grain.y - centreY) * t
        : point.startY + (ribbonY - point.startY) * t;
      const shimmer = (0.8 + 0.48 * random) * (0.8 + 0.2 * Math.cos(angle * 2));
      const radius = grain.radius * (settling ? 1.25 + (endScale - 1.25) * t : startScale + (1.25 - startScale) * t);
      const edge = point.startsVisible ? 1 : settling ? 1 - t : t;
      const brightness = Math.min(1, grain.opacity * edge * (1 + curl * 0.72) * shimmer);
      if (brightness < 0.025 || x < -8 || x > width + 8 || y < -8 || y > height + 8) continue;

      context.globalAlpha = brightness;
      if (grain.blur > 0.16 && halo) {
        context.drawImage(halo, x - radius, y - radius, radius * 2, radius * 2);
        continue;
      }
      if (lastHue !== grain.hue) {
        context.fillStyle = colors[grain.hue];
        lastHue = grain.hue;
      }
      context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    context.globalAlpha = 1;
  };
}
