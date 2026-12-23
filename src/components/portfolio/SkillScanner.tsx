import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { skills } from '@/data/developer';
import { cn } from '@/lib/utils';
import { skillIcons } from './skillIcons';
import './skill-scanner.css';

type CategoryId = keyof typeof skills;

const BAGS: { id: CategoryId; label: string }[] = [
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend', label: 'Backend' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'tools', label: 'AI & tools' },
];
/** Time from one bag to the next, including the ride in */
const BAG_MS = 7000;

const proficiency = (level: number) => (level >= 90 ? 'advanced' : level >= 80 ? 'proficient' : 'working knowledge');
const bagAt = (n: number) => BAGS[((n % BAGS.length) + BAGS.length) % BAGS.length];

/** Photos come from the 3D studio in scripts/bags; phones get upright bags */
function Shot({ name, className }: { name: string; className?: string }) {
  return (
    <picture>
      <source media="(max-width: 700px)" srcSet={`/scanner/${name.replace('*', 'p')}.webp`} />
      <img src={`/scanner/${name.replace('*', 'l')}.webp`} alt="" draggable={false} decoding="async" className={className} />
    </picture>
  );
}

/**
 * Airport security for skills. Bags ride a belt through a scanner; whatever part of a bag is inside the
 * window shows as an X-ray with the tools packed in it. The trick is two identical belts moving in step,
 * one with photos of closed bags and one with X-rays that is only visible through the window.
 */
export function SkillScanner() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '-20% 0px' });
  // Pictures wait until the section is getting close
  const near = useInView(ref, { margin: '1200px 0px', once: true });
  // Counts up for ever, so the belt never has to run backwards to start over
  const [n, setN] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const swipe = useRef<number | null>(null);

  const go = (to: number) => {
    setPicked(null);
    setN(to);
  };

  useEffect(() => {
    if (reduce || paused || !inView) return;
    const timer = setTimeout(() => go(n + 1), BAG_MS);
    return () => clearTimeout(timer);
  }, [n, paused, inView, reduce]);

  const bag = bagAt(n);
  const tools = skills[bag.id];
  const shown = tools.find((t) => t.name === picked);
  const slots = Array.from({ length: 7 }, (_, i) => n - 4 + i);
  // Only bags that can be seen get to move on their own
  const onView = (s: number) => Math.abs(s - n) <= 1;
  const at = (s: number) => ({ '--s': s }) as CSSProperties;

  const onUp = (e: PointerEvent) => {
    if (swipe.current === null) return;
    const moved = e.clientX - swipe.current;
    swipe.current = null;
    if (Math.abs(moved) > 45) go(n + (moved < 0 ? 1 : -1));
  };

  return (
    <div onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)} onPointerLeave={() => setPaused(false)}>
      <div className="container-custom">
        <div role="tablist" aria-label="Skill areas" className="flex flex-wrap gap-1.5 sm:gap-2">
          {BAGS.map((b, i) => (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={b.id === bag.id}
              onClick={() => b.id !== bag.id && go(n + ((i - BAGS.indexOf(bag) + BAGS.length) % BAGS.length))}
              className={cn(
                'h-11 cursor-pointer rounded-full px-3 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary sm:px-5 sm:text-base',
                b.id === bag.id ? 'bg-foreground text-background' : 'bg-secondary text-muted-foreground hover:text-foreground'
              )}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={ref}
        className={cn('scanner', !inView && 'scanner-asleep')}
        data-beat={Math.abs(n % 2)}
        style={{ '--n': n } as CSSProperties}
        onPointerDown={(e) => (swipe.current = e.clientX)}
        onPointerUp={onUp}
        onPointerCancel={() => (swipe.current = null)}
      >
        {near && (
          <>
            <div className="belt" aria-hidden="true">
              <i className="belt-track" />
              {slots.map((s) => (
                <div key={s} className="slot" style={at(s)}>
                  <div className={cn('bag', onView(s) && 'bag-leans')}>
                    <Shot name={`${bagAt(s).id}-*`} />
                  </div>
                </div>
              ))}
            </div>

            {/* Rubber curtains at both mouths of the tunnel, pushed aside by every bag */}
            {['left', 'right'].map((side) => (
              <div key={side + n} className={cn('strips', `strips-${side}`)} aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </div>
            ))}

            <div className="scanner-window">
              <div className="belt belt-xray">
                <i className="belt-track" />
                {slots.map((s) => {
                  const b = bagAt(s);
                  const current = s === n;
                  return (
                    <div key={s} className="slot" style={at(s)} aria-hidden={!current}>
                      <div className={cn('bag', onView(s) && 'bag-leans', current && 'bag-scanned')}>
                        <Shot name={`${b.id}-*-xray`} />
                        <ul className={cn(skills[b.id].length <= 6 && 'few')}>
                          {skills[b.id].map((t, i) => {
                            const Icon = skillIcons[t.name]?.icon;
                            return (
                              <li key={t.name} style={{ '--i': i } as CSSProperties}>
                                <button
                                  type="button"
                                  tabIndex={current ? 0 : -1}
                                  onClick={() => setPicked(t.name)}
                                  onPointerMove={(e) => e.pointerType === 'mouse' && setPicked(t.name)}
                                  onFocus={() => setPicked(t.name)}
                                  aria-label={`${t.name}, ${proficiency(t.level)}`}
                                >
                                  <span className="find">{Icon ? <Icon /> : <em>{t.name.slice(0, 2).toUpperCase()}</em>}</span>
                                  <span className="find-name">{t.name}</span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </div>
                  );
                })}
              </div>
              <i key={`beam${n}`} className="scanner-beam" aria-hidden="true" />
              <p className="scanner-readout">
                <b>{shown ? shown.name : bag.label}</b>
                <span>{shown ? proficiency(shown.level) : `${tools.length} tools found`}</span>
              </p>
              <span key={`stamp${n}`} className="scanner-stamp" aria-hidden="true">
                Cleared
              </span>
              <i className="scanner-glass" aria-hidden="true" />
            </div>

            <div className="scanner-machine" aria-hidden="true">
              <i key={n} className="scanner-lamp" />
              <Shot name="machine-*" />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
