import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion, type PanInfo } from 'framer-motion';
import { ArrowRight, Building2, ChevronLeft, ChevronRight, ExternalLink, Github, Handshake, Lock } from 'lucide-react';
import type { Project } from '@/data/developer';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;
/** One transition, in seconds */
const DURATION = 0.78;
/** How long a project stays in front before the carousel moves on by itself */
const AUTOPLAY_MS = 7000;
/** Tech pills shown on a card; the rest collapse into a +N chip (full list is in the details panel) */
const MAX_TECH = 5;

interface SlotStyle {
  x: string;
  scale: number;
  rotateY: number;
  opacity: number;
  zIndex: number;
  dim: number;
}

/**
 * Where a card sits, from its distance to the focused one (no wrap-around):
 *  0 = focused, centre; -1 = the previous project, on the left; +1 = the next project, on the right.
 *  Side cards sit a step back in depth: slightly smaller, turned a little towards the centre and
 *  tucked just behind the focused card's edges, while staying almost entirely visible. Cards further
 *  away wait off to their side, invisible, so they glide in from the right direction.
 */
function styleFor(offset: number): SlotStyle {
  if (offset === 0) return { x: '0%', scale: 1, rotateY: 0, opacity: 1, zIndex: 30, dim: 0 };
  const side = Math.sign(offset);
  // At 0.86 scale, 88% puts the side card's inner edge ~5% behind the focused card
  if (Math.abs(offset) === 1) return { x: `${side * 88}%`, scale: 0.86, rotateY: side * -12, opacity: 0.7, zIndex: 20, dim: 0.4 };
  return { x: `${side * 170}%`, scale: 0.72, rotateY: side * -18, opacity: 0, zIndex: 10, dim: 0.6 };
}

interface ProjectCarouselProps {
  projects: Project[];
  /** Bring this project to the front (e.g. picked from the command menu) */
  focusId?: string | null;
  onOpen: (project: Project) => void;
}

/**
 * Project carousel that runs 1 → 2 → 3 and stops at the ends (no looping). The focused card is in
 * the centre, the previous project fully visible on the left and the next one on the right, both
 * full size and faded. The first project has nothing on its left, the last nothing on its right.
 * Next slides the row left: the focused card fades to the left side while the right card comes into
 * focus; Previous is the exact reverse. All cards move on one shared transition.
 */
