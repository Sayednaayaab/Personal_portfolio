import { useEffect, useRef } from 'react';

/** Closing wordmark: a wave runs through the letters, and they stretch up towards the cursor */
export function RisingName({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current!;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const letters = Array.from(root.children) as HTMLElement[];
    const height = letters.map(() => 0.55);
    let pointer: number | null = null;
    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      letters.forEach((el, i) => {
        const at = (i + 0.5) / letters.length;
        const idle = 0.62 + 0.14 * Math.sin(now * 0.0016 - i * 0.75);
        const goal = pointer === null ? idle : 0.5 + 0.55 * Math.exp(-((pointer - at) ** 2) / 0.022);
        height[i] += (goal - height[i]) * 0.11;
        el.style.transform = `scaleY(${height[i].toFixed(4)})`;
      });
    };
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (entry.isIntersecting) raf = requestAnimationFrame(frame);
    });
    io.observe(root);
    const onMove = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      pointer = e.clientY > box.top - 60 ? (e.clientX - box.left) / box.width : null;
    };
    const onLeave = () => (pointer = null);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onLeave, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onLeave);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="flex h-[15.5vw] select-none items-end justify-between overflow-hidden px-[1.5vw] text-[20vw] font-black leading-none text-primary [font-stretch:78%]">
      {[...text].map((c, i) => (
        <span key={i} className="block h-[0.72em] origin-bottom leading-[0.72] will-change-transform" style={{ transform: 'scaleY(0.62)' }}>
          {c}
        </span>
      ))}
    </div>
  );
}
