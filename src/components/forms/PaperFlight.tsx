import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { drawPaper, SHEET_H, type Pose } from './paper';

export type Outcome = 'pending' | 'sent' | 'failed';
export interface Letter {
  name: string;
  subject: string;
  message: string;
}
interface PaperFlightProps {
  letter: Letter;
  /** The form it is made from; the plane circles above it until the server has answered */
  over: HTMLElement;
  outcome: Outcome;
  /** The plane has reached the mail box, or is a flat sheet on the form again */
  onDone: () => void;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const turnTo = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** What the visitor wrote, as a letter */
function write({ name, subject, message }: Letter) {
  const c = document.createElement('canvas');
  const [w, h] = [720, Math.round(360 * SHEET_H)];
  [c.width, c.height] = [w, h];
  const q = c.getContext('2d')!;
  const font = getComputedStyle(document.body).fontFamily;
  q.fillStyle = '#f7f4ed';
  q.fillRect(0, 0, w, h);
  q.fillStyle = '#ff6624';
  q.fillRect(0, 0, w, 26);
  let y = 120;
  const text = (value: string, size: number, weight: number, color: string, lines: number) => {
    q.font = `${weight} ${size}px ${font}`;
    q.fillStyle = color;
    for (const paragraph of value.split('\n')) {
      let line = '';
      for (const word of [...paragraph.split(' '), null]) {
        if (word !== null && q.measureText(`${line} ${word}`).width < w - 120) {
          line = line ? `${line} ${word}` : word;
          continue;
        }
        if (lines-- <= 0) return;
        q.fillText(line, 60, y, w - 120);
        y += size * 1.45;
        line = word ?? '';
      }
    }
  };
  text(subject, 46, 800, '#0e2019', 2);
  y += 10;
  text(message, 29, 500, '#26392f', 14);
  y += 24;
  text(name, 34, 700, '#ae3c09', 1);
  return c;
}

/** The message folds itself into a paper plane and flies off. It starts at once and covers the wait: the plane circles
 *  until the server has the message. If that fails it comes back and unfolds. */
export function PaperFlight({ letter, over, outcome, onDone }: PaperFlightProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ outcome, onDone });
  live.current = { outcome, onDone };
  const first = useRef(letter);

  useEffect(() => {
    const c = ref.current!;
    const q = c.getContext('2d')!;
    const face = write(first.current);
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const size = () => {
      c.width = Math.round(window.innerWidth * dpr);
      c.height = Math.round(window.innerHeight * dpr);
    };
    size();
    window.addEventListener('resize', size);
    const target = document.querySelector<HTMLElement>('[data-mail-target]');
    const middle = () => {
      const b = over.getBoundingClientRect();
      // On a phone the form is taller than the screen, so stay on the part that can be seen
      const [top, end] = [Math.max(b.top, 0), Math.min(b.bottom, window.innerHeight)];
      return { x: b.left + b.width / 2, y: end - top > 120 ? (top + end) / 2 : window.innerHeight / 2, w: b.width, h: Math.max(240, end - top) };
    };
    const m0 = middle();
    const flat = Math.min(m0.h * 0.86, m0.w * 1.1, 560) / SHEET_H;
    const small = (window.innerWidth < 640 ? 104 : 142) / SHEET_H;
    const pose: Pose = { x: m0.x, y: m0.y, scale: flat, heading: Math.PI / 2, roll: 0, tilt: 0, steps: [0, 0, 0], alpha: 0 };
    let [raf, last, t, air, leaving, home, round] = [0, performance.now(), 0, 0, 0, 0, Math.PI * 0.35];
    let speed = 0;
    let trail: [number, number][] = [];
    let done = false;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      const m = middle();
      const state = live.current.outcome;

      if (home > 0) {
        // Back on the form: turn upright and unfold
        home += dt;
        const k = 1 - Math.exp(-9 * dt);
        pose.x += (m.x - pose.x) * k;
        pose.y += (m.y - pose.y) * k;
        pose.heading += turnTo(pose.heading, Math.PI / 2) * k;
        pose.roll += -pose.roll * k;
        pose.tilt += -pose.tilt * k;
        pose.scale = small + (flat - small) * smooth(0.1, 0.7, home);
        pose.steps = [1 - smooth(0.6, 0.95, home), 1 - smooth(0.4, 0.75, home), 1 - smooth(0.15, 0.55, home)];
        pose.alpha = 1 - smooth(0.98, 1.2, home);
        if (home > 1.2) done = true;
      } else {
        pose.steps = [smooth(0.2, 0.56, t), smooth(0.48, 0.84, t), smooth(0.8, 1.18, t)];
        pose.alpha = smooth(0, 0.16, t);
        const off = smooth(0.8, 1.5, t);
        pose.scale = flat + (small - flat) * off;
        pose.tilt = -0.5 * off;
        if (t > 1.02) {
          air += dt;
          let goal = { x: 0, y: 0 };
          let agility = 3.4;
          if (state === 'pending') {
            // Circles above the form for as long as it takes
            const [rx, ry] = [Math.min(m.w * 0.4, 300), Math.min(m.h * 0.3, 190)];
            const [ax, ay] = [(pose.x - m.x) / rx, (m.y - pose.y) / ry];
            round = Math.atan2(ay, ax) + 0.85;
            goal = { x: m.x + Math.cos(round) * rx, y: m.y - Math.sin(round) * ry };
          } else {
            leaving += dt;
            agility = 3.6 + leaving * 7;
            const b = state === 'sent' ? target?.getBoundingClientRect() : null;
            // If the mail box is scrolled out of view it flies over the edge towards it
            goal = b ? { x: b.left + b.width / 2, y: clamp(b.top + b.height / 2, -80, window.innerHeight + 80) } : state === 'sent' ? { x: window.innerWidth + 120, y: -80 } : m;
          }
          const far = Math.hypot(goal.x - pose.x, goal.y - pose.y);
          const bend = clamp(turnTo(pose.heading, Math.atan2(pose.y - goal.y, goal.x - pose.x)) * 4, -agility, agility);
          pose.heading += bend * dt;
          speed += ((state === 'pending' ? 520 : 760) - speed) * (1 - Math.exp(-3.2 * dt));
          const step = Math.min(speed * dt, Math.max(far, 1));
          pose.x += Math.cos(pose.heading) * step;
          pose.y -= Math.sin(pose.heading) * step;
          // It leans into its turns, and the air is never quite still
          pose.roll += (-bend * 0.2 + Math.sin(t * 5.3) * 0.05 - pose.roll) * (1 - Math.exp(-8 * dt));
          if (state === 'sent') pose.scale *= clamp(far / 190, 0.34, 1);
          trail.push([pose.x - Math.cos(pose.heading) * pose.scale * 1.3, pose.y + Math.sin(pose.heading) * pose.scale * 1.3]);
          if (leaving && (far < 26 || leaving > 2.4)) {
            if (state === 'failed') home = 0.001;
            else done = true;
          }
        }
      }
      trail = trail.slice(-54);
      q.setTransform(dpr, 0, 0, dpr, 0, 0);
      q.clearRect(0, 0, window.innerWidth, window.innerHeight);
      // Dashes that stay where they were flown
      for (let i = 1; i < trail.length; i++) {
        if (Math.floor((i + Math.round(air / 0.0167) - trail.length) / 4) % 2) continue;
        q.strokeStyle = `rgba(247,244,237,${((0.75 * i) / trail.length) * (home ? 0 : 1)})`;
        q.lineWidth = 2.5;
        q.beginPath();
        q.moveTo(...trail[i - 1]);
        q.lineTo(...trail[i]);
        q.stroke();
      }
      if (!done) drawPaper(q, face, pose, dpr);
      if (done) {
        cancelAnimationFrame(raf);
        live.current.onDone();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', size);
    };
  }, [over]);

  return createPortal(<canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[80] size-full" />, document.body);
}
