import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { developerInfo, projects, services, skills } from '@/data/developer';
import { OPEN_PROJECT_EVENT } from '@/lib/events';
import { movedByHand } from '@/lib/pointer';
import { scrollToId } from '@/lib/smoothScroll';
import { cn } from '@/lib/utils';
import { skillIcons } from './skillIcons';
import './skill-cockpit.css';

type GroupId = keyof typeof skills;
const GROUPS: { id: GroupId; label: string; x: number; y: number; cols: number[] }[] = [
  // Where each switch panel sits on the large deck; the numbers match scripts/bags/cockpit.js
  { id: 'frontend', label: 'Frontend', x: -475, y: -29, cols: [0, 1, 2] },
  { id: 'backend', label: 'Backend', x: -475, y: -243, cols: [0, 1, 2, 3] },
  { id: 'mobile', label: 'Mobile', x: 475, y: -29, cols: [1, 2, 3] },
  { id: 'tools', label: 'AI & tools', x: 475, y: -243, cols: [0, 1, 2, 3] },
];
const ALL = GROUPS.flatMap((g, group) => skills[g.id].map((s, slot) => ({ ...s, group, slot })));
type Skill = (typeof ALL)[number];

/** Time each skill stays on the screen when nobody is touching anything */
const STEP_MS = 3400;
/** How long the deck waits after a press before it carries on by itself */
const HOLD_MS = 10000;

const proficiency = (level: number) => (level >= 90 ? 'Advanced' : level >= 80 ? 'Proficient' : 'Working knowledge');
/** These two brands are pink, which this site does not use */
const TINT: Record<string, string> = { Odoo: '#C9B6F2', n8n: '#FF9A62', TypeScript: '#5AA2EE', Kotlin: '#A98BFF' };
const tint = (name: string) => TINT[name] ?? skillIcons[name]?.color ?? '#eef5f1';

const plain = (t: string) => t.toLowerCase().replace(/\.js$|\s\d+$|\s/g, '');
const uses = (stack: string[], skill: string) => stack.some((t) => plain(t) === plain(skill) || (skill === 'Firebase' && t.startsWith('Firebase')) || (skill === 'RAG' && t.startsWith('RAG')));

function whereUsed(skill: Skill) {
  const inProjects = projects.filter((p) => uses(p.techStack, skill.name));
  if (inProjects.length) {
    return {
      label: `Used in ${inProjects.length} ${inProjects.length === 1 ? 'project' : 'projects'}`,
      rows: inProjects.map((p) => ({
        title: p.title.split(' — ')[0],
        detail: p.description,
        open: () => {
          scrollToId('projects');
          window.dispatchEvent(new CustomEvent(OPEN_PROJECT_EVENT, { detail: p.id }));
        },
      })),
    };
  }
  const job = developerInfo.experiences.find((e) => e.current && uses(e.skills, skill.name));
  if (job) return { label: 'Used at work', rows: [{ title: job.organization, detail: job.description, open: () => scrollToId('experience') }] };
  const offered = services.filter((s) => uses(s.techStack, skill.name) || (skill.name === 'LLMs' && s.title.includes('LLM')));
  if (offered.length) return { label: 'What I offer with it', rows: offered.map((s) => ({ title: s.title, detail: s.description, open: () => scrollToId('services') })) };
  return { label: 'Works alongside', rows: [], text: ALL.filter((s) => s.group === skill.group && s.name !== skill.name).map((s) => s.name).join(', ') };
}

const small = '(max-width: 899px)';
const useCompact = () =>
  useSyncExternalStore(
    (tell) => {
      const m = matchMedia(small);
      m.addEventListener('change', tell);
      return () => m.removeEventListener('change', tell);
    },
    () => matchMedia(small).matches
  );

const place = (x: number, y: number) => ({ '--x': x, '--y': y }) as CSSProperties;

/** Clock hands for the time where I am, in degrees */
function useHands() {
  const read = () => {
    const [h, m, s] = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata' }).split(':').map(Number);
    return { h: (h % 12) * 30 + m / 2, m: m * 6 + s / 10, s };
  };
  const [hands, setHands] = useState(read);
  useEffect(() => {
    const timer = setInterval(() => setHands(read()), 15000);
    return () => clearInterval(timer);
  }, []);
  return hands;
}

/**
 * A flight deck for skills. The deck itself is a photo from the 3D studio in scripts/bags with real holes for
 * the windows; the runway behind it, the lit switches, the dials and the centre screen are live.
 */
