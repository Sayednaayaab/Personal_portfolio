import { useEffect, useId, useRef } from 'react';
import { signal } from '@/lib/signal';

/** Runs once: both particles trace the letters, meet, flash, and the colour stays */
const TRAVEL_MS = 2300;
const PULSE_MS = 700;
/** After the collision, the colour settles into its final cyan-to-violet fill over this time */
const SETTLE_MS = 600;
/** The run starts this long after the splash screen has opened */
const FIRST_RUN_DELAY_MS = 1500;
/** Letters are traced from a bitmap this many times larger than on screen */
const RASTER_SCALE = 4;

const FIRST = () => signal(100, 57);
const FIRST_HEAD = () => signal(100, 90);
const VIOLET = 'hsl(150 25% 84%)';
const VIOLET_HEAD = 'hsl(150 40% 95%)';
const SVG_NS = 'http://www.w3.org/2000/svg';

type Pt = [number, number];

interface Run {
  pts: Pt[];
  cum: number[];
  length: number;
  fill: SVGPathElement;
  head: SVGPathElement;
}

interface Side {
  runs: Run[];
  total: number;
  particle: SVGGElement;
}

/**
 * The neon "Sayed.dev" logo with two particles that trace the actual letter shapes: a cyan one
 * from the first letter and a violet one from the last, filling each letter with colour along
 * the path they have travelled and meeting on the centre letter. The letters start uncoloured;
 * after the collision flash the whole word settles into its colour and stays that way.
 *
 * The logo renders in the visitor's system UI font (Segoe UI, San Francisco, Roboto...), so no
 * fixed glyph outlines can match it everywhere. Instead each letter is drawn into an offscreen
 * canvas with the exact computed font and its outline contours are traced (marching squares).
 * The particles ride those contours, the trail is revealed with stroke dashes along them, and the
 * colour is clipped by an SVG copy of the real text, so its edges are the font's own.
 *
 * Everything is an absolutely positioned SVG over the unchanged logo span: no layout shift.
 */
