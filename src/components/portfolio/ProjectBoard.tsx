import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Github } from 'lucide-react';
import type { Project } from '@/data/developer';
import { Button } from '@/components/ui/button';
import { PictureFlaps } from '@/components/ui/PictureFlaps';
import { projectGroup } from '@/lib/projectGroups';
import { movedByHand } from '@/lib/pointer';
import { cn } from '@/lib/utils';

/** Short names for the board; anything not listed falls back to its title */
const BOARD_NAMES: Record<string, string> = {
  'airline-irrops-passenger-management': 'Air India Ops',
  'b2b-transport-fleet-management': 'Ride Dispatch',
  'geelo-odoo-communication': 'GeeLo Chat',
  'mm-rentals': 'MM Rentals',
  'gym-management-app': 'Gym Manager',
  'vivid-commerce': 'Vivid Commerce',
  'health-care-website': 'HealthBloom',
  'resume-builder-analyzer': 'Resume Savvy',
  'gym-guide-website': 'Gym Buddy',
  'farmers-friend-website': 'FarmWise Hub',
};
const GROUP_LABEL = { company: 'Company', freelance: 'Freelance', college: 'College' } as const;
const preview = (p: Project) => p.image.replace('w=1200', 'w=900');
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const NAME_CELLS = 14;

/**
 * A row of split-flap cells. Every time `play` changes, each cell riffles through letters and
 * settles left to right. Cells are updated directly in the DOM: 140 of them would be a lot of React state.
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
  onOpen: (project: Project) => void;
}

/** Every project on one departures board, with the highlighted one shown beside it */
export function ProjectBoard({ projects, focusId, onOpen }: ProjectBoardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-20% 0px' });
  const [activeId, setActiveId] = useState(projects[0].id);
  // How many times each row has been flipped by hovering it
  const [flips, setFlips] = useState<Record<string, number>>({});

  useEffect(() => {
    if (focusId) setActiveId(focusId);
  }, [focusId]);

  // Fetch the other pictures ahead of time, so hovering a row responds at once
  useEffect(() => {
    if (!inView || !window.matchMedia('(min-width: 1024px)').matches) return;
    projects.forEach((p) => (new Image().src = preview(p)));
  }, [inView, projects]);

  const active = projects.find((p) => p.id === activeId) ?? projects[0];
  const stock = active.image.startsWith('http');

  const select = (id: string) => {
    if (id === activeId) return;
    setActiveId(id);
    setFlips((f) => ({ ...f, [id]: (f[id] ?? 0) + 1 }));
  };

  return (
    <div ref={ref} className="grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12">
      <ul className="border-t border-border">
        {projects.map((p, i) => {
          const isActive = p.id === active.id;
          return (
            <li key={p.id} className="border-b border-border">
              <button
                type="button"
                onPointerMove={(e) => movedByHand(e) && select(p.id)}
                onFocus={() => select(p.id)}
                onClick={() => onOpen(p)}
                className="flex min-h-[52px] w-full cursor-pointer items-center gap-4 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="sr-only">{p.title}. Open details.</span>
                <Flaps text={BOARD_NAMES[p.id] ?? p.title} play={inView ? 1 + (flips[p.id] ?? 0) : 0} delay={flips[p.id] ? 0 : i * 90} active={isActive} />
                <span className={cn('hidden flex-1 truncate text-sm transition-colors sm:block', isActive ? 'text-foreground' : 'text-muted-foreground')}>
                  {p.category}
                </span>
                <span className="hidden w-20 text-sm text-muted-foreground xl:block">{GROUP_LABEL[projectGroup(p)]}</span>
                <span className={cn('ml-auto w-14 text-right text-sm font-semibold', p.liveUrl ? 'text-accent' : 'text-muted-foreground')}>
                  {p.liveUrl ? 'Live' : 'Private'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Highlighted project (phones go straight to the details panel instead) */}
      <div className="hidden lg:block">
        <PictureFlaps src={preview(active)} stock={stock} className="aspect-[16/10] rounded-xl" />
        <div className="min-h-[15rem] pt-6">
          <h3 className="text-2xl leading-tight">{active.title}</h3>
          <p className="mt-3 max-w-[60ch] leading-relaxed text-muted-foreground">{active.description}</p>
          <p className="mt-3 text-sm text-foreground/80">{active.techStack.slice(0, 6).join(', ')}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button onClick={() => onOpen(active)} className="cursor-pointer rounded-full px-5 font-semibold">
              How it's built
            </Button>
            {active.liveUrl && (
              <Button asChild variant="outline" className="rounded-full px-5 font-semibold">
                <a href={active.liveUrl} target="_blank" rel="noopener noreferrer">
                  Visit <ArrowUpRight className="size-4" />
                </a>
              </Button>
            )}
            {active.githubUrl && (
              <Button asChild variant="outline" className="rounded-full px-5 font-semibold">
                <a href={active.githubUrl} target="_blank" rel="noopener noreferrer">
                  <Github className="size-4" /> Code
                </a>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