export function ProjectCarousel({ projects, focusId, onOpen }: ProjectCarouselProps) {
  const count = projects.length;
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const busy = useRef(false);
  const lockTimer = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inView = useInView(rootRef, { margin: '-10% 0px' });
  const [paused, setPaused] = useState(false);

  useEffect(() => () => window.clearTimeout(lockTimer.current), []);

  // Ignore clicks while a transition is running, so moves never overlap
  const lock = useCallback(() => {
    busy.current = true;
    window.clearTimeout(lockTimer.current);
    lockTimer.current = window.setTimeout(() => {
      busy.current = false;
    }, reduceMotion ? 50 : DURATION * 1000);
  }, [reduceMotion]);

  const atStart = active === 0;
  const atEnd = active === count - 1;

  const jumpTo = useCallback(
    (index: number) => {
      if (busy.current || index === active || index < 0 || index >= count) return;
      setActive(index);
      lock();
    },
    [active, count, lock]
  );
  // Stops at the ends: no next after the last project, no previous before the first
  const go = (step: 1 | -1) => jumpTo(active + step);

  // Keep the focused project in sync when one is picked from outside
  useEffect(() => {
    if (!focusId) return;
    const index = projects.findIndex((p) => p.id === focusId);
    if (index >= 0) setActive(index);
  }, [focusId, projects]);

  // Moves to the next project by itself (and back to the first after the last), while visible and not hovered
  useEffect(() => {
    if (reduceMotion || paused || !inView || count < 2) return;
    const timer = setTimeout(() => jumpTo(active === count - 1 ? 0 : active + 1), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [active, paused, inView, reduceMotion, count, jumpTo]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    }
  };

  // Swipe: dragging left brings in the next card from the right, like pressing next
  const onPanEnd = (_: unknown, info: PanInfo) => {
    const { x, y } = info.offset;
    if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y)) go(x < 0 ? 1 : -1);
  };

  if (!count) {
    return (
      <div className="flex h-60 items-center justify-center rounded-3xl border border-dashed border-border/70 text-sm text-muted-foreground">
        No projects in this category yet.
      </div>
    );
  }

  const current = projects[active];
  const transition = reduceMotion ? { duration: 0 } : { duration: DURATION, ease: EASE };

  return (
    // Full-bleed: the carousel spans the whole screen width, not just the content column
    <div ref={rootRef} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} className="relative left-1/2 w-screen -ml-[50vw]">
      <motion.div
        role="region"
        aria-roledescription="carousel"
        aria-label="Projects"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPanEnd={onPanEnd}
        className="relative mx-auto h-[540px] touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        style={{ perspective: 1800 }}
      >
        {projects.map((project, i) => {
          const offset = i - active;
          const s = styleFor(offset);
          const isActive = offset === 0;
          const isNeighbour = Math.abs(offset) === 1;
          return (
            <motion.div
              key={project.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}: ${project.title}`}
              aria-hidden={!isActive}
              initial={false}
              animate={{ x: s.x, scale: s.scale, rotateY: s.rotateY, opacity: s.opacity, zIndex: s.zIndex }}
              transition={transition}
              // Phones: the focused card spans the full screen width (at least 1.5rem margin from each edge); laptops fit three cards side by side
              className="absolute inset-y-0 left-0 right-0 mx-auto w-[min(420px,calc(100vw-3rem))] md:w-[min(460px,58vw)] lg:w-[min(420px,29vw)]"
              style={{ pointerEvents: isActive || isNeighbour ? 'auto' : 'none' }}
            >
              {/* Background cards are inert (no tabbing into their links); the whole card brings it forward */}
              <div className="h-full" {...(!isActive ? { inert: '' } : {})}>
                <ProjectSlide project={project} onOpen={() => onOpen(project)} />
              </div>
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-3xl bg-background"
                initial={false}
                animate={{ opacity: s.dim }}
                transition={transition}
              />
              {isNeighbour && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  onClick={() => go(offset > 0 ? 1 : -1)}
                  className="absolute inset-0 cursor-pointer rounded-3xl"
                />
              )}
            </motion.div>
          );
        })}
      </motion.div>

      {/* Controls */}
      {count > 1 && (
        <div className="mt-8 flex items-center justify-center gap-5">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={atStart}
            aria-label="Previous project"
            className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03] text-foreground transition-all hover:border-primary/40 hover:bg-primary/10 active:scale-95 disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronLeft className="size-5" />
          </button>
          <div className="flex items-center gap-2" role="tablist" aria-label="Choose a project">
            {projects.map((project, i) => (
              <button
                key={project.id}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={project.title}
                onClick={() => jumpTo(i)}
                className="group flex h-6 cursor-pointer items-center"
              >
                <span
                  className={cn(
                    'block h-1.5 rounded-full transition-all duration-500',
                    i === active ? 'w-7 bg-primary shadow-[0_0_10px_rgba(59,130,246,0.6)]' : 'w-1.5 bg-muted-foreground/40 group-hover:bg-muted-foreground/70'
                  )}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={atEnd}
            aria-label="Next project"
            className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03] text-foreground transition-all hover:border-primary/40 hover:bg-primary/10 active:scale-95 disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {active + 1} of {count}: {current.title}
      </p>
      <ArchitectureFlow project={current} index={active} count={count} />
    </div>
  );
}

/**
 * How the focused project fits together, drawn as connected steps that light up one after another.
 * Uses the project's architecture list, or its first technologies when none is given.
 */
function ArchitectureFlow({ project, index, count }: { project: Project; index: number; count: number }) {
  const steps = project.architecture?.length ? project.architecture : project.techStack.slice(0, 5);
  return (
    <div className="mx-auto mt-4 max-w-4xl px-4">
      <div className="mb-2 text-center font-mono text-[11px] text-muted-foreground">
        {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')} · how it fits together
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.ol
          key={project.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col items-stretch gap-1.5 sm:flex-row sm:items-center sm:justify-center sm:gap-0"
        >
          {steps.map((step, i) => (
            <li key={step} className="flex items-center sm:flex-initial">
              {i > 0 && (
                <span className="relative mx-0 hidden h-px w-6 overflow-hidden bg-border sm:block lg:w-9" aria-hidden="true">
                  <motion.span
                    className="absolute inset-0 origin-left bg-gradient-to-r from-primary to-accent"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.2 + i * 0.18, duration: 0.3 }}
                  />
                </span>
              )}
              <motion.span
                initial={{ opacity: 0, y: 8, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.1 + i * 0.18, duration: 0.35, ease: EASE }}
                className="flex-1 rounded-lg border border-border/70 bg-card/80 px-2.5 py-1.5 text-center font-mono text-[10px] leading-tight text-foreground/90 sm:flex-initial sm:text-[11px]"
              >
                {step}
              </motion.span>
            </li>
          ))}
        </motion.ol>
      </AnimatePresence>
    </div>
  );
}

/** The card itself: image, title, short description, stack and the project's real links */
function ProjectSlide({ project, onOpen }: { project: Project; onOpen: () => void }) {
  const hasLinks = Boolean(project.liveUrl || project.githubUrl);
  return (
    <article className="group/slide flex h-full flex-col overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] transition-colors duration-300 hover:border-primary/40">
      <div className="relative h-48 shrink-0 overflow-hidden bg-muted">
        <img
          src={project.image.replace('w=1200', 'w=900')}
          alt={project.title}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover/slide:scale-105"
          loading="lazy"
          decoding="async"
          draggable={false}
          width={900}
          height={520}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/10 to-transparent" />
        <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-white/10 bg-background/75 px-3 py-1 text-xs font-medium text-foreground backdrop-blur-md">
            {project.category}
          </span>
        </div>
        {/* Click-through hint on the image */}
        <button
          type="button"
          onClick={onOpen}
          tabIndex={-1}
          aria-hidden="true"
          className="absolute inset-0 flex cursor-pointer items-center justify-center bg-background/40 opacity-0 backdrop-blur-[2px] transition-opacity duration-300 group-hover/slide:opacity-100"
        >
          <span className="flex items-center gap-1.5 rounded-full border border-white/20 bg-background/80 px-4 py-2 text-xs font-semibold text-foreground">
            View case study <ArrowRight className="size-3.5" />
          </span>
        </button>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-5 sm:p-6">
        <h3 className="line-clamp-2 text-xl font-bold leading-tight tracking-tight text-foreground">{project.title}</h3>
        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{project.description}</p>
        <div className="flex flex-wrap gap-1.5">
          {project.techStack.slice(0, MAX_TECH).map((tech) => (
            <span key={tech} className="rounded-md bg-secondary/80 px-2.5 py-1 font-mono text-[11px] text-secondary-foreground">
              {tech}
            </span>
          ))}
          {project.techStack.length > MAX_TECH && (
            <span className="rounded-md border border-border/60 px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
              +{project.techStack.length - MAX_TECH}
            </span>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border/50 pt-4">
          {project.liveUrl && (
            <Button asChild size="sm" className="rounded-lg text-xs font-semibold text-white">
              <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-3.5" />
                Live Demo
              </a>
            </Button>
          )}
          {project.githubUrl && (
            <Button asChild variant="outline" size="sm" className="rounded-lg text-xs font-semibold border-border/80">
              <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" aria-label={`${project.title} on GitHub`}>
                <Github className="size-3.5" />
                Code
              </a>
            </Button>
          )}
          {/* Private client and company work: say so instead of showing empty buttons */}
          {!hasLinks && (
            <span className="flex items-center gap-1.5 rounded-lg border border-primary/25 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary">
              {project.freelance ? <Handshake className="size-3.5" /> : <Building2 className="size-3.5" />}
              {project.freelance ? 'Freelance' : 'Company'}
              <Lock className="ml-1 size-3 text-muted-foreground" />
              <span className="font-normal text-muted-foreground">Private</span>
            </span>
          )}
          <button
            type="button"
            onClick={onOpen}
            className="group ml-auto flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            Details
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
