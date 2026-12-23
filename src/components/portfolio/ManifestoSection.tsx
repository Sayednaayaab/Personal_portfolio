import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { cn } from '@/lib/utils';
import { MakingOf, type MakingStage } from './MakingOf';

/** How long each step plays before the next one starts */
const STAGE_MS = 4800;
/** The finished site stays up a little longer before the story starts over */
const LAST_HOLD_MS = 7000;

const STAGES: { id: MakingStage; label: string; caption: string; tags: string }[] = [
  {
    id: 'commit',
    label: 'Commit',
    caption: 'I understand the problem first, then commit the first version of the solution.',
    tags: 'Git, GitHub',
  },
  {
    id: 'build',
    label: 'Build',
    caption: 'Code becomes structure. I ship v1.0 early and keep adding features, fixes and upgrades.',
    tags: 'Flutter, React, Odoo, Django',
  },
  {
    id: 'design',
    label: 'Design',
    caption: 'Then it gets its look, in the style the brand needs: minimal for ops tools, bold for storefronts.',
    tags: 'Tailwind, Framer Motion',
  },
  {
    id: 'deploy',
    label: 'Deploy',
    caption: 'Built, tested and reviewed on the way from localhost to a public https:// address.',
    tags: 'Vercel, Docker, Playwright, CI',
  },
  {
    id: 'live',
    label: 'Live',
    caption: 'People open it and use it, like the Air India ops portal and the RIDE dispatch platform.',
    tags: '10+ projects shipped',
  },
];

/** One page made in front of the visitor, from its first line of code to its first users */
export function ManifestoSection() {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '-25% 0px' });
  const [started, setStarted] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (inView) setStarted(true);
  }, [inView]);

  // One step after another, then start over. Only runs while the section is on screen.
  useEffect(() => {
    if (reduceMotion || !inView) return;
    const last = active === STAGES.length - 1;
    const timer = setTimeout(() => setActive(last ? 0 : active + 1), last ? LAST_HOLD_MS : STAGE_MS);
    return () => clearTimeout(timer);
  }, [active, inView, reduceMotion]);

  // With reduced motion nothing plays by itself: start from the finished site
  useEffect(() => {
    if (reduceMotion) setActive(STAGES.length - 1);
  }, [reduceMotion]);

  const stage = STAGES[active];

  return (
    <section aria-labelledby="manifesto-heading" className="relative pb-28 pt-20 md:pb-40 md:pt-28">
      <div className="container-custom">
        <SectionHeading id="manifesto-heading" title="From first commit to live on the web" className="mb-8 md:mb-10">
          Watch one page get made, from its first line of code to its first visitors.
        </SectionHeading>

        <div ref={ref}>
          <MakingOf stage={started ? stage.id : 'idle'} />

          <ol className="mt-6 flex justify-between gap-2 md:mt-8">
            {STAGES.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-current={i === active ? 'step' : undefined}
                  className="cursor-pointer rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span
                    className={cn('liquid-word liquid-word-fluid', started && i <= active && 'is-full', i === active && 'is-filling')}
                    style={{ transitionDuration: `${i === active && !reduceMotion ? STAGE_MS - 600 : 500}ms` }}
                  >
                    {s.label}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div key={stage.id} className="making-caption mt-4 flex min-h-[6.5rem] flex-col justify-between gap-x-10 gap-y-2 md:min-h-[3.5rem] md:flex-row">
            <p className="max-w-[80ch] text-base leading-relaxed text-muted-foreground md:text-lg">{stage.caption}</p>
            <p className="shrink-0 text-base font-semibold md:text-lg">{stage.tags}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
