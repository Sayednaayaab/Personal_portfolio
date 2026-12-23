import { signal, signalInk } from '@/lib/signal';
import { useEffect, useRef } from 'react';
import { HERO_NAME, SPLASH_LAND_EVENT, heroFont, heroNameLayout, loadHeroFont, splashIsUp } from '@/lib/heroName';

/** Portrait with its background removed, and the landscape that goes behind it */
const PERSON = '/sayed-cutout.webp';
const HILLS = '/runway.webp';
/** The same view recomposed for screens taller than they are wide */
const HILLS_TALL = '/runway-tall.webp';
/** Must match --background in index.css: the picture sinks into the page below it */
const GROUND = '10, 22, 17';
/** Landmarks in the square cut-out (0..1): top of the hair, middle of the head, where the shoulder leaves the frame */
const HAIR_TOP = 0.135;
const HEAD_X = 0.42;
const SHOULDER = 0.767;
/** Where the hills meet the sky, down each landscape (0..1) */
const RIDGE = 0.487;
const RIDGE_TALL = 0.347;
/** Ripple grid: cells along the long side of the screen */
const GRID = 512;
/** Extra picture painted past every edge, so layers can shift without running out */
const MARGIN = 40;
/** Seconds the jet takes to cross, and the wait between flights */
const FLIGHT = 7;
const FLIGHT_GAP = 13;

type Ctx = CanvasRenderingContext2D;

/** Works out where everything goes on a W x H screen, and returns a painter for each depth layer */
function compose(ctx: Ctx, person: HTMLImageElement, hills: HTMLImageElement, W: number, H: number) {
  const wide = W >= 768;
  const beside = wide && W > H;

  const { size, cap, baseline } = heroNameLayout(ctx, W, H);

  // Sized so the shoulder leaves the frame below the fold; narrow screens crop the sides instead
  const hairY = baseline - cap * (wide ? 0.42 : 0.3);
  const side = Math.min((H - hairY) / (SHOULDER - HAIR_TOP) + 4, W * 1.35);
  const oy = hairY - side * HAIR_TOP;
  let ox = W * (wide ? 0.62 : 0.47) - side * HEAD_X;
  if (oy + side * SHOULDER < H) ox = Math.min(ox, -MARGIN / 2);

  return {
    /** Name's baseline and height, measured up from the bottom of the screen (0..1) */
    base: 1 - baseline / H,
    cap: cap / H,
    hills(c: Ctx) {
      const w = Math.max(W + MARGIN * 2, (H * 1.1 * hills.width) / hills.height);
      const h = (w * hills.height) / hills.width;
      const x = (W - w) / 2;
      // The ridge runs just under the name; on tall screens it sits higher, to stay clear of the words
      const tall = hills.height > hills.width;
      const y = Math.max(tall ? H * 0.33 - h * RIDGE_TALL : H * 0.48 - h * RIDGE, H + MARGIN - h);
      if (y > -MARGIN) c.drawImage(hills, 0, 0, hills.width, 4, x, -MARGIN, w, y + MARGIN + 2);
      c.drawImage(hills, x, y, w, h);
    },
    name(c: Ctx, color: string) {
      c.fillStyle = color;
      c.font = heroFont(size);
      c.textAlign = 'center';
      c.fillText(HERO_NAME, W / 2, baseline);
    },
    person(c: Ctx) {
      c.drawImage(person, ox, oy, side, side);
    },
    /** Evening light on the portrait; needs a canvas with nothing else on it */
    warm(c: Ctx) {
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = 'rgba(255, 138, 60, 0.09)';
      c.fillRect(-MARGIN, -MARGIN, W + MARGIN * 2, H + MARGIN * 2);
      c.globalCompositeOperation = 'source-over';
    },
    // The airfield darkens into the page. On wide screens the words sit beside the portrait,
    // so the shade leans to their side and the shirt stays lit.
    shade(c: Ctx) {
      const bottom = Math.min(H, oy + side);
      const from = bottom * (beside ? 0.7 : 0.52);
      const fade = c.createLinearGradient(0, from, 0, bottom);
      fade.addColorStop(0, `rgba(${GROUND}, 0)`);
      fade.addColorStop(0.45, `rgba(${GROUND}, ${beside ? 0.3 : 0.72})`);
      fade.addColorStop(1, `rgba(${GROUND}, 1)`);
      c.fillStyle = fade;
      c.fillRect(-2, from, W + 4, H);
      if (!beside) return;
      c.save();
      c.translate(W * 0.2, H * 0.95);
      c.scale(W * 0.42, H * 0.55);
      const pool = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      pool.addColorStop(0, `rgba(${GROUND}, 0.85)`);
      pool.addColorStop(0.55, `rgba(${GROUND}, 0.6)`);
      pool.addColorStop(1, `rgba(${GROUND}, 0)`);
      c.fillStyle = pool;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    },
  };
}

