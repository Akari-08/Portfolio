import {
  BufferGeometry, Float32BufferAttribute, OrthographicCamera, Points, Scene, ShaderMaterial, WebGLRenderer,
} from 'three';
import { grainColors, grains } from './ridge';

export function createLiveRidge(canvas: HTMLCanvasElement, container: HTMLElement, signal: AbortSignal) {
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
    uniforms: { elapsed: { value: 0 }, sizeScale: { value: 1 } },
    vertexShader: `
      attribute vec3 tint;
      attribute vec3 grain;
      varying vec3 ink;
      varying vec2 style;
      uniform float elapsed;
      uniform float sizeScale;
      void main() {
        vec3 drift = position;
        drift.y += sin(position.x * 5.0 - elapsed * 0.65) * 0.0055;
        drift.x += sin(position.y * 9.0 + elapsed * 0.55) * 0.002;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(drift, 1.0);
        gl_PointSize = max(1.0, grain.x * sizeScale);
        ink = tint;
        style = grain.yz;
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

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = container;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    material.uniforms.sizeScale.value = 2 * ratio * Math.max(0.66, Math.min(width / 680, 1.5));
  };

  resize();
  renderer.render(scene, camera);
  canvas.dataset.live = '';
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  const started = performance.now();
  let visible = true;
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
  visibility.observe(container);
  renderer.setAnimationLoop((time) => {
    if (!visible) return;
    material.uniforms.elapsed.value = (time - started) / 1000;
    renderer.render(scene, camera);
  });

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
