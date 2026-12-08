import { grainColors, grains } from '../projects/ridge';
import { ParticleFlow } from '../motion/particle-flow';
import { currentPointer } from '../motion/pointer';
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
  const motes = grains.filter((_, index) => index % 14 === 0);
  const flightGrains = [...grains, ...motes];
  const physics = new ParticleFlow(flightGrains.length);
  physics.resize(width, height, Math.min(200, width * 0.24));
  const dots = new Float32Array(flightGrains.length * 8);
  const ice = [0.41, 0.79, 0.99];
  const violet = [0.68, 0.64, 0.96];
  const pearl = [0.98, 0.89, 0.72];
  const points = flightGrains.map((grain, index) => {
    const random = ((Math.imul(index + 17, 2654435761) >>> 12) % 1024) / 1024;
    const across = grain.x - 0.5;
    const offset = index * 8;
    const [red, green, blue] = grainColors[grain.hue];
    const dust = index >= grains.length;
    const layer = random < 0.24 ? -1 : random > 0.76 ? 1 : 0;
    return {
      index, grain, random, offset, across, dust, layer,
      red: red / 255, green: green / 255, blue: blue / 255,
      tint: dust && random > 0.89 ? pearl : layer > 0 ? violet : ice,
      phase: grain.x * 8.9 + grain.y * 5.5 + random * 2.1,
      startX: source.x + source.width * grain.x,
      startY: source.y + source.height * grain.y,
      inside: grain.x >= 0 && grain.x <= 1 && grain.y >= 0 && grain.y <= 1,
    };
  });

  function draw(progress: number, destination: FieldBox = source) {
    const endScale = fieldScale(destination.width);
    const pulse = Math.sin(Math.PI * progress);
    physics.advance(performance.now(), currentPointer(), pulse);
    const moved = { x: 0, y: 0, glow: 0, opacity: 1 };
    for (const point of points) {
      const { index, grain, random, phase, across, offset, dust, layer, tint } = point;
      const delay = random * 0.11 + (across + 0.51) * 0.082;
      const depart = ease((progress - delay) / (0.58 - delay));
      const arrival = ribbonHandoff + (1 - random) * 0.11;
      const settle = ease((progress - arrival) / (1 - arrival));

      const flow = phase + progress * 4.8;
      const band = (grain.y - 0.70) * (0.18 + 0.25 * span);
      const spread = dust ? 3.1 : 1;
      const ribbonX = width * (0.5 + across * 1.15 + 0.034 * Math.sin(flow) + 0.029 * layer * pulse) +
        pulse * (12 + 43 * random) * span * Math.cos(flow) * spread;
      const ribbonY = height * (0.45 + 0.165 * Math.sin(grain.x * 6.9 - 4.2 * progress + layer * 0.23) + band +
        layer * pulse * (0.035 + 0.022 * Math.cos(flow)) +
        0.035 * Math.sin(flow + grain.y * 4)) +
        pulse * (12 + 38 * random) * span * Math.sin(flow) * spread;
      const passingX = point.startX + (ribbonX - point.startX) * depart;
      const passingY = point.startY + (ribbonY - point.startY) * depart;
      const x = passingX + (destination.x + destination.width * grain.x - passingX) * settle;
      const y = passingY + (destination.y + destination.height * grain.y - passingY) * settle;
      physics.move(index, x, y, grain.blur, moved, pulse);
      dots[offset] = moved.x;
      dots[offset + 1] = moved.y;
      const tone = pulse * (dust ? 0.80 : layer ? 0.41 : 0.12);
      dots[offset + 2] = dust ? 0.8 + random * 2.4 : 2 * grain.radius * (startScale + (endScale - startScale) * settle + pulse * 0.2);
      dots[offset + 3] = dust ? 0.62 + 0.24 * random : grain.blur;
      dots[offset + 4] = point.red + (tint[0] - point.red) * tone;
      dots[offset + 5] = point.green + (tint[1] - point.green) * tone;
      dots[offset + 6] = point.blue + (tint[2] - point.blue) * tone;
      const edge = dust ? depart * (1 - settle) * pulse : point.inside ? 1 : depart * (1 - settle);
      const brilliance = dust ? 0.26 + 0.62 * random : grain.opacity;
      dots[offset + 7] = Math.min(1, brilliance * edge * (1 + pulse * (0.25 + random * 0.65) + moved.glow * 0.48)) * moved.opacity;
    }
    paint(dots);
  }

  return { canvas, draw, dispose };
}