/** An airliner seen from above, nose to the right */
function paintJet(size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.translate(size / 2, size / 2);
  c.scale(size / 108, size / 108);
  c.fillStyle = '#fff';
  c.beginPath();
  c.moveTo(50, 0);
  c.bezierCurveTo(48, -4, 42, -5, 36, -5);
  c.lineTo(-34, -4.5);
  c.quadraticCurveTo(-46, -3, -50, 0);
  c.quadraticCurveTo(-46, 3, -34, 4.5);
  c.lineTo(36, 5);
  c.bezierCurveTo(42, 5, 48, 4, 50, 0);
  c.fill();
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(16, s * 4);
    c.lineTo(-13, s * 47);
    c.lineTo(-19, s * 48);
    c.lineTo(-9, s * 14);
    c.lineTo(-10, s * 4);
    c.moveTo(-34, s * 3);
    c.lineTo(-46, s * 17);
    c.lineTo(-51, s * 17);
    c.lineTo(-46, s * 2);
    c.fill();
    c.beginPath();
    c.roundRect(2, s * 17 - 2.4, 13, 4.8, 2);
    c.fill();
  }
  return canvas;
}

const VERT = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

// Wave equation on a height field: r = height now, g = height one step ago.
// The second neighbour sum adds a little thickness, which keeps ripples long and silky.
const SIM = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D field; uniform vec2 cell; uniform vec2 a, b; uniform float force, radius, aspect;
float line(vec2 q, vec2 s, vec2 e){
  vec2 d = e - s; float t = clamp(dot(q - s, d) / max(dot(d, d), 1e-6), 0., 1.);
  return length(q - s - d * t);
}
void main(){
  vec2 c = texture(field, uv).rg;
  vec2 n = texture(field, uv + vec2(cell.x, 0.)).rg + texture(field, uv - vec2(cell.x, 0.)).rg
         + texture(field, uv + vec2(0., cell.y)).rg + texture(field, uv - vec2(0., cell.y)).rg - 4. * c;
  float h = c.r + (c.r - c.g) * .994 + n.r * .2 + (n.r - n.g) * .07;
  vec2 k = vec2(aspect, 1.);
  float d = line(uv * k, a * k, b * k) / radius;
  h = h * .996 - force * exp(-d * d);
  o = vec4(clamp(h, -2., 2.), c.r, 0., 1.);
}`;

const DRAW = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D field, hills, name, person, shade, jet;
uniform vec2 cell, fit, look; uniform vec4 plane;
uniform float time, aspect, scroll, intro, base, cap, rise, named;
float H(float x, float y){ return texture(field, uv + vec2(x, y) * cell).r; }
// Screen position to layer position: every layer is painted a little larger than the screen
vec2 at(vec2 p, vec2 shift){ return (p + shift - .5) * fit + .5; }
float easeOut(float t){ t = clamp(t, 0., 1.); return 1. - pow(1. - t, 4.); }
float ink(vec2 p){
  // The name wells up out of the mist as one long wave, left to right
  float up = rise * (1. - easeOut(intro * 1.5 - p.x * .5));
  float a = texture(name, at(p, vec2(0., up * cap * 1.25 + scroll * .5) + look * .006)).a;
  return a * named * mix(1., smoothstep(base - .01, base + cap * .55, p.y), min(up * 5., 1.));
}
vec4 finish(vec3 col){
  vec4 sh = texture(shade, uv);
  // A grain too fine to see stops the mist from banding
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  return vec4(col * (1. - sh.a) + sh.rgb + grain, 1.);
}
void main(){
  // Near: the portrait. Never touched by the water, so it stays pin sharp
  float enter = 1. - easeOut(intro * .8 - .12);
  vec4 p = texture(person, at(uv, vec2(0., enter * .16 + scroll * .12) - look * .008));
  if (p.a > .996) { o = finish(p.rgb); return; }

  vec2 g = vec2(H(1.5, 1.5) + 2. * H(1.5, 0.) + H(1.5, -1.5) - H(-1.5, 1.5) - 2. * H(-1.5, 0.) - H(-1.5, -1.5),
                H(1.5, 1.5) + 2. * H(0., 1.5) + H(-1.5, 1.5) - H(1.5, -1.5) - 2. * H(0., -1.5) - H(-1.5, -1.5)) * .27;
  // A slow swell keeps the surface alive when nobody touches it
  vec2 q = uv * vec2(aspect, 1.);
  g += .006 * vec2(sin(q.y * 7. + time * .8 + sin(q.x * 3. + time * .5)), cos(q.x * 6. - time * .6 + sin(q.y * 4. - time * .4)));
  g *= .3 / max(length(g), .3);
  vec2 bend = g * vec2(.17 / aspect, .17);

  // Far: the hills
  float zoom = 1. + .12 * (1. - easeOut(intro * .7));
  vec3 col = texture(hills, at((uv - .5) / zoom + .5, bend * .5 + vec2(0., scroll * .35) + look * .003)).rgb;

  // Middle: the liquid name, lit from the upper left
  vec3 a = vec3(ink(uv + bend * .96), ink(uv + bend), ink(uv + bend * 1.04));
  col *= mix(vec3(1.), INK_COLOUR, a);
  vec3 nrm = normalize(vec3(-g * 6., 1.));
  float spec = pow(max(dot(nrm, normalize(vec3(-.45, .75, .75))), 0.), 48.);
  col *= 1. + clamp((g.x * -.5 + g.y) * 1.1, -.3, .3);
  col += spec * mix(.35, .75, a.g) * smoothstep(.02, .2, length(g));

  // The jet, with its shadow on the water
  float cs = cos(plane.z), sn = sin(plane.z);
  vec2 j = (uv - plane.xy) * vec2(aspect, 1.);
  mat2 turn = mat2(cs, -sn, sn, cs);
  vec2 s = turn * (j + vec2(-.012, .035)) / plane.w + .5;
  j = turn * j / plane.w + .5;
  if (all(greaterThan(s, vec2(0.))) && all(lessThan(s, vec2(1.)))) col *= 1. - .22 * textureLod(jet, s, 2.).a;
  if (all(greaterThan(j, vec2(0.))) && all(lessThan(j, vec2(1.)))) col = mix(col, vec3(.04, .085, .067), texture(jet, j).a);

  o = finish(col * (1. - p.a) + p.rgb);
}`;

