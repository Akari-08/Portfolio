import type { PointerField } from './pointer';

export interface LiquidField {
  x: number;
  y: number;
  tailX: number;
  tailY: number;
  axisX: number;
  axisY: number;
  speed: number;
  strength: number;
  radius: number;
  phase: number;
}

export interface LiquidPoint { x: number; y: number; glow: number }

export function liquidField(pointer: PointerField, radius: number, seconds: number, gain = 1): LiquidField {
  const dx = pointer.x - pointer.trailX;
  const dy = pointer.y - pointer.trailY;
  const speed = Math.min(1, Math.hypot(dx, dy) / (radius * 0.52));
  const axisX = Math.cos(pointer.heading);
  const axisY = Math.sin(pointer.heading);

  return {
    x: pointer.x, y: pointer.y,
    tailX: pointer.trailX - axisX * radius * 0.21 * speed,
    tailY: pointer.trailY - axisY * radius * 0.21 * speed,
    axisX, axisY, speed, radius, strength: pointer.strength * gain,
    phase: seconds * 5.2,
  };
}

export function flowPoint(field: LiquidField, x: number, y: number, depth: number, output: LiquidPoint) {
  const dx = (x - field.x) / field.radius;
  const dy = (y - field.y) / field.radius;
  const along = dx * field.axisX + dy * field.axisY;
  const cross = -dx * field.axisY + dy * field.axisX;
  const front = Math.max(0, 1 - along * along * 0.72 - cross * cross);
  const tailX = (x - field.tailX) / field.radius;
  const tailY = (y - field.tailY) / field.radius;
  const wakeAlong = tailX * field.axisX + tailY * field.axisY;
  const wakeCross = -tailX * field.axisY + tailY * field.axisX;
  const wake = Math.max(0, 1 - wakeAlong * wakeAlong * 0.39 - wakeCross * wakeCross * 1.28);
  if (!front && !wake) {
    output.x = x;
    output.y = y;
    output.glow = 0;
    return;
  }

  const edge = front ** 2 * field.strength;
  const trail = wake ** 2 * field.strength;
  const crest = Math.sin(wakeAlong * 7.2 + wakeCross * 2.9 - field.phase);
  const bend = Math.sin(along * 5.7 - field.phase * 0.69);
  const eddy = edge * (0.35 + field.speed * 0.26);
  const stream = field.radius * (0.14 + 0.18 * depth);
  const forward = stream * (edge * (0.27 * field.speed - cross * eddy * 2.2) + trail * crest * 0.20);
  const sideways = stream * (edge * along * 1.8 + trail * crest * (0.47 + 0.65 * field.speed) + edge * bend * 0.36);

  output.x = x + forward * field.axisX - sideways * field.axisY;
  output.y = y + forward * field.axisY + sideways * field.axisX;
  output.glow = Math.min(1, edge * 0.54 + Math.max(0, crest) * trail * 0.49);
}

// Same field in the ridge shader, with CSS pixels as the common coordinate system.
export const liquidVertex = `
  uniform vec4 liquidCenters;
  uniform vec4 liquidDirection;
  uniform vec2 liquidGeometry;

  vec3 liquidPoint(vec2 pixel, float depth) {
    float radius = liquidGeometry.x;
    float phase = liquidGeometry.y;
    vec2 axis = liquidDirection.xy;
    vec2 across = vec2(-axis.y, axis.x);
    float speed = liquidDirection.z;
    float strength = liquidDirection.w;
    vec2 offset = (pixel - liquidCenters.xy) / radius;
    vec2 tail = (pixel - liquidCenters.zw) / radius;
    float along = dot(offset, axis);
    float cross = dot(offset, across);
    float wakeAlong = dot(tail, axis);
    float wakeCross = dot(tail, across);
    float front = max(0.0, 1.0 - along * along * 0.72 - cross * cross);
    float wake = max(0.0, 1.0 - wakeAlong * wakeAlong * 0.39 - wakeCross * wakeCross * 1.28);
    if (front + wake < 0.0001) return vec3(pixel, 0.0);

    float edge = front * front * strength;
    float trail = wake * wake * strength;
    float crest = sin(wakeAlong * 7.2 + wakeCross * 2.9 - phase);
    float bend = sin(along * 5.7 - phase * 0.69);
    float eddy = edge * (0.35 + speed * 0.26);
    float stream = radius * (0.14 + 0.18 * depth);
    float forward = stream * (edge * (0.27 * speed - cross * eddy * 2.2) + trail * crest * 0.20);
    float sideways = stream * (edge * along * 1.8 + trail * crest * (0.47 + 0.65 * speed) + edge * bend * 0.36);
    return vec3(pixel + axis * forward + across * sideways, min(1.0, edge * 0.54 + max(0.0, crest) * trail * 0.49));
  }
`;
