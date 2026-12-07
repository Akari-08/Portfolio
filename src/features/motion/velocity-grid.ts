export interface Vector { x: number; y: number }

interface Stirrer {
  x: number;
  y: number;
  previousX: number;
  previousY: number;
  velocityX: number;
  velocityY: number;
  strength: number;
}

export class VelocityGrid {
  readonly #columns: number;
  readonly #rows: number;
  readonly #cell: number;
  readonly #radius: number;
  readonly #x: Float32Array;
  readonly #y: Float32Array;
  readonly #nextX: Float32Array;
  readonly #nextY: Float32Array;
  readonly #pressure: Float32Array;
  readonly #divergence: Float32Array;

  constructor(width: number, height: number, radius: number) {
    this.#radius = radius;
    this.#cell = Math.max(8, radius / 4.8, width / 64, height / 44);
    this.#columns = Math.ceil(width / this.#cell) + 3;
    this.#rows = Math.ceil(height / this.#cell) + 3;
    const count = this.#columns * this.#rows;
    this.#x = new Float32Array(count);
    this.#y = new Float32Array(count);
    this.#nextX = new Float32Array(count);
    this.#nextY = new Float32Array(count);
    this.#pressure = new Float32Array(count);
    this.#divergence = new Float32Array(count);
  }

  sample(x: number, y: number, result: Vector) {
    const column = Math.max(0, Math.min(this.#columns - 1.001, x / this.#cell + 1));
    const row = Math.max(0, Math.min(this.#rows - 1.001, y / this.#cell + 1));
    this.#interpolate(column, row, result);
  }

  #interpolate(column: number, row: number, result: Vector) {
    const left = Math.floor(column);
    const top = Math.floor(row);
    const u = column - left;
    const v = row - top;
    const index = top * this.#columns + left;
    const bottom = index + this.#columns;
    const a = (1 - u) * (1 - v);
    const b = u * (1 - v);
    const c = (1 - u) * v;
    const d = u * v;
    result.x = this.#x[index] * a + this.#x[index + 1] * b + this.#x[bottom] * c + this.#x[bottom + 1] * d;
    result.y = this.#y[index] * a + this.#y[index + 1] * b + this.#y[bottom] * c + this.#y[bottom + 1] * d;
  }

  step(dt: number, tool?: Stirrer) {
    const cols = this.#columns;
    const rows = this.#rows;
    const cell = this.#cell;
    const x = this.#x;
    const y = this.#y;
    const nextX = this.#nextX;
    const nextY = this.#nextY;
    const carried = { x: 0, y: 0 };
    const decay = Math.exp(-dt * 2.7);
    const mix = Math.min(0.18, dt * 6.8);
    const travel = dt / cell;

    // Backtrack through the previous velocity field, then diffuse some momentum into neighboring cells.
    for (let row = 1; row < rows - 1; row++) {
      for (let column = 1; column < cols - 1; column++) {
        const i = row * cols + column;
        const fromX = Math.max(0, Math.min(cols - 1.001, column - x[i] * travel));
        const fromY = Math.max(0, Math.min(rows - 1.001, row - y[i] * travel));
        this.#interpolate(fromX, fromY, carried);
        const averageX = (x[i - 1] + x[i + 1] + x[i - cols] + x[i + cols]) * 0.25;
        const averageY = (y[i - 1] + y[i + 1] + y[i - cols] + y[i + cols]) * 0.25;
        nextX[i] = (carried.x + (averageX - carried.x) * mix) * decay;
        nextY[i] = (carried.y + (averageY - carried.y) * mix) * decay;
      }
    }

    if (tool) this.#stir(dt, tool);

    // Project into a nearly divergence-free field so a shove fans out and circulates.
    const pressure = this.#pressure;
    const divergence = this.#divergence;
    pressure.fill(0);
    for (let row = 1; row < rows - 1; row++) {
      for (let column = 1; column < cols - 1; column++) {
        const i = row * cols + column;
        divergence[i] = 0.5 * (nextX[i + 1] - nextX[i - 1] + nextY[i + cols] - nextY[i - cols]);
      }
    }
    for (let iteration = 0; iteration < 8; iteration++) {
      for (let row = 1; row < rows - 1; row++) {
        for (let column = 1; column < cols - 1; column++) {
          const i = row * cols + column;
          pressure[i] = (pressure[i - 1] + pressure[i + 1] + pressure[i - cols] + pressure[i + cols] - divergence[i]) * 0.25;
        }
      }
    }
    let peak = 0;
    for (let row = 1; row < rows - 1; row++) {
      for (let column = 1; column < cols - 1; column++) {
        const i = row * cols + column;
        x[i] = nextX[i] - 0.5 * (pressure[i + 1] - pressure[i - 1]);
        y[i] = nextY[i] - 0.5 * (pressure[i + cols] - pressure[i - cols]);
        peak = Math.max(peak, Math.abs(x[i]), Math.abs(y[i]));
      }
    }
    return peak;
  }

  #stir(dt: number, tool: Stirrer) {
    const cell = this.#cell;
    const radius = this.#radius;
    const radiusSquared = radius * radius;
    const left = Math.max(1, Math.floor((Math.min(tool.x, tool.previousX) - radius) / cell + 1));
    const right = Math.min(this.#columns - 2, Math.ceil((Math.max(tool.x, tool.previousX) + radius) / cell + 1));
    const top = Math.max(1, Math.floor((Math.min(tool.y, tool.previousY) - radius) / cell + 1));
    const bottom = Math.min(this.#rows - 2, Math.ceil((Math.max(tool.y, tool.previousY) + radius) / cell + 1));
    const travelX = tool.x - tool.previousX;
    const travelY = tool.y - tool.previousY;
    const distanceSquared = Math.max(1, travelX * travelX + travelY * travelY);
    const push = Math.min(0.56, dt * 20) * tool.strength;

    for (let row = top; row <= bottom; row++) {
      for (let column = left; column <= right; column++) {
        const x = (column - 1) * cell - tool.previousX;
        const y = (row - 1) * cell - tool.previousY;
        const along = Math.max(0, Math.min(1, (x * travelX + y * travelY) / distanceSquared));
        const dx = x - travelX * along;
        const dy = y - travelY * along;
        const weight = Math.max(0, 1 - (dx * dx + dy * dy) / radiusSquared);
        const amount = weight * weight * push;
        const i = row * this.#columns + column;
        this.#nextX[i] += (tool.velocityX - this.#nextX[i]) * amount;
        this.#nextY[i] += (tool.velocityY - this.#nextY[i]) * amount;
      }
    }
  }

  reset() {
    this.#x.fill(0);
    this.#y.fill(0);
  }
}
