import {
  LiquidMetalShapes,
  ShaderFitOptions,
  getShaderColorFromString,
  liquidMetalFragmentShader,
  toProcessedLiquidMetal,
} from '@paper-design/shaders';
import { STAR_LOGO_SVG_URI } from './stellar-math.js';

/**
 * Compatible Paper Shaders vertex shader source (Apache-2.0, @paper-design/shaders).
 * Declared locally because package.json exports only the root module entry point.
 */
const PAPER_VERTEX_SHADER = `#version 300 es
precision mediump float;

layout(location = 0) in vec4 a_position;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_imageAspectRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

out vec2 v_objectUV;
out vec2 v_objectBoxSize;
out vec2 v_responsiveUV;
out vec2 v_responsiveBoxGivenSize;
out vec2 v_patternUV;
out vec2 v_patternBoxSize;
out vec2 v_imageUV;

vec3 getBoxSize(float boxRatio, vec2 givenBoxSize) {
  vec2 box = vec2(0.);
  box.x = boxRatio * min(givenBoxSize.x / boxRatio, givenBoxSize.y);
  float noFitBoxWidth = box.x;
  if (u_fit == 1.) {
    box.x = boxRatio * min(u_resolution.x / boxRatio, u_resolution.y);
  } else if (u_fit == 2.) {
    box.x = boxRatio * max(u_resolution.x / boxRatio, u_resolution.y);
  }
  box.y = box.x / boxRatio;
  return vec3(box, noFitBoxWidth);
}

void main() {
  gl_Position = a_position;

  vec2 uv = gl_Position.xy * .5;
  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  vec2 givenBoxSize = vec2(u_worldWidth, u_worldHeight);
  givenBoxSize = max(givenBoxSize, vec2(1.)) * u_pixelRatio;
  float r = u_rotation * 3.14159265358979323846 / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);

  float fixedRatio = 1.;
  vec2 fixedRatioBoxGivenSize = vec2(
    (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
    (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );

  v_objectBoxSize = getBoxSize(fixedRatio, fixedRatioBoxGivenSize).xy;
  vec2 objectWorldScale = u_resolution.xy / v_objectBoxSize;

  v_objectUV = uv;
  v_objectUV *= objectWorldScale;
  v_objectUV += boxOrigin * (objectWorldScale - 1.);
  v_objectUV += graphicOffset;
  v_objectUV /= u_scale;
  v_objectUV = graphicRotation * v_objectUV;

  v_responsiveBoxGivenSize = vec2(
    (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
    (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  float responsiveRatio = v_responsiveBoxGivenSize.x / v_responsiveBoxGivenSize.y;
  vec2 responsiveBoxSize = getBoxSize(responsiveRatio, v_responsiveBoxGivenSize).xy;
  vec2 responsiveBoxScale = u_resolution.xy / responsiveBoxSize;

  v_responsiveUV = uv;
  v_responsiveUV *= responsiveBoxScale;
  v_responsiveUV += boxOrigin * (responsiveBoxScale - 1.);
  v_responsiveUV += graphicOffset;
  v_responsiveUV /= u_scale;
  v_responsiveUV.x *= responsiveRatio;
  v_responsiveUV = graphicRotation * v_responsiveUV;
  v_responsiveUV.x /= responsiveRatio;

  float patternBoxRatio = givenBoxSize.x / givenBoxSize.y;
  vec2 patternBoxGivenSize = vec2(
    (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
    (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  patternBoxRatio = patternBoxGivenSize.x / patternBoxGivenSize.y;

  vec3 boxSizeData = getBoxSize(patternBoxRatio, patternBoxGivenSize);
  v_patternBoxSize = boxSizeData.xy;
  float patternBoxNoFitBoxWidth = boxSizeData.z;
  vec2 patternBoxScale = u_resolution.xy / v_patternBoxSize;

  v_patternUV = uv;
  v_patternUV += graphicOffset / patternBoxScale;
  v_patternUV += boxOrigin;
  v_patternUV -= boxOrigin / patternBoxScale;
  v_patternUV *= u_resolution.xy;
  v_patternUV /= u_pixelRatio;
  if (u_fit > 0.) {
    v_patternUV *= (patternBoxNoFitBoxWidth / v_patternBoxSize.x);
  }
  v_patternUV /= u_scale;
  v_patternUV = graphicRotation * v_patternUV;
  v_patternUV += boxOrigin / patternBoxScale;
  v_patternUV -= boxOrigin;
  v_patternUV *= .01;

  vec2 imageBoxSize;
  if (u_fit == 1.) {
    imageBoxSize.x = min(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else if (u_fit == 2.) {
    imageBoxSize.x = max(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else {
    imageBoxSize.x = min(10.0, 10.0 / u_imageAspectRatio * u_imageAspectRatio);
  }
  imageBoxSize.y = imageBoxSize.x / u_imageAspectRatio;
  vec2 imageBoxScale = u_resolution.xy / imageBoxSize;

  v_imageUV = uv;
  v_imageUV *= imageBoxScale;
  v_imageUV += boxOrigin * (imageBoxScale - 1.);
  v_imageUV += graphicOffset;
  v_imageUV /= u_scale;
  v_imageUV.x *= u_imageAspectRatio;
  v_imageUV = graphicRotation * v_imageUV;
  v_imageUV.x /= u_imageAspectRatio;

  v_imageUV += .5;
  v_imageUV.y = 1. - v_imageUV.y;
}`;