export function SkillCockpit() {
  const reduce = useReducedMotion();
  const compact = useCompact();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const near = useInView(ref, { margin: '1200px 0px', once: true });
  const powered = useInView(ref, { amount: 0.35, once: true });
  const [index, setIndex] = useState(0);
  const [inside, setInside] = useState(false);
  const [held, setHeld] = useState(0);
  const hands = useHands();

  const skill = ALL[index];
  const used = useMemo(() => whereUsed(skill), [skill]);
  const Icon = skillIcons[skill.name]?.icon;

  useEffect(() => {
    if (!held) return;
    const timer = setTimeout(() => setHeld(0), HOLD_MS);
    return () => clearTimeout(timer);
  }, [held]);
  useEffect(() => {
    if (reduce || inside || held || !inView) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % ALL.length), STEP_MS);
    return () => clearTimeout(timer);
  }, [index, inside, held, inView, reduce]);

  const pick = (i: number) => {
    setIndex(i);
    setHeld(Date.now());
  };

  const spot = (group: number, slot: number) => {
    if (compact) return [((slot % 4) - 1.5) * 90, -262 + (slot < 4 ? 37 : -37)];
    const g = GROUPS[group];
    return [g.x + (g.cols[slot % g.cols.length] - 1.5) * 117, g.y - 12 + (slot < g.cols.length ? 42 : -42)];
  };
  // The aircraft leans towards the switch that is lit
  const bank = (spot(skill.group, skill.slot)[0] / (compact ? 135 : 650)) * 2.4;
  const shownGroups = compact ? [skill.group] : [0, 1, 2, 3];

  return (
    <div
      ref={ref}
      className={cn('cockpit', powered && 'cockpit-on', !inView && 'cockpit-asleep')}
      style={{ '--bank': `${bank.toFixed(2)}deg` } as CSSProperties}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setInside(true)}
      onPointerLeave={() => setInside(false)}
    >
      {near && (
        <>
          <div className="cockpit-view" aria-hidden="true">
            <div className="cockpit-lean">
              <img src={compact ? '/runway-tall.webp' : '/cockpit/view.webp'} alt="" draggable={false} decoding="async" />
            </div>
          </div>
          <img className="cockpit-deck" src={`/cockpit/deck-${compact ? 'p' : 'l'}.webp`} alt="" draggable={false} decoding="async" />
          <i className="cockpit-dusk" aria-hidden="true" />

          {!compact && (
            <>
              <div className="dial" style={place(-299.5, -41)} aria-hidden="true">
                <div className="horizon" />
                <svg viewBox="-50 -50 100 100">
                  <path d="M-32 0H-13L-7 6M32 0H13L7 6" />
                  <circle r="2.4" />
                </svg>
              </div>
              <div className="dial dial-clock" style={place(299.5, -41)} role="img" aria-label="Clock showing the time in Hubli">
                <svg viewBox="-50 -50 100 100">
                  {Array.from({ length: 12 }, (_, i) => (
                    <path key={i} d={`M0 -43V${i % 3 ? -38 : -34}`} transform={`rotate(${i * 30})`} />
                  ))}
                  <text y="22">Hubli</text>
                  <path className="hand-h" d="M0 4V-22" transform={`rotate(${hands.h})`} />
                  <path className="hand-m" d="M0 5V-34" transform={`rotate(${hands.m})`} />
                </svg>
              </div>
            </>
          )}

          <div className="cockpit-screen">
            <div key={skill.name} className="cockpit-page">
              <div className="cockpit-title">
                <span style={{ color: tint(skill.name) }}>{Icon && <Icon />}</span>
                <div>
                  <h3>{skill.name}</h3>
                  <p>{proficiency(skill.level)}</p>
                </div>
              </div>
              <p className="cockpit-label">{used.label}</p>
              {used.text ? (
                <p className="cockpit-text">{used.text}</p>
              ) : (
                <ul>
                  {used.rows.slice(0, compact ? 2 : 4).map((r) => (
                    <li key={r.title}>
                      <button type="button" onClick={r.open}>
                        <span>{r.title}</span>
                        <ArrowUpRight aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {used.rows.length === 1 && <p className="cockpit-detail">{used.rows[0].detail}</p>}
              {used.rows.length > (compact ? 2 : 4) && <p className="cockpit-more">and {used.rows.length - (compact ? 2 : 4)} more</p>}
            </div>
            <i className="cockpit-glass" aria-hidden="true" />
          </div>

          {compact && (
            <div className="cockpit-tabs" role="group" aria-label="Skill areas">
              {GROUPS.map((g, i) => (
                <button key={g.id} type="button" aria-pressed={i === skill.group} onClick={() => pick(ALL.findIndex((s) => s.group === i))}>
                  {g.label}
                </button>
              ))}
            </div>
          )}

          {shownGroups.map((gi) => {
            const g = GROUPS[gi];
            const wells = compact ? 8 : g.cols.length * 2;
            return (
              <div key={g.id} role="group" aria-label={g.label}>
                {!compact && <p className="plate-name" style={place(g.x, g.y + 86)}>{g.label}</p>}
                {Array.from({ length: wells }, (_, slot) => {
                  const i = ALL.findIndex((s) => s.group === gi && s.slot === slot);
                  const s = ALL[i];
                  const [x, y] = spot(gi, slot);
                  const cap = <img src={`/cockpit/cap-${compact ? 'p' : 'l'}.webp`} alt="" draggable={false} />;
                  if (!s) return <span key={slot} className="switch" style={place(x, y)} aria-hidden="true">{cap}</span>;
                  const SwitchIcon = skillIcons[s.name]?.icon;
                  return (
                    <button
                      key={slot}
                      type="button"
                      className="switch"
                      style={{ ...place(x, y), '--tint': tint(s.name), '--i': compact ? slot : i } as CSSProperties}
                      aria-pressed={i === index}
                      aria-label={`${s.name}, ${proficiency(s.level)}`}
                      onClick={() => pick(i)}
                      onPointerMove={(e) => i !== index && movedByHand(e) && setIndex(i)}
                    >
                      {cap}
                      <span className="switch-face">
                        {SwitchIcon && <SwitchIcon />}
                        <b>{s.name}</b>
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
