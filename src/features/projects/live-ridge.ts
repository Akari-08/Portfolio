import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, Float32BufferAttribute,
  OrthographicCamera, Points, Scene, ShaderMaterial, WebGLRenderer,
} from 'three';
import { reducedMotion, watchMedia, type PointerField } from '../motion/pointer';
import { ParticleFlow } from '../motion/particle-flow';
import { grainColors, grains, ridgeRadius } from './ridge';

export function createLiveRidge(
  canvas: HTMLCanvasElement,
  container: HTMLElement,
  signal: AbortSignal,
  pointer: () => PointerField | undefined,
) {
  if (signal.aborted) return;
  const context = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!context) return;

  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 3);
  camera.position.z = 1;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(grains.flatMap(({ x, y }) => [2 * x - 1, 1 - 2 * y, 0]), 3));
  geometry.setAttribute('tint', new Float32BufferAttribute(grains.flatMap(({ hue }) => grainColors[hue].map((value) => value / 255)), 3));
  geometry.setAttribute('grain', new Float32BufferAttribute(grains.flatMap(({ radius, opacity, blur }) => [radius, opacity, blur]), 3));
  const displacements = new Float32Array(grains.length * 4);
  const motion = new BufferAttribute(displacements, 4).setUsage(DynamicDrawUsage);
  geometry.setAttribute('motion', motion);
  const physics = new ParticleFlow(grains.length);

  const material = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      sizeScale: { value: 1 },
    },
    vertexShader: `
      attribute vec3 tint;
      attribute vec3 grain;
      attribute vec4 motion;
      varying vec3 ink;
      varying vec2 style;
      uniform float sizeScale;

      void main() {
        float push = motion.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(motion.xy, 0.0), 1.0);
        gl_PointSize = max(1.0, grain.x * sizeScale * (1.0 + push * 0.17));
        ink = mix(tint, vec3(0.73, 1.0, 0.92), push * 0.28);
        style = vec2(min(1.0, grain.y * (1.0 + push * 0.57)) * (1.0 - motion.w), grain.z);
      }
    `,
    fragmentShader: `
      varying vec3 ink;
      varying vec2 style;
      void main() {
        float radius = length(gl_PointCoord - 0.5) * 2.0;
        float edge = mix(0.26, 0.95, style.y);
        float glow = 1.0 - smoothstep(1.0 - edge, 1.0, radius);
        gl_FragColor = vec4(ink, style.x * glow);
      }
    `,
  });
  const field = new Points(geometry, material);
  field.frustumCulled = false;
  scene.add(field);

  let width = 1;
  let height = 1;
  let displaced = false;
  const resize = () => {
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    material.uniforms.sizeScale.value = 2 * ratio * Math.max(0.66, Math.min(width / 680, 1.5));
    physics.resize(width, height, ridgeRadius(width, height));
    displacements.fill(0);
    motion.needsUpdate = true;
    displaced = false;
    renderer.render(scene, camera);
  };

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  let visible = true;
  const sample = { x: 0, y: 0, glow: 0, opacity: 1 };
  const paint = (time: number) => {
    if (reducedMotion.matches) {
      update();
      return;
    }
    const moving = physics.advance(time, pointer());
    if (!moving && !displaced) return;
    if (moving) {
      for (let index = 0; index < grains.length; index++) {
        const grain = grains[index];
        const x = grain.x * width;
        const y = grain.y * height;
        physics.move(index, x, y, grain.blur, sample);
        const offset = index * 4;
        displacements[offset] = (sample.x - x) * 2 / width;
        displacements[offset + 1] = (y - sample.y) * 2 / height;
        displacements[offset + 2] = sample.glow;
        displacements[offset + 3] = 1 - sample.opacity;
      }
    } else {
      displacements.fill(0);
    }
    displaced = moving;
    motion.needsUpdate = true;
    renderer.render(scene, camera);
  };
  const update = () => {
    const available = !reducedMotion.matches && !context.isContextLost();
    if (reducedMotion.matches) physics.reset();
    canvas.toggleAttribute('data-live', available);
    renderer.setAnimationLoop(available && visible && !document.hidden ? paint : null);
  };
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  visibility.observe(container);
  watchMedia(reducedMotion, update, signal);
  document.addEventListener('visibilitychange', update, { signal });
  canvas.addEventListener('webglcontextlost', update, { signal });
  canvas.addEventListener('webglcontextrestored', update, { signal });
  update();

  signal.addEventListener('abort', () => {
    observer.disconnect();
    visibility.disconnect();
    renderer.setAnimationLoop(null);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    delete canvas.dataset.live;
  }, { once: true });
}
