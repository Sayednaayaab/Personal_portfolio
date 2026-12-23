import { useEffect } from 'react';

/**
 * Rests the CSS animations of every section that is off screen (`data-resting`, see index.css).
 * Browsers keep computing them otherwise, which eats into every frame of what the visitor is looking at.
 */
export function OffscreenRest() {
  useEffect(() => {
    const seen = new WeakSet<Element>();
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.toggleAttribute('data-resting', !e.isIntersecting)),
      { rootMargin: '150px 0px' }
    );
    const find = () =>
      document.querySelectorAll('section, footer').forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        io.observe(el);
      });
    find();

    // Sections arrive as the page is scrolled; look again at most once per frame
    let raf = 0;
    const mo = new MutationObserver((changes) => {
      if (raf || !changes.some((c) => c.addedNodes.length)) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        find();
      });
    });
    mo.observe(document.getElementById('root') ?? document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return null;
}
