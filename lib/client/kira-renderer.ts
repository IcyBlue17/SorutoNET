export interface KiraTextureSource {
  url?: string;
  fallback?: string;
}

export interface KiraFrameSources {
  main: KiraTextureSource;
  mask: KiraTextureSource;
  pattern: KiraTextureSource;
  ramp: KiraTextureSource;
}

const FRAME_WIDTH = 1080;
const FRAME_HEIGHT = 452;

const VERTEX_SHADER = `
attribute vec2 aPos;
varying vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Faithful port of the fragment program compiled from the game's
// "RD3FX/FX/hy/FX_Frame" shader with the material FX_Frame defaults.
const FRAGMENT_SHADER = `
precision highp float;
varying vec2 vUV;
uniform sampler2D uMainTex;
uniform sampler2D uSubTex;
uniform sampler2D uPatternTex;
uniform sampler2D uRampTex;
uniform float uTime;

const vec4 kColor = vec4(1.0);
const float kRotation = 160.0;
const float kLoopCicle = 3.0;
const float kLoopThickness = 0.7;
const float kLoopThicknessPattern = 0.7;
const float kOffsetByMain = 0.25;
const float kOffsetByPattern = 3.5;
const float kOffsetByPatternTiming = 0.35;
const float kOverlayBlendMain = 0.1;
const float kOverlayBlendPattern = 4.5;
const float kAlphaBlendBlack = 0.0;
const float kHalf = 0.501960814;

vec3 overlayBlend(vec3 base, vec3 blend) {
  vec3 low = 2.0 * base * blend;
  vec3 high = 1.0 - 2.0 * (1.0 - base) * (1.0 - blend);
  return clamp(mix(low, high, step(0.5, base)), 0.0, 1.0);
}

