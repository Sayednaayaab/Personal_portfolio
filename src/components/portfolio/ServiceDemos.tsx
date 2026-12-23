import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { ServiceItem } from '@/data/developer';
import { cn } from '@/lib/utils';
import { SCENES } from './service-scenes';
import './service-demos.css';

/** Keeps hidden details out of tab order (React 18 passes the attribute straight through) */
const HIDDEN = { inert: '' } as object;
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

interface ServiceDemosProps {
  services: ServiceItem[];
  onOpen: (service: ServiceItem) => void;
  onInquire: () => void;
}

/**
 * Services that show themselves at work: every one plays a short film of what the client gets, in windows on a
 * sunset desktop. When a film ends the next service starts, unless somebody is looking at this one.
 */
export function ServiceDemos({ services, onOpen, onInquire }: ServiceDemosProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const near = useInView(ref, { margin: '900px 0px', once: true });
  const [{ active, step, run }, setPlay] = useState({ active: 0, step: 0, run: 0 });
  const [hovered, setHovered] = useState(false);
  /** Showings left before moving on; picking a service asks for two */
  const encore = useRef(0);
  const icon = services[active].icon;
  const { times, Main, Side } = SCENES[icon];
  const now = reduce ? times.length - 1 : step;

  useEffect(() => {
    if (reduce || !inView) return;
    const timer = setTimeout(() => {
      setPlay((p) => {
        if (p.step < times.length - 1) return { ...p, step: p.step + 1 };
        const stay = hovered || encore.current > 0;
        encore.current = Math.max(0, encore.current - 1);
        return { active: stay ? p.active : (p.active + 1) % services.length, step: 0, run: p.run + 1 };
      });
    }, times[step]);
    return () => clearTimeout(timer);
  }, [active, step, run, times, hovered, inView, reduce, services.length]);

  const pick = (i: number) => {
    encore.current = 1;
    setPlay((p) => ({ active: i, step: 0, run: p.run + 1 }));
  };

  return (
    <div ref={ref} className={cn('demos', !inView && 'demos-asleep')} onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)} onPointerLeave={() => setHovered(false)}>
      <div className="demos-show">
        <div className="demos-list" role="group" aria-label="Services">
          {services.map((s, i) => (
            <button key={s.icon} type="button" aria-pressed={i === active} aria-label={s.title} onClick={() => pick(i)}>
              {near && <img src={`/services/${s.icon}.webp`} alt="" draggable={false} decoding="async" />}
              <span>{LABELS[s.icon] ?? s.title}</span>
              {i === active && !reduce && <i key={run} style={{ animationDuration: `${times.reduce((a, b) => a + b, 0)}ms` } as CSSProperties} />}
            </button>
          ))}
        </div>
        <div className="demos-stage" role="img" aria-label={`Short demo of ${services[active].title}, with sample data`}>
          {near && (
            <div key={`${icon}${run}`} className={cn('scene', `scene-${icon}`)} aria-hidden="true">
              <div className="scene-main">
                <Main step={now} />
              </div>
              <div className="scene-side">
                <Side step={now} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* All details share one cell, so nothing below moves when the service changes */}
      <div className="grid">
        {services.map((s, i) => {
          const open = i === active;
          return (
            <article key={s.title} className={cn('demos-info col-start-1 row-start-1', open && 'demos-info-on')} {...(open ? {} : HIDDEN)}>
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
  );
}
