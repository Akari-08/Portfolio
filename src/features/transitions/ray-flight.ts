export const rayHandoff = 0.63;
type TrailKind = 'experience' | 'about';

interface Position { x: number; y: number }

export function traceAnchors(source: HTMLElement, kind: TrailKind): Position[] {
  const selector = kind === 'experience' ? '.track-line i' : '.bubble--voice i, .about-node';
  return Array.from(source.querySelectorAll<HTMLElement>(selector), (dot) => {
    const bounds = dot.getBoundingClientRect();
    return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
  });
}

function curve(a: Position, b: Position, c: Position, d: Position, t: number): Position {
  const inverse = 1 - t;
  return {
    x: inverse ** 3 * a.x + 3 * inverse ** 2 * t * b.x + 3 * inverse * t ** 2 * c.x + t ** 3 * d.x,
    y: inverse ** 3 * a.y + 3 * inverse ** 2 * t * b.y + 3 * inverse * t ** 2 * c.y + t ** 3 * d.y,
  };
}

export function createRayFlight(source: HTMLElement, kind: TrailKind) {
  const width = innerWidth;
  const height = innerHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 1.45);
  const canvas = document.createElement('canvas');
  canvas.className = 'flight-grains';
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(ratio, ratio);

  const starts = traceAnchors(source, kind);
  if (!starts.length) return;
  const about = kind === 'about';
  const color = about ? '#fde2fa' : '#fff0ce';
  const glow = about ? '#d997e0' : '#f6af73';
  const middle = about ? '#d29bd2a6' : '#f3a570b3';
  const transparent = about ? '#d29bd200' : '#f3a57000';
  const join = 0.64;

  function draw(progress: number, anchors: Position[] = []) {
    if (!context) return;
    context.clearRect(0, 0, width, height);

    starts.forEach((start, index) => {
      const delay = index * (about ? 0.045 : 0.053);
      const tick = (progress - delay) / (1 - delay);
      if (tick < 0) return;

      const via = about
        ? { x: width * (0.34 + index * 0.105), y: height * (0.62 - index * 0.125) }
        : { x: width * (0.16 + index * 0.047), y: height * (0.44 + index * 0.10) };
      const end = anchors[index] ?? via;
      const lift = height * (about ? 0.15 : 0.165);
      const incoming = about ? { x: -width * 0.10, y: lift * 0.43 } : { x: -width * 0.10, y: lift * 0.61 };
      const outgoing = { x: width * (about ? 0.15 : 0.19), y: -lift * 0.50 };

      const route = (phase: number) => {
        if (phase <= join) {
          const amount = Math.max(0, phase / join);
          return curve(start, { x: start.x - width * (about ? 0.045 : 0.28), y: start.y },
            { x: via.x + incoming.x, y: via.y + incoming.y }, via, amount);
        }
        const amount = Math.min(1, (phase - join) / (1 - join));
        const ease = amount + amount * amount - amount ** 3;
        return curve(via, { x: via.x + outgoing.x, y: via.y + outgoing.y },
          { x: end.x - width * 0.15, y: end.y - lift * 0.10 }, end, ease);
      };

      const head = route(tick);
      const age = (about ? 0.18 : 0.26) + index * 0.014;
      const tail = route(tick - age);
      const bloom = Math.min(1, tick * 12) * Math.min(1, Math.max(0, (1 - tick) * 7));
      if (Math.hypot(head.x - tail.x, head.y - tail.y) > 1) {
        const tailFade = context.createLinearGradient(tail.x, tail.y, head.x, head.y);
        tailFade.addColorStop(0, transparent);
        tailFade.addColorStop(0.55, middle);
        tailFade.addColorStop(1, color);
        context.beginPath();
        context.moveTo(tail.x, tail.y);
        for (let step = 1; step <= 22; step++) {
          const point = route(tick - age * (1 - step / 22));
          context.lineTo(point.x, point.y);
        }
        context.globalAlpha = bloom;
        context.lineCap = 'round';
        context.lineWidth = about ? 1.55 : 2.35 + index * 0.27;
        context.strokeStyle = tailFade;
        context.shadowColor = glow;
        context.shadowBlur = about ? 12 : 18;
        context.stroke();
      }

      context.globalAlpha = bloom;
      context.fillStyle = color;
      context.beginPath();
      context.arc(head.x, head.y, about ? 3.1 : 2.65, 0, Math.PI * 2);
      context.fill();
      context.shadowBlur = 0;
    });
    context.globalAlpha = 1;
  }

  return { canvas, draw };
}
