import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { ArrowUpRight, Briefcase, GraduationCap, MapPin, Rocket, type LucideIcon } from 'lucide-react';
import { developerInfo, projects } from '@/data/developer';
import { OPEN_PROJECT_EVENT } from '@/lib/events';
import { scrollToId } from '@/lib/smoothScroll';
import { formatDuration, formatMonthYear, useToday } from '@/lib/experience';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Curved connector from the role node (left) to each project node (right), drawn when scrolled into view */
const BRANCHES = [
  { id: 'a', d: 'M0 50 C 45 50, 55 16, 100 16' },
  { id: 'b', d: 'M0 50 C 45 50, 55 50, 100 50' },
  { id: 'c', d: 'M0 50 C 45 50, 55 84, 100 84' },
];

export function ExperienceSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });
  const today = useToday();

  const role = developerInfo.experiences.find((e) => e.current) ?? developerInfo.experiences[0];
  const companyProjects = projects.filter((p) => p.professional).slice(0, 3);

  const openProject = (id: string) => {
    scrollToId('projects');
    window.dispatchEvent(new CustomEvent(OPEN_PROJECT_EVENT, { detail: id }));
  };

  // The whole career on one line: study, graduate, join, today
  const milestones: { icon: LucideIcon; when: string; title: string; live?: boolean }[] = [
    { icon: GraduationCap, when: String(developerInfo.graduationYear - 4), title: 'B.E. starts' },
    { icon: GraduationCap, when: String(developerInfo.graduationYear), title: 'Graduated, CS' },
    { icon: Briefcase, when: formatMonthYear(developerInfo.careerStart), title: 'Joined Geelani' },
    { icon: Rocket, when: 'Today', title: formatDuration(developerInfo.careerStart, today), live: true },
  ];

  return (
    <section id="experience" className="section-padding relative overflow-hidden" ref={ref}>
      <div className="container-custom">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: EASE }}
          className="mb-12 space-y-4 text-center"
        >
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            Trajectory
          </div>
          <h2 className="text-4xl font-extrabold tracking-tight md:text-5xl">
            Professional <span className="gradient-text">Journey</span>
          </h2>
          <p className="mx-auto max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
            From classroom to production: the path, and what it has shipped so far.
          </p>
        </motion.div>

        <div className="mx-auto max-w-4xl space-y-8">
          {/* 1. The path: one line, four stops */}
          <div className="relative">
            <div className="absolute inset-x-[12.5%] top-5 h-px bg-border/70" aria-hidden="true">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={isInView ? { scaleX: 1 } : {}}
                transition={{ duration: 1.6, delay: 0.3, ease: EASE }}
                className="absolute inset-0 origin-left bg-gradient-to-r from-primary via-accent to-emerald-400 shadow-[0_0_10px] shadow-accent/60"
              />
            </div>
            <ol className="relative grid grid-cols-4">
              {milestones.map((m, i) => {
                const Icon = m.icon;
                return (
                  <motion.li
                    key={m.when}
                    initial={{ opacity: 0, y: 12 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.5, delay: 0.3 + i * 0.4, ease: EASE }}
                    className="flex flex-col items-center gap-2 text-center"
                  >
                    <span
                      className={cn(
                        'relative flex size-10 items-center justify-center rounded-full border bg-card',
                        m.live ? 'border-emerald-400 text-emerald-400 shadow-[0_0_18px] shadow-emerald-400/50' : 'border-primary/50 text-primary'
                      )}
                    >
                      {m.live && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/20" />}
                      <Icon className="relative size-4" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-foreground">{m.when}</span>
                    <span className="text-[11px] leading-tight text-muted-foreground sm:text-xs">{m.title}</span>
                  </motion.li>
                );
              })}
            </ol>
          </div>

          {/* 2. The work: the role branches out into what it shipped */}
          <div className="relative grid items-center gap-6 rounded-3xl border border-border/70 bg-card/70 p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(2rem,5rem)_minmax(0,1.25fr)] md:gap-0">
            {/* Role */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={isInView ? { opacity: 1, scale: 1 } : {}}
              transition={{ duration: 0.5, delay: 1.7, ease: EASE }}
              className="relative z-10 space-y-3 rounded-2xl border border-primary/50 bg-card p-4 shadow-[0_0_30px_-10px] shadow-primary/60"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" /> Current
              </span>
              <div>
                <h3 className="text-lg font-bold leading-tight tracking-tight">{role.role}</h3>
                <p className="mt-0.5 text-sm font-medium text-accent">{role.organization}</p>
                <p className="mt-1 flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                  <MapPin className="size-3 text-primary" /> {role.location}
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {role.skills.slice(0, 7).map((skill) => (
                  <span key={skill} className="rounded bg-secondary/80 px-1.5 py-0.5 font-mono text-[10px] text-secondary-foreground">
                    {skill}
                  </span>
                ))}
              </div>
            </motion.div>

            {/* Connectors (desktop): lines grow from the role to each project */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="hidden h-full min-h-[15rem] w-full md:block" aria-hidden="true">
              {BRANCHES.map((b, i) => (
                <motion.path
                  key={b.id}
                  d={b.d}
                  fill="none"
                  stroke="url(#branch-gradient)"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                  initial={{ pathLength: 0 }}
                  animate={isInView ? { pathLength: 1 } : {}}
                  transition={{ duration: 0.8, delay: 2.1 + i * 0.2, ease: EASE }}
                />
              ))}
              <defs>
                <linearGradient id="branch-gradient" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0" stopColor="var(--primary)" />
                  <stop offset="1" stopColor="var(--accent)" />
                </linearGradient>
              </defs>
            </svg>

            {/* Projects it shipped; each opens its details */}
            <ul className="relative z-10 space-y-3 md:space-y-4">
              {companyProjects.map((project, i) => (
                <motion.li
                  key={project.id}
                  initial={{ opacity: 0, x: 16 }}
                  animate={isInView ? { opacity: 1, x: 0 } : {}}
                  transition={{ duration: 0.5, delay: 2.4 + i * 0.2, ease: EASE }}
                >
                  <button
                    type="button"
                    onClick={() => openProject(project.id)}
                    className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-border/70 bg-background/60 px-3 py-2.5 text-left transition-colors hover:border-primary/50"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold group-hover:text-primary">{project.title}</span>
                      <span className="block truncate font-mono text-[10px] text-muted-foreground">{project.techStack.slice(0, 4).join(' · ')}</span>
                    </span>
                    <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
                  </button>
                </motion.li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
