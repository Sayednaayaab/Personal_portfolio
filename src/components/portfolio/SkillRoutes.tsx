import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { projects, skills } from '@/data/developer';
import { OPEN_PROJECT_EVENT } from '@/lib/events';
import { movedByHand } from '@/lib/pointer';
import { scrollToId } from '@/lib/smoothScroll';
import { cn } from '@/lib/utils';
import { TALL, WIDE, chart, plan } from './route-map';
import { skillIcons } from './skillIcons';
import { boardName } from './project-names';
import { useMedia } from './use-media';
import './skill-routes.css';

/** How long a skill's flights stay on the map before the next skill departs */
const STAY_MS = 6000;
/** How long the map waits after a press before it carries on by itself */
const HOLD_MS = 14000;

const proficiency = (level: number) => (level >= 90 ? 'Advanced' : level >= 80 ? 'Proficient' : 'Working knowledge');
/** These brands are pink or too dark for the night sea */
const TINT: Record<string, string> = { Odoo: '#C9B6F2', n8n: '#FF9A62', TypeScript: '#5AA2EE', Kotlin: '#A98BFF' };
const tint = (name: string) => TINT[name] ?? skillIcons[name]?.color ?? '#eef5f1';

const plain = (t: string) => t.toLowerCase().replace(/\.js$|\s\d+$|\s/g, '');
const uses = (stack: string[], skill: string) => stack.some((t) => plain(t) === plain(skill) || (skill === 'Firebase' && t.startsWith('Firebase')));

const AI = ['LLMs', 'RAG', 'n8n'];
/** What each skill is for, so nobody has to know the names to tell them apart. Busiest first within a group. */
const GROUPS = [
  { title: 'Frontend', list: skills.frontend },
  { title: 'Backend', list: skills.backend },
  { title: 'Mobile apps', list: skills.mobile },
  { title: 'AI and automation', list: skills.tools.filter((s) => AI.includes(s.name)) },
  { title: 'Tools and hosting', list: skills.tools.filter((s) => !AI.includes(s.name)) },
].map(({ title, list }) => ({
  title,
  list: list
    .map((s) => ({ ...s, to: projects.filter((p) => uses(p.techStack, s.name)).map((p) => p.id) }))
    .sort((a, b) => b.to.length - a.to.length),
}));
/** Skills that fly somewhere, in the order they are listed; the others have no project on the map */
const FLYING = GROUPS.flatMap((g) => g.list).filter((s) => s.to.length);

const spot = (x: number, y: number) => ({ '--x': x.toFixed(1), '--y': y.toFixed(1) }) as CSSProperties;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function SkillIcon({ name }: { name: string }) {
  const Icon = skillIcons[name]?.icon;
  return Icon ? <Icon style={{ color: tint(name) }} /> : null;
}

/**
 * Skills as an airline route map. Every project is an airport on one of three islands; pick a skill and a jet
 * leaves the hub for each project it was used in. The landscape is a photo from the 3D studio in scripts/bags.
 */
