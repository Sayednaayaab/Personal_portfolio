import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { ServiceItem } from '@/data/developer';
import { cn } from '@/lib/utils';
import './service-machine.css';

/** Time each service stays in the tray before the next one drops */
const SERVICE_MS = 7000;

/** Keeps hidden details out of tab order (React 18 passes the attribute straight through) */
const HIDDEN = { inert: '' } as object;

/** What fits on a shelf label; also the name of the product photo in public/services */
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
const COLUMNS = 4;
const slotCode = (i: number) => `${'AB'[Math.floor(i / COLUMNS)]}${(i % COLUMNS) + 1}`;
const spot = (i: number) => ({ '--col': i % COLUMNS, '--row': Math.floor(i / COLUMNS) }) as CSSProperties;

function Toy({ service }: { service: ServiceItem }) {
  return <img src={`/services/${service.icon}.webp`} alt="" draggable={false} decoding="async" className="toy" />;
}

interface ServiceMachineProps {
  services: ServiceItem[];
  onOpen: (service: ServiceItem) => void;
  onInquire: () => void;
}

/**
 * Services in a vending machine. Every service is a product on a shelf; pick one and its coil turns, the
 * product drops into the tray and its details appear alongside. Photos come from the 3D studio in scripts/bags.
 */
export function ServiceMachine({ services, onOpen, onInquire }: ServiceMachineProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '-25% 0px' });
  const near = useInView(ref, { margin: '1200px 0px', once: true });
  // `turn` counts purchases, so the same product can be bought twice in a row
  const [{ active, last, turn }, setSale] = useState({ active: 0, last: -1, turn: 0 });
  const [hovered, setHovered] = useState(false);
  // Once somebody presses a button themselves, the machine stops choosing for them
  const [chosen, setChosen] = useState(false);

  const buy = (i: number) => setSale((s) => ({ active: i, last: s.active, turn: s.turn + 1 }));

  useEffect(() => {
    if (reduce || hovered || chosen || !inView) return;
    const timer = setTimeout(() => buy((active + 1) % services.length), SERVICE_MS);
    return () => clearTimeout(timer);
  }, [active, turn, hovered, chosen, inView, reduce, services.length]);

  return (
    <div
      ref={ref}
      className="grid items-center gap-10 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-14 xl:gap-20"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <div className={cn('machine', !inView && 'machine-asleep')}>
        {near && (
          <>
            <img src="/services/inside.webp" alt="" draggable={false} className="machine-inside" />
            {services.map((s, i) => (
              <button
                key={s.title}
                type="button"
                aria-pressed={i === active}
                aria-label={s.title}
                style={spot(i)}
                className={cn('product', i === active && 'product-sold')}
                onClick={() => {
                  setChosen(true);
                  buy(i);
                }}
              >
                <i key={i === active ? `c${turn}` : 'c'} className="coil" />
                <i className="toy-shadow" />
                <Toy key={i === active ? `t${turn}` : 't'} service={s} />
                <span className="price">{LABELS[s.icon] ?? s.title}</span>
              </button>
            ))}
            {last >= 0 && last !== active && (
              <span key={`taken${turn}`} className="drop drop-taken" style={spot(last)} aria-hidden="true">
                <Toy service={services[last]} />
              </span>
            )}
            <span key={`drop${turn}`} className="drop" style={spot(active)} aria-hidden="true">
              <Toy service={services[active]} />
            </span>
            <i className="machine-glass" aria-hidden="true" />
            <span key={`flap${turn}`} className="flap" aria-hidden="true">
              Push
            </span>
            <img src="/services/cabinet.webp" alt="" draggable={false} className="machine-cabinet" />
            <p className="machine-display" aria-hidden="true">
              <b>{slotCode(active)}</b>
              <span key={turn}>{LABELS[services[active].icon] ?? services[active].title}</span>
            </p>
          </>
        )}
      </div>

      {/* All details share one cell, so nothing below moves when the service changes */}
      <div className="grid">
        {services.map((s, i) => {
          const open = i === active;
          return (
            <article key={s.title} className={cn('details col-start-1 row-start-1 flex flex-col items-start', open && 'details-on')} {...(open ? {} : HIDDEN)}>
              <h4 className="text-[clamp(1.9rem,4vw,3.4rem)] font-extrabold leading-[1.02] [font-stretch:118%]">{s.title}</h4>
              <p className="mt-4 max-w-[48ch] text-base leading-relaxed text-muted-foreground md:text-lg">{s.description}</p>
              <ul className="mt-6 w-full border-t-2 border-border">
                {s.capabilities.map((c, n) => (
                  <li key={c} className="border-b-2 border-border py-2.5 text-base font-semibold leading-snug" style={{ '--i': n } as CSSProperties}>
                    {c}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-muted-foreground">Built with {s.techStack.join(', ')}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" onClick={onInquire} className="h-12 cursor-pointer rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground outline-none transition-transform hover:scale-[1.04] focus-visible:ring-2 focus-visible:ring-foreground">
                  Discuss this
                </button>
                <button type="button" onClick={() => onOpen(s)} className="flex h-12 cursor-pointer items-center gap-1.5 rounded-full border-2 border-border px-6 text-base font-semibold outline-none transition-transform hover:scale-[1.04] focus-visible:ring-2 focus-visible:ring-primary">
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