export function NeonLogoText({ text }: { text: string }) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const tubeRef = useRef<HTMLSpanElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/:/g, '');

  useEffect(() => {
    const wrap = wrapRef.current;
    const tube = tubeRef.current;
    const svg = svgRef.current;
    if (!wrap || !tube || !svg) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let sides: Side[] = [];
    let fills: SVGGElement | null = null;
    let pulse: SVGRectElement | null = null;
    let finalFill: SVGRectElement | null = null;
    let origin: number | null = null; // shared clock start, kept across rebuilds
    let frame = 0;
    let timer = 0;
    let measureFrame = 0;
    let disposed = false;

    const build = () => {
      const textNode = tube.firstChild;
      if (!(textNode instanceof Text) || textNode.length < 3) return;
      const wrapBox = wrap.getBoundingClientRect();
      if (!wrapBox.width) return;

      const cs = getComputedStyle(tube);
      const fontSize = parseFloat(cs.fontSize);
      const lineHeight = parseFloat(cs.lineHeight) || fontSize * 1.2;
      const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.font = font;
      const metrics = ctx.measureText(text);
      const ascent = metrics.fontBoundingBoxAscent ?? fontSize * 0.9;
      const descent = metrics.fontBoundingBoxDescent ?? fontSize * 0.25;

      // Where the browser put the baseline and each letter (includes kerning and letter-spacing)
      const tubeBox = tube.getBoundingClientRect();
      const top = tubeBox.top - wrapBox.top;
      const baseline = top + (lineHeight - (ascent + descent)) / 2 + ascent;
      const range = document.createRange();
      const chars = Array.from(text).map((char, i) => {
        range.setStart(textNode, i);
        range.setEnd(textNode, i + 1);
        const r = range.getBoundingClientRect();
        return { char, left: r.left - wrapBox.left, width: r.width };
      });

      // Trace every letter's outline from the real font
      const pad = Math.ceil(fontSize * 0.25);
      const glyphs = chars.map(({ char, left, width }) => {
        const w = Math.ceil((width + pad * 2 + fontSize * 0.3) * RASTER_SCALE);
        const h = Math.ceil((lineHeight + pad * 2) * RASTER_SCALE);
        canvas.width = w;
        canvas.height = h;
        ctx.setTransform(RASTER_SCALE, 0, 0, RASTER_SCALE, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.font = font;
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#000';
        ctx.fillText(char, pad, pad + (baseline - top));
        const contours = traceContours(ctx.getImageData(0, 0, w, h).data, w, h)
          .map((loop) => simplify(chaikin(chaikin(loop))))
          .map((loop) =>
            loop.map(([x, y]) => [x / RASTER_SCALE - pad + left, y / RASTER_SCALE - pad + top] as Pt)
          )
          .filter((loop) => loop.length > 3 && Math.abs(signedArea(loop)) > 0.6)
          // Outer outline first, then counters (holes) left to right
          .sort((a, b) => Math.abs(signedArea(b)) - Math.abs(signedArea(a)));
        return contours;
      });

      const center = Math.floor((glyphs.length - 1) / 2);
      const closed = (loop: Pt[]) => [...loop, loop[0]];
      const startAt = (loop: Pt[], index: number) => [...loop.slice(index), ...loop.slice(0, index)];
      const extreme = (loop: Pt[], max: boolean) =>
        loop.reduce((best, p, i) => ((max ? p[0] > loop[best][0] : p[0] < loop[best][0]) ? i : best), 0);

      // Left particle: letters before the centre, each contour from its leftmost point
      const leftPaths: Pt[][] = [];
      for (let i = 0; i < center; i++) {
        for (const loop of glyphs[i]) leftPaths.push(closed(startAt(loop, extreme(loop, false))));
      }
      // Right particle: letters after the centre, right to left, each contour from its rightmost point, reversed
      const rightPaths: Pt[][] = [];
      for (let i = glyphs.length - 1; i > center; i--) {
        for (const loop of glyphs[i]) {
          rightPaths.push(closed(startAt(loop, extreme(loop, true))).reverse());
        }
      }

      // Centre letter: both particles enter its outline from opposite sides and meet on it.
      // The meeting point is chosen so both travel the same total distance (same speed) when possible.
      const outline = glyphs[center][0];
      if (outline) {
        const iL = extreme(outline, false);
        const iR = extreme(outline, true);
        const arc = iR >= iL ? outline.slice(iL, iR + 1) : [...outline.slice(iL), ...outline.slice(0, iR + 1)];
        const arcLength = polylineLength(arc);
        const leftSoFar = leftPaths.reduce((sum, p) => sum + polylineLength(p), 0);
        const rightSoFar = rightPaths.reduce((sum, p) => sum + polylineLength(p), 0);
        const meet = Math.min(arcLength * 0.85, Math.max(arcLength * 0.15, (rightSoFar - leftSoFar + arcLength) / 2));
        leftPaths.push(slicePolyline(arc, meet));
        rightPaths.push(slicePolyline([...arc].reverse(), arcLength - meet));
      }

      // ---- SVG scene ----
      svg.replaceChildren();
      svg.setAttribute('width', String(wrapBox.width));
      svg.setAttribute('height', String(wrapBox.height));
      svg.setAttribute('viewBox', `0 0 ${wrapBox.width} ${wrapBox.height}`);

      const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent?: Element) => {
        const node = document.createElementNS(SVG_NS, tag);
        for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
        parent?.appendChild(node);
        return node;
      };

      const defs = el('defs', {}, svg);
      // The colour is clipped by a copy of the real text, glyph for glyph
      const clip = el('clipPath', { id: `${uid}-clip` }, defs);
      const clipText = el('text', { style: `font:${font};font-kerning:none;letter-spacing:0` }, clip);
      chars.forEach(({ char, left }) => {
        const tspan = el('tspan', { x: left, y: baseline }, clipText);
        tspan.textContent = char;
      });
      const glow = el('filter', { id: `${uid}-glow`, x: '-40%', y: '-80%', width: '180%', height: '260%' }, defs);
      el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: fontSize * 0.07, result: 'blur' }, glow);
      const merge = el('feMerge', {}, glow);
      el('feMergeNode', { in: 'blur' }, merge);
      el('feMergeNode', { in: 'blur' }, merge);
      el('feMergeNode', { in: 'SourceGraphic' }, merge);
      // Final colour of the whole word: cyan on the left blending into violet on the right
      const gradient = el('linearGradient', { id: `${uid}-final`, x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
      el('stop', { offset: '0%', 'stop-color': FIRST() }, gradient);
      el('stop', { offset: '40%', 'stop-color': FIRST() }, gradient);
      el('stop', { offset: '60%', 'stop-color': VIOLET }, gradient);
      el('stop', { offset: '100%', 'stop-color': VIOLET }, gradient);

      const glowLayer = el('g', { filter: `url(#${uid}-glow)` }, svg);
      fills = el('g', { 'clip-path': `url(#${uid}-clip)` }, glowLayer);
      const strokeWidth = fontSize * 0.34; // wide enough to fill a bold stem from its outline inward

      const makeSide = (paths: Pt[][], color: string, headColor: string): Side => {
        const runs = paths
          .filter((pts) => pts.length > 1)
          .map((pts) => {
            const cum = [0];
            for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
            const length = cum[cum.length - 1];
            const d = `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}`;
            const common = { d, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
            const fill = el('path', { ...common, stroke: color, 'stroke-width': strokeWidth, 'stroke-dasharray': `${length} ${length + 1}`, 'stroke-dashoffset': length }, fills!);
            const head = el('path', { ...common, stroke: headColor, 'stroke-width': strokeWidth * 0.8, 'stroke-dasharray': `0 ${length + 1}`, opacity: 0 }, fills!);
            return { pts, cum, length, fill, head };
          });
        // The particle: bright core, soft halo and a short comet tail, turned along the path tangent
        const particle = el('g', { opacity: 0, filter: `url(#${uid}-glow)` }, svg);
        const r = fontSize * 0.085;
        el('ellipse', { cx: -r * 2.2, cy: 0, rx: r * 3, ry: r * 0.7, fill: color, opacity: 0.55 }, particle);
        el('circle', { r: r * 2.1, fill: color, opacity: 0.45 }, particle);
        el('circle', { r, fill: '#ffffff' }, particle);
        return { runs, total: runs.reduce((sum, run) => sum + run.length, 0), particle };
      };
      sides = [makeSide(leftPaths, FIRST(), FIRST_HEAD()), makeSide(rightPaths, VIOLET, VIOLET_HEAD)];

      // After the collision: the whole word settles into its colour, under a brief white flash.
      // Both are clipped to the letters.
      finalFill = el('rect', { x: 0, y: 0, width: wrapBox.width, height: wrapBox.height, fill: `url(#${uid}-final)`, opacity: 0 }, fills);
      pulse = el('rect', { x: 0, y: 0, width: wrapBox.width, height: wrapBox.height, fill: '#ffffff', opacity: 0 }, fills);

      arm();
      if (origin !== null) schedule();
    };

    // Start the shared clock once the splash screen is gone (it sets data-splash while covering the page)
    const arm = () => {
      if (origin !== null || document.documentElement.dataset.splash) return;
      origin = performance.now() + FIRST_RUN_DELAY_MS;
      if (sides.length) schedule();
    };
    const splashObserver = new MutationObserver(arm);
    splashObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-splash'] });

    const render = (now: number) => {
      if (origin === null || !fills || !pulse || !finalFill) return;
      const t = now - origin;
      if (t < 0) return wait(-t);

      // Both particles share one clock and one duration, so they reach the meeting point together
      const progress = Math.min(1, t / TRAVEL_MS);
      for (const side of sides) {
        const travelled = progress * side.total;
        let offset = 0;
        let headPoint: { x: number; y: number; angle: number } | null = null;
        for (const run of side.runs) {
          const local = travelled - offset;
          offset += run.length;
          const shown = Math.max(0, Math.min(run.length, local));
          run.fill.setAttribute('stroke-dashoffset', String(run.length - shown));
          const active = local > 0 && local < run.length;
          if (active) {
            // Brighter segment just behind the head: the gradient from particle to trail
            const seg = Math.min(shown, run.length * 0.2, 7);
            run.head.setAttribute('stroke-dasharray', `0 ${shown - seg} ${seg} ${run.length + 1}`);
            run.head.setAttribute('opacity', '1');
            headPoint = pointAt(run, shown);
          } else {
            run.head.setAttribute('opacity', '0');
          }
        }
        if (headPoint && progress < 1) {
          side.particle.setAttribute('transform', `translate(${headPoint.x.toFixed(2)} ${headPoint.y.toFixed(2)}) rotate(${headPoint.angle.toFixed(1)})`);
          side.particle.setAttribute('opacity', '1');
        } else {
          side.particle.setAttribute('opacity', '0');
        }
      }

      const sinceMeet = t - TRAVEL_MS;
      pulse.setAttribute('opacity', sinceMeet > 0 && sinceMeet < PULSE_MS ? String(Math.sin((Math.PI * sinceMeet) / PULSE_MS) * 0.75) : '0');
      const settle = Math.max(0, Math.min(1, sinceMeet / SETTLE_MS));
      finalFill.setAttribute('opacity', String(settle * settle * (3 - 2 * settle)));

      // Done: the word stays coloured and the loop stops
      if (sinceMeet < Math.max(PULSE_MS, SETTLE_MS)) frame = requestAnimationFrame(render);
    };

    const wait = (ms: number) => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        frame = requestAnimationFrame(render);
      }, ms);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      frame = requestAnimationFrame(render);
    };

    // The logo starts uncoloured; the particles bring the colour
    tube.classList.add('neon-tube-quiet');

    const rebuild = () => {
      cancelAnimationFrame(measureFrame);
      measureFrame = requestAnimationFrame(() => {
        if (!disposed) build();
      });
    };
    void document.fonts?.ready.then(rebuild);
    const resizeObserver = new ResizeObserver(rebuild);
    resizeObserver.observe(wrap);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(measureFrame);
      clearTimeout(timer);
      resizeObserver.disconnect();
      splashObserver.disconnect();
      tube.classList.remove('neon-tube-quiet');
      svg.replaceChildren();
    };
  }, [text, uid]);

  return (
    <span ref={wrapRef} className="relative inline-block">
      <span ref={tubeRef} className="neon-tube font-bold tracking-tight" data-text={text}>
        {text}
      </span>
      <svg ref={svgRef} aria-hidden="true" focusable="false" className="neon-trace" />
    </span>
  );
}

