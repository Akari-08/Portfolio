import { flowPoint, liquidField } from '../motion/liquid';
import type { PointerField } from '../motion/pointer';
import { diagrams, type DiagramDot, type DiagramSubject } from './diagram-shapes';

export interface DiagramView {
  yaw: number;
  pitch: number;
  pointer?: PointerField;
}

export function diagramScale(width: number, height: number) {
  return Math.min(width * 0.43, height * 0.54);
}

export function projectDot(project: DiagramSubject, dot: DiagramDot, time: number, view?: DiagramView) {
  let { x, y, z } = dot;
  let light = dot.light;
  const part = dot.group;
  let yaw = Math.sin(time * 0.8) * 0.21;
  let tilt = 0.24;

  switch (project) {
    case 'award-medal': {
      const bank = 0.21 + Math.sin(time * 0.8) * 0.055;
      const oldX = x;
      x = oldX * Math.cos(bank) - y * Math.sin(bank);
      y = oldX * Math.sin(bank) + y * Math.cos(bank);
      if (part) light *= 0.92 + 0.15 * Math.sin(x * 4 - y * 3 - time * 2.2);
      break;
    }
    case 'mantaview': {
      const beat = time * 3.4 - Math.abs(x) * 2.5 - y * 2;
      if (part === 1) {
        z += Math.abs(x) ** 1.55 * 0.41 * Math.sin(beat);
        x *= 1 - 0.10 * Math.abs(x) * Math.sin(beat) ** 2;
      }
      if (part === 2) x += Math.max(0, y - 0.29) * 0.21 * Math.sin(beat);
      x += Math.sin(time * 1.26) * 0.10;
      y -= 0.07 + Math.sin(time * 1.7) * 0.06;
      tilt = 0.44;
      yaw *= 1.5;
      break;
    }
    case 'athena': {
      if (part) {
        const cx = part <= 2 ? -0.68 : 0.68;
        const cy = part % 2 ? -0.33 : 0.33;
        const phase = time * 16 * (part % 2 ? 1 : -1) + part;
        const dx = x - cx;
        x = cx + dx * Math.cos(phase);
        y = cy + dx * Math.sin(phase) * 0.68;
      }
      y += Math.sin(time * 2.1) * 0.055;
      tilt = 0.46;
      break;
    }
    case 'insulink': {
      const sweep = ((time * 0.85) % 1.7) - 0.85;
      if (part === 1) light *= 0.58 + 0.53 * Math.exp(-((x - sweep) ** 2) * 27);
      if (part === 2) light *= 0.69 + Math.sin(time * 4) * 0.27;
      break;
    }
    case 'little-deadline':
      if (part === 1) x += Math.sin(time * 3) * Math.max(0, -y - 0.29) * 0.24;
      if (part === 2) y = -0.01 + (y + 0.01) * (1 - 0.86 * Math.pow(Math.max(0, Math.cos(time * 1.4)), 28));
      y += Math.sin(time * 2.4) * 0.04;
      break;
    case 'computer-vision-music-player':
      if (part) y *= 0.2 + 0.8 * Math.sin(time * (2.6 + part * 0.47) + part * 2.2) ** 2;
      break;
    case 'ripple-allowance-tracker':
      if (part) {
        const ripple = (time * 0.57) % 1;
        x *= 0.58 + ripple * 0.46;
        y = 0.28 + (y - 0.28) * (0.64 + ripple * 0.62);
        light *= (1 - ripple) * 1.6;
      }
      tilt = 0.42;
      break;
    case 'thinkseelearn':
      light *= 0.61 + 0.52 * Math.exp(-((x - ((time * 0.83) % 2.2) + 1.1) ** 2) * (part === 1 ? 8 : 13));
      break;
    case 'homelab':
      if (part) light *= 0.52 + 0.48 * Math.sin(time * 3.1 + part * 1.4) ** 2;
      tilt = 0.16;
      break;
    case 'aerial-robotics-esc-mount':
      yaw = Math.sin(time * 0.86) * 0.62 + 0.21;
      tilt = 0.63;
      break;
  }

  yaw += view?.yaw ?? 0;
  tilt += view?.pitch ?? 0;
  const cosine = Math.cos(yaw);
  const sine = Math.sin(yaw);
  const depth = z * cosine - x * sine;
  return {
    x: x * cosine + z * sine,
    y: y * (1 - tilt * 0.28) - depth * tilt,
    light: Math.min(1, light * (0.84 + Math.max(0, depth) * 0.35)),
    size: dot.size * (0.9 + 0.19 * Math.max(0, depth)),
  };
}

export function paintDiagram(context: CanvasRenderingContext2D, project: DiagramSubject, width: number, height: number, time: number, view?: DiagramView) {
  context.clearRect(0, 0, width, height);
  const scale = diagramScale(width, height);
  const { accent, dots } = diagrams[project];
  const pointer = view?.pointer;
  const liquid = pointer && liquidField(pointer, Math.max(40, Math.min(104, height * 0.67)), time, 0.88);
  const moved = { x: 0, y: 0, glow: 0 };
  context.fillStyle = accent;
  for (const dot of dots) {
    const pose = projectDot(project, dot, time, view);
    let x = width / 2 + pose.x * scale;
    let y = height / 2 + pose.y * scale;
    if (liquid) {
      flowPoint(liquid, x, y, 0.5 + dot.z, moved);
      x = moved.x;
      y = moved.y;
    }
    const side = pose.size * Math.max(0.82, Math.min(scale / 43, 2.2)) * (1 + moved.glow * 0.32);
    context.globalAlpha = Math.min(1, pose.light * (1.16 + moved.glow * 0.68));
    context.fillRect(x - side / 2, y - side / 2, side, side);
  }
  context.globalAlpha = 1;
}
