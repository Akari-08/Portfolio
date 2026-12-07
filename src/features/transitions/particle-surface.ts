const floatsPerDot = 8;

interface Renderer {
  canvas: HTMLCanvasElement;
  draw(dots: Float32Array): void;
  dispose(): void;
}

function canvasFor(width: number, height: number, ratio: number) {
  const canvas = document.createElement('canvas');
  canvas.className = 'flight-grains';
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  return canvas;
}

function webGLSurface(canvas: HTMLCanvasElement, width: number, height: number, ratio: number): Renderer | undefined {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return;

  const vertex = gl.createShader(gl.VERTEX_SHADER);
  const fragment = gl.createShader(gl.FRAGMENT_SHADER);
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  if (!vertex || !fragment || !program || !buffer) return;
  const dispose = () => {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };

  gl.shaderSource(vertex, `
    attribute vec4 point;
    attribute vec4 color;
    uniform vec2 viewport;
    uniform float density;
    varying vec4 ink;
    varying float softness;
    void main() {
      vec2 normalized = point.xy / viewport;
      gl_Position = vec4(normalized.x * 2.0 - 1.0, 1.0 - normalized.y * 2.0, 0.0, 1.0);
      gl_PointSize = max(1.0, point.z * density);
      ink = color;
      softness = point.w;
    }
  `);
  gl.shaderSource(fragment, `
    precision mediump float;
    varying vec4 ink;
    varying float softness;
    void main() {
      float r = distance(gl_PointCoord, vec2(0.5)) * 2.0;
      float edge = mix(0.24, 0.93, softness);
      gl_FragColor = vec4(ink.rgb, ink.a * (1.0 - smoothstep(1.0 - edge, 1.0, r)));
    }
  `);
  gl.compileShader(vertex);
  gl.compileShader(fragment);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose();
    return;
  }

  gl.useProgram(program);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(gl.getUniformLocation(program, 'viewport'), width, height);
  gl.uniform1f(gl.getUniformLocation(program, 'density'), ratio);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const stride = floatsPerDot * Float32Array.BYTES_PER_ELEMENT;
  const point = gl.getAttribLocation(program, 'point');
  const color = gl.getAttribLocation(program, 'color');
  gl.enableVertexAttribArray(point);
  gl.enableVertexAttribArray(color);
  gl.vertexAttribPointer(point, 4, gl.FLOAT, false, stride, 0);
  gl.vertexAttribPointer(color, 4, gl.FLOAT, false, stride, stride / 2);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    canvas,
    draw(dots) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, dots, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, dots.length / floatsPerDot);
    },
    dispose,
  };
}

export function createParticleSurface(width: number, height: number): Renderer | undefined {
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  const gpu = webGLSurface(canvasFor(width, height, ratio), width, height, ratio);
  if (gpu) return gpu;

  const canvas = canvasFor(width, height, ratio);
  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(ratio, ratio);
  const haze = canvasFor(24, 24, 1);
  const brush = haze.getContext('2d');
  if (brush) {
    const halo = brush.createRadialGradient(12, 12, 0, 12, 12, 12);
    halo.addColorStop(0, '#9defd0');
    halo.addColorStop(0.45, '#53d9b680');
    halo.addColorStop(1, '#53d9b600');
    brush.fillStyle = halo;
    brush.fillRect(0, 0, 24, 24);
  }
  const colors = new Map<number, string>();

  return {
    canvas,
    draw(dots) {
      context.clearRect(0, 0, width, height);
      for (let i = 0; i < dots.length; i += floatsPerDot) {
        const x = dots[i];
        const y = dots[i + 1];
        const size = dots[i + 2];
        const softness = dots[i + 3];
        const alpha = dots[i + 7];
        if (alpha < 0.035 || x < -8 || x > width + 8 || y < -8 || y > height + 8) continue;
        context.globalAlpha = alpha;
        if (softness > 0.18 && brush) {
          context.drawImage(haze, x - size / 2, y - size / 2, size, size);
        } else {
          const red = Math.round(dots[i + 4] * 255);
          const green = Math.round(dots[i + 5] * 255);
          const blue = Math.round(dots[i + 6] * 255);
          const key = red * 65536 + green * 256 + blue;
          let color = colors.get(key);
          if (!color) {
            color = `rgb(${red} ${green} ${blue})`;
            colors.set(key, color);
          }
          context.fillStyle = color;
          context.fillRect(x - size / 2, y - size / 2, size, size);
        }
      }
      context.globalAlpha = 1;
    },
    dispose() {},
  };
}
