import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useReducedMotion } from 'framer-motion';
import { LiquidEdge } from '@/components/ui/LiquidEdge';
import { skills } from '@/data/developer';
import { movedByHand } from '@/lib/pointer';
import { signal } from '@/lib/signal';
import { cn } from '@/lib/utils';
import { skillIcons } from './skillIcons';

type CategoryId = keyof typeof skills;

const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend', label: 'Backend' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'tools', label: 'AI & tools' },
];
const ALL = CATEGORIES.flatMap((c) => skills[c.id].map((s) => ({ ...s, category: c.id })));
/** How long each area floats before the next one takes over */
const CATEGORY_MS = 7000;
const GRAVITY = 0.42;
/** Room under the balls for the wavy edge of the next block */
const FLOOR = 54;
/** Points along the liquid's surface */
const POINTS = 72;

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Current radius, easing towards `big` when its area is chosen and `small` when not */
  r: number;
  big: number;
  small: number;
  category: CategoryId;
  /** Its own place at the surface, so a crowd never has to fight for room */
  slot: number;
  row: number;
  /** Steps left before it shoots up */
  wait: number;
  launching: boolean;
}

interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

const proficiency = (level: number) => (level >= 90 ? 'advanced' : level >= 80 ? 'proficient' : 'working knowledge');
const initials = (name: string) => name.slice(0, 2).toUpperCase();

/**
 * Every skill is a ball in a tank of liquid. The chosen area swells, bursts out of the liquid one ball after
 * another and settles in its own places at the surface; the rest shrinks and sinks. Balls make waves and can
 * be grabbed and thrown.
 */