// ---------- Geometry helpers ----------

/** Closed outlines of the opaque shapes in an RGBA bitmap (marching squares, inside kept on one side) */
function traceContours(data: Uint8ClampedArray, w: number, h: number): Pt[][] {
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 127;
  // Edge midpoints in doubled pixel coordinates; segments per cell case
  const next = new Map<number, number>();
  const stride = 2 * w + 8;
  const key = (x: number, y: number) => (y + 4) * stride + (x + 4);
  const T = (x: number, y: number) => key(2 * x + 1, 2 * y);
  const R = (x: number, y: number) => key(2 * x + 2, 2 * y + 1);
  const B = (x: number, y: number) => key(2 * x + 1, 2 * y + 2);
  const L = (x: number, y: number) => key(2 * x, 2 * y + 1);
  for (let y = -1; y < h; y++) {
    for (let x = -1; x < w; x++) {
      const c = (inside(x, y) ? 8 : 0) | (inside(x + 1, y) ? 4 : 0) | (inside(x + 1, y + 1) ? 2 : 0) | (inside(x, y + 1) ? 1 : 0);
      switch (c) {
        case 1: next.set(L(x, y), B(x, y)); break;
        case 2: next.set(B(x, y), R(x, y)); break;
        case 3: next.set(L(x, y), R(x, y)); break;
        case 4: next.set(R(x, y), T(x, y)); break;
        case 5: next.set(L(x, y), T(x, y)); next.set(R(x, y), B(x, y)); break;
        case 6: next.set(B(x, y), T(x, y)); break;
        case 7: next.set(L(x, y), T(x, y)); break;
        case 8: next.set(T(x, y), L(x, y)); break;
        case 9: next.set(T(x, y), B(x, y)); break;
        case 10: next.set(T(x, y), R(x, y)); next.set(B(x, y), L(x, y)); break;
        case 11: next.set(T(x, y), R(x, y)); break;
        case 12: next.set(R(x, y), L(x, y)); break;
        case 13: next.set(R(x, y), B(x, y)); break;
        case 14: next.set(B(x, y), L(x, y)); break;
      }
    }
  }
  const loops: Pt[][] = [];
  const seen = new Set<number>();
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const loop: Pt[] = [];
    let k: number | undefined = start;
    while (k !== undefined && !seen.has(k)) {
      seen.add(k);
      const kx = (k % stride) - 4;
      const ky = Math.floor(k / stride) - 4;
      loop.push([kx / 2 + 0.5, ky / 2 + 0.5]); // back to pixel-centre coordinates
      k = next.get(k);
    }
    if (loop.length > 2) loops.push(loop);
  }
  return loops;
}

