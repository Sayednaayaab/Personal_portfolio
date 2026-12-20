import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Check, MessageSquare } from 'lucide-react';
import type { ServiceItem } from '@/data/developer';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;
/** Time each service stays selected before the next one */
const SERVICE_MS = 6500;

interface ServicesExplorerProps {
  services: ServiceItem[];
  getIcon: (name: string) => ReactNode;
  onOpen: (service: ServiceItem) => void;
  onInquire: () => void;
}

/**
 * All services in one compact view: a list on the left and, on the right, the selected service drawn as
 * a small diagram (what it is → what I deliver → the tools). It steps through the list by itself,
 * pauses on hover, and any row can be clicked.
 */
export function ServicesExplorer({ services, getIcon, onOpen, onInquire }: ServicesExplorerProps) {
  const reduceMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const inView = useInView(rootRef, { margin: '-10% 0px' });
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  // Bumped on resume so the progress bar and the timer restart together
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (reduceMotion || paused || !inView) return;
    const timer = setTimeout(() => setActive((a) => (a + 1) % services.length), SERVICE_MS);
    return () => clearTimeout(timer);
  }, [active, paused, inView, reduceMotion, services.length, round]);

  const service = services[active];

  return (
    <div
      ref={rootRef}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        setRound((r) => r + 1);
      }}
      className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-6"
    >
      {/* Service list: icons with a progress line under the selected one */}
      <ul role="tablist" aria-label="Services" className="grid grid-cols-2 gap-2 lg:grid-cols-1">
        {services.map((s, i) => {
          const isActive = i === active;
          return (
            <li key={s.title}>
              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActive(i)}
                className={cn(
                  'group relative flex w-full cursor-pointer items-center gap-3 overflow-hidden rounded-xl border px-3 py-2.5 text-left transition-all duration-300',
                  isActive ? 'border-accent/60 bg-accent/10 shadow-[0_0_24px_-10px] shadow-accent/60' : 'border-border/60 bg-card/60 hover:border-accent/30'
                )}
              >
                <span
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-lg border transition-colors',
                    isActive ? 'border-accent bg-accent text-accent-foreground' : 'border-border/60 bg-secondary/70 text-accent'
                  )}
                >
                  {getIcon(s.icon)}
                </span>
                <span className={cn('min-w-0 flex-1 truncate text-sm font-semibold tracking-tight', isActive ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground')}>
                  {s.title}
                </span>
                {isActive && !reduceMotion && (
                  <span
                    key={`${active}-${round}`}
                    aria-hidden="true"
                    className="stage-fill absolute inset-x-0 bottom-0 h-0.5 origin-left bg-gradient-to-r from-primary to-accent"
                    style={{ animationDuration: `${SERVICE_MS}ms`, animationPlayState: paused || !inView ? 'paused' : 'running' }}
                  />
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Selected service drawn as: request → deliverables → tools */}
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/80 p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-accent/10 blur-3xl" />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={service.title}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="relative space-y-5"
          >
            <div className="flex items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-[0_0_20px] shadow-accent/40">
                {getIcon(service.icon)}
              </span>
              <div className="min-w-0">
                <h4 className="text-lg font-bold tracking-tight">{service.title}</h4>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{service.description}</p>
              </div>
            </div>

            {/* What you get: connected steps */}
            <div>
              <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">What you get</div>
              <ol className="relative grid gap-2 sm:grid-cols-2">
                {service.capabilities.map((capability, i) => (
                  <motion.li
                    key={capability}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + i * 0.12, duration: 0.4, ease: EASE }}
                    className="flex items-start gap-2.5 rounded-xl border border-border/60 bg-background/50 p-2.5 text-xs leading-snug text-foreground/90"
                  >
                    <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-400">
                      <Check className="size-3" />
                    </span>
                    {capability}
                  </motion.li>
                ))}
              </ol>
            </div>

            {/* Built with: tools flow in one after another */}
            <div className="flex items-center gap-3">
              <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Built with</span>
              <div className="h-px w-6 shrink-0 bg-gradient-to-r from-accent to-transparent" />
              <div className="flex flex-wrap gap-1.5">
                {service.techStack.map((tech, i) => (
                  <motion.span
                    key={tech}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 + i * 0.07, duration: 0.3 }}
                    className="rounded-md bg-secondary/80 px-2 py-0.5 font-mono text-[11px] text-secondary-foreground"
                  >
                    {tech}
                  </motion.span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border/50 pt-4">
              <button
                type="button"
                onClick={() => onOpen(service)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border/80 px-3 py-1.5 text-xs font-semibold transition-colors hover:border-accent/60 hover:text-accent"
              >
                Full details <ArrowUpRight className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={onInquire}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground transition-opacity hover:opacity-90"
              >
                <MessageSquare className="size-3.5" /> Discuss this
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