export function SkillTank() {
  const reduce = useReducedMotion();
  const tankRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const ballRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const activeId = CATEGORIES[active].id;
  const activeRef = useRef(activeId);
  activeRef.current = activeId;
  const settleRef = useRef<() => void>(() => undefined);
  const grabRef = useRef<{ i: number; x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (reduce || paused || !onScreen) return;
    const timer = setTimeout(() => {
      setPicked(null);
      setActive((a) => (a + 1) % CATEGORIES.length);
    }, CATEGORY_MS);
    return () => clearTimeout(timer);
  }, [active, paused, onScreen, reduce]);

  // With reduced motion the balls just appear where they would have come to rest
  useEffect(() => {
    if (reduce) settleRef.current();
  }, [active, reduce]);

  useEffect(() => {
    const tank = tankRef.current!;
    // The liquid's body is painted behind the balls; a thin tinted layer in front puts them inside it
    const canvases = [backRef.current!, frontRef.current!];
    let W = 0;
    let H = 0;
    let dpr = 1;
    let rest = 0;
    let raf = 0;
    let last = 0;
    let owed = 0;
    let clock = 0;
    let balls: Ball[] = [];
    let drops: Drop[] = [];
    let floating: CategoryId | null = null;
    const wave = new Float32Array(POINTS);
    const speed = new Float32Array(POINTS);

    const cell = (x: number) => Math.min(POINTS - 1, Math.max(0, Math.round((x / W) * (POINTS - 1))));
    const surface = (x: number) => rest + wave[cell(x)] + Math.sin(x * 0.006 + clock * 0.02) * 5;

    const splash = (x: number, force: number) => {
      for (let n = 0; n < 9 && drops.length < 120; n++) {
        drops.push({ x: x + (Math.random() - 0.5) * 30, y: surface(x), vx: (Math.random() - 0.5) * force * 0.9, vy: -force * (0.4 + Math.random() * 0.7), r: 2 + Math.random() * 5 });
      }
      speed[cell(x)] -= force * 0.8;
    };

    const step = () => {
      clock++;
      if (floating !== activeRef.current) {
        floating = activeRef.current;
        let order = 0;
        for (const b of balls) {
          b.launching = b.category === floating;
          b.wait = b.launching ? order++ * 7 : 0;
        }
      }
      const grab = grabRef.current;
      balls.forEach((b, i) => {
        if (grab?.i === i) {
          b.vx = (grab.x - b.x) * 0.3;
          b.vy = (grab.y - b.y) * 0.3;
        } else {
          const chosen = b.category === floating;
          if (b.wait > 0) b.wait--;
          const up = chosen && b.wait === 0;
          b.r += ((up ? b.big : b.small) - b.r) * 0.09;
          const top = surface(b.x);
          const under = Math.min(1, Math.max(0, (b.y + b.r - top) / (2 * b.r)));
          // Balls in the second row float one ball lower
          const level = up && !b.launching ? top + b.row * (b.big * 2 + 8) : top;
          const held = Math.min(1, Math.max(0, (b.y + b.r - level) / (2 * b.r)));
          b.vy += GRAVITY * (1 - held * (up ? (b.launching ? 2.5 : 1.85) : 0.8));
          if (up) b.vx += (b.slot - b.x) * 0.0032;
          b.vx += Math.sin(clock * 0.011 + i * 2.1) * 0.012 * under;
          b.vx *= 1 - 0.055 * under;
          b.vy *= 1 - 0.055 * under;
          if (up && b.launching && b.vy < 0 && b.y < top) {
            b.launching = false;
            splash(b.x, 8);
          } else if (b.vy > 8 && under > 0 && under < 0.4) {
            splash(b.x, 5);
          }
          // Crossing the surface pushes it around
          if (under > 0 && under < 1) {
            const c = cell(b.x);
            const reach = Math.max(1, Math.round((b.r / W) * POINTS));
            for (let k = -reach; k <= reach; k++) if (speed[c + k] !== undefined) speed[c + k] += (b.vy * 0.05) / reach;
          }
        }
        b.x += b.vx;
        b.y += b.vy;
      });
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < balls.length; i++) {
          const a = balls[i];
          for (let j = i + 1; j < balls.length; j++) {
            const b = balls[j];
            // Rising and sinking balls pass each other; bumping is what used to trap them on small screens
            if ((a.category === floating) !== (b.category === floating)) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const gap = a.r + b.r + 2;
            const d2 = dx * dx + dy * dy;
            if (d2 >= gap * gap || d2 === 0) continue;
            const d = Math.sqrt(d2);
            const nx = dx / d;
            const ny = dy / d;
            const push = (gap - d) * 0.4;
            a.x -= nx * push;
            a.y -= ny * push;
            b.x += nx * push;
            b.y += ny * push;
            const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (closing < 0) {
              const hit = closing * 0.62;
              a.vx += nx * hit;
              a.vy += ny * hit;
              b.vx -= nx * hit;
              b.vy -= ny * hit;
            }
          }
          if (a.x < a.r) { a.x = a.r; a.vx = Math.abs(a.vx) * 0.5; }
          if (a.x > W - a.r) { a.x = W - a.r; a.vx = -Math.abs(a.vx) * 0.5; }
          if (a.y > H - a.r - FLOOR) { a.y = H - a.r - FLOOR; a.vy = -Math.abs(a.vy) * 0.25; }
        }
      }
      for (let i = 0; i < POINTS; i++) {
        const pull = wave[Math.max(i - 1, 0)] + wave[Math.min(i + 1, POINTS - 1)] - 2 * wave[i];
        speed[i] = (speed[i] + pull * 0.2 - wave[i] * 0.012) * 0.975;
      }
      for (const d of drops) {
        d.vy += GRAVITY;
        d.x += d.vx;
        d.y += d.vy;
      }
      drops = drops.filter((d) => d.vy < 0 || d.y < surface(d.x));
      for (let i = 0; i < POINTS; i++) wave[i] = Math.max(-70, Math.min(70, wave[i] + speed[i]));
    };

    const paint = () => {
      balls.forEach((b, i) => {
        const el = ballRefs.current[i];
        if (el) el.style.transform = `translate3d(${(b.x - b.big).toFixed(2)}px, ${(b.y - b.big).toFixed(2)}px, 0) rotate(${Math.max(-18, Math.min(18, b.vx * 4)).toFixed(1)}deg) scale(${(b.r / b.big).toFixed(3)})`;
      });
      canvases.forEach((canvas, layer) => {
        const ctx = canvas.getContext('2d')!;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        const top = new Path2D();
        for (let i = 0; i < POINTS; i++) {
          const x = (i / (POINTS - 1)) * W;
          const nx = Math.min(W, ((i + 1) / (POINTS - 1)) * W);
          if (i === 0) top.moveTo(-2, surface(x));
          top.quadraticCurveTo(x, surface(x), (x + nx) / 2, (surface(x) + surface(nx)) / 2);
        }
        const body = new Path2D(top);
        body.lineTo(W + 4, surface(W));
        body.lineTo(W + 4, H);
        body.lineTo(-2, H);
        body.closePath();
        const fill = ctx.createLinearGradient(0, rest - 20, 0, H);
        if (layer === 0) {
          fill.addColorStop(0, signal(100, 60));
          fill.addColorStop(0.5, signal(95, 50));
          fill.addColorStop(1, signal(92, 34));
        } else {
          fill.addColorStop(0, signal(100, 66, 0.28));
          fill.addColorStop(1, signal(90, 38, 0.42));
        }
        ctx.fillStyle = fill;
        ctx.fill(body);
        if (layer === 1) {
          ctx.strokeStyle = signal(100, 92, 0.95);
          ctx.lineWidth = 3;
          ctx.stroke(top);
          ctx.fillStyle = signal(100, 62);
          ctx.beginPath();
          for (const d of drops) {
            ctx.moveTo(d.x + d.r, d.y);
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      });
    };

    const resize = () => {
      const w = tank.clientWidth;
      const h = tank.clientHeight;
      if (!w || (w === W && h === H)) return;
      const first = W === 0;
      const ratio = first ? 1 : w / W;
      W = w;
      H = h;
      rest = H * 0.44;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvases.forEach((c) => {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
      });
      const unit = Math.min(1, Math.max(0.56, W / 1250));
      balls = ALL.map((s, i) => {
        // Better known skills are bigger
        const weight = (s.level - 70) / 25;
        const base = (34 + weight * 24) * unit;
        // The chosen area spreads out over the full width, in two rows where one would be too tight
        const group = skills[s.category];
        const rows = W < 700 && group.length > 4 ? 2 : 1;
        const perRow = Math.ceil(group.length / rows);
        const room = W / perRow;
        const place = group.findIndex((g) => g.name === s.name);
        const row = place % rows;
        const big = Math.min(base * (rows === 2 ? 1.9 : 1.35), room / 2 - 3);
        const small = base * 0.8;
        const el = ballRefs.current[i];
        if (el) {
          el.style.width = el.style.height = `${big * 2}px`;
          el.style.fontSize = `${Math.max(9.5, big * 0.245)}px`;
        }
        const old = balls[i];
        return {
          x: old ? old.x * ratio : small + ((i * 0.618) % 1) * (W - 2 * small),
          y: old ? Math.min(old.y, H - small) : -small - ((i * 0.37) % 1) * 700,
          vx: 0,
          vy: 0,
          r: old ? (old.r / old.big) * big : small,
          big,
          small,
          category: s.category,
          slot: (Math.floor(place / rows) + 0.5) * room,
          row,
          wait: old?.wait ?? 0,
          launching: old?.launching ?? false,
        };
      });
      if (reduce) settleRef.current();
      else paint();
    };

    settleRef.current = () => {
      for (let i = 0; i < 900; i++) step();
      wave.fill(0);
      drops = [];
      paint();
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      owed = Math.min(owed + (now - last) / 16.67, 3);
      last = now;
      while (owed >= 1) {
        step();
        owed -= 1;
      }
      paint();
    };
    const run = (visible: boolean) => {
      cancelAnimationFrame(raf);
      if (!visible || reduce) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(tank);
    const io = new IntersectionObserver(([entry]) => {
      setOnScreen(entry.isIntersecting);
      run(entry.isIntersecting);
    }, { threshold: 0.15 });
    io.observe(tank);

    // Moving the mouse through the tank stirs whatever it touches
    const local = (e: PointerEvent) => {
      const box = tank.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const onMove = (e: PointerEvent) => {
      const p = local(e);
      const grab = grabRef.current;
      if (grab) {
        if (Math.hypot(p.x - grab.x, p.y - grab.y) > 3) grab.moved = true;
        grab.x = p.x;
        grab.y = p.y;
        return;
      }
      if (e.pointerType !== 'mouse') return;
      if (Math.abs(p.y - rest) < 50) speed[cell(p.x)] += Math.max(-5, Math.min(5, e.movementY * 0.3));
    };
    const onUp = () => {
      const grab = grabRef.current;
      if (!grab) return;
      const b = balls[grab.i];
      if (grab.moved) {
        b.vx = Math.max(-26, Math.min(26, b.vx * 1.4));
        b.vy = Math.max(-26, Math.min(26, b.vy * 1.4));
      } else {
        b.vy -= 9; // a tap makes it hop
      }
      grabRef.current = null;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [reduce]);

  const choose = (i: number) => {
    setPicked(null);
    setActive(i);
  };
  const grab = (e: ReactPointerEvent, i: number) => {
    if (reduce) return;
    const box = tankRef.current!.getBoundingClientRect();
    grabRef.current = { i, x: e.clientX - box.left, y: e.clientY - box.top, moved: false };
  };

  const shown = ALL.find((s) => s.name === picked) ?? [...skills[activeId]].sort((a, b) => b.level - a.level)[0];

  return (
    <div onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)} onPointerLeave={() => setPaused(false)}>
      <div className="container-custom relative z-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div role="tablist" aria-label="Skill areas" className="flex flex-wrap gap-1.5 sm:gap-2">
          {CATEGORIES.map((c, i) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => choose(i)}
              className={cn(
                'h-11 cursor-pointer rounded-full px-3 text-sm font-semibold sm:px-5 sm:text-base outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary',
                i === active ? 'bg-foreground text-background' : 'bg-secondary text-muted-foreground hover:text-foreground'
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
        <p className="text-base text-muted-foreground" aria-live="off">
          <span className="font-bold text-foreground">{shown.name}</span>, {proficiency(shown.level)}
        </p>
      </div>

      <div ref={tankRef} className="relative h-[560px] select-none overflow-hidden md:h-[660px]">
        <p key={activeId} aria-hidden="true" className="tank-word absolute inset-x-0 top-[5%] text-center font-extrabold leading-none text-secondary [font-stretch:125%]">
          {CATEGORIES[active].label}
        </p>
        <canvas ref={backRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
        {ALL.map((s, i) => {
          const brand = skillIcons[s.name];
          const lit = s.category === activeId;
          return (
            <button
              key={s.name}
              ref={(el) => {
                ballRefs.current[i] = el;
              }}
              type="button"
              aria-label={`${s.name}, ${proficiency(s.level)}`}
              onPointerDown={(e) => grab(e, i)}
              onPointerMove={(e) => movedByHand(e) && !grabRef.current && setPicked(s.name)}
              onFocus={() => setPicked(s.name)}
              onClick={() => setPicked(s.name)}
              className={cn(
                'absolute left-0 top-0 flex cursor-grab touch-pan-y flex-col items-center justify-center gap-[0.35em] rounded-full border-2 bg-[hsl(155_34%_9%)] font-semibold leading-none outline-none transition-[border-color,color] duration-500 will-change-transform active:cursor-grabbing focus-visible:border-foreground',
                lit ? 'z-[1] border-[hsl(var(--signal-h)_95%_80%)] text-foreground' : 'border-transparent text-muted-foreground'
              )}
            >
              {brand ? (
                <brand.icon className={cn('size-[2.3em] transition-opacity duration-500', !lit && 'opacity-70')} style={{ color: brand.color ?? 'currentColor' }} />
              ) : (
                <span className="text-[1.6em] font-extrabold">{initials(s.name)}</span>
              )}
              <span className="max-w-[92%] truncate">{s.name}</span>
            </button>
          );
        })}
        <canvas ref={frontRef} aria-hidden="true" className="pointer-events-none absolute z-[2] inset-0 h-full w-full" />
      </div>
      <LiquidEdge className="text-background" />
    </div>
  );
}
