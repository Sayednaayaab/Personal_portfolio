import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { Code, Cpu, Server, Smartphone, type LucideIcon } from 'lucide-react';
import { skills } from '@/data/developer';
import { cn } from '@/lib/utils';
import { skillIcons } from './skillIcons';

type CategoryId = keyof typeof skills;

interface Category {
  id: CategoryId;
  label: string;
  blurb: string;
  icon: LucideIcon;
  /** Tailwind gradient stops */
  gradient: string;
  /** Colour of the orbit rings and spokes */
  color: string;
}

const EASE = [0.22, 1, 0.36, 1] as const;
/** How long each category is shown before the next one */
const CATEGORY_MS = 7000;

const categories: Category[] = [
  { id: 'frontend', label: 'Frontend', blurb: 'Interfaces people enjoy using', icon: Code, gradient: 'from-pink-600 to-pink-500', color: '#ff6aa5' },
  { id: 'backend', label: 'Backend', blurb: 'APIs, data and business logic', icon: Server, gradient: 'from-emerald-700 to-emerald-600', color: '#7fd1a4' },
  { id: 'mobile', label: 'Mobile', blurb: 'Apps for Android and iOS', icon: Smartphone, gradient: 'from-amber-700 to-amber-600', color: '#e8c96a' },
  { id: 'tools', label: 'AI & Tools', blurb: 'Shipping, automation and AI', icon: Cpu, gradient: 'from-slate-600 to-slate-500', color: '#cdddd4' },
];

function proficiency(level: number) {
  if (level >= 90) return 'Advanced';
  if (level >= 80) return 'Proficient';
  return 'Working';
}

function initials(name: string) {
  const parts = name.replace(/[^A-Za-z0-9 ]/g, ' ').split(' ').filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
}

interface SkillItem {
  name: string;
  level: number;
}

/** A skill on the orbit: icon with a ring that fills to its proficiency */
function OrbitNode({ skill, color, index, selected, onSelect }: { skill: SkillItem; color: string; index: number; selected: boolean; onSelect: () => void }) {
  const brand = skillIcons[skill.name];
  const R = 25; // ring radius in a 56px box
  const circumference = 2 * Math.PI * R;
  return (
    <motion.button
      type="button"
      onMouseEnter={onSelect}
      onFocus={onSelect}
      onClick={onSelect}
      aria-label={`${skill.name}, ${proficiency(skill.level)}`}
      initial={{ opacity: 0, scale: 0.4 }}
      animate={{ opacity: 1, scale: selected ? 1.18 : 1 }}
      exit={{ opacity: 0, scale: 0.4 }}
      transition={{ delay: 0.25 + index * 0.07, type: 'spring', stiffness: 260, damping: 20 }}
      className="group flex cursor-pointer flex-col items-center gap-1 outline-none"
    >
      <span className="relative flex size-14 items-center justify-center">
        <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="28" cy="28" r={R} fill="var(--card)" stroke="var(--border)" strokeWidth="2" />
          <motion.circle
            cx="28"
            cy="28"
            r={R}
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference * (1 - skill.level / 100) }}
            transition={{ delay: 0.5 + index * 0.07, duration: 1, ease: EASE }}
            style={{ filter: selected ? `drop-shadow(0 0 5px ${color})` : undefined }}
          />
        </svg>
        {brand ? (
          <brand.icon className="relative size-6" style={{ color: brand.color ?? 'var(--foreground)' }} />
        ) : (
          <span className="relative font-mono text-xs font-bold text-foreground">{initials(skill.name)}</span>
        )}
      </span>
      <span className={cn('max-w-[5rem] truncate text-[10px] font-medium transition-colors sm:text-[11px]', selected ? 'text-foreground' : 'text-muted-foreground')}>{skill.name}</span>
    </motion.button>
  );
}

