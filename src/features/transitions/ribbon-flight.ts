import { grainColors, grains } from '../projects/ridge';
import { createParticleSurface } from './particle-surface';

interface FieldBox { x: number; y: number; width: number; height: number }

export const ribbonHandoff = 0.54;

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function fieldScale(width: number) {
  return Math.max(0.66, Math.min(width / 680, 1.5));
}

let prepared: { width: number; height: number; surface: ReturnType<typeof createParticleSurface> } | undefined;

export function releasePreparedRibbon() {
  prepared?.surface?.dispose();
  prepared = undefined;
}

export function prepareRibbon() {
  if (prepared?.width === innerWidth && prepared.height === innerHeight) return;
  releasePreparedRibbon();
  prepared = { width: innerWidth, height: innerHeight, surface: createParticleSurface(innerWidth, innerHeight) };
}

export function createRibbonFlight(source: FieldBox) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  if (prepared && (prepared.width !== width || prepared.height !== height)) releasePreparedRibbon();
  const surface = prepared?.surface ?? createParticleSurface(width, height);
  prepared = undefined;
  if (!surface) return;
  const { canvas, draw: paint, dispose } = surface;

  const startScale = fieldScale(source.width);
  const span = Math.min(1, width / 890);
  const dots = new Float32Array(grains.length * 8);
  const points = grains.map((grain, index) => {
    const random = ((Math.imul(index + 17, 2654435761) >>> 12) % 1024) / 1024;
    const across = grain.x - 0.5;
    const offset = index * 8;
    const [red, green, blue] = grainColors[grain.hue];
    dots[offset + 4] = red / 255;
    dots[offset + 5] = green / 255;
    dots[offset + 6] = blue / 255;
    return {
      grain, random, offset, across,
      phase: grain.x * 8.9 + grain.y * 5.5 + random * 2.1,
      startX: source.x + source.width * grain.x,
      startY: source.y + source.height * grain.y,
      inside: grain.x >= 0 && grain.x <= 1 && grain.y >= 0 && grain.y <= 1,
    };
  });

  function draw(progress: number, destination: FieldBox = source) {
    const endScale = fieldScale(destination.width);
    const pulse = Math.sin(Math.PI * progress);
    for (const point of points) {
      const { grain, random, phase, across, offset } = point;
      const delay = random * 0.11 + (across + 0.51) * 0.082;
      const depart = ease((progress - delay) / (0.58 - delay));
      const arrival = ribbonHandoff + (1 - random) * 0.11;
      const settle = ease((progress - arrival) / (1 - arrival));

      const flow = phase + progress * 4.8;
      const band = (grain.y - 0.70) * (0.18 + 0.25 * span);
      const ribbonX = width * (0.5 + across * 1.15 + 0.034 * Math.sin(flow)) +
        pulse * (12 + 43 * random) * span * Math.cos(flow);
      const ribbonY = height * (0.45 + 0.165 * Math.sin(grain.x * 6.9 - 4.2 * progress) + band +
        0.035 * Math.sin(flow + grain.y * 4)) +
        pulse * (12 + 38 * random) * span * Math.sin(flow);
      const passingX = point.startX + (ribbonX - point.startX) * depart;
      const passingY = point.startY + (ribbonY - point.startY) * depart;
      dots[offset] = passingX + (destination.x + destination.width * grain.x - passingX) * settle;
      dots[offset + 1] = passingY + (destination.y + destination.height * grain.y - passingY) * settle;
      dots[offset + 2] = 2 * grain.radius * (startScale + (endScale - startScale) * settle + pulse * 0.2);
      dots[offset + 3] = grain.blur;
      const edge = point.inside ? 1 : depart * (1 - settle);
      dots[offset + 7] = Math.min(1, grain.opacity * edge * (1 + pulse * (0.25 + random * 0.65)));
    }
    paint(dots);
  }

  return { canvas, draw, dispose };
}
