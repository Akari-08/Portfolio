import type { PointerField } from './pointer';
import { VelocityGrid } from './velocity-grid';

export interface MovingPoint { x: number; y: number; glow: number }

export class ParticleFlow {
  readonly #offsetX: Float32Array;
  readonly #offsetY: Float32Array;
  readonly #velocityX: Float32Array;
  readonly #velocityY: Float32Array;
  readonly #current = { x: 0, y: 0 };
  #grid?: VelocityGrid;
  #width = 0;
  #height = 0;
  #radius = 0;
  #previous?: { x: number; y: number };
  #lastFrame = 0;
  #dt = 0;
  #damping = 1;
  #particleActivity = 0;
  #moving = false;

  constructor(particles: number) {
    this.#offsetX = new Float32Array(particles);
    this.#offsetY = new Float32Array(particles);
    this.#velocityX = new Float32Array(particles);
    this.#velocityY = new Float32Array(particles);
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
    this.#damping = Math.exp(-dt * 7.0);
    const previous = this.#previous;
    this.#previous = pointer && { x: pointer.x, y: pointer.y };
    const dx = pointer ? pointer.x - (previous?.x ?? pointer.trailX) : 0;
    const dy = pointer ? pointer.y - (previous?.y ?? pointer.trailY) : 0;
    const distance = Math.hypot(dx, dy);
    const strength = (pointer?.strength ?? 0) * gain;
    if (pointer && distance >= 0.17 && strength > 0.035 && dt > 0) {
      const speed = Math.min(this.#radius * 8, distance / Math.max(0.008, dt));
      this.#moving = true;
      grid.step(dt, {
        x: pointer.x, y: pointer.y,
        previousX: pointer.x - dx, previousY: pointer.y - dy,
        velocityX: dx / distance * speed, velocityY: dy / distance * speed,
        strength,
      });
    } else if (this.#moving) {
      const peak = grid.step(dt);
      if (peak < 0.9 && this.#particleActivity < 0.23) this.reset();
    }
    this.#particleActivity = 0;
    return this.#moving;
  }

  move(index: number, restX: number, restY: number, depth: number, result: MovingPoint, gain = 1) {
    const grid = this.#grid;
    if (!this.#moving || !grid) {
      result.x = restX;
      result.y = restY;
      result.glow = 0;
      return;
    }

    const offsetX = this.#offsetX[index];
    const offsetY = this.#offsetY[index];
    grid.sample(restX + offsetX, restY + offsetY, this.#current);
    const stiffness = 39 - Math.max(0, Math.min(1, depth)) * 11;
    const coupling = (5.6 + depth * 1.6) * this.#dt;
    const spring = stiffness * this.#dt;
    const velocityX = (this.#velocityX[index] + this.#current.x * coupling - offsetX * spring) * this.#damping;
    const velocityY = (this.#velocityY[index] + this.#current.y * coupling - offsetY * spring) * this.#damping;
    this.#velocityX[index] = velocityX;
    this.#velocityY[index] = velocityY;
    this.#offsetX[index] = offsetX + velocityX * this.#dt;
    this.#offsetY[index] = offsetY + velocityY * this.#dt;
    const amplitude = Math.max(Math.abs(this.#offsetX[index]), Math.abs(this.#offsetY[index]));
    const speed = Math.max(Math.abs(velocityX), Math.abs(velocityY));
    this.#particleActivity = Math.max(this.#particleActivity, amplitude + speed * 0.04);
    result.x = restX + this.#offsetX[index] * gain;
    result.y = restY + this.#offsetY[index] * gain;
    result.glow = Math.min(1, (Math.abs(velocityX) + Math.abs(velocityY)) / 295) * gain;
  }

  reset() {
    if (this.#moving) {
      this.#grid?.reset();
      this.#offsetX.fill(0);
      this.#offsetY.fill(0);
      this.#velocityX.fill(0);
      this.#velocityY.fill(0);
    }
    this.#moving = false;
    this.#particleActivity = 0;
  }
}
