export const rayHandoff = 0.63;

interface Position { x: number; y: number }

export function traceAnchors(source: HTMLElement): Position[] {
  return Array.from(source.querySelectorAll<HTMLElement>('.track-line i'), (dot) => {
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

export function createRayFlight(source: HTMLElement) {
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

  const starts = traceAnchors(source);
  if (!starts.length) return;
  const join = 0.64;
  const turnAt = 0.86;

  function draw(progress: number, anchors: Position[] = []) {
    if (!context) return;
    context.clearRect(0, 0, width, height);

    starts.forEach((start, index) => {
      const delay = index * 0.048;
      const tick = (progress - delay) / (1 - delay);
      if (tick < 0) return;

      const via = { x: width * (0.47 + index * 0.043), y: height * (0.23 + index * 0.09) };
      const end = anchors[index] ?? via;
      const radius = Math.max(56, Math.min(width * 0.19, (width - end.x) * 0.78));
      const drop = Math.max(28, Math.min(height * 0.15, end.y * 0.6));
      const turn = { x: Math.min(width + 16, end.x + radius), y: end.y - drop };

      const route = (phase: number) => {
        if (phase <= join) {
          const amount = Math.max(0, phase / join);
          return curve(start, { x: start.x - width * 0.38, y: start.y },
            { x: via.x - width * 0.24, y: via.y + height * 0.01 }, via, amount);
        }
        if (phase < turnAt) {
          const amount = (phase - join) / (turnAt - join);
          return curve(via, { x: via.x + width * 0.083, y: via.y - height * 0.003 },
            { x: turn.x, y: turn.y - drop * 0.71 }, turn, amount);
        }
        const amount = Math.min(1, (phase - turnAt) / (1 - turnAt));
        return curve(turn, { x: turn.x, y: turn.y + drop * 0.45 },
          { x: end.x + radius * 0.38, y: end.y }, end, amount);
      };

      const head = route(tick);
      const merge = Math.min(1, Math.max(0, (tick - 0.80) / 0.20));
      const age = (0.24 + index * 0.014) * (1 - merge * 0.66);
      const tail = route(tick - age);
      const bloom = Math.min(1, tick * 12) * Math.min(1, Math.max(0, (1 - tick) * 7));
      if (Math.hypot(head.x - tail.x, head.y - tail.y) > 1) {
        const tailFade = context.createLinearGradient(tail.x, tail.y, head.x, head.y);
        tailFade.addColorStop(0, '#f3a57000');
        tailFade.addColorStop(0.55, '#f3a570b3');
        tailFade.addColorStop(1, '#fff0ce');
        context.beginPath();
        context.moveTo(tail.x, tail.y);
        for (let step = 1; step <= 22; step++) {
          const point = route(tick - age * (1 - step / 22));
          context.lineTo(point.x, point.y);
        }
        context.globalAlpha = bloom;
        context.lineCap = 'round';
        context.lineWidth = 2.35 + index * 0.27;
        context.strokeStyle = tailFade;
        context.shadowColor = '#f6af73';
        context.shadowBlur = 18;
        context.stroke();
      }

      context.globalAlpha = bloom;
      context.fillStyle = '#fff0ce';
      context.beginPath();
      context.arc(head.x, head.y, 2.65, 0, Math.PI * 2);
      context.fill();
      context.shadowBlur = 0;
    });
    context.globalAlpha = 1;
  }

  return { canvas, draw };
}
