import type { ProjectSlug } from '../../content/portfolio';

export type DiagramSubject = ProjectSlug | 'award-medal';

type XYZ = readonly [number, number, number?];
export interface DiagramDot {
  x: number;
  y: number;
  z: number;
  group: number;
  light: number;
  size: number;
}

interface DiagramShape {
  accent: string;
  dots: DiagramDot[];
}

function makeShape(accent: string, compose: (plot: {
  point: (x: number, y: number, z?: number, group?: number, light?: number) => void;
  trace: (line: readonly XYZ[], group?: number, light?: number) => void;
  ring: (x: number, y: number, rx: number, ry: number, z?: number, group?: number, light?: number) => void;
  box: (x: number, y: number, w: number, h: number, z?: number, group?: number) => void;
}) => void): DiagramShape {
  const dots: DiagramDot[] = [];
  const point = (x: number, y: number, z = 0, group = 0, light = 0.75) => {
    const grain = ((Math.imul(dots.length + 53, 747796405) >>> 17) % 1000) / 999;
    dots.push({ x, y, z, group, light: light * (0.69 + grain * 0.31), size: 0.68 + grain * 0.57 });
  };

  const trace = (line: readonly XYZ[], group = 0, light = 0.75) => {
    for (let i = 1; i < line.length; i++) {
      const [x, y, z = 0] = line[i - 1];
      const [endX, endY, endZ = 0] = line[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(endX - x, endY - y, endZ - z) * 27));
      for (let step = 0; step < steps; step++) {
        const t = step / steps;
        point(x + (endX - x) * t, y + (endY - y) * t, z + (endZ - z) * t, group, light);
      }
    }
  };

  const ring = (x: number, y: number, rx: number, ry: number, z = 0, group = 0, light = 0.75) => {
    const count = Math.max(14, Math.round(128 * Math.max(rx, ry)));
    for (let i = 0; i < count; i++) {
      const t = i / count * Math.PI * 2;
      point(x + rx * Math.cos(t), y + ry * Math.sin(t), z, group, light);
    }
  };

  const box = (x: number, y: number, w: number, h: number, z = 0, group = 0) => {
    const cut = Math.min(w, h) * 0.13;
    trace([[x + cut, y, z], [x + w - cut, y, z], [x + w, y + cut, z], [x + w, y + h - cut, z],
      [x + w - cut, y + h, z], [x + cut, y + h, z], [x, y + h - cut, z], [x, y + cut, z], [x + cut, y, z]], group);
  };

  compose({ point, trace, ring, box });
  return { accent, dots };
}

