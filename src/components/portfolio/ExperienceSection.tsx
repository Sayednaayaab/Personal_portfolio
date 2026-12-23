import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { developerInfo, projects, type Project } from '@/data/developer';
import { JetIcon } from '@/components/ui/JetIcon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { OPEN_PROJECT_EVENT } from '@/lib/events';
import { formatDuration, formatMonthYear, useToday } from '@/lib/experience';
import { scrollToId } from '@/lib/smoothScroll';
import { movedByHand } from '@/lib/pointer';
import { cn } from '@/lib/utils';

const EASE = [0.16, 1, 0.3, 1] as const;

/** The climb: height of the flight path (0 top, 1 bottom of the chart) at `u` across the screen */
function altitude(u: number) {
  const t = Math.min(1, Math.max(0, (u - 0.1) / 0.84));
  return 0.95 - 0.62 * t * t * t * (t * (t * 6 - 15) + 10);
}

/** One shipped project as a boarding pass that tilts towards the cursor */
function BoardingPass({ project, line, index, onOpen }: { project: Project; line: string; index: number; onOpen: () => void }) {
  const tilt = (e: PointerEvent<HTMLButtonElement>) => {
    if (!movedByHand(e)) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    e.currentTarget.style.transform = `perspective(900px) rotateX(${-y * 12}deg) rotateY(${x * 14}deg) translateY(-6px)`;
  };
  return (
    <motion.li
      initial={{ opacity: 0, y: 90, rotate: index * 4 - 4 }}
      whileInView={{ opacity: 1, y: 0, rotate: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.8, delay: index * 0.1, ease: EASE }}
      className="will-change-transform"
    >
      <button
        type="button"
        onClick={onOpen}
        onPointerMove={tilt}
        onPointerLeave={(e) => (e.currentTarget.style.transform = '')}
        className="boarding-pass group flex h-full w-full cursor-pointer flex-col bg-[hsl(150_25%_96%)] text-left text-[hsl(155_40%_9%)] outline-none transition-transform duration-150 ease-out focus-visible:ring-4 focus-visible:ring-[hsl(155_40%_9%)]"
      >
        <span className="flex flex-1 flex-col gap-3 p-5 pb-6">
          <span className="flex items-center justify-between text-sm font-semibold text-[hsl(var(--signal-h)_90%_36%)]">
            {project.category}
            <JetIcon className="size-7 transition-transform duration-300 ease-out group-hover:translate-x-2 group-hover:-rotate-12" />
          </span>
          <span className="text-xl font-extrabold leading-tight [font-stretch:115%]">{project.title}</span>
          <span className="text-sm leading-relaxed text-[hsl(155_14%_30%)]">{line}</span>
        </span>
        <span className="flex h-[72px] items-center justify-between gap-4 border-t-2 border-dashed border-[hsl(158_12%_74%)] px-5">
          <span className="truncate text-sm text-[hsl(155_14%_30%)]">{project.techStack.slice(0, 3).join(', ')}</span>
          <span className="flex shrink-0 items-center gap-1 text-sm font-bold">
            Open
            <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </span>
      </button>
    </motion.li>
  );
}

