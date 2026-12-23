import { signalInk } from '@/lib/signal';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { HERO_NAME, SPLASH_LAND_EVENT, SPLASH_LIFT_EVENT, heroFont, heroNameLayout, loadHeroFont } from '@/lib/heroName';

interface PreloaderProps {
  /** Called once the name is full, so the site can mount underneath */
  onRevealStart: () => void;
  /** Called when the reveal has finished and the preloader can unmount */
  onComplete: () => void;
}

// Timeline, in ms: the stream falls, the name fills, it brims while the site mounts, then the dark drains away
const FALL_MS = 420;
const FILL_MS = 2500;
const BRIM_MS = 520;
const DRAIN_MS = 1250;
/** Never hold a full name longer than this waiting for the hero's pictures */
const MAX_HOLD_MS = 2600;
/** Points along the liquid's surface */
const POINTS = 48;

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

// Works in CSS pixels, y pointing down
const frag = () => `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D crisp, soft, glow;
uniform vec2 res; uniform vec4 box; uniform vec3 stream; uniform float surf[${POINTS}];
uniform float dpr, time, top, bot, level, fill, drain, fade, flatten, notch;
const vec3 GROUND = vec3(10., 22., 17.) / 255.;
const vec3 S = ${signalInk()};
const vec3 INK = S * .907;
// The signal colour, paler by k
vec3 pale(float k){ return mix(S, vec3(1.), k); }

float read(sampler2D t, vec2 P){ return texture(t, (P - box.xy) / box.zw).a; }
float wave(float x){
  float f = clamp((x - box.x) / box.z, 0., 1.) * float(${POINTS - 1});
  int i = int(min(floor(f), float(${POINTS - 2}))); float k = f - float(i);
  float a = surf[max(i - 1, 0)], b = surf[i], c = surf[i + 1], d = surf[min(i + 2, ${POINTS - 1})];
  return b + .5 * k * (c - a + k * (2. * a - 5. * b + 4. * c - d + k * (3. * (b - c) + d - a)));
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// Light woven through the liquid
float caustic(vec2 p){
  vec2 q = p; float c = 0.;
  for (int i = 0; i < 3; i++) {
    q += vec2(sin(q.y * 1.3 + time * .9 + float(i)), cos(q.x * 1.1 - time * .7 + float(i) * 2.)) * .8;
    c += 1. / (1. + 14. * abs(sin(q.x + q.y * .6)));
  }
  return c / 3.;
}
float bubbles(vec2 P, float unit, float depth){
  float sum = 0.;
  for (int k = 0; k < 2; k++) {
    float cell = unit * (k == 0 ? .3 : .17);
    vec2 g = vec2(P.x / cell, P.y / cell + time * (k == 0 ? .75 : 1.15) + hash(vec2(floor(P.x / cell), float(k))) * 9.);
    vec2 id = floor(g); float h = hash(id + float(k) * 17.);
    if (h < .62) continue;
    vec2 c = fract(g) - .5 - vec2(sin(time * 2. + h * 40.) * .16, 0.);
    float r = .05 + .12 * fract(h * 7.), d = length(c);
    sum += smoothstep(r, r - .05, d) * (.25 + .75 * smoothstep(r * .45, r, d)) + smoothstep(.05, .0, length(c + r * .4)) * .8;
  }
  return sum * smoothstep(0., unit * .12, depth);
}
void main(){
  vec2 P = vec2(gl_FragCoord.x, res.y * dpr - gl_FragCoord.y) / dpr;
  float cap = bot - top;
  float surface = level + wave(P.x);

  // Night around the letters, lit by the liquid inside them
  float halo = read(glow, P);
  vec3 col = GROUND * (1. - .35 * length(P / res - .5)) + S * .65 * halo * (.10 + .55 * fill);

  // A wet floor holds the reflection
  float below = P.y - bot - cap * .05;
  if (below > 0. && below < cap) {
    vec2 R = vec2(P.x + sin(below * .22 - time * 2.2) * (1. + below * .03), bot - below * 1.25);
    float lit = smoothstep(-2., 2., R.y - level - wave(R.x));
    col += read(soft, R) * mix(vec3(.05, .07, .065), S * .65, lit) * .5 * pow(1. - below / cap, 3.);
  }

  float m = read(crisp, P);
  float s = read(soft, P), e = cap * .018;
  vec2 n = vec2(read(soft, P + vec2(e, 0.)) - read(soft, P - vec2(e, 0.)), read(soft, P + vec2(0., e)) - read(soft, P - vec2(0., e)));
  float rim = pow(1. - clamp((s - .5) * 2., 0., 1.), 1.6);
  float facing = dot(n / max(length(n), 1e-3), normalize(vec2(.5, .85))) * smoothstep(.0, .12, length(n));

  // Empty glass
  vec3 body = GROUND * 1.5 + vec3(.022, .035, .03) + rim * vec3(.42, .5, .47) * (.22 + .55 * max(facing, 0.) + .25 * max(-facing, 0.));

  // Liquid
  float d = P.y - surface;
  float inside = smoothstep(-.8, .8, d);
  // The far edge of the surface shows as a paler band, so the letters read as deep
  float far = smoothstep(-.8, .8, d + cap * .045 + sin(P.x * .02 - time * 2.) * cap * .012);
  body = mix(body, pale(.6), far * (1. - inside) * .9);
  float deep = clamp(d / cap, 0., 1.);
  vec3 wet = mix(pale(.18), S * .93, smoothstep(0., .4, deep));
  wet = mix(wet, S * .52, smoothstep(.35, 1.1, deep));
  wet += pale(.38) * caustic((P + n * cap * .5) / cap * 5.) * .42 * (1. - deep * .7);
  wet += pale(.72) * bubbles(P, cap, d) * .5;
  wet += pale(.8) * exp(-d * d / 5.) * .8 + pale(.22) * exp(-max(d, 0.) / (cap * .06)) * .35;
  wet *= 1. - .5 * rim * max(-facing, 0.);
  wet += pale(.85) * pow(rim, 1.5) * pow(max(facing, 0.), 2.) * .75;
  body = mix(body, wet, inside);
  // Settles into the flat ink of the hero
  body = mix(body, INK, flatten);

  // The pour: x, y of its tail, y of its head
  float mid = res.x * .5;
  float end = min(stream.z, max(level + wave(mid), notch));
  float run = clamp(P.y / max(end, 1.), 0., 1.);
  float half_ = cap * stream.x * (1.25 - .45 * run) * (1. + .10 * sin(P.y * .045 - time * 16.)) + cap * .05 * smoothstep(cap * .09, 0., end - P.y) * step(max(level, notch) - 6., end);
  float off = (P.x - mid - sin(P.y * .012 - time * 5.) * 1.6) / max(half_, .01);
  float pour = smoothstep(1., 1. - 1.6 / max(half_, 1.6), abs(off)) * smoothstep(-3., 3., end - P.y) * smoothstep(-20., 20., P.y - stream.y) * step(.001, stream.x);
  float round_ = sqrt(max(1. - off * off, 0.));
  vec3 rope = mix(S * .47, pale(.12), round_) + pale(.85) * smoothstep(.22, .0, abs(off + .35)) * .7;
  col += S * .73 * exp(-abs(P.x - mid) / (cap * .1)) * smoothstep(0., 40., end - P.y) * smoothstep(-40., 40., P.y - stream.y) * .22 * step(.001, stream.x);

  // The dark drains down the screen, leaving a film of colour along its edge
  float edge = mix(-90., res.y + 90., drain) + sin(P.x * .006 + time * 2.2) * 24. + sin(P.x * .013 - time * 3.1) * 11.;
  float night = drain <= 0. ? 1. : smoothstep(-.8, .8, P.y - edge);
  col = mix(col, INK, drain <= 0. ? 0. : smoothstep(16., 14.4, P.y - edge));
  float a = night;
  float word = m * (1. - fade);
  col = mix(col * a, body, word); a = mix(a, 1., word);
  col = mix(col, rope, pour * night);
  col += (hash(gl_FragCoord.xy) - .5) / 255. * a;
  o = vec4(clamp(col, 0., a), a);
}`;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Compiles the liquid shader; null when this browser can't run it */
function createLiquid(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag()]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    if (import.meta.env.DEV) console.error('Splash shader:', gl.getProgramInfoLog(prog), gl.getShaderInfoLog(gl.getAttachedShaders(prog)![1]));
    return null;
  }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const cache = new Map<string, WebGLUniformLocation | null>();
  const u = (name: string) => {
    if (!cache.has(name)) cache.set(name, gl.getUniformLocation(prog, name));
    return cache.get(name)!;
  };
  const textures = ['crisp', 'soft', 'glow'].map((name, i) => {
    const tex = gl.createTexture();
    gl.uniform1i(u(name), i);
    return tex;
  });
  const upload = (i: number, source: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, textures[i]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  return { gl, u, upload };
}

