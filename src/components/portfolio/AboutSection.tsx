import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useInView } from 'framer-motion';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JetIcon } from '@/components/ui/JetIcon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { developerInfo, projects } from '@/data/developer';
import { formatDuration, formatMonthYear, useToday } from '@/lib/experience';
import { cn } from '@/lib/utils';

const EASE = [0.16, 1, 0.3, 1] as const;
const { availability } = developerInfo;
const companyProjectCount = projects.filter((p) => p.professional).length;
const liveProductCount = projects.filter((p) => p.liveUrl).length;

const formatIST = () =>
  new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

/** Ticking clock in its own component, so only this text re-renders each second. Pauses off screen. */
function LocalClock() {
  const ref = useRef<HTMLSpanElement>(null);
  const [time, setTime] = useState(formatIST);
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      clearInterval(interval);
      if (!entry.isIntersecting) return;
      setTime(formatIST());
      interval = setInterval(() => setTime(formatIST()), 1000);
    });
    if (ref.current) observer.observe(ref.current);
    return () => {
      clearInterval(interval);
      observer.disconnect();
    };
  }, []);
  return <span ref={ref} className="tabular-nums">{time}</span>;
}

/** Fine engraved rosette, like the security print on a real document */
function Rosette({ className }: { className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" className={cn('pointer-events-none rosette absolute', className)} fill="none" stroke="currentColor" strokeWidth="0.45" aria-hidden="true">
      <g>
        {Array.from({ length: 30 }, (_, i) => (
          <ellipse key={i} rx="96" ry="38" transform={`rotate(${i * 6})`} />
        ))}
      </g>
    </svg>
  );
}

interface StampProps {
  children: ReactNode;
  show: boolean;
  delay: number;
  tilt: number;
  round?: boolean;
  className?: string;
}

/** Comes down hard, one after another */
function Stamp({ children, show, delay, tilt, round, className }: StampProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 2.6, rotate: tilt + 14 }}
      animate={show ? { opacity: 0.92, scale: 1, rotate: tilt } : {}}
      transition={{ delay, duration: 0.26, ease: [0.6, 0, 0.9, 0.4] }}
      className={cn(
        'flex flex-col items-center justify-center border-[3px] border-current text-center leading-tight outline outline-1 -outline-offset-[7px] outline-current mix-blend-multiply',
        round ? 'aspect-square rounded-full p-4' : 'rounded-lg px-5 py-3.5',
        className
      )}
    >
      {children}
    </motion.div>
  );
}

const pad = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]/g, '<').padEnd(44, '<').slice(0, 44);
const page = 'relative overflow-hidden bg-[hsl(150_28%_95%)] shadow-[0_34px_60px_-12px_rgba(10,22,17,0.35)]';