export function ExperienceSection() {
  const today = useToday();
  const reduce = useReducedMotion();
  const fieldRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const jetRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const uncoverRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0, chart: 0 });
  const [reached, setReached] = useState(0);

  const role = developerInfo.experiences.find((e) => e.current) ?? developerInfo.experiences[0];
  const shipped = role.achievements.flatMap((a) => {
    const project = projects.find((p) => p.id === a.projectId);
    return project ? [{ project, line: a.text }] : [];
  });

  const stops = [
    { at: 0.1, when: String(developerInfo.graduationYear - 4), title: 'B.E. starts' },
    { at: 0.36, when: String(developerInfo.graduationYear), title: 'Graduated in computer science' },
    { at: 0.62, when: formatMonthYear(developerInfo.careerStart), title: 'Joined Geelani' },
    { at: 0.87, when: 'Today', title: `${formatDuration(developerInfo.careerStart, today)} in` },
  ];

  useEffect(() => {
    const field = fieldRef.current!;
    const measure = () => setSize({ w: field.clientWidth, h: field.clientHeight, chart: chartRef.current!.clientHeight });
    const ro = new ResizeObserver(measure);
    ro.observe(field);
    return () => ro.disconnect();
  }, []);

  // Scrolling flies the jet; the spring gives it some weight
  const { scrollYProgress } = useScroll({ target: chartRef, offset: ['start 0.8', 'end 0.6'] });
  const flight = useSpring(scrollYProgress, { stiffness: 190, damping: 30, mass: 0.5 });

  const place = (p: number) => {
    const { w, chart } = size;
    if (!w || !jetRef.current || !coverRef.current || !uncoverRef.current || !frontRef.current) return;
    const u = -0.06 + (reduce ? 1 : p) * 1.14;
    const x = u * w;
    const y = altitude(u) * chart;
    const angle = (Math.atan2((altitude(u + 0.01) - altitude(u - 0.01)) * chart, 0.02 * w) * 180) / Math.PI;
    jetRef.current.style.transform = `translate(${x}px, ${y}px) rotate(${angle}deg)`;
    // The coloured hill is always there. A cover with the empty hill slides off it while its contents
    // stay put, so scrolling only moves layers and never repaints them.
    const edge = Math.max(0, x);
    coverRef.current.style.transform = `translate3d(${edge}px, 0, 0)`;
    uncoverRef.current.style.transform = `translate3d(${-edge}px, 0, 0)`;
    frontRef.current.style.transform = `translate3d(${x - 1}px, ${y}px, 0)`;
    setReached(stops.filter((s) => u >= s.at).length);
  };
  useMotionValueEvent(flight, 'change', place);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => place(flight.get()), [size, reduce]);

  const ridge = Array.from({ length: 81 }, (_, i) => `${((i / 80) * size.w).toFixed(1)} ${(altitude(i / 80) * size.chart).toFixed(1)}`).join('L');
  const hill = `M${ridge}L${size.w} ${size.h}L0 ${size.h}Z`;

  const openProject = (id: string) => {
    scrollToId('projects');
    window.dispatchEvent(new CustomEvent(OPEN_PROJECT_EVENT, { detail: id }));
  };

  return (
    <section id="experience" className="mist relative overflow-hidden pt-20 md:pt-28 lg:pt-32">
      <div className="container-custom">
        <SectionHeading title="From classroom to control room" className="mb-0 md:mb-0">
          Four years of study, then straight into airline operations. Scroll to fly the route.
        </SectionHeading>
      </div>

      <div ref={fieldRef} className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <svg className="absolute inset-0 h-full w-full will-change-transform">
            <path d={hill} className="fill-[var(--signal)]" />
          </svg>
          <div ref={coverRef} className="absolute inset-0 overflow-hidden will-change-transform">
            <div ref={uncoverRef} className="absolute inset-0 bg-background will-change-transform">
              <svg className="absolute inset-0 h-full w-full">
                <path d={hill} className="fill-[hsl(160_13%_80%)]" />
              </svg>
            </div>
          </div>
          <div ref={frontRef} className="absolute left-0 top-0 h-full w-12 overflow-hidden rounded-tr-[48px_140px] will-change-transform">
            <div className="flood-front" />
          </div>
        </div>

        <div ref={chartRef} className="relative h-[330px] md:h-[clamp(400px,36vw,600px)]">
          <ol>
            {stops.map((s, i) => {
              const on = i < reached;
              return (
                <li key={s.when} className="absolute" style={{ left: `${s.at * 100}%`, top: `${altitude(s.at) * 100}%` }}>
                  <span
                    className={cn(
                      'absolute bottom-0 left-0 w-[3px] origin-bottom -translate-x-1/2 rounded-full bg-foreground transition-transform duration-500',
                      on ? 'scale-y-100' : 'scale-y-0'
                    )}
                    style={{ height: 54 }}
                  />
                  <span className={cn('absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-foreground transition-colors duration-300', on ? 'bg-foreground' : 'bg-background')} />
                  <span
                    className={cn(
                      'absolute bottom-[62px] block w-[5.4rem] transition-all duration-500 md:w-36 lg:w-52',
                      i === stops.length - 1 ? 'right-0 translate-x-6 text-right md:translate-x-16' : '-left-4 md:-left-3',
                      on ? 'opacity-100' : 'translate-y-3 opacity-35'
                    )}
                  >
                    <span className="block text-lg font-extrabold leading-none [font-stretch:120%] md:text-2xl lg:text-4xl">{s.when}</span>
                    <span className="mt-1.5 block text-xs leading-tight text-muted-foreground md:text-sm lg:text-base">{s.title}</span>
                  </span>
                </li>
              );
            })}
          </ol>
          <div ref={jetRef} className="pointer-events-none absolute left-0 top-0 z-10">
            <JetIcon className="size-16 -translate-x-1/2 -translate-y-1/2 text-foreground drop-shadow-[0_14px_10px_rgba(10,22,17,0.3)] md:size-28" />
          </div>
        </div>

        <div className="container-custom relative pb-28 pt-6 text-[hsl(var(--signal-h)_60%_8%)] md:pb-40 md:pt-10">
          <div className="mb-8 max-w-3xl">
            <h3 className="text-[clamp(1.5rem,3vw,2.5rem)] leading-tight">{role.role} at {role.organization}</h3>
            <p className="mt-2 text-base md:text-lg">{role.location}, since {formatMonthYear(developerInfo.careerStart)}. What I've built here so far:</p>
          </div>
          {/* Three to a row; when two are left over they share the last row */}
          <ul className={cn('grid gap-5 md:grid-cols-6 md:[&>li]:col-span-2', shipped.length % 3 === 2 && 'md:[&>li:nth-last-child(-n+2)]:col-span-3')}>
            {shipped.map(({ project, line }, i) => (
              <BoardingPass key={project.id} project={project} line={line} index={i} onOpen={() => openProject(project.id)} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
