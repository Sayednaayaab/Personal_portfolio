import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import type { Project } from '@/data/developer';
import { projectGroup } from '@/lib/projectGroups';
import { movedByHand } from '@/lib/pointer';
import { cn } from '@/lib/utils';
import { ProjectPass } from './ProjectPass';
import { boardName } from './project-names';

const GROUP_LABEL = { company: 'Company', freelance: 'Freelance', college: 'College' } as const;
/** Each kind of work has its own colour: orange, amber, sky blue */
const GROUP_HUE = { company: 18, freelance: 42, college: 202 } as const;
/** How long each project stays up while nobody is choosing */
const SHOW_MS = 8000;
/** The mouse has to rest on a row this long before its pass prints, so sweeping over the board stays light */
const SETTLE_MS = 110;
const preview = (p: Project) => p.image.replace('w=1200', 'w=900');
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const NAME_CELLS = 14;

/**
 * A row of split-flap cells. Every time `play` changes, each cell riffles through letters and
 * settles left to right. Cells are updated directly in the DOM: that many would be a lot of React state.
 */
export function Flaps({ text, play, delay = 0, active }: { text: string; play: number; delay?: number; active: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const target = text.toUpperCase().slice(0, NAME_CELLS).padEnd(NAME_CELLS);

  useEffect(() => {
    const cells = Array.from(ref.current?.children ?? []) as HTMLElement[];
    if (!play || reduce) {
      cells.forEach((c, i) => (c.textContent = reduce ? target[i] : ' '));
      return;
    }
    const start = performance.now() + delay;
    let last = 0;
    let raf = requestAnimationFrame(function tick(now) {
      raf = requestAnimationFrame(tick);
      if (now < start || now - last < 55) return;
      last = now;
      let settled = 0;
      cells.forEach((cell, i) => {
        const done = now - start > 180 + i * 48;
        const next = done ? target[i] : target[i] === ' ' ? ' ' : LETTERS[Math.floor(Math.random() * LETTERS.length)];
        if (done) settled++;
        if (cell.textContent !== next) {
          cell.textContent = next;
          // One real flap per cell, as it lands; flapping on every letter would start thousands of animations
          if (done && next !== ' ') cell.animate([{ transform: 'rotateX(-80deg)' }, { transform: 'none' }], { duration: 140, easing: 'ease-out' });
        }
      });
      if (settled === cells.length) cancelAnimationFrame(raf);
    });
    return () => {
      cancelAnimationFrame(raf);
      cells.forEach((c, i) => (c.textContent = target[i]));
    };
  }, [play, target, delay, reduce]);

  return (
    <span ref={ref} aria-hidden="true" className={cn('flaps', active && 'flaps-active')}>
      {Array.from({ length: NAME_CELLS }, (_, i) => (
        <span key={i} />
      ))}
    </span>
  );
}

interface ProjectBoardProps {
  projects: Project[];
  focusId?: string | null;
  /** True while something covers the board */
  paused?: boolean;
  onOpen: (project: Project) => void;
}

/** Every project on one departures board, with the highlighted one shown beside it */
export function ProjectBoard({ projects, focusId, paused, onOpen }: ProjectBoardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-20% 0px' });
  const watching = useInView(ref, { margin: '-25% 0px' });
  const reduce = useReducedMotion();
  // The board plays by itself until the visitor picks something; a resting mouse only pauses it
  const [taken, setTaken] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [activeId, setActiveId] = useState(projects[0].id);
  // The project on the pass; follows the highlighted row once it settles
  const [shownId, setShownId] = useState(projects[0].id);
  // How many times each row has been flipped by hovering it
  const [flips, setFlips] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!focusId) return;
    setActiveId(focusId);
    setTaken(true);
  }, [focusId]);

  const active = projects.find((p) => p.id === activeId) ?? projects[0];

  const select = (id: string) => id !== activeId && setActiveId(id);
  const shown = projects.find((p) => p.id === shownId) ?? active;

  useEffect(() => {
    if (activeId === shownId) return;
    const timer = setTimeout(() => {
      setShownId(activeId);
      setFlips((f) => ({ ...f, [activeId]: (f[activeId] ?? 0) + 1 }));
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [activeId, shownId]);

  const index = projects.indexOf(active);
  const next = projects[(index + 1) % projects.length];

  // Fetch pictures ahead of time: all of them where rows can be hovered, otherwise just the next one
  useEffect(() => {
    if (!inView) return;
    const wide = window.matchMedia('(min-width: 1024px)').matches;
    (wide ? projects : [next]).forEach((p) => {
      const img = new Image();
      img.src = preview(p);
      // Unpacked now, so nothing stalls when its pass prints
      img.decode().catch(() => undefined);
    });
  }, [inView, projects, next]);

  useEffect(() => {
    if (!watching || taken || hovered || paused || reduce) return;
    const timer = setTimeout(() => setActiveId(next.id), SHOW_MS);
    return () => clearTimeout(timer);
  }, [watching, taken, hovered, paused, reduce, next.id]);

  return (
    <div
      ref={ref}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onPointerDown={() => setTaken(true)}
      className="grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12">
      <ul className="order-last border-t border-border lg:order-none">
        {projects.map((p, i) => {
          const isActive = p.id === active.id;
          const group = projectGroup(p);
          return (
            <li key={p.id} className="border-b border-border" style={{ '--signal-h': GROUP_HUE[group] } as React.CSSProperties}>
              <button
                type="button"
                onPointerMove={(e) => movedByHand(e) && select(p.id)}
                onFocus={(e) => {
                  // Keyboard users have taken over; focus coming back from a closed panel changes nothing
                  if (e.currentTarget.matches(':focus-visible')) setTaken(true);
                  select(p.id);
                }}
                onClick={() => onOpen(p)}
                className="flex min-h-[52px] w-full lg:min-h-[54px] cursor-pointer items-center gap-4 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="sr-only">{p.title}. Open details.</span>
                <Flaps text={boardName(p)} play={inView ? 1 + (flips[p.id] ?? 0) : 0} delay={flips[p.id] ? 0 : i * 90} active={isActive} />
                <span className={cn('hidden flex-1 truncate text-sm transition-colors sm:block', isActive ? 'text-foreground' : 'text-muted-foreground')}>
                  {p.category}
                </span>
                <span className="hidden w-20 text-sm text-[hsl(var(--signal-h)_85%_72%)] xl:block">{GROUP_LABEL[group]}</span>
                <span className={cn('ml-auto w-14 text-right text-sm font-semibold', p.liveUrl ? 'text-accent' : 'text-muted-foreground')}>
                  {p.liveUrl ? 'Live' : 'Private'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <ProjectPass
        project={shown}
        name={boardName(shown)}
        group={GROUP_LABEL[projectGroup(shown)]}
        hue={GROUP_HUE[projectGroup(shown)]}
        image={preview(shown)}
        ready={inView}
        onOpen={onOpen}
      />
    </div>
  );
}