/** About me as a passport: it opens, then gets stamped */
export function AboutSection() {
  const ref = useRef<HTMLDivElement>(null);
  const open = useInView(ref, { once: true, margin: '-30% 0px' });
  const today = useToday();
  const edu = developerInfo.education[0];
  const served = formatDuration(developerInfo.careerStart, today);

  const fields: [string, ReactNode][] = [
    ['Name', developerInfo.name],
    ['Works as', developerInfo.title],
    ['Based in', 'Hubli, Karnataka'],
    ['Studied', `B.E. Computer Science, ${edu.year}`],
    ['Builds for', 'Aviation, logistics, business chat'],
    ['Local time', <LocalClock key="clock" />],
  ];

  return (
    <section id="about" className="mist section-padding relative overflow-hidden">
      <div className="container-custom">
        <SectionHeading title="About me">I like understanding the problem first, then writing the clean, reliable software that solves it.</SectionHeading>

        <div ref={ref} className="[perspective:2400px]">
          <motion.div
            initial={{ rotateX: 24, y: 60 }}
            animate={open ? { rotateX: 0, y: 0 } : {}}
            transition={{ duration: 1.5, ease: EASE }}
            className="relative grid will-change-transform [transform-style:preserve-3d] lg:grid-cols-2"
          >
            {/* Left page. On large screens it is the inside of the cover, swinging open from the right page. */}
            <div className={cn('passport-cover relative z-10 min-h-[33rem]', open && 'passport-open')}>
              <div className={cn(page, 'h-full rounded-t-3xl p-6 [backface-visibility:hidden] md:p-9 lg:rounded-l-3xl lg:rounded-tr-none')}>
                <Rosette className="-bottom-24 -left-20 w-[30rem] text-[hsl(155_60%_24%)] opacity-20" />
                <p className="relative max-w-[52ch] text-base leading-relaxed text-[hsl(155_20%_20%)] md:text-lg">
                  I'm a software developer in Hubli and a {developerInfo.graduationYear} computer science graduate. I build Odoo-backed web and mobile products, from Flutter apps to React portals, for teams in aviation, logistics and business communication.
                </p>
                <div className="relative mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-4 md:gap-x-7">
                  <Stamp show={open} delay={1.5} tilt={-9} round className="w-40 text-[hsl(var(--signal-h)_90%_36%)] md:w-44">
                    <JetIcon className="mb-1 size-8 -rotate-45" />
                    <span className="text-base font-extrabold">Geelani</span>
                    <span className="text-xs font-semibold">Hubli, {formatMonthYear(developerInfo.careerStart)}</span>
                    <span className="text-xs font-semibold">{served} and counting</span>
                  </Stamp>
                  <Stamp show={open} delay={1.85} tilt={6} className="text-[hsl(155_60%_24%)]">
                    <span className="text-5xl font-extrabold [font-stretch:120%]">{developerInfo.projectsCompleted}+</span>
                    <span className="text-sm font-bold">projects built</span>
                  </Stamp>
                  <Stamp show={open} delay={2.2} tilt={-5} className="text-[hsl(155_40%_12%)]">
                    <span className="text-lg font-extrabold">{companyProjectCount} company projects</span>
                    <span className="text-sm font-semibold">{liveProductCount} live demos</span>
                  </Stamp>
                  {availability.open && (
                    <Stamp show={open} delay={2.6} tilt={4} className="border-4 text-[hsl(var(--signal-h)_90%_36%)]">
                      <span className="text-xl font-extrabold [font-stretch:115%] md:text-2xl">{availability.label}</span>
                    </Stamp>
                  )}
                </div>
              </div>
              {/* Outside of the cover, seen while it is closed */}
              <div
                aria-hidden="true"
                className="absolute inset-0 hidden flex-col items-center justify-center gap-6 overflow-hidden rounded-r-3xl bg-[hsl(155_38%_9%)] text-[var(--signal)] [backface-visibility:hidden] [transform:rotateY(180deg)] lg:flex"
              >
                <Rosette className="w-[26rem] opacity-40" />
                <JetIcon className="relative size-28 -rotate-45" />
                <span className="relative text-3xl font-extrabold [font-stretch:125%]">Sayed Mirchoni</span>
              </div>
            </div>

            {/* Right page: the details */}
            <div className={cn(page, 'flex flex-col rounded-b-3xl border-t-2 border-dashed border-[hsl(158_12%_74%)] lg:rounded-r-3xl lg:rounded-bl-none lg:border-l-2 lg:border-t-0')}>
              <Rosette className="-right-24 -top-24 w-[30rem] text-[hsl(var(--signal-h)_90%_36%)] opacity-[0.13]" />
              <div className="relative grid flex-1 gap-6 p-6 sm:grid-cols-[minmax(0,13.5rem)_1fr] md:gap-8 md:p-9">
                <div className="relative aspect-[4/5] w-44 self-start overflow-hidden rounded-xl bg-cover bg-center sm:w-full" style={{ backgroundImage: 'url(/misty-hills.webp)' }}>
                  <img src="/sayed-cutout.webp" alt="Sayed Mirchoni in profile" loading="lazy" className="absolute left-[-42%] top-[-3%] w-[205%] max-w-none" />
                </div>
                <dl className="grid content-start gap-x-4 gap-y-3.5">
                  {fields.map(([label, value], i) => (
                    <motion.div key={label} initial={{ opacity: 0, x: 20 }} animate={open ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.7 + i * 0.08, duration: 0.7, ease: EASE }}>
                      <dt className="text-sm text-[hsl(155_14%_34%)]">{label}</dt>
                      <dd className="text-lg font-bold leading-snug">{value}</dd>
                    </motion.div>
                  ))}
                </dl>
              </div>
              <div aria-hidden="true" className="relative overflow-hidden border-t border-[hsl(158_12%_74%)] bg-[hsl(155_20%_90%)] px-6 py-4 font-mono text-[clamp(0.5rem,2.55vw,1.1rem)] leading-relaxed tracking-[0.06em] md:px-9 lg:text-[clamp(0.6rem,1.36vw,1.08rem)]">
                {[pad('P<SAYED<<MIRCHONI'), pad(`FULLSTACK<MOBILE<<HUBLI<KA<<${developerInfo.graduationYear}`)].map((line, i) => (
                  <span key={i} className={cn('mrz block w-fit whitespace-pre', open && 'mrz-on')} style={{ transitionDelay: `${1.2 + i * 0.9}s` }}>
                    {line}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-6">
          <p className="max-w-[48ch] text-base text-muted-foreground md:text-lg">{availability.note}</p>
          <Button asChild size="lg" className="h-12 rounded-full px-6 text-base font-semibold">
            <a href={developerInfo.resumeUrl} download="Sayed_Mirchoni_Resume.pdf">
              <Download className="size-4" />
              Download resume
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}
