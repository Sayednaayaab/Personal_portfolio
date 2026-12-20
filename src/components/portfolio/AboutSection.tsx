import { AnimatePresence, animate, motion, useInView, useReducedMotion } from 'framer-motion';
import { useRef, useState, useEffect } from 'react';
import { Download, MapPin, GraduationCap, Clock, Hammer, Building2, Coffee, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { developerInfo, projects } from '@/data/developer';
import { experienceSince, useToday } from '@/lib/experience';

const companyProjectCount = projects.filter((p) => p.professional).length;
const liveProductCount = projects.filter((p) => p.liveUrl).length;
const { availability } = developerInfo;

const formatIST = () =>
  new Date().toLocaleTimeString('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

/**
 * Ticking clock in its own component, so only this text re-renders each second
 * (not the whole About section and its animations). Pauses while off screen.
 */
function LocalClock() {
  const ref = useRef<HTMLSpanElement>(null);
  const [time, setTime] = useState(formatIST);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      if (interval) return;
      setTime(formatIST());
      interval = setInterval(() => setTime(formatIST()), 1000);
    };
    const stop = () => {
      clearInterval(interval);
      interval = undefined;
    };
    const observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    if (ref.current) observer.observe(ref.current);
    return () => {
      stop();
      observer.disconnect();
    };
  }, []);

  return <span ref={ref}>{time}</span>;
}

/** Counts up to `value` once `start` is true */
function CountUp({ value, suffix = '', start }: { value: number; suffix?: string; start: boolean }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  useEffect(() => {
    if (!start || reduce) return;
    const controls = animate(0, value, { duration: 1.4, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setShown(Math.round(v)) });
    return () => controls.stop();
  }, [start, value, reduce]);
  return (
    <>
      {shown}
      {suffix}
    </>
  );
}

/** One quick fact at a time instead of a block of text */
function FactTicker({ facts }: { facts: string[] }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce || facts.length < 2) return;
    const timer = setInterval(() => setI((n) => (n + 1) % facts.length), 4200);
    return () => clearInterval(timer);
  }, [reduce, facts.length]);
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border/50 bg-secondary/50 p-4">
      <Coffee className="mt-0.5 size-4 shrink-0 text-accent" />
      <div className="relative min-h-[2.75rem] flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="text-xs leading-relaxed text-muted-foreground md:text-sm"
          >
            {facts[i]}
          </motion.p>
        </AnimatePresence>
      </div>
      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
        {i + 1}/{facts.length}
      </span>
    </div>
  );
}

interface SpokeProps {
  icon: LucideIcon;
  label: string;
  title: string;
  detail: string;
  delay: number;
  show: boolean;
}

