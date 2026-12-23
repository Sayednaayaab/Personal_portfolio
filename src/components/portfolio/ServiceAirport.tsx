import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { ServiceItem } from '@/data/developer';
import { cn } from '@/lib/utils';
import { RUNWAY, SITES, drive, parked, planeFrame, project, route, type Pose } from './airport-map';
import './service-airport.css';

/** Time at each building before the plane moves on by itself */
const STAY_MS = 7500;
/** How long it stays put after somebody picked a building */
const HOLD_MS = 20000;

/** Keeps hidden details out of tab order (React 18 passes the attribute straight through) */
const HIDDEN = { inert: '' } as object;

/** Names short enough for a tag over the building */
const LABELS: Record<string, string> = {
  code: 'Web apps',
  shopping: 'Online shops',
  android: 'Android apps',
  consulting: 'Consulting',
  backend: 'Flask APIs',
  ai: 'AI & LLMs',
  automation: 'n8n flows',
  deploy: 'Deployment',
};
const spot = (x: number, y: number, more?: object) => ({ '--x': x.toFixed(1), '--y': y.toFixed(1), ...more }) as CSSProperties;

interface ServiceAirportProps {
  services: ServiceItem[];
  onOpen: (service: ServiceItem) => void;
  onInquire: () => void;
}

/**
 * Services as a model airport. Every service has its own building; pick one and a small jet pushes back, taxis
 * over and parks there while the building lights up. The photos come from the 3D studio in scripts/bags.
 * Phones see a close-up, with the camera following the jet.
 */
export function ServiceAirport({ services, onOpen, onInquire }: ServiceAirportProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const jet = useRef<HTMLSpanElement>(null);
  const sheet = useRef<HTMLImageElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const near = useInView(ref, { margin: '1200px 0px', once: true });
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [held, setHeld] = useState(0);
  const pose = useRef<Pose>(parked(SITES[services[0].icon]));
  const atGate = useRef(true);

  const show = (p: Pose) => {
    pose.current = p;
    if (!jet.current || !sheet.current || !field.current) return;
    const at = project(p.x, p.z);
    const frame = planeFrame(p);
    jet.current.style.transform = `translate(calc(${at.x.toFixed(2)} * var(--u)), calc(${at.y.toFixed(2)} * var(--u))) scale(${(at.scale * 1.15).toFixed(3)})`;
    sheet.current.style.transform = `translate(${(-(frame % 8) * 100) / 8}%, ${(-Math.floor(frame / 8) * 100) / 8}%)`;
    field.current.style.setProperty('--cam', (-at.x).toFixed(1));
  };

  const shown = useRef(active);
  useEffect(() => {
    if (!near) return;
    const site = SITES[services[active].icon];
    if (shown.current === active || reduce) {
      shown.current = active;
      atGate.current = true;
      show(parked(site));
      return;
    }
    shown.current = active;
    const legs = route(pose.current, atGate.current, site);
    atGate.current = false;
    return drive(pose.current, legs, show, () => (atGate.current = true));
  }, [active, near, reduce, services]);

  useEffect(() => {
    if (!held) return;
    const timer = setTimeout(() => setHeld(0), HOLD_MS);
    return () => clearTimeout(timer);
  }, [held]);
  useEffect(() => {
    if (reduce || hovered || held || !inView) return;
    const timer = setTimeout(() => setActive((i) => (i + 1) % services.length), STAY_MS);
    return () => clearTimeout(timer);
  }, [active, hovered, held, inView, reduce, services.length]);

  const pick = (i: number) => {
    setActive(i);
    setHeld(Date.now());
  };
  const beacon = project(SITES.consulting.x, SITES.consulting.z - 4, 197);
  const strip = project(0, RUNWAY);

  return (
    <div ref={ref} className={cn(!inView && 'airport-asleep')} onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)} onPointerLeave={() => setHovered(false)}>
      <div className="airport">
        {near && (
          <div ref={field} className="airport-field">
            <img src="/airport/field.webp" alt="" draggable={false} decoding="async" className="airport-photo" />
            {services.map((s, i) => {
              const site = SITES[s.icon];
              const at = project(site.x, site.z + 45);
              return <img key={s.icon} src={`/airport/${s.icon}.webp`} alt="" draggable={false} decoding="async" className={cn('airport-lit', site.z > 0 && 'airport-lit-front', i === active && 'airport-lit-on')} style={spot(at.x, at.y)} />;
            })}
            <i className="airport-beacon" style={spot(beacon.x, beacon.y)} aria-hidden="true" />
            <i className="airport-chase" style={spot(0, project(0, RUNWAY - 50).y)} aria-hidden="true" />
            {services.map((s, i) => {
              const site = SITES[s.icon];
              const at = project(site.x, site.z, site.top);
              return (
                <button key={s.icon} type="button" className="airport-tag" style={spot(at.x, at.y)} aria-pressed={i === active} aria-label={s.title} onClick={() => pick(i)}>
                  <i aria-hidden="true" />
                  <span>{LABELS[s.icon] ?? s.title}</span>
                </button>
              );
            })}
            <span ref={jet} className="airport-jet" aria-hidden="true">
              <img ref={sheet} src="/airport/plane.webp" alt="" draggable={false} />
            </span>
            <span className="airport-arrival" style={spot(0, strip.y)} aria-hidden="true">
              <span className="airport-jet">
                <img src="/airport/plane.webp" alt="" draggable={false} />
              </span>
            </span>
          </div>
        )}
      </div>

      <div className="container-custom">
        <div className="airport-picks" role="group" aria-label="Services">
          {services.map((s, i) => (
            <button key={s.icon} type="button" aria-pressed={i === active} onClick={() => pick(i)}>
              {LABELS[s.icon] ?? s.title}
            </button>
          ))}
        </div>
        {/* All details share one cell, so nothing below moves when the service changes */}
        <div className="grid">
          {services.map((s, i) => {
            const open = i === active;
            return (
              <article key={s.title} className={cn('airport-info col-start-1 row-start-1', open && 'airport-info-on')} {...(open ? {} : HIDDEN)}>
                <div>
                  <h4 className="text-[clamp(1.6rem,2.5vw,2.3rem)] font-extrabold leading-[1.05] [font-stretch:115%]">{s.title}</h4>
                  <p className="mt-3 max-w-[46ch] leading-relaxed text-muted-foreground">{s.description}</p>
                </div>
                <ul>
                  {s.capabilities.map((c) => (
                    <li key={c} className="border-t-2 border-border py-2.5 font-semibold leading-snug">
                      {c}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-3 lg:flex-col">
                  <button type="button" onClick={onInquire} className="h-12 cursor-pointer rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground outline-none transition-transform hover:scale-[1.04] focus-visible:ring-2 focus-visible:ring-foreground">
                    Discuss this
                  </button>
                  <button type="button" onClick={() => onOpen(s)} className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-full border-2 border-border px-6 text-base font-semibold outline-none transition-transform hover:scale-[1.04] focus-visible:ring-2 focus-visible:ring-primary">
                    Full details <ArrowUpRight className="size-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
