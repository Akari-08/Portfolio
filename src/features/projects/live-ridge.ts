import {
  BufferGeometry, Float32BufferAttribute, OrthographicCamera, Points, Scene, ShaderMaterial, Vector2, Vector4, WebGLRenderer,
} from 'three';
import { reducedMotion, watchMedia, type PointerField } from '../motion/pointer';
import { liquidField, liquidVertex } from '../motion/liquid';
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

  const material = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      elapsed: { value: 0 },
      sizeScale: { value: 1 },
      viewport: { value: new Vector2(1, 1) },
      liquidCenters: { value: new Vector4() },
      liquidDirection: { value: new Vector4() },
      liquidGeometry: { value: new Vector2(1, 0) },
    },
    vertexShader: `
      attribute vec3 tint;
      attribute vec3 grain;
      varying vec3 ink;
      varying vec2 style;
      uniform float elapsed;
      uniform float sizeScale;
      uniform vec2 viewport;
      ${liquidVertex}

      void main() {
        vec3 drift = position;
        drift.y += sin(position.x * 5.0 - elapsed * 0.65) * 0.0055;
        drift.x += sin(position.y * 9.0 + elapsed * 0.55) * 0.002;
        float push = 0.0;
        if (liquidDirection.w > 0.001) {
          vec2 pixel = (drift.xy * vec2(0.5, -0.5) + 0.5) * viewport;
          vec2 tilt = (0.5 - clamp(liquidCenters.xy / viewport, 0.0, 1.0)) * vec2(13.0, 9.0);
          pixel += tilt * (0.55 + grain.z) * liquidDirection.w;
          vec3 moved = liquidPoint(pixel, grain.z);
          push = moved.z;
          drift.xy = (moved.xy / viewport - 0.5) * vec2(2.0, -2.0);
        }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(drift, 1.0);
        gl_PointSize = max(1.0, grain.x * sizeScale * (1.0 + push * 0.42));
        ink = mix(tint, vec3(0.73, 1.0, 0.92), push * 0.28);
        style = vec2(min(1.0, grain.y * (1.0 + push * 1.24)), grain.z);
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

  let reach = 1;
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = container;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    material.uniforms.sizeScale.value = 2 * ratio * Math.max(0.66, Math.min(width / 680, 1.5));
    material.uniforms.viewport.value.set(Math.max(1, width), Math.max(1, height));
    reach = ridgeRadius(width, height);
  };

  resize();
  renderer.render(scene, camera);
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  const started = performance.now();
  let visible = true;
  const paint = (time: number) => {
    const input = pointer();
    if (input) {
      const liquid = liquidField(input, reach, time / 1000);
      material.uniforms.liquidCenters.value.set(liquid.x, liquid.y, liquid.tailX, liquid.tailY);
      material.uniforms.liquidDirection.value.set(liquid.axisX, liquid.axisY, liquid.speed, liquid.strength);
      material.uniforms.liquidGeometry.value.set(liquid.radius, liquid.phase % (Math.PI * 2 * 100));
    } else {
      material.uniforms.liquidDirection.value.w = 0;
    }
    material.uniforms.elapsed.value = (time - started) / 1000;
    renderer.render(scene, camera);
  };
  const update = () => {
    const available = !reducedMotion.matches && !context.isContextLost();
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
