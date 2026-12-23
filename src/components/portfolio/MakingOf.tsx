import type { CSSProperties, ReactNode } from 'react';
import { Check, Lock, MousePointer2 } from 'lucide-react';
import { JetIcon } from '@/components/ui/JetIcon';
import { cn } from '@/lib/utils';
import './making-of.css';

export type MakingStage = 'idle' | 'commit' | 'build' | 'design' | 'deploy' | 'live';
const ORDER: MakingStage[] = ['idle', 'commit', 'build', 'design', 'deploy', 'live'];

interface Part {
  code: string;
  wire: string;
  /** Place on the finished page in percent: left, top, width, height */
  box: [number, number, number, number];
  look: ReactNode;
}

const card = (title: string, value: string) => (
  <span className="mk-card">
    <span>{title}</span>
    <b>{value}</b>
  </span>
);

/** Every part is one line of code that grows into one piece of the page */
const PARTS: Part[] = [
  {
    code: '<Nav />',
    wire: 'Nav',
    box: [4, 11, 92, 8],
    look: (
      <span className="mk-nav">
        <JetIcon className="mk-logo" />
        <i />
        <i />
        <i />
      </span>
    ),
  },
  { code: '<h1>You are already rebooked</h1>', wire: 'Heading', box: [4, 25, 50, 23], look: <span className="mk-h1">Flight cancelled? You are already rebooked.</span> },
  { code: '<p>Seat, hotel and taxi</p>', wire: 'Text', box: [4, 50, 50, 8], look: <span className="mk-p">Seat, hotel and taxi, all sorted.</span> },
  { code: '<Button onClick={confirm} />', wire: 'Button', box: [4, 61, 27, 12], look: <span className="mk-button">See my flight</span> },
  {
    code: '<RouteMap from="DEL" to="BLR" />',
    wire: 'Map',
    box: [58, 25, 38, 48],
    look: (
      <span className="mk-map">
        <svg viewBox="0 0 100 80" aria-hidden="true">
          <path d="M16 62Q34 14 84 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 3" />
          <circle cx="16" cy="62" r="3.4" fill="currentColor" />
          <circle cx="84" cy="22" r="3.4" fill="currentColor" />
        </svg>
        <JetIcon className="mk-map-jet" />
      </span>
    ),
  },
  { code: '<Card title="Seat" />', wire: 'Card', box: [4, 78, 29, 17], look: card('Seat', '14C') },
  { code: '<Card title="Hotel" />', wire: 'Card', box: [35.5, 78, 29, 17], look: card('Hotel', 'Booked') },
  { code: '<Card title="Taxi" />', wire: 'Card', box: [67, 78, 29, 17], look: card('Taxi', '18:40') },
];

/** Where the plane's route passes each check, in percent of the stage. They lie on the dashed route below. */
const CHECKS = [
  { label: 'Built', x: 39.8, y: 71, at: 2.1 },
  { label: 'Tested', x: 57.4, y: 63.5, at: 2.8 },
  { label: 'Reviewed', x: 73, y: 49.6, at: 3.45 },
];

/** Visitors: where each cursor ends up, and the side it comes from */
const VISITORS = [
  { x: 27, y: 66, from: [-40, 30] },
  { x: 47, y: 30, from: [-10, -60] },
  { x: 60, y: 84, from: [10, 50] },
  { x: 15, y: 38, from: [-40, -10] },
  { x: 90, y: 26, from: [40, -30] },
];

/**
 * One page through its whole life. Lines of code move apart into a wireframe, get painted, the page folds
 * into a paper plane, flies through its checks, and opens again as a live site with people on it.
 * `stage` picks the scene; all movement is CSS (making-of.css).
 */
export function MakingOf({ stage }: { stage: MakingStage }) {
  const step = ORDER.indexOf(stage);
  const address = step <= 1 ? 'page.tsx' : step <= 4 ? 'localhost:5173' : 'https://your-product.com';

  return (
    <div className="mk-stage" data-stage={stage} aria-hidden="true">
      <span className={cn('mk-ground mk-ground-build', step >= 2 && 'on')} />
      <span className={cn('mk-ground mk-ground-design', step >= 3 && 'on')} />
      <span className={cn('mk-ground mk-ground-deploy', step >= 4 && 'on')} />
      <span className={cn('mk-ground mk-ground-live', step >= 5 && 'on')} />

      <div className="mk-clouds">
        <i className="mk-cloud" />
        <i className="mk-cloud" />
        <i className="mk-cloud" />
      </div>

      <div className="mk-route">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M16 72Q58 78 84 34" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="7 8" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="mk-place" style={{ left: '16%', top: '72%' }}>localhost</span>
        <span className="mk-place" style={{ left: '84%', top: '34%' }}>https://</span>
        {CHECKS.map((c) => (
          <span key={c.label} className="mk-check" style={{ left: `${c.x}%`, top: `${c.y}%`, '--at': `${c.at}s` } as CSSProperties}>
            <i>
              <Check strokeWidth={4} />
            </i>
            {c.label}
          </span>
        ))}
      </div>

      <div className="mk-rings">
        <i />
        <i />
        <i />
      </div>

      <div className="mk-flight">
        <div className="mk-page">
          <div className="mk-bar">
            <i />
            <i />
            <i />
            <span>
              {step === 5 && <Lock strokeWidth={3} />}
              {address}
            </span>
          </div>
          {PARTS.map((p, i) => {
            const [left, top, width, height] = step <= 1 ? [10, 14 + i * 8.9, 84, 7.4] : p.box;
            return (
              <div
                key={p.code}
                className="mk-part"
                style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%`, '--i': i } as CSSProperties}
              >
                <code data-line={i + 1}>{p.code}</code>
                <span className="mk-wire">{p.wire}</span>
                <span className="mk-look">{p.look}</span>
              </div>
            );
          })}
          <div className="mk-commit">
            <code>git commit -m "first version"</code>
            <Check strokeWidth={4} />
          </div>
          <span className="mk-paper" />
        </div>
      </div>

      <div className="mk-phone">
        <JetIcon className="mk-logo" />
        <span className="mk-h1">You are already rebooked.</span>
        <span className="mk-button">See my flight</span>
        {card('Seat', '14C')}
        {card('Hotel', 'Booked')}
      </div>

      {VISITORS.map((v, i) => (
        <MousePointer2
          key={i}
          className="mk-visitor"
          style={{ left: `${v.x}%`, top: `${v.y}%`, '--fx': `${v.from[0]}cqw`, '--fy': `${v.from[1]}cqh`, '--i': i } as CSSProperties}
        />
      ))}
    </div>
  );
}