void main() {
  vec2 uv = vUV;

  // r0.x: rotated, time-scrolled loop coordinate.
  float angle = radians(kRotation);
  float loopCoord = ((uv.x - 0.5) * cos(angle) + (uv.y - 0.5) * sin(angle) + uTime + 0.5) / kLoopCicle;

  // Pattern texture drives the shimmer shape.
  vec4 patternTexel = texture2D(uPatternTex, uv);
  vec3 patternOffset = 1.0 + kOffsetByPattern * (patternTexel.rgb - 1.0);

  // Source frame and mask (both sampled with _MainTex_ST = identity).
  vec4 mainTexel = texture2D(uMainTex, uv);
  vec4 subTexel = texture2D(uSubTex, uv);
  vec3 subRgb = clamp(subTexel.rgb, 0.0, 1.0);

  vec3 loopMain = mainTexel.rgb * kOffsetByMain;
  vec3 patternLoop = loopMain * patternOffset + kOffsetByPatternTiming + loopCoord;
  vec3 mainLoop = mainTexel.rgb * kOffsetByMain + loopCoord;

  vec3 tMain = clamp((1.0 - fract(mainLoop)) * kLoopCicle / kLoopThickness, 0.0, 1.0);
  vec3 tPattern = clamp((1.0 - fract(patternLoop)) * kLoopCicle / kLoopThicknessPattern, 0.0, 1.0);

  // Ramp lookup: each channel samples the rainbow ramp at its own coordinate.
  vec4 rampP0 = texture2D(uRampTex, vec2(tPattern.x, 0.5));
  vec4 rampP1 = texture2D(uRampTex, vec2(tPattern.y, 0.5));
  vec4 rampP2 = texture2D(uRampTex, vec2(tPattern.z, 0.5));
  vec3 rampPatternRgb = vec3(rampP0.r, rampP1.g, rampP2.b) * kColor.rgb - kHalf;
  float rampPatternAlpha = (rampP2.a + (rampP0.a + rampP1.a)) / 3.0;

  vec4 rampM0 = texture2D(uRampTex, vec2(tMain.x, 0.5));
  vec4 rampM1 = texture2D(uRampTex, vec2(tMain.y, 0.5));
  vec4 rampM2 = texture2D(uRampTex, vec2(tMain.z, 0.5));
  vec3 rampMainRgb = vec3(rampM0.r, rampM1.g, rampM2.b) * kColor.rgb - kHalf;
  float rampMainAlpha = (rampM2.a + (rampM0.a + rampM1.a)) / 3.0;

  float alphaMax = clamp(max(rampPatternAlpha, rampMainAlpha), 0.0, 1.0);
  vec3 patternColor = (rampPatternAlpha * kOverlayBlendPattern) * rampPatternRgb + kHalf;
  vec3 mainColor = (rampMainAlpha * kOverlayBlendMain) * rampMainRgb + kHalf;

  // _AlphaBlend_Black = 0, so the base color resolves to the main frame.
  vec3 baseColor = mix(
    mainTexel.rgb,
    mainTexel.rgb * (1.0 - alphaMax),
    kAlphaBlendBlack
  );
  vec3 blended = overlayBlend(baseColor, mainColor);
  blended = overlayBlend(blended, patternColor);

  vec3 rgb = mix(blended, mainTexel.rgb, subRgb);
  gl_FragColor = vec4(rgb, mainTexel.a);
}
`;

interface TextureEntry {
  texture: WebGLTexture | null;
  ready: boolean;
  failed: boolean;
}

interface FrameEntry {
  id: number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  sources: KiraFrameSources;
  visible: boolean;
  drawn: boolean;
  onFirstFrame?: () => void;
  observer: IntersectionObserver | null;
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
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

class KiraRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGLRenderingContext;
  private readonly program: WebGLProgram;
  private readonly uTime: WebGLUniformLocation | null;
  private readonly textures = new Map<string, TextureEntry>();
  private readonly entries = new Set<FrameEntry>();
  private readonly reducedMotionQuery: MediaQueryList | null;
  private raf = 0;
  private lastTick = 0;
  private dirty = true;

  private constructor(canvas: HTMLCanvasElement, gl: WebGLRenderingContext, program: WebGLProgram) {
    this.canvas = canvas;
    this.gl = gl;
    this.program = program;
    this.uTime = gl.getUniformLocation(program, "uTime");
    this.reducedMotionQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program, "uMainTex"), 0);
    gl.uniform1i(gl.getUniformLocation(program, "uSubTex"), 1);
    gl.uniform1i(gl.getUniformLocation(program, "uPatternTex"), 2);
    gl.uniform1i(gl.getUniformLocation(program, "uRampTex"), 3);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
  }

  static create(): KiraRenderer | null {
    if (typeof document === "undefined") return null;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = FRAME_WIDTH;
      canvas.height = FRAME_HEIGHT;
      const gl = canvas.getContext("webgl", {
        alpha: true,
        premultipliedAlpha: false,
        preserveDrawingBuffer: true,
        antialias: false,
        depth: false,
        stencil: false,
      });
      if (!gl) return null;
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      if (!vs || !fs) return null;
      const program = gl.createProgram();
      if (!program) return null;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return new KiraRenderer(canvas, gl, program);
    } catch {
      return null;
    }
  }

  register(
    id: number,
    canvas: HTMLCanvasElement,
    sources: KiraFrameSources,
    onFirstFrame?: () => void,
  ): () => void {
    const ctx = canvas.getContext("2d");
    if (!ctx) return () => {};

    const entry: FrameEntry = {
      id,
      canvas,
      ctx,
      sources,
      visible: typeof IntersectionObserver !== "function",
      drawn: false,
      onFirstFrame,
      observer: null,
    };

    if (typeof IntersectionObserver === "function") {
      const observer = new IntersectionObserver(
        (records) => {
          const record = records[records.length - 1];
          if (!record) return;
          if (record.isIntersecting && !entry.visible) this.dirty = true;
          entry.visible = record.isIntersecting;
        },
        { rootMargin: "80px" },
      );
      observer.observe(canvas);
      entry.observer = observer;
    }

    this.entries.add(entry);
    this.dirty = true;
    this.ensureLoop();

    return () => {
      entry.observer?.disconnect();
      this.entries.delete(entry);
    };
  }

  /** Forces a redraw (used after a canvas is resized, and for reduced motion). */
  invalidate(): void {
    this.dirty = true;
    for (const entry of this.entries) entry.drawn = false;
  }

  private ensureLoop(): void {
    if (this.raf) return;
    this.lastTick = 0;
    this.raf = window.requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    if (this.entries.size === 0) {
      this.raf = 0;
      return;
    }
    this.raf = window.requestAnimationFrame(this.tick);
    if (typeof document !== "undefined" && document.hidden) return;
    if (now - this.lastTick < 33) return;
    this.lastTick = now;

    const reducedMotion = this.reducedMotionQuery?.matches ?? false;
    if (reducedMotion && !this.dirty) return;
    this.dirty = false;

    const groups = new Map<number, FrameEntry[]>();
    for (const entry of this.entries) {
      if (!entry.visible || !entry.canvas.isConnected) continue;
      if (reducedMotion && entry.drawn) continue;
      const list = groups.get(entry.id);
      if (list) list.push(entry);
      else groups.set(entry.id, [entry]);
    }
    if (groups.size === 0) return;

    const time = reducedMotion ? 1.15 : now / 1000;
    for (const [id, entries] of groups) {
      if (!this.renderFrame(id, time, entries[0].sources)) continue;
      for (const entry of entries) {
        const { canvas, ctx } = entry;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(this.canvas, 0, 0, canvas.width, canvas.height);
        if (!entry.drawn) {
          entry.drawn = true;
          entry.onFirstFrame?.();
        }
      }
    }
  };

  private getTexture(source: KiraTextureSource): TextureEntry {
    const key = source.url || source.fallback;
    if (!key) return { texture: null, ready: false, failed: true };
    let entry = this.textures.get(key);
    if (entry) return entry;
    entry = { texture: null, ready: false, failed: false };
    this.textures.set(key, entry);
    const target = entry;

    const load = (src: string | undefined, isFallback: boolean) => {
      if (!src) {
        target.failed = true;
        return;
      }
      const retryFallback = () => {
        if (!isFallback && source.fallback && source.fallback !== src) {
          load(source.fallback, true);
        } else {
          target.failed = true;
        }
      };
      const image = new Image();
      image.decoding = "async";
      // CDN textures are cross-origin; without CORS mode WebGL texImage2D rejects them.
      image.crossOrigin = "anonymous";
      image.onload = () => {
        try {
          const texture = this.gl.createTexture();
          if (!texture) {
            retryFallback();
            return;
          }
          this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
          this.gl.texImage2D(
            this.gl.TEXTURE_2D,
            0,
            this.gl.RGBA,
            this.gl.RGBA,
            this.gl.UNSIGNED_BYTE,
            image,
          );
          this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
          this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
          this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR);
          this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
          target.texture = texture;
          target.ready = true;
          this.dirty = true;
        } catch {
          retryFallback();
        }
      };
      image.onerror = retryFallback;
      image.src = src;
    };
    load(source.url || source.fallback, !source.url || source.url === source.fallback);
    return entry;
  }

  private renderFrame(id: number, time: number, sources: KiraFrameSources): boolean {
    const ramp = this.getTexture(sources.ramp);
    const main = this.getTexture(sources.main);
    const mask = this.getTexture(sources.mask);
    const pattern = this.getTexture(sources.pattern);
    if (!ramp.ready || !main.ready || !mask.ready || !pattern.ready) return false;
    if (!ramp.texture || !main.texture || !mask.texture || !pattern.texture) return false;

    const gl = this.gl;
    gl.viewport(0, 0, FRAME_WIDTH, FRAME_HEIGHT);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniform1f(this.uTime, time);

    const bind = (unit: number, texture: WebGLTexture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    };
    bind(0, main.texture);
    bind(1, mask.texture);
    bind(2, pattern.texture);
    bind(3, ramp.texture);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }
}

let renderer: KiraRenderer | null | undefined;

export function getKiraRenderer(): KiraRenderer | null {
  if (renderer === undefined) {
    renderer = KiraRenderer.create();
  }
  return renderer;
}
