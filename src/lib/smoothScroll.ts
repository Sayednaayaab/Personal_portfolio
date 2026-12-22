import type Lenis from 'lenis';

// Lenis writes its own version info to `window.lenis`, so the active instance
// is kept here instead of on the window object.
let lenisInstance: Lenis | null = null;

export function setLenisInstance(instance: Lenis | null) {
  lenisInstance = instance;
}

/** Pause page smooth-scrolling, e.g. while a modal is open. */
export function stopSmoothScroll() {
  lenisInstance?.stop();
}

export function startSmoothScroll() {
  lenisInstance?.start();
}

const HEADER_OFFSET = -70;
/** Menu jumps ease in and out, so long trips don't start with a jerk */
const JUMP = { duration: 1.1, easing: (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2) };

/**
 * Smoothly scroll to a pixel position or element, using Lenis when it is
 * running and native smooth scrolling otherwise.
 */
export function scrollToTarget(target: number | HTMLElement, offset = HEADER_OFFSET) {
  if (typeof target === 'number') {
    if (lenisInstance) lenisInstance.scrollTo(target, JUMP);
    else window.scrollTo({ top: target, behavior: 'smooth' });
    return;
  }

  if (lenisInstance) {
    lenisInstance.scrollTo(target, { offset, ...JUMP });
  } else {
    const top = target.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: 'smooth' });
  }
}

export function scrollToId(id: string, offset = HEADER_OFFSET) {
  const el = document.getElementById(id);
  if (el) scrollToTarget(el, offset);
}