export const diagrams: Record<DiagramSubject, DiagramShape> = {
  'award-medal': makeShape('#f4c787', ({ point, ring, trace }) => {
    const center = -0.26;
    const face = 0.49;

    for (let row = 0; row < 17; row++) {
      const y = 0.08 + row * 0.044;
      for (let column = 0; column < 13; column++) {
        const x = (column - 6) * 0.048;
        const notch = 0.56 + Math.abs(x) * 0.85;
        if (y <= notch && Math.hypot(x, y - center) >= face - 0.02 && (column + row) % 5 !== 2) {
          point(x, y, -0.10, 0, column % 5 === 0 ? 0.63 : 0.40);
        }
      }
    }
    trace([[-0.29, 0.15], [-0.29, 0.81], [0, 0.56], [0.29, 0.81], [0.29, 0.15]], 0, 0.88);

    ring(0, center, face, face, 0.10, 1, 1);
    ring(0, center, 0.43, 0.43, 0.13, 1, 0.85);
    ring(0, center, 0.35, 0.35, 0.14, 1, 0.66);
    for (let row = 0; row < 5; row++) ring(0, center, 0.13 + 0.049 * row, 0.13 + 0.049 * row, 0.12, 1, 0.32);
    const star: XYZ[] = [];
    for (let tip = 0; tip <= 10; tip++) {
      const angle = tip * Math.PI / 5 - Math.PI / 2;
      const radius = tip % 2 ? 0.104 : 0.25;
      star.push([Math.cos(angle) * radius, center + Math.sin(angle) * radius, 0.22]);
      if (tip % 2 === 0 && tip < 10) {
        trace([[0, center, 0.22], [Math.cos(angle) * radius * 0.86, center + Math.sin(angle) * radius * 0.86, 0.22]], 2, 0.92);
      }
    }
    trace(star, 2, 1);
    trace([[0.65, -0.47], [0.65, -0.30]], 2, 0.78);
    trace([[0.57, -0.385], [0.73, -0.385]], 2, 0.78);
  }),

  mantaview: makeShape('#75e6d4', ({ point, trace }) => {
    for (const side of [-1, 1]) {
      for (let column = 0; column <= 35; column++) {
        const span = column / 35;
        const front = -0.43 + 0.63 * span ** 1.17 + 0.07 * Math.sin(Math.PI * span);
        const back = 0.41 * (1 - span) ** 2.35 + 0.215 * span ** 3.4;
        const rows = Math.max(1, Math.ceil((back - front) * 23));
        for (let row = 0; row <= rows; row++) {
          const chord = row / rows;
          if ((column + row * 3) % 5 < 2 && row > 0 && row < rows && span > 0.24) continue;
          point(side * span * 1.05, front + (back - front) * chord,
            0.20 * (1 - span) * Math.sin(Math.PI * chord), 1,
            row === 0 || row === rows ? 1 : span < 0.30 ? 0.76 : 0.47);
        }
      }
      trace([[side * 0.23, -0.35], [side * 0.18, -0.52], [side * 0.11, -0.64], [side * 0.045, -0.49]], 1, 0.94);
    }
    trace([[0, 0.28, 0.12], [0.014, 0.54, 0.02], [0.07, 0.74, -0.04], [0.06, 0.97, -0.08]], 2, 1);
  }),

  athena: makeShape('#acd8fa', ({ point, trace, ring, box }) => {
    box(-0.24, -0.17, 0.48, 0.34, 0.04);
    box(-0.16, -0.10, 0.32, 0.20, 0.12);
    for (const x of [-0.68, 0.68]) for (const y of [-0.33, 0.33]) {
      const group = x < 0 ? (y < 0 ? 1 : 2) : (y < 0 ? 3 : 4);
      trace([[Math.sign(x) * 0.20, Math.sign(y) * 0.09], [x, y]], 0, 0.9);
      ring(x, y, 0.22, 0.15, 0.04, 0, 0.86);
      ring(x, y, 0.17, 0.112, 0.055, 0, 0.4);
      trace([[x - 0.15, y, 0.08], [x + 0.15, y, 0.08]], group, 1);
      point(x, y, 0.14, 0, 1);
    }
  }),

  insulink: makeShape('#eea6be', ({ trace, ring, box }) => {
    box(-0.83, -0.47, 1.66, 0.94, 0);
    box(-0.74, -0.37, 1.48, 0.74, 0.07);
    trace([[-1.01, -0.12], [-0.83, -0.12]], 0, 0.49);
    trace([[0.83, 0.12], [1.01, 0.12]], 0, 0.49);
    trace([[-0.66, 0.06, 0.15], [-0.37, 0.06, 0.15], [-0.25, -0.08, 0.15], [-0.15, 0.18, 0.15],
      [-0.01, -0.27, 0.15], [0.12, 0.27, 0.15], [0.26, 0.06, 0.15], [0.66, 0.06, 0.15]], 1, 1);
    ring(0.56, -0.22, 0.056, 0.055, 0.12, 2, 0.8);
  }),

  'little-deadline': makeShape('#c1e89c', ({ trace, ring, box }) => {
    box(-0.64, -0.31, 1.28, 0.82, 0);
    box(-0.54, -0.21, 1.08, 0.62, 0.07);
    ring(-0.24, -0.01, 0.04, 0.092, 0.15, 2, 1);
    ring(0.24, -0.01, 0.04, 0.092, 0.15, 2, 1);
    trace([[-0.15, 0.13, 0.15], [-0.08, 0.20, 0.15], [0.08, 0.20, 0.15], [0.15, 0.13, 0.15]], 0, 1);
    trace([[0, -0.31], [0.04, -0.54], [0.23, -0.73], [0.44, -0.75], [0.37, -0.53], [0.04, -0.54],
      [-0.09, -0.66], [-0.35, -0.66], [-0.24, -0.49], [0.04, -0.54]], 1, 1);
    trace([[-0.46, 0.53], [-0.54, 0.64], [-0.30, 0.64]], 0, 0.6);
    trace([[0.46, 0.53], [0.54, 0.64], [0.30, 0.64]], 0, 0.6);
  }),

  'computer-vision-music-player': makeShape('#e8b8ff', ({ trace, ring }) => {
    trace([[-0.67, 0.61], [-0.83, 0.36], [-0.95, 0.10], [-0.87, 0.03], [-0.67, 0.21],
      [-0.73, -0.37], [-0.65, -0.52], [-0.56, -0.44], [-0.47, -0.11], [-0.49, -0.60],
      [-0.40, -0.70], [-0.30, -0.60], [-0.29, -0.13], [-0.21, -0.54], [-0.11, -0.57],
      [-0.05, -0.46], [-0.13, -0.08], [0.03, -0.31], [0.13, -0.27], [0.14, -0.12],
      [0.01, 0.27], [-0.12, 0.48], [-0.12, 0.61], [-0.67, 0.61]], 0, 0.83);
    for (let bar = 0; bar < 6; bar++) {
      const x = 0.33 + bar * 0.121;
      const h = [0.22, 0.49, 0.34, 0.58, 0.37, 0.20][bar];
      trace([[x, -h / 2, 0.09], [x, h / 2, 0.09]], 1 + bar, 1);
    }
    ring(-0.35, 0.22, 0.09, 0.09, 0.09, 0, 0.78);
  }),

  'ripple-allowance-tracker': makeShape('#f3cd8f', ({ point, ring, trace }) => {
    for (const y of [-0.2, 0.03, 0.26]) {
      ring(0, y, 0.49, 0.19, 0.10, 0, 0.94);
      trace([[-0.49, y], [-0.49, y + 0.17]], 0, 0.8);
      trace([[0.49, y], [0.49, y + 0.17]], 0, 0.8);
    }
    ring(0, -0.23, 0.31, 0.115, 0.19, 0, 0.63);
    for (let i = 0; i < 38; i++) {
      const theta = i / 38 * Math.PI * 2;
      point(Math.cos(theta) * 0.98, 0.28 + Math.sin(theta) * 0.28, -0.10, 1, 0.61);
    }
    trace([[-0.18, -0.24, 0.2], [0.09, -0.24, 0.2], [0.17, -0.21, 0.2], [-0.09, -0.21, 0.2]], 0, 0.9);
  }),

  thinkseelearn: makeShape('#9bcbff', ({ ring, trace }) => {
    const layers = [[-0.32, 0, 0.32], [-0.47, -0.15, 0.15, 0.47], [-0.31, 0, 0.31], [-0.18, 0.18]];
    layers.forEach((layer, index) => {
      const x = -0.86 + index * 0.57;
      for (const y of layer) {
        ring(x, y, 0.046, 0.046, 0.15, 1, 1);
        for (const next of layers[index + 1] ?? []) {
          trace([[x + 0.047, y], [x + 0.523, next]], 2, 0.36);
        }
      }
    });
  }),

  homelab: makeShape('#90e4d0', ({ box, trace, ring }) => {
    for (let unit = 0; unit < 3; unit++) {
      const y = -0.56 + unit * 0.37;
      box(-0.70, y, 1.40, 0.29, 0.04, 0);
      for (let vent = 0; vent < 6; vent++) {
        const x = -0.53 + vent * 0.105;
        trace([[x, y + 0.09, 0.11], [x, y + 0.20, 0.11]], 0, 0.59);
      }
      ring(0.40, y + 0.144, 0.044, 0.044, 0.13, 1 + unit, 1);
      ring(0.56, y + 0.144, 0.028, 0.028, 0.13, 2 + unit, 0.68);
      trace([[0.70, y + 0.14], [0.86, y + 0.14], [0.92, y + 0.14 + 0.11 * (unit - 1)]], 0, 0.51);
    }
  }),

  'aerial-robotics-esc-mount': makeShape('#e9be9a', ({ box, trace, ring }) => {
    box(-0.74, -0.29, 1.48, 0.58, -0.22);
    box(-0.74, -0.29, 1.48, 0.58, 0.08);
    for (const x of [-0.58, 0.58]) {
      box(x - 0.07, -0.27, 0.14, 0.54, 0.43, 1);
      for (const y of [-0.19, 0.19]) {
        trace([[x, y, -0.22], [x, y, 0.43]], 0, 0.76);
        ring(x, y, 0.052, 0.052, 0.105, 0, 0.93);
      }
    }
    for (let slot = 0; slot < 3; slot++) {
      box(-0.36 + 0.28 * slot, -0.18, 0.13, 0.36, 0.095);
    }
  }),
};