/** One round of Chaikin corner cutting on a closed polyline: smooths the pixel staircase */
function chaikin(loop: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < loop.length; i++) {
    const [ax, ay] = loop[i];
    const [bx, by] = loop[(i + 1) % loop.length];
    out.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
  }
  return out;
}

/** Drops points that sit on (nearly) straight runs, keeping curves and corners */
function simplify(loop: Pt[], epsilon = 0.35): Pt[] {
  const open = [...loop, loop[0]];
  const last = open.length - 1;
  // A closed loop starts and ends on the same point, so split it at the point farthest from the start
  let far = 1;
  for (let i = 1; i < last; i++) {
    if (Math.hypot(open[i][0] - open[0][0], open[i][1] - open[0][1]) > Math.hypot(open[far][0] - open[0][0], open[far][1] - open[0][1])) far = i;
  }
  const keep = new Uint8Array(open.length);
  keep[0] = keep[far] = keep[last] = 1;
  const stack: [number, number][] = [[0, far], [far, last]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = open[a];
    const [bx, by] = open[b];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    let worst = -1;
    let index = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((bx - ax) * (ay - open[i][1]) - (ax - open[i][0]) * (by - ay)) / len;
      if (d > worst) {
        worst = d;
        index = i;
      }
    }
    if (worst > epsilon) {
      keep[index] = 1;
      stack.push([a, index], [index, b]);
    }
  }
  return open.slice(0, -1).filter((_, i) => keep[i]);
}

