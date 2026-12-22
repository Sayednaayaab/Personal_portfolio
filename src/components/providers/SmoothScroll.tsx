import { useEffect } from 'react';
import Lenis from 'lenis';
import { setLenisInstance } from '@/lib/smoothScroll';

/**
 * Lenis smooth scrolling for mouse/trackpad devices only.
 * Phones and tablets already scroll smoothly natively; driving their scroll from JS
 * (a scrollTo every frame) costs a lot on slower CPUs and causes stutter.
 */
export function SmoothScroll() {
  useEffect(() => {
    const wantsSmoothScroll =
      window.matchMedia('(pointer: fine) and (hover: hover)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!wantsSmoothScroll) return;

    const lenis = new Lenis({
      // Close behind the wheel: enough to smooth its steps, not enough to feel like drag
      lerp: 0.17,
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
    });

    setLenisInstance(lenis);

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }

    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      setLenisInstance(null);
    };
  }, []);

  return null;
}