export function SkillRoutes() {
  const reduce = useReducedMotion();
  const compact = useMedia('(max-width: 1199px)');
  const map = compact ? TALL : WIDE;
  const ref = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const started = useInView(ref, { amount: 0.35, once: true });
  const near = useInView(ref, { margin: '1200px 0px', once: true });
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [held, setHeld] = useState(0);
  const skill = FLYING[active];
  const flights = useMemo(() => skill.to.map((id, i) => plan(map.hub, map.airports[id], id, i)), [skill, map]);

  useEffect(() => {
    if (!held) return;
    const timer = setTimeout(() => setHeld(0), HOLD_MS);
    return () => clearTimeout(timer);
  }, [held]);
  useEffect(() => {
    if (reduce || hovered || held || !inView) return;
    const timer = setTimeout(() => setActive((i) => (i + 1) % FLYING.length), STAY_MS);
    return () => clearTimeout(timer);
  }, [active, hovered, held, inView, reduce]);

  // Flies every jet from one clock, straight on the elements, so React stays out of the way
  useEffect(() => {
    if (!sky.current || !started) return;
    const root = sky.current;
    const crews = flights.map((f) => {
      const jet = root.querySelector<HTMLElement>(`[data-jet="${f.id}"]`)!;
      return {
        f,
        jet,
        sheet: jet.firstElementChild as HTMLElement,
        shade: root.querySelector<HTMLElement>(`[data-shade="${f.id}"]`)!,
        line: root.querySelector<SVGPathElement>(`[data-line="${f.id}"]`)!,
        port: root.querySelector<HTMLElement>(`[data-port="${f.id}"]`)!,
        landed: false,
      };
    });
    root.querySelectorAll('[data-landed]').forEach((port) => port.removeAttribute('data-landed'));
    let began = 0;
    let raf = 0;
    const step = (now: number) => {
      began ||= now;
      let flying = false;
      for (const c of crews) {
        if (c.landed) continue;
        const t = reduce ? 1 : Math.max(0, Math.min(1, (now - began - c.f.delay) / c.f.time));
        const e = ease(t);
        const p = c.f.at(e);
        c.jet.style.transform = `translate(calc(${p.x.toFixed(1)} * var(--u)), calc(${p.y.toFixed(1)} * var(--u))) scale(${(p.scale * (0.55 + 0.45 * Math.min(1, Math.sin(Math.PI * e) * 2.2))).toFixed(3)})`;
        c.jet.style.opacity = t > 0 ? '1' : '0';
        c.sheet.style.transform = `translate(${(-(p.frame % 8) * 100) / 8}%, ${(-Math.floor(p.frame / 8) * 100) / 8}%)`;
        c.shade.style.transform = `translate(calc(${p.groundX.toFixed(1)} * var(--u)), calc(${p.groundY.toFixed(1)} * var(--u)))`;
        c.shade.style.opacity = t > 0 && t < 1 ? '1' : '0';
        c.line.style.strokeDashoffset = String(1 - e);
        if (t === 1) {
          c.landed = true;
          c.port.setAttribute('data-landed', '');
        } else flying = true;
      }
      if (flying) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [flights, started, reduce]);

  const pick = (i: number) => {
    setActive(i);
    setHeld(Date.now());
  };
  const openProject = (id: string) => {
    scrollToId('projects');
    window.dispatchEvent(new CustomEvent(OPEN_PROJECT_EVENT, { detail: id }));
  };
  const home = chart(map.hub[0], map.hub[1], 6);

  return (
    <div ref={ref} className="routes" onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)} onPointerLeave={() => setHovered(false)}>
      <div className="routes-map">
        {near && (
          <div ref={sky} className="routes-sky">
            <img src={map.image} alt="" draggable={false} decoding="async" className="routes-land" />
            {map.islands.map((g) => {
              const at = chart(...g.at);
              return (
                <p key={g.name} className="routes-island" style={spot(at.x, at.y)}>
                  {g.name}
                </p>
              );
            })}
            <svg key={skill.name + map.image} className="routes-lines" viewBox={compact ? '-195 -240 390 480' : '-900 -340 1800 680'} aria-hidden="true">
              {flights.map((f) => (
                <path key={f.id} data-line={f.id} d={f.path} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} />
              ))}
            </svg>
            <i className="routes-home" style={spot(home.x, home.y)} aria-hidden="true" />
            {projects.map((p) => {
              const [x, z] = map.airports[p.id];
              const at = chart(x, z, 6);
              const on = skill.to.includes(p.id);
              return (
                <button key={p.id} type="button" data-port={p.id} className={cn('port', on && 'port-on')} style={spot(at.x, at.y)} onClick={() => openProject(p.id)} aria-label={`Open project ${p.title}`}>
                  <i aria-hidden="true" />
                  <span>{boardName(p)}</span>
                </button>
              );
            })}
            {flights.map((f) => (
              <span key={f.id + skill.name} data-shade={f.id} className="routes-shade" aria-hidden="true" />
            ))}
            {flights.map((f) => (
              <span key={f.id + skill.name} data-jet={f.id} className="routes-jet" aria-hidden="true">
                <img src="/routes/jet.webp" alt="" draggable={false} />
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="container-custom routes-desk">
        <div className="routes-panel">
          <div key={skill.name} className="routes-now">
            <SkillIcon name={skill.name} />
            <div>
              <h3>{skill.name}</h3>
              <p>
                {proficiency(skill.level)}, used in {skill.to.length} {skill.to.length === 1 ? 'project' : 'projects'}
              </p>
            </div>
          </div>
          {GROUPS.map((g) => (
            <div key={g.title} className="routes-group" role="group" aria-label={g.title}>
              <h4 data-on={g.list.includes(skill) || undefined}>{g.title}</h4>
              <div className="routes-list">
                {g.list.map((s) => {
                  const i = FLYING.indexOf(s);
                  return i < 0 ? (
                    <span key={s.name} className="routes-parked" title={proficiency(s.level)}>
                      <SkillIcon name={s.name} />
                      {s.name}
                    </span>
                  ) : (
                    <button key={s.name} type="button" aria-pressed={i === active} onClick={() => pick(i)} onPointerMove={(e) => i !== active && !compact && movedByHand(e) && setActive(i)}>
                      <SkillIcon name={s.name} />
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