export function SkillsShowcase() {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { margin: '-10% 0px' });
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [round, setRound] = useState(0);
  const [selectedName, setSelectedName] = useState<string | null>(null);

  const category = categories[active];
  const list: SkillItem[] = skills[category.id];
  const selected = list.find((s) => s.name === selectedName) ?? [...list].sort((a, b) => b.level - a.level)[0];
  const total = categories.reduce((n, c) => n + skills[c.id].length, 0);

  // Walk through the four categories on its own while on screen
  useEffect(() => {
    if (reduceMotion || paused || !isInView) return;
    const timer = setTimeout(() => {
      setSelectedName(null);
      setActive((a) => (a + 1) % categories.length);
    }, CATEGORY_MS);
    return () => clearTimeout(timer);
  }, [active, paused, isInView, reduceMotion, round]);

  const choose = (i: number) => {
    setSelectedName(null);
    setActive(i);
  };

  return (
    <div
      ref={ref}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        setRound((r) => r + 1);
      }}
      className="mx-auto mb-20 grid max-w-5xl items-center gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-10"
    >
      {/* Orbit map: the category sits in the middle, its skills circle around it */}
      <div className="relative mx-auto aspect-square w-full max-w-[26rem] sm:max-w-[28rem]">
        <span className="absolute inset-[7%] rounded-full border border-dashed border-border/60 animate-[spin_90s_linear_infinite]" aria-hidden="true" />
        <span className="absolute inset-[26%] rounded-full border border-border/40" aria-hidden="true" />

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={category.id} className="absolute inset-0" exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            {/* Spokes from the centre to each skill */}
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
              {list.map((skill, i) => {
                const angle = (-90 + (360 / list.length) * i) * (Math.PI / 180);
                const x = 50 + 38 * Math.cos(angle);
                const y = 50 + 38 * Math.sin(angle);
                const isSel = skill.name === selected.name;
                return (
                  <motion.line
                    key={skill.name}
                    x1="50"
                    y1="50"
                    x2={x}
                    y2={y}
                    stroke={category.color}
                    strokeWidth={isSel ? 0.7 : 0.35}
                    strokeOpacity={isSel ? 0.9 : 0.35}
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ delay: 0.1 + i * 0.07, duration: 0.6, ease: EASE }}
                  />
                );
              })}
            </svg>

            {list.map((skill, i) => {
              const angle = (-90 + (360 / list.length) * i) * (Math.PI / 180);
              return (
                <div
                  key={skill.name}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${50 + 38 * Math.cos(angle)}%`, top: `${50 + 38 * Math.sin(angle)}%` }}
                >
                  <OrbitNode skill={skill} color={category.color} index={i} selected={skill.name === selected.name} onSelect={() => setSelectedName(skill.name)} />
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>

        {/* Centre: the category */}
        <motion.div
          key={`hub-${category.id}`}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 240, damping: 18 }}
          className="absolute left-1/2 top-1/2 flex size-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1 rounded-full border bg-card text-center sm:size-28"
          style={{ borderColor: category.color, boxShadow: `0 0 36px -6px ${category.color}` }}
        >
          <category.icon className="size-6" style={{ color: category.color }} />
          <span className="text-xs font-bold tracking-tight">{category.label}</span>
          <span className="font-mono text-[10px] text-muted-foreground">{list.length} skills</span>
        </motion.div>
      </div>

      {/* Categories and the selected skill */}
      <div className="space-y-4">
        <ul role="tablist" aria-label="Skill categories" className="grid grid-cols-2 gap-2">
          {categories.map((c, i) => {
            const isActive = i === active;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => choose(i)}
                  className={cn(
                    'relative flex w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-xl border px-3 py-2.5 text-left transition-all duration-300',
                    isActive ? 'border-primary/60 bg-primary/10' : 'border-border/60 bg-card/60 hover:border-primary/30'
                  )}
                >
                  <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white', c.gradient)}>
                    <c.icon className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{c.label}</span>
                    <span className="block font-mono text-[10px] text-muted-foreground">{skills[c.id].length} skills</span>
                  </span>
                  {isActive && !reduceMotion && (
                    <span
                      key={`${active}-${round}`}
                      aria-hidden="true"
                      className="stage-fill absolute inset-x-0 bottom-0 h-0.5 origin-left bg-gradient-to-r from-primary to-accent"
                      style={{ animationDuration: `${CATEGORY_MS}ms`, animationPlayState: paused || !isInView ? 'paused' : 'running' }}
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="rounded-2xl border border-border/70 bg-card/80 p-4">
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{category.blurb}</p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={selected.name} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-lg font-bold tracking-tight">{selected.name}</span>
                <span className="font-mono text-xs text-muted-foreground">{proficiency(selected.level)}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                <motion.div
                  className={cn('h-full rounded-full bg-gradient-to-r', category.gradient)}
                  initial={{ width: 0 }}
                  animate={{ width: `${selected.level}%` }}
                  transition={{ duration: 0.7, ease: EASE }}
                />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <p className="text-center font-mono text-[11px] text-muted-foreground lg:text-left">
          {total} technologies across {categories.length} areas. Hover a node to see its level.
        </p>
      </div>
    </div>
  );
}
