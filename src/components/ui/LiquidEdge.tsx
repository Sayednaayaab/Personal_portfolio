import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

const HEIGHT = 120;
/** Where the surface rests, measured from the top of the strip */
const REST = 78;
const POINTS = 40;

/**
 * The surface of the next section, drawn over the bottom of the one before it. It behaves like liquid:
 * scrolling makes it slosh and the cursor can pluck it. Colour comes from the text colour (`className`).
 */
export function LiquidEdge({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const y = new Float32Array(POINTS);
    const v = new Float32Array(POINTS);
    let width = 0;
    let raf = 0;
    let last = 0;
    let owed = 0;
    let scrollY = window.scrollY;
    let push = 0;

    const draw = (time: number) => {
      const gap = width / (POINTS - 1);
      const swell = Math.min(10, 4 + width / 200);
      const at = (i: number) =>
        Math.max(2, Math.min(HEIGHT - 4, REST + y[i] + Math.sin(i * gap * 0.006 + time * 0.9) * swell + Math.sin(i * gap * 0.0031 - time * 0.6) * swell));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, HEIGHT);
      ctx.beginPath();
      ctx.moveTo(0, HEIGHT);
      ctx.lineTo(0, at(0));
      for (let i = 0; i < POINTS - 1; i++) {
        ctx.quadraticCurveTo(i * gap, at(i), (i + 0.5) * gap, (at(i) + at(i + 1)) / 2);
      }
      ctx.lineTo(width, at(POINTS - 1));
      ctx.lineTo(width, HEIGHT);
      ctx.fill();
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      owed = Math.min(owed + (now - last) / 16.67, 4);
      last = now;
      push += (window.scrollY - scrollY - push) * 0.25;
      scrollY = window.scrollY;
      while (owed >= 1) {
        owed -= 1;
        for (let i = 0; i < POINTS; i++) {
          const pull = y[Math.max(i - 1, 0)] + y[Math.min(i + 1, POINTS - 1)] - 2 * y[i];
          v[i] = (v[i] + pull * 0.16 - y[i] * 0.012 + push * 0.028 * Math.sin(i * 0.42 + now * 0.0012)) * 0.965;
        }
        for (let i = 0; i < POINTS; i++) y[i] += v[i];
      }
      draw(now / 1000);
    };

    const ro = new ResizeObserver(() => {
      width = canvas.clientWidth;
      canvas.width = Math.round(width * dpr);
      canvas.height = HEIGHT * dpr;
      ctx.fillStyle = getComputedStyle(canvas).color;
      draw(0);
    });
    ro.observe(canvas);
    if (still) return () => ro.disconnect();

    let near = false;
    const io = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (!near) return;
      last = performance.now();
      scrollY = window.scrollY;
      raf = requestAnimationFrame(tick);
    });
    io.observe(canvas);

    const onMove = (e: PointerEvent) => {
      if (!near || !width) return;
      const box = canvas.getBoundingClientRect();
      const reach = 1 - Math.abs(e.clientY - box.top - REST) / 60;
      if (reach <= 0) return;
      const at = ((e.clientX - box.left) / width) * (POINTS - 1);
      const kick = Math.max(-9, Math.min(9, e.movementY * 0.5 - Math.abs(e.movementX) * 0.06)) * reach;
      for (let i = 0; i < POINTS; i++) v[i] += kick * Math.exp(-((i - at) ** 2) / 5);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div aria-hidden="true" className={cn('pointer-events-none relative z-10 h-0', className)}>
      <canvas ref={ref} className="absolute inset-x-0 -bottom-px w-full" style={{ height: HEIGHT }} />
    </div>
  );
}
