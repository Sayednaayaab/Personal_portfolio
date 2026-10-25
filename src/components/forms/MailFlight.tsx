import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Send } from 'lucide-react';

/** Seconds the message takes to fly from the Send button to the mail box */
export const FLIGHT_SECONDS = 1.15;
const SAMPLES = 32;

export interface Flight {
  xs: number[];
  ys: number[];
  rotate: number[];
  scale: number[];
  opacity: number[];
  target: HTMLElement;
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Plans a curved flight from `from` (the Send button) to the contact card's mail icon box
 * ([data-mail-target]). Returns null when there's nothing to fly to or motion is reduced.
 */
export function planFlight(from: HTMLElement | null): Flight | null {
  const target = document.querySelector<HTMLElement>('[data-mail-target]');
  if (!from || !target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;

  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const p0 = { x: a.left + a.width / 2, y: a.top + a.height / 2 };
  // If the mail box is scrolled out of view (e.g. above the form on a phone), fly off the top edge towards it
  const p1 = { x: b.left + b.width / 2, y: Math.max(b.top + b.height / 2, -60) };
  const distance = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  // Control point above the midpoint, so the message arcs up and over instead of sliding straight
  const c = { x: (p0.x + p1.x) / 2, y: Math.min(p0.y, p1.y) - Math.max(120, distance * 0.35) };

  const xs: number[] = [];
  const ys: number[] = [];
  const rotate: number[] = [];
  const scale: number[] = [];
  const opacity: number[] = [];
  for (let i = 0; i <= SAMPLES; i++) {
    // Sampling an eased parameter with evenly spaced keyframes gives a smooth start and landing
    const u = easeInOutCubic(i / SAMPLES);
    const v = 1 - u;
    xs.push(v * v * p0.x + 2 * v * u * c.x + u * u * p1.x);
    ys.push(v * v * p0.y + 2 * v * u * c.y + u * u * p1.y);
    // Tangent of the curve; the paper-plane icon points up-right, so turn it by +45°
    const dx = 2 * v * (c.x - p0.x) + 2 * u * (p1.x - c.x);
    const dy = 2 * v * (c.y - p0.y) + 2 * u * (p1.y - c.y);
    rotate.push((Math.atan2(dy, dx) * 180) / Math.PI + 45);
    const t = i / SAMPLES;
    scale.push(1 + 0.3 * Math.sin(Math.PI * t) - 0.5 * t * t * t); // lifts off, then shrinks into the box
    opacity.push(t < 0.86 ? 1 : Math.max(0, 1 - (t - 0.86) / 0.14));
  }
  return { xs, ys, rotate, scale, opacity, target };
}

/** The flying message: a glowing paper plane with a short trail, drawn above everything */
export function MailFlight({ flight, onArrive }: { flight: Flight; onArrive: () => void }) {
  const transition = { duration: FLIGHT_SECONDS, ease: 'linear' as const };
  return createPortal(
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[80]">
      {/* Trail: fading sparks a beat behind the plane, on the same path */}
      {[3, 2, 1].map((k) => (
        <motion.span
          key={k}
          className="absolute left-0 top-0 block rounded-full bg-accent"
          style={{ width: 8 - k * 1.5, height: 8 - k * 1.5, marginLeft: -(8 - k * 1.5) / 2, marginTop: -(8 - k * 1.5) / 2, boxShadow: '0 0 10px hsl(175 80% 50%)' }}
          initial={{ x: flight.xs[0], y: flight.ys[0], opacity: 0 }}
          animate={{ x: flight.xs, y: flight.ys, opacity: flight.opacity.map((o) => o * (0.55 - k * 0.12)) }}
          transition={{ ...transition, delay: k * 0.045 }}
        />
      ))}
      <motion.div
        className="absolute left-0 top-0"
        initial={{ x: flight.xs[0], y: flight.ys[0], rotate: flight.rotate[0], scale: 0.6, opacity: 0 }}
        animate={{ x: flight.xs, y: flight.ys, rotate: flight.rotate, scale: flight.scale, opacity: flight.opacity }}
        transition={transition}
        onAnimationComplete={onArrive}
      >
        <div className="-ml-5 -mt-5 flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-white shadow-[0_0_24px_rgba(56,189,248,0.7)] ring-1 ring-white/30">
          <Send className="size-[18px]" />
        </div>
      </motion.div>
    </div>,
    document.body
  );
}