/**
 * Splash screen: liquid pours into the giant name until it brims, then the dark drains away and the
 * same name glides into its place in the hero.
 */
export function Preloader({ onRevealStart, onComplete }: PreloaderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const plainRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const notesRef = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onRevealStart, onComplete });
  callbacks.current = { onRevealStart, onComplete };

  // Lets the hero know it is covered (it waits, then takes over the name)
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.splash = 'on';
    // Whatever ends the splash, even the time limit in App on a slow device, the hero must hear about it:
    // its words and name stay hidden until then
    return () => {
      if (root.dataset.splash !== 'on') return;
      delete root.dataset.splash;
      window.dispatchEvent(new Event(SPLASH_LIFT_EVENT));
      window.dispatchEvent(new Event(SPLASH_LAND_EVENT));
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const plain = plainRef.current!;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const liquid = reduce ? null : createLiquid(canvas);
    const paper = document.createElement('canvas').getContext('2d')!;
    let raf = 0;
    let disposed = false;
    let timer = 0;

    const lift = () => {
      delete document.documentElement.dataset.splash;
      window.dispatchEvent(new Event(SPLASH_LIFT_EVENT));
    };

    if (!liquid) {
      // Still version: the name simply stands full, then the page appears
      canvas.style.display = 'none';
      plain.style.opacity = '1';
      if (countRef.current) countRef.current.textContent = '';
      timer = window.setTimeout(() => {
        callbacks.current.onRevealStart();
        timer = window.setTimeout(() => {
          lift();
          callbacks.current.onComplete();
        }, 500);
      }, 600);
      return () => clearTimeout(timer);
    }

    const { gl, u, upload } = liquid;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let name = { size: 0, cap: 0, width: 0, baseline: 0 };
    let pad = 0;

    const resize = () => {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2, 2560 / Math.max(W, H));
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      name = heroNameLayout(paper, W, H);
      pad = name.cap * 0.7;
      // The letters three times over: crisp, softened for the bevel, and blurred out for the glow
      [0, 0.055, 0.34].forEach((blur, i) => {
        const scale = i === 0 ? dpr : i === 1 ? dpr * 0.5 : 0.25;
        const c = paper.canvas;
        c.width = Math.ceil((name.width + pad * 2) * scale);
        c.height = Math.ceil((name.cap + pad * 2) * scale);
        paper.setTransform(scale, 0, 0, scale, 0, 0);
        paper.font = heroFont(name.size);
        paper.textAlign = 'center';
        paper.fillStyle = '#fff';
        if (blur) {
          // Only the shadow lands on the canvas; the letters themselves are drawn out of frame
          paper.shadowColor = '#fff';
          paper.shadowBlur = name.cap * blur * scale;
          paper.shadowOffsetX = 9000 * scale;
        }
        paper.fillText(HERO_NAME, name.width / 2 + pad - (blur ? 9000 : 0), pad + name.cap);
        upload(i, c);
      });
    };

    const y = new Float32Array(POINTS);
    const v = new Float32Array(POINTS);
    const stir = (time: number, force: number) => {
      const c = (POINTS - 1) / 2;
      for (let i = 0; i < POINTS; i++) {
        const pull = y[Math.max(i - 1, 0)] + y[Math.min(i + 1, POINTS - 1)] - 2 * y[i];
        const hit = Math.exp(-((i - c) ** 2) / 3) * force * (0.55 + 0.45 * Math.sin(time * 9) + 0.5 * Math.sin(time * 5.3));
        v[i] = (v[i] + pull * 0.22 - y[i] * 0.01 + hit) * 0.982;
      }
      for (let i = 0; i < POINTS; i++) y[i] += v[i];
    };

    let clock = 0;
    let last = 0;
    let owed = 0;
    let poured = 0; // 0..1 through the fill
    let hurry = false;
    let fullAt = 0;
    let liftAt = 0;
    let onHero = false;
    let landed = false;
    let goal = { x: 0, scale: 1, mid: 0 };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(now - last, 60);
      last = now;
      clock += dt;
      const time = clock / 1000;

      const falling = clamp01(clock / FALL_MS);
      if (falling === 1 && poured < 1) poured = Math.min(1, poured + dt / (hurry ? 280 : FILL_MS));
      // Starts eagerly and eases to the brim
      const fill = 1 - (1 - poured) ** 1.6;

      if (poured === 1 && !fullAt) {
        fullAt = now;
        notesRef.current!.style.opacity = '0';
        // Runs on the compositor, so it stays fluid while the site mounts
        canvas.animate(
          [{ transform: 'scale(1)' }, { transform: 'scale(1.035)', offset: 0.45 }, { transform: 'scale(1)' }],
          { duration: BRIM_MS, easing: 'ease-in-out' }
        );
        timer = window.setTimeout(() => callbacks.current.onRevealStart(), 40);
      }
      if (fullAt && !liftAt) {
        const held = now - fullAt;
        const heroReady = document.documentElement.dataset.hero === 'ready';
        const elsewhere = held > 900 && window.location.pathname !== '/';
        if (held > BRIM_MS && (heroReady || elsewhere || held > MAX_HOLD_MS)) {
          liftAt = now;
          const hero = document.getElementById('home');
          onHero = heroReady && !!hero && window.scrollY < 40;
          if (onHero) {
            const at = heroNameLayout(paper, hero!.clientWidth, hero!.clientHeight);
            goal = { x: hero!.clientWidth / 2 - W / 2, scale: at.size / name.size, mid: at.baseline - at.cap / 2 };
          }
          lift();
        }
      }

      owed = Math.min(owed + dt / 16.67, 4);
      while (owed >= 1) {
        owed -= 1;
        stir(time, poured > 0 && poured < 0.96 ? name.cap * 0.0085 : 0);
      }

      const drain = liftAt ? clamp01((now - liftAt) / DRAIN_MS) : 0;
      const glide = onHero ? inOut(clamp01(drain * 1.25)) : 0;
      if (glide === 1 && !landed) {
        landed = true;
        window.dispatchEvent(new Event(SPLASH_LAND_EVENT));
      }
      const scale = 1 + (goal.scale - 1) * glide;
      const rest = H * 0.46;
      const mid = rest + (goal.mid - rest) * glide;
      const cap = name.cap * scale;
      const top = mid - cap / 2;
      const width = (name.width + pad * 2) * scale;

      if (countRef.current) countRef.current.textContent = String(Math.round(fill * 100));

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u('res'), W, H);
      gl.uniform1f(u('dpr'), dpr);
      gl.uniform1f(u('time'), time);
      gl.uniform4f(u('box'), W / 2 + goal.x * glide - width / 2, top - pad * scale, width, cap + pad * 2 * scale);
      gl.uniform1f(u('top'), top);
      gl.uniform1f(u('bot'), top + cap);
      gl.uniform1f(u('level'), top + cap * (1.06 - 1.24 * fill));
      gl.uniform1f(u('notch'), top + cap * 0.36);
      gl.uniform1f(u('fill'), fill);
      gl.uniform1fv(u('surf'), y);
      gl.uniform1f(u('drain'), drain);
      gl.uniform1f(u('flatten'), clamp01(drain * 1.6));
      gl.uniform1f(u('fade'), onHero ? clamp01((drain - 0.83) / 0.17) : clamp01(drain * 3));
      // Thins out as the name fills, then its tail falls away
      const tail = clamp01((poured - 0.86) / 0.14);
      gl.uniform3f(u('stream'), poured < 1 ? 0.05 - 0.018 * poured : 0, tail > 0 ? tail * tail * (mid + 40) : -60, falling * falling * (top + cap));
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (drain === 1) {
        cancelAnimationFrame(raf);
        callbacks.current.onComplete();
      }
    };

    // Any click or key tops the name up at once; moving the cursor stirs the liquid
    const skip = () => (hurry = true);
    const onMove = (e: PointerEvent) => {
      const at = ((e.clientX - (W - name.width) / 2 + pad) / (name.width + pad * 2)) * (POINTS - 1);
      const kick = Math.max(-1, Math.min(1, e.movementY * 0.04 + Math.abs(e.movementX) * 0.012)) * name.cap * 0.012;
      for (let i = 0; i < POINTS; i++) v[i] += kick * Math.exp(-((i - at) ** 2) / 6);
    };
    window.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('resize', resize);

    loadHeroFont(1200).then(() => {
      if (disposed) return;
      resize();
      last = performance.now();
      raf = requestAnimationFrame(frame);
      notesRef.current!.style.opacity = '1';
    });

    return () => {
      disposed = true;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <motion.div className="fixed inset-0 z-[9999] select-none overflow-hidden" exit={{ opacity: 0, transition: { duration: 0.2 } }}>
      <canvas ref={canvasRef} role="img" aria-label="Sayed" className="absolute inset-0 h-full w-full" />
      <div ref={plainRef} aria-hidden="true" className="absolute inset-0 grid place-items-center bg-background opacity-0">
        <span className="text-[17vw] font-black leading-none text-primary [font-stretch:125%]">{HERO_NAME}</span>
      </div>
      <div
        ref={notesRef}
        className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-2 text-foreground opacity-0 transition-opacity duration-300 md:bottom-10"
      >
        <p aria-hidden="true" className="text-3xl font-extrabold tabular-nums [font-stretch:125%]">
          <span ref={countRef}>0</span>
          <span className="ml-0.5 text-primary">%</span>
        </p>
        <p className="text-sm text-muted-foreground">Click or press any key to skip</p>
      </div>
    </motion.div>
  );
}