function Spoke({ icon: Icon, label, title, detail, delay, show }: SpokeProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={show ? { opacity: 1, scale: 1 } : {}}
      transition={{ delay, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl border border-border/70 bg-background/60 p-3 transition-colors hover:border-primary/50"
    >
      <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-primary">
        <Icon className="size-3.5" />
        {label}
      </div>
      <div className="text-sm font-bold leading-tight">{title}</div>
      <div className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{detail}</div>
    </motion.div>
  );
}

// Lines from the centre (50,50) to the four corner nodes of the profile diagram
const SPOKES = ['M50 50 L16 24', 'M50 50 L84 24', 'M50 50 L16 76', 'M50 50 L84 76'];

export function AboutSection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });
  const today = useToday();
  const experience = experienceSince(developerInfo.careerStart, today);
  const edu = developerInfo.education[0];

  return (
    <section id="about" className="section-padding relative overflow-hidden" ref={ref}>
      <div className="container-custom">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mb-12 space-y-4 text-center"
        >
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            Overview
          </div>
          <h2 className="text-4xl font-extrabold tracking-tight md:text-5xl">
            About <span className="gradient-text">Me</span>
          </h2>
          <p className="mx-auto max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
            Full-stack and mobile developer who writes clean code and ships products people actually use.
          </p>
        </motion.div>

        <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          {/* Left: who I am, drawn as a small profile graph */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="space-y-5 rounded-3xl border border-border/80 bg-card p-5 shadow-md sm:p-6"
          >
            <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
              I'm a Software Developer in Hubli and a 2026 Computer Science graduate. I build Odoo-backed web and mobile products, from Flutter apps to React portals, for teams in aviation, logistics and business communication.
            </p>

            <div className="relative">
              {/* Spokes grow from the centre to each fact */}
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block" aria-hidden="true">
                {SPOKES.map((d, i) => (
                  <motion.path
                    key={d}
                    d={d}
                    fill="none"
                    stroke="var(--primary)"
                    strokeOpacity="0.5"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    vectorEffect="non-scaling-stroke"
                    initial={{ pathLength: 0 }}
                    animate={isInView ? { pathLength: 1 } : {}}
                    transition={{ duration: 0.7, delay: 0.5 + i * 0.12 }}
                  />
                ))}
              </svg>
              <div className="relative grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:grid-rows-2 sm:gap-x-4 sm:gap-y-8">
                <Spoke icon={GraduationCap} label="Studied" title="B.E. Computer Science" detail={`${edu.focus}, ${edu.year}`} delay={0.7} show={isInView} />
                <motion.div
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={isInView ? { opacity: 1, scale: 1 } : {}}
                  transition={{ type: 'spring', stiffness: 220, damping: 16, delay: 0.4 }}
                  className="relative hidden size-20 place-self-center items-center justify-center self-center rounded-full border border-primary/60 bg-card shadow-[0_0_30px_-4px] shadow-primary/60 sm:row-span-2 sm:flex"
                >
                  <span className="absolute inset-0 animate-ping rounded-full border border-primary/30 [animation-duration:3s]" />
                  <span className="gradient-text text-xl font-black tracking-tighter">SM</span>
                </motion.div>
                <Spoke icon={Hammer} label="Builds" title="Web & mobile apps" detail="Flutter, React, Odoo, Django" delay={0.8} show={isInView} />
                <Spoke icon={MapPin} label="Based in" title="Hubli, Karnataka" detail="India (UTC+5:30)" delay={0.9} show={isInView} />
                <Spoke icon={Building2} label="For" title="Aviation & logistics" detail="Air India, fleet and chat products" delay={1.0} show={isInView} />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
              <FactTicker facts={developerInfo.funFacts} />
            </div>
          </motion.div>

          {/* Right: live status, numbers and the resume */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="flex flex-col gap-4 rounded-3xl border border-border/80 bg-card p-5 shadow-md sm:p-6"
          >
            <div className="flex items-center justify-between rounded-2xl border border-border/50 bg-secondary/60 p-4">
              <div>
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  <Clock className="size-3.5 text-accent" /> Local time (IST)
                </div>
                <div className="mt-1 font-mono text-2xl font-extrabold tracking-tight">
                  <LocalClock />
                </div>
              </div>
              <div className="flex items-center gap-2 text-right">
                <span className="relative flex h-2.5 w-2.5">
                  {availability.open && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
                  <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${availability.open ? 'bg-emerald-500' : 'bg-muted-foreground'}`} />
                </span>
                <span className={`max-w-[7rem] text-xs font-semibold leading-tight ${availability.open ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                  {availability.label}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { node: <CountUp value={developerInfo.projectsCompleted} suffix="+" start={isInView} />, label: 'Projects built', tone: 'gradient-text' },
                { node: <CountUp value={companyProjectCount} start={isInView} />, label: 'Company projects', tone: 'text-accent' },
                { node: <CountUp value={liveProductCount} start={isInView} />, label: 'Live demos', tone: 'text-emerald-500' },
                { node: experience.value, label: experience.label, tone: 'text-primary' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-border/40 bg-secondary/50 p-3 text-center">
                  <div className={`text-2xl font-bold tabular-nums ${stat.tone}`}>{stat.node}</div>
                  <div className="mt-0.5 text-[11px] font-medium text-muted-foreground">{stat.label}</div>
                </div>
              ))}
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">{availability.note}</p>

            <Button asChild size="sm" className="mt-auto rounded-xl">
              <a href={developerInfo.resumeUrl} download="Sayed_Mirchoni_Resume.pdf">
                <Download className="mr-2 size-4" />
                Download Resume
              </a>
            </Button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
