import type { PointerField } from './pointer';
import { VelocityGrid } from './velocity-grid';

export interface MovingPoint { x: number; y: number; glow: number; opacity: number }

const fadeOut = 0.32;
const fadeIn = 0.44;

function fade(fraction: number) {
  return fraction * fraction * (3 - 2 * fraction);
}

export class ParticleFlow {
  readonly #offsetX: Float32Array;
  readonly #offsetY: Float32Array;
  readonly #timeLeft: Float32Array;
  readonly #current = { x: 0, y: 0 };
  #grid?: VelocityGrid;
  #width = 0;
  #height = 0;
  #radius = 0;
  #previous?: { x: number; y: number };
  #lastFrame = 0;
  #dt = 0;
  #hasDrifters = false;
  #hasCurrent = false;
  #moving = false;

  constructor(particles: number) {
    this.#offsetX = new Float32Array(particles);
    this.#offsetY = new Float32Array(particles);
    this.#timeLeft = new Float32Array(particles);
  }

  get moving() { return this.#moving; }

  resize(width: number, height: number, radius: number) {
    if (!width || !height || (width === this.#width && height === this.#height && radius === this.#radius)) return;
    this.#width = width;
    this.#height = height;
    this.#radius = radius;
    this.#grid = new VelocityGrid(width, height, radius);
    this.reset();
    this.#previous = undefined;
    this.#lastFrame = 0;
  }

  advance(now: number, pointer?: PointerField, gain = 1) {
    const grid = this.#grid;
    if (!grid) return false;
    if (now - this.#lastFrame > 1000) this.reset();
    const dt = (this.#lastFrame ? Math.min(42, Math.max(0, now - this.#lastFrame)) : 16.67) / 1000;
    this.#lastFrame = now;
    this.#dt = dt;
    const previous = this.#previous;
    this.#previous = pointer && { x: pointer.x, y: pointer.y };
    const dx = pointer ? pointer.x - (previous?.x ?? pointer.trailX) : 0;
    const dy = pointer ? pointer.y - (previous?.y ?? pointer.trailY) : 0;
    const distance = Math.hypot(dx, dy);
    const strength = (pointer?.strength ?? 0) * gain;
    if (pointer && distance >= 0.22 && strength > 0.035 && dt > 0) {
      const speed = Math.min(this.#radius * 10, distance / Math.max(0.008, dt));
      this.#hasCurrent = true;
      grid.step(dt, {
        x: pointer.x, y: pointer.y,
        previousX: pointer.x - dx, previousY: pointer.y - dy,
        speed, strength,
      });
    } else if (this.#hasCurrent && grid.step(dt) < 4) {
      grid.reset();
      this.#hasCurrent = false;
    }
    this.#moving = this.#hasCurrent || this.#hasDrifters;
    this.#hasDrifters = false;
    return this.#moving;
  }

  move(index: number, restX: number, restY: number, depth: number, result: MovingPoint, gain = 1) {
    result.x = restX;
    result.y = restY;
    result.glow = 0;
    result.opacity = 1;
    const grid = this.#grid;
    if (!this.#moving || !grid) return;

    const dt = this.#dt;
    let timeLeft = this.#timeLeft[index];
    // Negative time runs the new particle's fade-in at the current source position.
    if (timeLeft < 0) {
      timeLeft = Math.min(0, timeLeft + dt);
      this.#timeLeft[index] = timeLeft;
      this.#hasDrifters ||= timeLeft < 0;
      result.opacity = 1 - fade(-timeLeft / fadeIn) * gain;
      return;
    }

    const x = restX + this.#offsetX[index];
    const y = restY + this.#offsetY[index];
    const current = this.#current;
    grid.sample(x, y, current);
    if (timeLeft === 0) {
      if (Math.abs(current.x) + Math.abs(current.y) < 11) return;
      const variation = (Math.imul(index + 43, 1597334677) >>> 10 & 1023) / 1023;
      timeLeft = 0.57 + variation * 0.76;
    } else {
      timeLeft -= dt;
    }
    this.#hasDrifters = true;
    if (timeLeft <= 0) {
      this.#timeLeft[index] = -fadeIn;
      this.#offsetX[index] = this.#offsetY[index] = 0;
      result.opacity = 1 - gain;
      return;
    }
    this.#timeLeft[index] = timeLeft;

    // Integrate along the shared current. Sample at the midpoint so tracers curve with the eddies.
    const step = dt * (1 - Math.max(0, Math.min(1, depth)) * 0.24);
    grid.sample(x + current.x * step * 0.5, y + current.y * step * 0.5, current);
    this.#offsetX[index] += current.x * step;
    this.#offsetY[index] += current.y * step;
    result.x = restX + this.#offsetX[index] * gain;
    result.y = restY + this.#offsetY[index] * gain;
    result.glow = Math.min(1, (Math.abs(current.x) + Math.abs(current.y)) / 260) * gain;
    result.opacity = 1 - (1 - fade(Math.min(1, timeLeft / fadeOut))) * gain;
  }

  reset() {
    if (this.#moving) {
      this.#grid?.reset();
      this.#offsetX.fill(0);
      this.#offsetY.fill(0);
      this.#timeLeft.fill(0);
    }
    this.#moving = false;
    this.#hasDrifters = false;
    this.#hasCurrent = false;
  }
}
