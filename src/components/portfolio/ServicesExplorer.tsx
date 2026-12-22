import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Plus } from 'lucide-react';
import type { ServiceItem } from '@/data/developer';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

/** Time each service stays open before the next one */
const SERVICE_MS = 7000;

/** Keeps folded content out of tab order (React 18 passes the attribute straight through) */
const CLOSED = { inert: '' } as object;

interface ServicesExplorerProps {
  services: ServiceItem[];
  getIcon: (name: string) => ReactNode;
  onOpen: (service: ServiceItem) => void;
  onInquire: () => void;
}

/**
 * Services as one tall list of big rows. The open row floods with liquid and unfolds to show what you get;
 * it steps through the list by itself on large screens and waits while the mouse is over it.
 */
export function ServicesExplorer({ services, getIcon, onOpen, onInquire }: ServicesExplorerProps) {
  const reduce = useReducedMotion();
  const small = useIsMobile();
  const rootRef = useRef<HTMLUListElement>(null);
  const inView = useInView(rootRef, { margin: '-25% 0px' });
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduce || small || paused || !inView) return;
    const timer = setTimeout(() => setActive((a) => (a + 1) % services.length), SERVICE_MS);
    return () => clearTimeout(timer);
  }, [active, paused, inView, reduce, small, services.length]);

  return (
    <ul ref={rootRef} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} className="border-t-2 border-border">
      {services.map((s, i) => {
        const open = i === active;
        return (
          <li key={s.title} className={cn('relative overflow-hidden border-b-2 border-border transition-colors duration-500', open && 'text-primary-foreground')}>
            <span aria-hidden="true" className={cn('flood', open && 'flood-on')} />
            <h4 className="relative">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setActive(i)}
                className="group flex w-full cursor-pointer items-center gap-4 px-3 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground md:gap-7 md:px-6 md:py-4"
              >
                <span className={cn('shrink-0 transition-colors [&_svg]:size-6 md:[&_svg]:size-8', !open && 'text-primary')}>{getIcon(s.icon)}</span>
                <span className="flex-1 text-[clamp(1.2rem,3.3vw,2.9rem)] font-extrabold leading-[1.05] transition-transform duration-200 ease-out [font-stretch:120%] group-hover:translate-x-2 md:group-hover:translate-x-4">
                  {s.title}
                </span>
                <Plus className={cn('size-6 shrink-0 transition-transform duration-500 md:size-9', open && 'rotate-[135deg]')} />
              </button>
            </h4>
            <div className={cn('relative grid transition-[grid-template-rows] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
              <div className="overflow-hidden" {...(open ? {} : CLOSED)}>
                <div className="grid gap-6 px-3 pb-7 pt-1 md:px-6 lg:min-h-[13.5rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12 lg:pl-[5.25rem]">
                  <div className="flex flex-col items-start gap-5">
                    <p className="max-w-[46ch] text-base leading-relaxed md:text-lg">{s.description}</p>
                    <div className="mt-auto flex flex-wrap gap-3">
                      <button type="button" onClick={onInquire} className="h-11 cursor-pointer rounded-full bg-primary-foreground px-5 text-base font-semibold text-foreground transition-transform hover:scale-[1.04]">
                        Discuss this
                      </button>
                      <button type="button" onClick={() => onOpen(s)} className="flex h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 border-primary-foreground px-5 text-base font-semibold transition-transform hover:scale-[1.04]">
                        Full details <ArrowUpRight className="size-4" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <ul className="space-y-1.5">
                      {s.capabilities.map((c, n) => (
                        <li
                          key={c}
                          className={cn('border-b border-primary-foreground/25 pb-1.5 text-base font-semibold leading-snug transition-all duration-500', open ? 'opacity-100' : 'translate-x-8 opacity-0')}
                          style={{ transitionDelay: open ? `${250 + n * 80}ms` : '0ms' }}
                        >
                          {c}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-sm">Built with {s.techStack.join(', ')}</p>
                  </div>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