const LOGO_THEMES = {
  chrome: {
    colorBack: '#00000000',
    colorTint: '#abb4c2',
    softness: 0.16,
    repetition: 3.1,
    shiftRed: 0.42,
    shiftBlue: 0.36,
    distortion: 0.16,
    contour: 0.6,
    angle: 95,
    scale: 0.94,
    speed: 0.85,
  },
  cobalt: {
    colorBack: '#00000000',
    colorTint: '#d1e3dd',
    softness: 0.22,
    repetition: 2.2,
    shiftRed: 0.3,
    shiftBlue: 0.14,
    distortion: 0.11,
    contour: 0.54,
    angle: 100,
    scale: 0.94,
    speed: 0.72,
  },
  obsidian: {
    colorBack: '#00000000',
    colorTint: '#111114',
    softness: 0.24,
    repetition: 2.0,
    shiftRed: 0.14,
    shiftBlue: 0.08,
    distortion: 0.09,
    contour: 0.58,
    angle: 105,
    scale: 0.96,
    speed: 0.65,
  },
  finale: {
    colorBack: '#00000000',
    colorTint: '#b4bdc9',
    softness: 0.14,
    repetition: 3.1,
    shiftRed: 0.42,
    shiftBlue: 0.36,
    distortion: 0.14,
    contour: 0.62,
    angle: 92,
    scale: 0.94,
    speed: 0.84,
  },
};

let processedMaskPromise = null;

function getProcessedLogoMask() {
  if (!processedMaskPromise) {
    processedMaskPromise = toProcessedLiquidMetal(STAR_LOGO_SVG_URI)
      .then((res) => res?.imageData || null)
      .catch(() => null);
  }
  return processedMaskPromise;
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createShaderProgram(gl, vertSrc, fragSrc) {
  const format = gl.getShaderPrecisionFormat?.(gl.FRAGMENT_SHADER, gl.MEDIUM_FLOAT);
  const needsHighP = format && format.precision < 23;
  const vSrc = needsHighP
    ? vertSrc.replace(/precision\s+(lowp|mediump)\s+float;/g, 'precision highp float;')
    : vertSrc;
  const fSrc = needsHighP
    ? fragSrc
        .replace(/precision\s+(lowp|mediump)\s+float/g, 'precision highp float')
        .replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g, '$1 highp $3')
    : fragSrc;

  const vert = compileShader(gl, gl.VERTEX_SHADER, vSrc);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fSrc);
  if (!vert || !frag) return null;

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    return null;
  }
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  gl.detachShader(program, vert);
  gl.detachShader(program, frag);
  gl.deleteShader(vert);
  gl.deleteShader(frag);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

export function isLowPowerDevice() {
  if (typeof window === 'undefined') return false;
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const narrow = (window.innerWidth || 1280) <= 820;
  const lowCores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4;
  const lowMem = typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4;
  const saveData = Boolean(typeof navigator !== 'undefined' && navigator.connection?.saveData);
  return Boolean(coarse || narrow || lowCores || lowMem || saveData);
}

