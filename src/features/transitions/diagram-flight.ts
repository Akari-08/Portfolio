import type { ProjectSlug } from '../../content/portfolio';
import { currentPointer, pressure } from '../motion/pointer';
import { diagrams } from '../projects/diagram-shapes';
import { diagramScale, projectDot } from '../projects/diagram-paint';

export const diagramHandoff = 0.59;

function smooth(value: number) {
  const amount = Math.max(0, Math.min(1, value));
  return amount * amount * (3 - 2 * amount);
}

export function createDiagramFlight(slug: ProjectSlug, source: DOMRect) {
  const canvas = document.createElement('canvas');
  const width = innerWidth;
  const height = innerHeight;
  const ratio = Math.min(devicePixelRatio || 1, 1.5);
  canvas.className = 'flight-grains';
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(ratio, ratio);
  const { accent, dots } = diagrams[slug];
  const initial = diagramScale(source.width, source.height);
  const zoom = Math.min(width * 0.30, height * 0.51);
  const sourceX = source.x + source.width / 2;
  const sourceY = source.y + source.height / 2;
  const startsRight = sourceX >= width / 2;
  const turn = startsRight ? -1 : 1;

  function draw(progress: number, destination = source) {
    if (!context) return;
    context.clearRect(0, 0, width, height);
    const seconds = performance.now() / 1000;
    const wave = Math.sin(progress * Math.PI);
    const pointer = currentPointer();
    const reach = Math.min(145, width * 0.26) ** 2;

    const stage = (phase: number, lag: number) => {
      const lift = smooth((phase - lag) / (0.59 - lag));
      const land = smooth((phase - diagramHandoff) / (1 - diagramHandoff));
      const bend = Math.sin(phase * Math.PI);
      const passX = width * (0.50 + turn * 0.15 * Math.sin(phase * 4.5));
      const passY = height * (0.48 - 0.15 * Math.sin(phase * 4.2));
      const x = sourceX + (passX - sourceX) * lift;
      const y = sourceY + (passY - sourceY) * lift;
      const size = initial + (zoom - initial) * lift;
      const angle = turn * bend * (0.22 - phase * 0.62);
      return {
        x: x + (destination.x + destination.width * 0.5 - x) * land,
        y: y + (destination.y + destination.height * 0.5 - y) * land,
        size: size + (diagramScale(destination.width, destination.height) - size) * land,
        cos: Math.cos(angle), sin: Math.sin(angle),
      };
    };
    const groups = Array.from({ length: 8 }, (_, index) => {
      const lag = index * 0.013;
      return {
        position: stage(progress, lag),
        wake: stage(Math.max(0, progress - 0.11 - lag * 0.22), lag),
      };
    });
    context.fillStyle = accent;

    for (const [index, dot] of dots.entries()) {
      const { position, wake } = groups[index % groups.length];
      const pose = projectDot(slug, dot, seconds + wave * 0.14);
      const px = pose.x * position.cos - pose.y * position.sin;
      const py = pose.x * position.sin + pose.y * position.cos;
      const radius = pose.size * Math.max(0.82, Math.min(position.size / 43, 2.5));

      if (index % 4 === 0 && wave > 0.08) {
        context.globalAlpha = pose.light * wave * 0.24;
        const trailX = wake.x + (pose.x * wake.cos - pose.y * wake.sin) * wake.size;
        const trailY = wake.y + (pose.x * wake.sin + pose.y * wake.cos) * wake.size;
        context.fillRect(trailX - radius, trailY - radius, radius * 1.55, radius * 1.55);
      }
      let x = position.x + px * position.size;
      let y = position.y + py * position.size;
      let push = 0;
      if (pointer) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        push = pressure(dx, dy, reach, pointer.strength) * wave;
        x += (dx * 0.35 - dy * 0.11) * push;
        y += (dy * 0.35 + dx * 0.11) * push;
      }
      context.globalAlpha = Math.min(1, pose.light * (1.16 + push * 0.67));
      context.fillRect(x - radius / 2, y - radius / 2, radius, radius);
    }
    context.globalAlpha = 1;
  }

  return { accent, canvas, draw };
}