function signedArea(loop: Pt[]): number {
  let area = 0;
  for (let i = 0; i < loop.length; i++) {
    const [ax, ay] = loop[i];
    const [bx, by] = loop[(i + 1) % loop.length];
    area += ax * by - bx * ay;
  }
  return area / 2;
}

function polylineLength(pts: Pt[]): number {
  let length = 0;
  for (let i = 1; i < pts.length; i++) length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return length;
}

/** The first `length` of a polyline, ending on an interpolated point */
function slicePolyline(pts: Pt[], length: number): Pt[] {
  const out: Pt[] = [pts[0]];
  let travelled = 0;
  for (let i = 1; i < pts.length; i++) {
    const step = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (travelled + step >= length) {
      const f = step ? (length - travelled) / step : 0;
      out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]);
      return out;
    }
    travelled += step;
    out.push(pts[i]);
  }
  return out;
}

/** Position and tangent direction (degrees) at a distance along a run */
function pointAt(run: Run, distance: number) {
  const { pts, cum } = run;
  let lo = 0;
  let hi = cum.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= distance) lo = mid;
    else hi = mid;
  }
  const step = cum[hi] - cum[lo] || 1;
  const f = Math.min(1, Math.max(0, (distance - cum[lo]) / step));
  const [ax, ay] = pts[lo];
  const [bx, by] = pts[hi];
  // Tangent from a short window around the head, so it turns smoothly at corners
  const back = pts[Math.max(0, lo - 2)];
  const ahead = pts[Math.min(pts.length - 1, hi + 2)];
  return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f, angle: (Math.atan2(ahead[1] - back[1], ahead[0] - back[0]) * 180) / Math.PI };
}
