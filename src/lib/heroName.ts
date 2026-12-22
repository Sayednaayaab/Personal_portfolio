/** The giant name is drawn by both the splash and the hero; sharing its layout lets one hand over to the other */
export const HERO_NAME = 'SAYED';

export const heroFont = (size: number) => `900 expanded ${size}px Archivo, "Arial Black", sans-serif`;

export function heroNameLayout(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.font = heroFont(200);
  const probe = ctx.measureText(HERO_NAME);
  const capPerPx = probe.actualBoundingBoxAscent / 200;
  // Fit the name to the width, but never let it take over a short screen
  const size = Math.min((W * 0.94 * 200) / probe.width, (H * 0.34) / capPerPx);
  const cap = size * capPerPx;
  return { size, cap, width: (probe.width * size) / 200, baseline: (W >= 768 ? 104 : 96) + cap };
}

export const loadHeroFont = (timeout: number) =>
  Promise.race([
    document.fonts.load(heroFont(100), HERO_NAME),
    new Promise((done) => setTimeout(done, timeout)),
  ]).catch(() => undefined);

/** True while the splash still covers the page */
export const splashIsUp = () => document.documentElement.dataset.splash === 'on';
/** Fired on window when the splash starts to clear */
export const SPLASH_LIFT_EVENT = 'splash-lift';
/** Fired once the splash's name sits exactly over the hero's */
export const SPLASH_LAND_EVENT = 'splash-land';
