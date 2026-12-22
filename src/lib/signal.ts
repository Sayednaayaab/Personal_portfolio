/** The site's signal colour for places CSS variables can't reach (WebGL, canvas, SVG attributes). Set in index.css. */
const hue = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--signal-h')) || 18;

export const signal = (saturation: number, lightness: number, alpha = 1) => `hsl(${hue()} ${saturation}% ${lightness}% / ${alpha})`;

/** Ink of the big liquid name, as a GLSL vec3. The splash and the hero share it, so the hand-over is seamless. */
export function signalInk() {
  const h = hue() / 30;
  const channel = (n: number) => {
    const k = (n + h) % 12;
    return 0.5 - 0.5 * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return `vec3(${[0, 8, 4].map((n) => (0.03 + channel(n) * 0.94).toFixed(3)).join(', ')})`;
}