function program(gl: WebGL2RenderingContext, frag: string) {
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.bindAttribLocation(prog, 0, 'p');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  const cache = new Map<string, WebGLUniformLocation | null>();
  return {
    use: () => gl.useProgram(prog),
    u: (name: string) => {
      if (!cache.has(name)) cache.set(name, gl.getUniformLocation(prog, name));
      return cache.get(name)!;
    },
  };
}

type Point = [number, number];
type Stroke = { a: Point; b: Point; force: number; radius: number };

/**
 * Full-bleed portrait built from depth layers: hills, a liquid name that ripples under the cursor,
 * a passing jet, and the cut-out portrait in front. Without WebGL2, or with reduced motion,
 * the same layers are painted once as a still picture.
 */
export function WaterPortrait({ className }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const paper = document.createElement('canvas');
    const paperCtx = paper.getContext('2d')!;
    const view = document.createElement('canvas');
    const gl = still ? null : view.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    const floatOk = gl && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    const sim = gl && floatOk ? program(gl, SIM) : null;
    const draw = gl && floatOk ? program(gl, DRAW.replace('INK_COLOUR', signalInk())) : null;
    const live = Boolean(gl && sim && draw);
    const shown = live ? view : paper;
    shown.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    host.appendChild(shown);

    let disposed = false;
    let raf = 0;
    let onScreen = true;
    let ready = false;
    let aspect = 1;
    let grid = [1, 1];
    let fields: { tex: WebGLTexture; fbo: WebGLFramebuffer }[] = [];
    let lastW = 0;
    let lastH = 0;
    let dpr = 1;
    /** Render scale, lowered on machines that can't keep up */
    let quality = 1;
    /** The splash hands over a name that is already in place; otherwise it rises out of the mist here */
    const handover = !still && splashIsUp();
    let landed = !handover;
    let waiting = false;
    let place = { base: 0, cap: 0 };
    const person = new Image();
    const hills = new Image();
    const layers: Record<string, WebGLTexture> = {};

    const makeTexture = () => {
      const tex = gl!.createTexture()!;
      gl!.bindTexture(gl!.TEXTURE_2D, tex);
      for (const [k, v] of [
        [gl!.TEXTURE_MIN_FILTER, gl!.LINEAR],
        [gl!.TEXTURE_MAG_FILTER, gl!.LINEAR],
        [gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE],
        [gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE],
      ]) gl!.texParameteri(gl!.TEXTURE_2D, k, v);
      return tex;
    };

    const upload = (key: string, source: HTMLCanvasElement) => {
      layers[key] ??= makeTexture();
      gl!.bindTexture(gl!.TEXTURE_2D, layers[key]);
      gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, true);
      gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, source);
      gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, false);
      gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    };

    if (live && gl) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      upload('jet', paintJet(512));
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }

    const sizeView = () => {
      view.width = Math.round(lastW * dpr * quality);
      view.height = Math.round(lastH * dpr * quality);
    };

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!ready || !w || !h) return;
      // Phones resize the page as the address bar hides; that isn't worth a repaint
      if (w === lastW && Math.abs(h - lastH) < 90) return;
      lastW = w;
      lastH = h;
      dpr = Math.min(window.devicePixelRatio || 1, 2, 3200 / Math.max(w, h));
      const scene = compose(paperCtx, person, hills, w, h);
      place = scene;

      const sheet = (margin: number, scale: number, paint: (c: Ctx) => void) => {
        paper.width = Math.round((w + margin * 2) * scale);
        paper.height = Math.round((h + margin * 2) * scale);
        paperCtx.setTransform(scale, 0, 0, scale, margin * scale, margin * scale);
        paperCtx.imageSmoothingQuality = 'high';
        paint(paperCtx);
      };

      if (!live || !gl) {
        sheet(0, dpr, (c) => {
          scene.hills(c);
          c.globalCompositeOperation = 'multiply';
          scene.name(c, signal(94, 50));
          c.globalCompositeOperation = 'source-over';
          scene.person(c);
          scene.shade(c);
        });
        return;
      }

      sheet(MARGIN, dpr, scene.hills);
      upload('hills', paper);
      sheet(MARGIN, dpr, (c) => scene.name(c, '#fff'));
      upload('name', paper);
      sheet(MARGIN, dpr, (c) => {
        scene.person(c);
        scene.warm(c);
      });
      upload('person', paper);
      sheet(0, 0.5, scene.shade);
      upload('shade', paper);
      paper.width = paper.height = 1;

      sizeView();
      aspect = w / h;
      grid = aspect > 1 ? [GRID, Math.round(GRID / aspect)] : [Math.round(GRID * aspect), GRID];
      fields.forEach((f) => {
        gl.deleteTexture(f.tex);
        gl.deleteFramebuffer(f.fbo);
      });
      fields = [0, 1].map(() => {
        const tex = makeTexture();
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, grid[0], grid[1], 0, gl.RGBA, gl.HALF_FLOAT, null);
        const fbo = gl.createFramebuffer()!;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return { tex, fbo };
      });
    };

    const strokes: Stroke[] = [];
    const drop = (x: number, y: number, force: number, radius: number) => strokes.push({ a: [x, y], b: [x, y], force, radius });

    const step = (stroke?: Stroke) => {
      if (!gl || !sim) return;
      sim.use();
      gl.viewport(0, 0, grid[0], grid[1]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fields[1].fbo);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fields[0].tex);
      gl.uniform1i(sim.u('field'), 0);
      gl.uniform2f(sim.u('cell'), 1 / grid[0], 1 / grid[1]);
      gl.uniform1f(sim.u('aspect'), aspect);
      gl.uniform2fv(sim.u('a'), stroke?.a ?? [0, 0]);
      gl.uniform2fv(sim.u('b'), stroke?.b ?? [0, 0]);
      gl.uniform1f(sim.u('force'), stroke?.force ?? 0);
      gl.uniform1f(sim.u('radius'), stroke?.radius ?? 0.02);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      fields.reverse();
    };

    // The jet climbs across the name; `t` runs 0..1 over one crossing
    const jetAt = (t: number): Point => [
      -0.12 + t * 1.24,
      place.base + place.cap * (0.12 + 0.75 * t * t + 0.1 * Math.sin(t * 5)),
    ];
    let clock = 0;
    let wake: Point | null = null;

    let last = 0;
    let owed = 0;
    let nextRain = 3500;
    let pace: number[] = [];
    let calm = 0;
    const aim = [0, 0];
    const look = [0, 0];

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!gl || !draw || !fields.length) return;
      const dt = Math.min(now - last, 100);
      last = now;
      // Covered by the splash: one frame is enough to have everything ready behind it
      if (splashIsUp()) {
        if (waiting) return;
        waiting = true;
      } else {
        waiting = false;
      }
      if (!waiting) clock += dt;
      if (!landed && clock > 2500) landed = true; // never leave the hero without its name

      // Match the picture's resolution to what this machine can draw. The median ignores one-off
      // hiccups, and full sharpness comes back once things are calm.
      if (clock > 5000) pace.push(dt);
      if (pace.length === 90) {
        const median = pace.sort((a, b) => a - b)[45];
        pace = [];
        calm = median < 18 ? calm + 1 : 0;
        if (median > 24 && quality > 0.7) {
          quality = Math.max(0.7, quality * 0.85);
          sizeView();
        } else if (calm === 6 && quality < 1) {
          calm = 0;
          quality = Math.min(1, quality / 0.85);
          sizeView();
        }
      }

      if (clock > nextRain) {
        drop(0.08 + Math.random() * 0.84, 0.4 + Math.random() * 0.55, 0.05, 0.022);
        nextRain = clock + 2200 + Math.random() * 2600;
      }

      const trip = ((clock / 1000 - 3 + FLIGHT + FLIGHT_GAP) % (FLIGHT + FLIGHT_GAP)) / FLIGHT;
      const flying = clock > 3000 && trip < 1;
      const jet = flying ? jetAt(trip) : ([-9, -9] as Point);
      if (!flying) wake = null;

      // Fixed 60 steps a second whatever the screen's refresh rate
      owed = Math.min(owed + dt / 16.67, 4);
      while (owed >= 1) {
        let stroke = strokes.shift();
        if (!stroke && flying) {
          stroke = { a: wake ?? jet, b: jet, force: 0.035, radius: 0.016 };
          wake = jet;
        }
        step(stroke);
        step();
        owed -= 1;
      }

      const follow = 1 - Math.exp(-dt / 160);
      look[0] += (aim[0] - look[0]) * follow;
      look[1] += (aim[1] - look[1]) * follow;

      draw.use();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, view.width, view.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fields[0].tex);
      gl.uniform1i(draw.u('field'), 0);
      ['hills', 'name', 'person', 'shade', 'jet'].forEach((key, i) => {
        gl.activeTexture(gl.TEXTURE1 + i);
        gl.bindTexture(gl.TEXTURE_2D, layers[key]);
        gl.uniform1i(draw.u(key), i + 1);
      });
      const ahead = jetAt(trip + 0.01);
      gl.uniform2f(draw.u('cell'), 1 / grid[0], 1 / grid[1]);
      gl.uniform2f(draw.u('fit'), lastW / (lastW + MARGIN * 2), lastH / (lastH + MARGIN * 2));
      gl.uniform2f(draw.u('look'), look[0], look[1]);
      gl.uniform4f(draw.u('plane'), jet[0], jet[1], Math.atan2(ahead[1] - jet[1], (ahead[0] - jet[0]) * aspect), Math.min(0.17, 0.2 * aspect));
      gl.uniform1f(draw.u('time'), clock / 1000);
      gl.uniform1f(draw.u('aspect'), aspect);
      gl.uniform1f(draw.u('scroll'), Math.min(Math.max(window.scrollY / lastH, 0), 1));
      gl.uniform1f(draw.u('intro'), Math.max(0, (clock - (handover ? 150 : 450)) / 1900));
      gl.uniform1f(draw.u('rise'), handover ? 0 : 1);
      gl.uniform1f(draw.u('named'), landed ? 1 : 0);
      gl.uniform1f(draw.u('base'), place.base);
      gl.uniform1f(draw.u('cap'), place.cap);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (!live || !ready || !onScreen || document.hidden || disposed) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    let prev: Point | null = null;
    const toUv = (e: PointerEvent): Point => {
      const r = host.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
    };
    const onMove = (e: PointerEvent) => {
      if (!onScreen) return;
      const p = toUv(e);
      if (e.pointerType === 'mouse') {
        aim[0] = p[0] * 2 - 1;
        aim[1] = p[1] * 2 - 1;
      }
      if (prev) {
        const dist = Math.hypot((p[0] - prev[0]) * aspect, p[1] - prev[1]);
        if (dist < 0.002) return;
        if (strokes.length < 5) strokes.push({ a: prev, b: p, force: Math.min(0.03 + dist * 0.6, 0.09), radius: 0.024 });
      }
      prev = p;
    };
    const onDown = (e: PointerEvent) => {
      const p = toUv(e);
      if (onScreen && p[1] > 0) drop(p[0], p[1], 0.32, 0.034);
      prev = p;
    };
    // The splash's name arrives with a small splash of its own
    const onLand = () => {
      landed = true;
      const reach = Math.min(1, place.cap / 0.3); // gentler on small letters
      drop(0.5, place.base + place.cap / 2, 0.14 * reach, 0.02 + 0.03 * reach);
    };
    const onLeave = () => {
      prev = null;
      aim[0] = aim[1] = 0;
    };

    // Holds its last frame once mostly scrolled away, leaving that time for the section coming in
    const io = new IntersectionObserver(
      (entries) => {
        const seen = entries[entries.length - 1].intersectionRatio > 0.35;
        if (seen === onScreen) return;
        onScreen = seen;
        run();
      },
      { threshold: [0, 0.35, 0.36] }
    );
    const ro = new ResizeObserver(resize);

    person.src = PERSON;
    hills.src = window.matchMedia('(orientation: portrait)').matches ? HILLS_TALL : HILLS;
    Promise.all([person.decode(), hills.decode(), loadHeroFont(2500)])
      .then(() => {
        if (disposed) return;
        ready = true;
        resize();
        run();
        host.style.opacity = '1';
        document.documentElement.dataset.hero = 'ready';
      })
      .catch(() => undefined);

    io.observe(host);
    ro.observe(host);
    window.addEventListener(SPLASH_LAND_EVENT, onLand);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', run);
    return () => {
      disposed = true;
      delete document.documentElement.dataset.hero;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener(SPLASH_LAND_EVENT, onLand);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', run);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      shown.remove();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label="Sayed in profile, hand to forehead, in front of an airport runway at sunset, with the name Sayed in giant letters behind"
      className={className}
      style={{ opacity: 0, transition: 'opacity 0.5s' }}
    />
  );
}
