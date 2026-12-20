import { useEffect, useRef, useState, type ComponentType } from 'react';
import { AnimatePresence, MotionConfig, motion, useInView, useReducedMotion } from 'framer-motion';
import { Check, GitBranch, GitCommitHorizontal, Globe, Loader2, Lock, Palette, Rocket, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;
/** How long each step plays before the next one starts */
const STAGE_MS = 4800;
/** The last step holds a little longer so the finished pipeline is visible before it restarts */
const LAST_HOLD_MS = 6500;
/** How long the packet takes to travel from one step to the next */
const TRAVEL_S = 1.1;

type StageMode = 'idle' | 'active' | 'done';

/**
 * Plays a scene once: idle shows the empty start, active counts 0..length and holds, done shows the finished
 * state. Under reduced motion every scene rests on its finished state.
 */
function useRun(length: number, ms: number, mode: StageMode) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (reduce || mode === 'done') {
      setStep(length);
      return;
    }
    setStep(0);
    if (mode === 'idle') return;
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, length)), ms);
    return () => clearInterval(timer);
  }, [mode, reduce, length, ms]);
  return step;
}

/** Browser/terminal chrome shared by every scene */
function Window({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex h-full flex-col overflow-hidden rounded-xl border border-border/70 bg-[#0b0e14]', className)}>
      <div className="flex items-center gap-1.5 border-b border-border/60 bg-white/[0.03] px-3 py-2">
        <span className="size-2.5 rounded-full bg-red-400/70" />
        <span className="size-2.5 rounded-full bg-amber-400/70" />
        <span className="size-2.5 rounded-full bg-emerald-400/70" />
        <span className="ml-2 truncate font-mono text-[10px] text-muted-foreground">{title}</span>
      </div>
      <div className="relative flex-1 p-4">{children}</div>
    </div>
  );
}

/* ---------- Scene 1: commit ---------- */
const COMMIT_LINES = [
  { text: '$ git add .', tone: 'text-foreground' },
  { text: '$ git commit -m "init"', tone: 'text-foreground' },
  { text: '[main a1b2c3d]', tone: 'text-emerald-400' },
  { text: '$ git push', tone: 'text-foreground' },
];

function CommitScene({ mode }: { mode: StageMode }) {
  const step = useRun(COMMIT_LINES.length, 700, mode);
  const dots = step >= 3 ? 3 : step >= 2 ? 2 : 1;
  return (
    <Window title="terminal — my-app">
      <div className="space-y-1.5 font-mono text-[11px]">
        {COMMIT_LINES.slice(0, step).map((line) => (
          <motion.div key={line.text} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className={line.tone}>
            {line.text}
          </motion.div>
        ))}
        <span className="inline-block h-3.5 w-1.5 animate-pulse bg-accent align-middle" />
      </div>
      {/* The history grows by one commit */}
      <div className="absolute inset-x-4 bottom-4 flex items-center">
        <span className="mr-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">main</span>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center">
            {i > 0 && <div className="h-px w-5 bg-border" />}
            <motion.div
              animate={{ scale: i < dots ? 1 : 0.5, opacity: i < dots ? 1 : 0.25 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className={cn(
                'flex size-6 items-center justify-center rounded-full border',
                i === dots - 1 && step >= 2 ? 'border-primary bg-primary/20 text-primary shadow-[0_0_14px] shadow-primary/60' : 'border-border text-muted-foreground'
              )}
            >
              <GitCommitHorizontal className="size-3.5" />
            </motion.div>
          </div>
        ))}
        <AnimatePresence>
          {step >= 4 && (
            <motion.span initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="ml-3 font-mono text-[10px] text-emerald-400">
              pushed ✓
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </Window>
  );
}

/* ---------- Scene 2: build and iterate ---------- */
const RELEASES = [
  { v: 'v1.0', feature: 'Chat', height: 28 },
  { v: 'v1.1', feature: '+ Groups', height: 48 },
  { v: 'v2.0', feature: '+ Push alerts', height: 70 },
  { v: 'vNext', feature: '+ Attendance', height: 94 },
];

function BuildScene({ mode }: { mode: StageMode }) {
  const step = useRun(RELEASES.length, 800, mode);
  return (
    <Window title="releases">
      <div className="flex h-36 items-end justify-around gap-2">
        {RELEASES.map((r, i) => {
          const shown = i < step;
          const latest = i === step - 1;
          return (
            <div key={r.v} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <AnimatePresence>
                {latest && (
                  <motion.span
                    key={r.feature}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="whitespace-nowrap rounded-md border border-accent/40 bg-accent/10 px-1.5 py-0.5 font-mono text-[9px] text-accent sm:text-[10px]"
                  >
                    {r.feature}
                  </motion.span>
                )}
              </AnimatePresence>
              <motion.div
                animate={{ height: shown ? `${r.height}%` : '6%', opacity: shown ? 1 : 0.25 }}
                transition={{ duration: 0.5, ease: EASE }}
                className={cn('w-full max-w-[2.5rem] rounded-t-md bg-gradient-to-t from-primary/60 to-accent/80', latest && 'shadow-[0_0_18px] shadow-accent/50')}
              />
              <span className={cn('font-mono text-[11px]', shown ? 'text-foreground' : 'text-muted-foreground/50')}>{r.v}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-muted-foreground">
        <span>features shipped</span>
        <span className="text-foreground">{step}</span>
      </div>
    </Window>
  );
}

/* ---------- Scene 3: design, minimal to maximal ---------- */
function DesignScene({ mode }: { mode: StageMode }) {
  // Starts minimal, then restyles to maximal and stays there
  const maximal = useRun(1, 1400, mode) >= 1;
  return (
    <Window title="the same page, two styles">
      <div className="flex h-full flex-col justify-between gap-4">
        <motion.div
          animate={{ borderRadius: maximal ? 24 : 6, boxShadow: maximal ? '0 18px 50px -12px rgba(139,92,246,0.7)' : '0 0 0 rgba(0,0,0,0)' }}
          transition={{ duration: 0.7, ease: EASE }}
          className="relative flex flex-1 flex-col justify-center gap-3 overflow-hidden border border-border/70 p-5"
        >
          {/* maximal layers fade in over the plain card */}
          <motion.div animate={{ opacity: maximal ? 1 : 0 }} transition={{ duration: 0.7 }} className="absolute inset-0 bg-gradient-to-br from-violet-600/60 via-fuchsia-500/40 to-cyan-400/50" />
          <motion.div animate={{ opacity: maximal ? 0.9 : 0, scale: maximal ? 1 : 0.4 }} transition={{ duration: 0.7 }} className="absolute -right-6 -top-6 size-24 rounded-full bg-cyan-300/40 blur-xl" />
          <motion.div animate={{ opacity: maximal ? 0.9 : 0, scale: maximal ? 1 : 0.4 }} transition={{ duration: 0.7 }} className="absolute -bottom-8 -left-4 size-24 rounded-full bg-fuchsia-400/40 blur-xl" />
          <motion.h4
            animate={{ fontWeight: maximal ? 900 : 200, letterSpacing: maximal ? '-0.02em' : '0.14em' }}
            transition={{ duration: 0.7 }}
            className={cn('relative text-2xl sm:text-3xl', maximal ? 'uppercase' : 'normal-case')}
          >
            Your brand
          </motion.h4>
          <motion.div animate={{ width: maximal ? '80%' : '40%', opacity: maximal ? 0.9 : 0.35 }} transition={{ duration: 0.7 }} className="relative h-1.5 rounded-full bg-foreground/70" />
          <motion.div
            animate={{ backgroundColor: maximal ? 'rgba(255,255,255,1)' : 'rgba(255,255,255,0)', color: maximal ? '#111' : '#cbd5e1', paddingInline: maximal ? 22 : 12 }}
            transition={{ duration: 0.7 }}
            className={cn('relative w-fit rounded-full border border-white/40 py-1.5 text-xs font-semibold', maximal && 'shadow-lg')}
          >
            Get started
          </motion.div>
        </motion.div>

        {/* Slider that explains the two ends */}
        <div className="space-y-1.5">
          <div className="relative h-1.5 rounded-full bg-border">
            <motion.div
              animate={{ left: maximal ? 'calc(100% - 14px)' : '0%' }}
              transition={{ duration: 0.7, ease: EASE }}
              className="absolute -top-[5px] size-3.5 rounded-full bg-accent shadow-[0_0_12px] shadow-accent"
            />
          </div>
          <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider">
            <span className={cn(!maximal ? 'text-foreground' : 'text-muted-foreground/60')}>minimal</span>
            <span className={cn(maximal ? 'text-foreground' : 'text-muted-foreground/60')}>maximal</span>
          </div>
        </div>
      </div>
    </Window>
  );
}

/* ---------- Scene 4: deploy ---------- */
const DEPLOY_STEPS = ['Build', 'Test', 'Deploy'];

function DeployScene({ mode }: { mode: StageMode }) {
  const step = useRun(DEPLOY_STEPS.length + 1, 800, mode);
  const live = step > DEPLOY_STEPS.length;
  return (
    <Window title="deploy">
      <div className="space-y-4">
        {/* Address bar: localhost turns into a real URL */}
        <div className="flex h-9 items-center gap-2 rounded-lg border border-border/70 bg-secondary/40 px-3 font-mono text-xs">
          <AnimatePresence mode="wait" initial={false}>
            {live ? (
              <motion.span key="live" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5 text-foreground">
                <Lock className="size-3 text-emerald-400" />
                <span>
                  http<span className="text-emerald-400">s</span>://my-app.app
                </span>
              </motion.span>
            ) : (
              <motion.span key="local" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-muted-foreground">
                http://localhost:5173
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <ul className="space-y-2">
          {DEPLOY_STEPS.map((name, i) => {
            const done = step > i;
            const running = step === i;
            return (
              <li key={name} className="flex items-center gap-3 font-mono text-xs">
                <span className={cn('flex size-5 items-center justify-center rounded-full border', done ? 'border-emerald-400 bg-emerald-400/15 text-emerald-400' : running ? 'border-accent text-accent' : 'border-border text-muted-foreground/40')}>
                  {done ? <Check className="size-3" /> : running ? <Loader2 className="size-3 animate-spin" /> : null}
                </span>
                <span className={done || running ? 'text-foreground' : 'text-muted-foreground/50'}>{name}</span>
                <span className="ml-auto h-1 w-14 overflow-hidden rounded-full bg-border">
                  <motion.span animate={{ width: done ? '100%' : running ? '55%' : '0%' }} transition={{ duration: 0.6, ease: EASE }} className="block h-full rounded-full bg-gradient-to-r from-primary to-accent" />
                </span>
              </li>
            );
          })}
        </ul>

      </div>
    </Window>
  );
}

/* ---------- Scene 5: live ---------- */
const VISITORS = [
  { x: '16%', y: '30%' },
  { x: '78%', y: '22%' },
  { x: '84%', y: '66%' },
  { x: '22%', y: '72%' },
];

function LiveScene({ mode }: { mode: StageMode }) {
  const step = useRun(VISITORS.length, 700, mode);
  return (
    <Window title="https:// — live">
      <div className="relative flex h-36 items-center justify-center">
        <span className="absolute size-28 animate-ping rounded-full bg-emerald-400/10" />
        <span className="absolute size-20 rounded-full border border-emerald-400/30" />
        <Globe className="relative size-14 text-emerald-400" strokeWidth={1.25} />
        {VISITORS.map((p, i) => (
          <motion.span
            key={i}
            animate={{ opacity: i < step ? 1 : 0, scale: i < step ? 1 : 0.2 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
            className="absolute size-2.5 rounded-full bg-accent shadow-[0_0_10px] shadow-accent"
            style={{ left: p.x, top: p.y }}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between font-mono text-[10px]">
        <span className="flex items-center gap-1.5 text-emerald-400">
          <span className="size-2 animate-pulse rounded-full bg-emerald-400" /> LIVE · 200 OK
        </span>
        <span className="text-muted-foreground">
          visitors <span className="text-foreground">{step}</span>
        </span>
      </div>
    </Window>
  );
}

/* ---------- The pipeline ---------- */
interface Stage {
  id: string;
  label: string;
  verb: string;
  icon: LucideIcon;
  caption: string;
  /** What the travelling packet is called at this step */
  token: string;
  tags: string[];
  Scene: ComponentType<{ mode: StageMode }>;
}

const STAGES: Stage[] = [
  {
    id: 'commit',
    token: 'a1b2c3d',
    label: 'Commit',
    verb: 'Start with a first commit',
    icon: GitCommitHorizontal,
    caption: 'Every project begins as an empty repo. I understand the problem first, then commit the first version of the solution.',
    tags: ['Git', 'GitHub'],
    Scene: CommitScene,
  },
  {
    id: 'build',
    token: 'v2.0',
    label: 'Build',
    verb: 'Build and keep improving',
    icon: GitBranch,
    caption: 'I ship from v1.0 and keep adding features, fixes and upgrades. GeeLo grew from chat into groups, push alerts, attendance, tasks and invoices.',
    tags: ['Flutter', 'React', 'Odoo', 'Django'],
    Scene: BuildScene,
  },
  {
    id: 'design',
    token: 'ui ready',
    label: 'Design',
    verb: 'Design in the right style',
    icon: Palette,
    caption: 'I design the UI before writing code, in whatever style the brand needs: clean and minimal for ops tools, bold and expressive for storefronts.',
    tags: ['Tailwind', 'Framer Motion', 'Responsive'],
    Scene: DesignScene,
  },
  {
    id: 'deploy',
    token: 'build #42',
    label: 'Deploy',
    verb: 'Test and deploy',
    icon: Rocket,
    caption: 'Code is built and tested, then moves from localhost to a public https:// address, with Docker, CI and security reviews on the production work.',
    tags: ['Vercel', 'Docker', 'Playwright', 'CI'],
    Scene: DeployScene,
  },
  {
    id: 'live',
    token: '200 OK',
    label: 'Live',
    verb: 'Live for real users',
    icon: Globe,
    caption: 'The result is a working product that people open and use, like the Air India ops portal and the RIDE dispatch platform.',
    tags: ['10+ projects shipped'],
    Scene: LiveScene,
  },
];

export function ManifestoSection() {
  const reduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sectionRef, { margin: '-15% 0px' });
  const [active, setActive] = useState(0);

  // One step after another, commit to live, then start over. Only runs while the section is on screen.
  useEffect(() => {
    if (reduceMotion || !inView) return;
    const last = active === STAGES.length - 1;
    const timer = setTimeout(() => setActive(last ? 0 : active + 1), last ? LAST_HOLD_MS : STAGE_MS);
    return () => clearTimeout(timer);
  }, [active, inView, reduceMotion]);

  // With reduced motion nothing plays: show the finished pipeline
  const shownActive = reduceMotion ? STAGES.length - 1 : active;
  const stage = STAGES[shownActive];
  const travel = shownActive === 0 ? 0.6 : TRAVEL_S;

  return (
    <MotionConfig reducedMotion="user">
      <section aria-labelledby="manifesto-heading" className="relative py-20 md:py-28">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: EASE }}
            className="mb-12 space-y-4 text-center"
          >
            <div className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 font-mono text-xs font-semibold text-accent">
              {'// how I build'}
            </div>
            <h2 id="manifesto-heading" className="text-3xl font-extrabold tracking-tight md:text-4xl">
              From first commit to <span className="gradient-text">live on the web</span>
            </h2>
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
              10+ projects shipped across web, mobile and Odoo. Watch one idea move through every step on its way to real users.
            </p>
          </motion.div>

          <div ref={sectionRef}>
            {/* Desktop: a packet travels along the line from the first commit to live */}
            <div className="relative mb-6 hidden lg:block" aria-hidden="true">
              <div className="absolute left-[10%] right-[10%] top-[22px] h-px bg-border/70">
                <motion.div
                  animate={{ width: `${shownActive * 25}%` }}
                  transition={{ duration: travel, ease: [0.65, 0, 0.35, 1] }}
                  className="absolute left-0 top-1/2 h-[2px] -translate-y-1/2 bg-gradient-to-r from-primary via-accent to-emerald-400 shadow-[0_0_10px] shadow-accent/60"
                />
              </div>
              <motion.div
                animate={{ left: `${10 + shownActive * 20}%` }}
                transition={{ duration: travel, ease: [0.65, 0, 0.35, 1] }}
                className="pointer-events-none absolute top-[22px] z-0 -translate-x-1/2 -translate-y-1/2"
              >
                <span className="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-accent/40 bg-background/90 px-2 py-0.5 font-mono text-[10px] text-accent">
                  {stage.token}
                </span>
                <span className="block size-3 rounded-full bg-accent shadow-[0_0_16px_4px] shadow-accent/70" />
              </motion.div>
              <div className="grid grid-cols-5 gap-3">
                {STAGES.map((s, i) => {
                  const Icon = s.icon;
                  const isActive = i === shownActive;
                  const isDone = i < shownActive;
                  return (
                    <div key={s.id} className="relative z-10 flex justify-center">
                      <motion.span
                        animate={{ scale: isActive ? 1.12 : 1 }}
                        transition={{ delay: isActive ? travel * 0.8 : 0, type: 'spring', stiffness: 300, damping: 18 }}
                        className={cn(
                          'relative flex size-11 items-center justify-center rounded-full border bg-card transition-colors duration-300',
                          isActive && 'border-primary text-primary shadow-[0_0_22px] shadow-primary/50',
                          isDone && 'border-emerald-400/60 text-emerald-400',
                          !isActive && !isDone && 'border-border text-muted-foreground'
                        )}
                      >
                        {isActive && <span className="absolute inset-0 animate-ping rounded-full border border-primary/50" />}
                        {isDone ? <Check className="size-5" /> : <Icon className="size-5" />}
                      </motion.span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* All steps on screen at once. They light up one after another; finished ones stay filled in. */}
            <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-3">
              {STAGES.map((s, i) => {
                const mode: StageMode = i < shownActive ? 'done' : i === shownActive ? 'active' : 'idle';
                const Icon = s.icon;
                return (
                  <motion.li
                    key={s.id}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: i * 0.08, ease: EASE }}
                    className="list-none"
                  >
                    <button
                      type="button"
                      onClick={() => setActive(i)}
                      aria-current={mode === 'active' ? 'step' : undefined}
                      className={cn(
                        'flex h-full w-full cursor-pointer flex-col gap-3 rounded-2xl border bg-card/80 p-3 text-left transition-all duration-500',
                        mode === 'active' && '-translate-y-1 border-primary/70 shadow-[0_0_40px_-10px] shadow-primary/60',
                        mode === 'done' && 'border-emerald-400/30',
                        mode === 'idle' && 'border-border/50 opacity-50'
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg border', mode === 'done' ? 'border-emerald-400/40 text-emerald-400' : 'border-primary/30 bg-primary/10 text-primary')}>
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-mono text-[10px] tracking-[0.18em] text-muted-foreground">STEP {String(i + 1).padStart(2, '0')}</span>
                          <span className="block truncate text-sm font-bold tracking-tight">{s.label}</span>
                        </span>
                        {mode === 'done' && <Check className="size-4 shrink-0 text-emerald-400" />}
                        {mode === 'active' && <span className="size-2 shrink-0 animate-pulse rounded-full bg-accent shadow-[0_0_8px] shadow-accent" />}
                      </div>

                      <div className="h-64">
                        <s.Scene mode={mode} />
                      </div>

                      <p className="text-xs leading-relaxed text-muted-foreground">{s.caption}</p>
                      <ul className="mt-auto flex flex-wrap gap-1.5">
                        {s.tags.map((tag) => (
                          <li key={tag} className="rounded-md border border-border/60 bg-secondary/50 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                            {tag}
                          </li>
                        ))}
                      </ul>
                    </button>
                  </motion.li>
                );
              })}
            </ol>

            {/* CI-style status strip that follows the pipeline */}
            <div className="mx-auto mt-10 flex max-w-fit flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-full border border-border/60 bg-card/75 px-5 py-2.5 font-mono text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className={cn('size-2 rounded-full', shownActive === STAGES.length - 1 ? 'bg-emerald-400 shadow-[0_0_8px] shadow-emerald-400' : 'animate-pulse bg-amber-400')} />
                {shownActive === STAGES.length - 1 ? 'pipeline passed' : 'pipeline running'}
              </span>
              <span className="hidden text-border sm:inline">|</span>
              {STAGES.map((s, i) => (
                <span key={s.id} className={cn(i <= shownActive ? 'text-foreground' : 'text-muted-foreground/50')}>
                  {s.label.toLowerCase()} {i < shownActive || shownActive === STAGES.length - 1 ? '✓' : i === shownActive ? '…' : ''}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
