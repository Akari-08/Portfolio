export const rayHandoff = 0.63;

export function createRayFlight(source: HTMLElement, reverse: boolean) {
  const width = innerWidth;
  const height = innerHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  const canvas = document.createElement('canvas');
  canvas.className = 'flight-grains';
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(ratio, ratio);

  const direction = reverse ? -1 : 1;
  const bound = reverse ? -width * 0.22 : width * 1.22;
  const starts = Array.from(source.querySelectorAll<HTMLElement>('.track-line i'), (dot, index) => {
    const { left, top, width: dotWidth, height: dotHeight } = dot.getBoundingClientRect();
    return { x: left + dotWidth / 2, y: top + dotHeight / 2, endY: height * (0.29 + 0.135 * index) };
  });

  function draw(progress: number) {
    if (!context) return;
    context.clearRect(0, 0, width, height);
    starts.forEach((start, index) => {
      const delay = index * 0.064 + 0.05;
      const tick = (progress - delay) / (1 - delay);
      if (tick < 0) return;

      const arc = (phase: number) => {
        const t = Math.min(1, Math.max(0, phase));
        const advance = t * t * (2.4 - 1.4 * t);
        return {
          x: start.x + (bound - start.x) * advance,
          y: start.y + (start.endY - start.y) * advance -
            direction * Math.sin(Math.PI * advance) * height * (0.094 + index * 0.026),
        };
      };
      const head = arc(tick);
      const tailAge = 0.24 + index * 0.038;
      const tail = arc(tick - tailAge);
      if (Math.hypot(head.x - tail.x, head.y - tail.y) < 2) return;
      const fade = Math.min(1, tick * 11) * Math.min(1, Math.max(0, (1 - tick) * 4.7));

      const light = context.createLinearGradient(tail.x, tail.y, head.x, head.y);
      light.addColorStop(0, '#d7814c00');
      light.addColorStop(0.46, '#f4a1698f');
      light.addColorStop(1, '#fff1cd');
      context.beginPath();
      context.moveTo(tail.x, tail.y);
      for (let step = 1; step <= 16; step += 1) {
        const point = arc(tick - tailAge * (1 - step / 16));
        context.lineTo(point.x, point.y);
      }
      context.globalAlpha = fade;
      context.lineCap = 'round';
      context.lineWidth = 2.6 + index * 0.38;
      context.strokeStyle = light;
      context.shadowBlur = 22;
      context.shadowColor = '#ffae72';
      context.stroke();
      context.shadowBlur = 0;
    });
    context.globalAlpha = 1;
  }

  return { canvas, draw };
}