/**
 * Mounts a strict-CSP WebGL2 Paper LiquidMetal shader into a container element.
 * Injects zero <style> tags and zero blob: URLs.
 */
export function mountPaperLogo(host, { theme = 'chrome', reducedMotion = false, lowPower = false } = {}) {
  if (!host || host.dataset.paperMounted === '1') return null;
  if (typeof WebGL2RenderingContext === 'undefined') return null;
  if (lowPower && (host.classList.contains('wave-star-bg') || host.classList.contains('deck-front-star'))) {
    return null;
  }

  const canvas = host.ownerDocument.createElement('canvas');
  canvas.className = 'paper-logo-canvas';
  canvas.setAttribute('aria-hidden', 'true');

  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
  });
  if (!gl) return null;

  const program = createShaderProgram(gl, PAPER_VERTEX_SHADER, liquidMetalFragmentShader);
  if (!program) return null;

  host.dataset.paperMounted = '1';
  host.classList.add('paper-logo-host');
  host.prepend(canvas);

  gl.useProgram(program);

  const posLoc = gl.getAttribLocation(program, 'a_position');
  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uniformNames = [
    'u_resolution',
    'u_pixelRatio',
    'u_imageAspectRatio',
    'u_originX',
    'u_originY',
    'u_worldWidth',
    'u_worldHeight',
    'u_fit',
    'u_scale',
    'u_rotation',
    'u_offsetX',
    'u_offsetY',
    'u_image',
    'u_time',
    'u_colorBack',
    'u_colorTint',
    'u_softness',
    'u_repetition',
    'u_shiftRed',
    'u_shiftBlue',
    'u_distortion',
    'u_contour',
    'u_angle',
    'u_shape',
    'u_isImage',
  ];
  const loc = Object.fromEntries(uniformNames.map((n) => [n, gl.getUniformLocation(program, n)]));

  const preset = LOGO_THEMES[theme] || LOGO_THEMES.chrome;
  gl.uniform1f(loc.u_originX, 0.5);
  gl.uniform1f(loc.u_originY, 0.5);
  gl.uniform1f(loc.u_worldWidth, 0);
  gl.uniform1f(loc.u_worldHeight, 0);
  gl.uniform1f(loc.u_fit, ShaderFitOptions.contain);
  gl.uniform1f(loc.u_scale, preset.scale);
  gl.uniform1f(loc.u_rotation, 0);
  gl.uniform1f(loc.u_offsetX, 0);
  gl.uniform1f(loc.u_offsetY, 0);
  gl.uniform1f(loc.u_imageAspectRatio, 1);

  gl.uniform4fv(loc.u_colorBack, getShaderColorFromString(preset.colorBack));
  gl.uniform4fv(loc.u_colorTint, getShaderColorFromString(preset.colorTint));
  gl.uniform1f(loc.u_softness, preset.softness);
  gl.uniform1f(loc.u_repetition, preset.repetition);
  gl.uniform1f(loc.u_shiftRed, preset.shiftRed);
  gl.uniform1f(loc.u_shiftBlue, preset.shiftBlue);
  gl.uniform1f(loc.u_distortion, preset.distortion);
  gl.uniform1f(loc.u_contour, preset.contour);
  gl.uniform1f(loc.u_angle, preset.angle);
  gl.uniform1f(loc.u_shape, LiquidMetalShapes.diamond);
  gl.uniform1i(loc.u_isImage, 0);
  gl.clearColor(0, 0, 0, 0);

  let disposed = false;
  let texture = null;
  let rafId = null;
  let visible = false;
  let baseSpeed = reducedMotion ? 0 : preset.speed;
  let speedBoost = 1;
  let elapsedMs = 2400;
  let lastTick = performance.now();
  let lastDrawAt = 0;
  const minFrameIntervalMs = lowPower ? 34 : 23;

  function isHostShown() {
    return visible && !host.ownerDocument.hidden && !host.closest('[hidden]');
  }

  function resizeCanvas() {
    if (disposed) return;
    const cssW = Math.max(16, Math.round(host.clientWidth || 34));
    const cssH = Math.max(16, Math.round(host.clientHeight || 34));
    const maxDpr = lowPower ? 1.15 : 1.55;
    const rawDpr = Math.min(maxDpr, Math.max(1, window.devicePixelRatio || 1));
    const maxPx = lowPower ? 220 : 340;
    const clampScale = Math.min(1, maxPx / Math.max(cssW * rawDpr, cssH * rawDpr));
    const pixelRatio = rawDpr * clampScale;
    const pxW = Math.max(16, Math.round(cssW * pixelRatio));
    const pxH = Math.max(16, Math.round(cssH * pixelRatio));
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
      gl.viewport(0, 0, pxW, pxH);
      gl.useProgram(program);
      gl.uniform2f(loc.u_resolution, pxW, pxH);
      gl.uniform1f(loc.u_pixelRatio, pixelRatio);
      renderOnce();
    }
  }

  function renderOnce() {
    if (disposed) return;
    gl.useProgram(program);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(loc.u_time, elapsedMs * 0.001);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function drawFrame(now) {
    if (disposed) return;
    const activeSpeed = isHostShown() ? baseSpeed * speedBoost : 0;
    if (activeSpeed === 0) {
      rafId = null;
      return;
    }
    if (now - lastDrawAt >= minFrameIntervalMs) {
      const dt = Math.min(80, Math.max(0, now - lastTick));
      lastTick = now;
      lastDrawAt = now;
      elapsedMs += dt * activeSpeed;
      renderOnce();
    }
    rafId = requestAnimationFrame(drawFrame);
  }

  function syncLoop() {
    if (disposed) return;
    const shouldAnimate = isHostShown() && baseSpeed * speedBoost !== 0;
    if (shouldAnimate && rafId === null) {
      lastTick = performance.now();
      rafId = requestAnimationFrame(drawFrame);
    } else if (!shouldAnimate && rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  visible = true;
  resizeCanvas();
  host.classList.add('has-paper-shader');

  getProcessedLogoMask().then((imageData) => {
    if (disposed || !imageData) return;
    gl.useProgram(program);
    texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imageData);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(loc.u_image, 0);
    gl.uniform1f(loc.u_imageAspectRatio, imageData.width / Math.max(1, imageData.height));
    gl.uniform1i(loc.u_isImage, 1);
    renderOnce();
  });

  const resizeObserver =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resizeCanvas) : null;
  resizeObserver?.observe(host);

  const intersectionObserver =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            visible = Boolean(entries[0]?.isIntersecting);
            syncLoop();
          },
          { threshold: 0.01 }
        )
      : null;
  intersectionObserver?.observe(host);

  const onVisibility = () => syncLoop();
  host.ownerDocument.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('hashchange', onVisibility);

  renderOnce();
  syncLoop();

  return {
    host,
    theme,
    setBoost(multiplier) {
      speedBoost = Math.max(0.2, Math.min(3, multiplier));
      syncLoop();
    },
    setReducedMotion(isReduced) {
      baseSpeed = isReduced ? 0 : preset.speed;
      syncLoop();
      if (isReduced) renderOnce();
    },
    destroy() {
      disposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      host.ownerDocument.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('hashchange', onVisibility);
      if (texture) gl.deleteTexture(texture);
      gl.deleteBuffer(posBuf);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
      host.classList.remove('has-paper-shader');
      delete host.dataset.paperMounted;
    },
  };
}

export function setupPaperLogos(root = document) {
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const lowPower = isLowPowerDevice();
  const hosts = Array.from(root.querySelectorAll('[data-paper-logo]'));
  const instances = hosts
    .map((el) =>
      mountPaperLogo(el, {
        theme: el.dataset.paperLogo || 'chrome',
        reducedMotion: Boolean(mq?.matches),
        lowPower,
      })
    )
    .filter(Boolean);

  const onMediaChange = (event) => {
    for (const item of instances) item.setReducedMotion(event.matches);
  };
  mq?.addEventListener?.('change', onMediaChange);

  return {
    instances,
    destroy() {
      mq?.removeEventListener?.('change', onMediaChange);
      for (const item of instances) item.destroy();
    },
  };
}
