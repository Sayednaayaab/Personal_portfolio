/* eslint-disable react-refresh/only-export-components -- one table of scenes, loaded together */
import type { CSSProperties, ReactNode } from 'react';
import { ArrowRight, BatteryFull, Bell, Check, CloudOff, FileText, Inbox, Lock, Mail, MapPin, Plane, Search, Send, Sheet, ShoppingCart, Sparkles, Users, Wifi } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * The eight little films in "What I can do for you". Everything in them is made-up sample data.
 * Each is drawn completely at every step; `step` only decides what is visible yet, so nothing jumps around.
 */
interface SceneProps {
  step: number;
}
interface SceneSet {
  /** ms spent on each step */
  times: number[];
  Main: (p: SceneProps) => ReactNode;
  /** The other half of the story; wide screens only */
  Side: (p: SceneProps) => ReactNode;
}

const vars = (v: Record<string, string | number>) => v as CSSProperties;

/** Appears once its step is reached */
function At({ on, from = 'up', className, children }: { on: boolean; from?: 'up' | 'left' | 'down' | 'pop'; className?: string; children?: ReactNode }) {
  return <div className={cn('at', `at-${from}`, on && 'at-on', className)}>{children}</div>;
}
function Win({ title, dark, lock, className, children }: { title: string; dark?: boolean; lock?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={cn('win', dark && 'win-dark', className)}>
      <div className="win-bar">
        <i />
        <i />
        <i />
        <span>
          {lock && <Lock />}
          {title}
        </span>
      </div>
      <div className="win-body">{children}</div>
    </div>
  );
}
function Phone({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('mobile', className)}>
      <div className="mobile-glass">
        <div className="mobile-top">
          <span>9:41</span>
          <Wifi />
          <BatteryFull />
        </div>
        {children}
      </div>
    </div>
  );
}
/** x and y are percentages of the window it is in */
function Cursor({ x, y, press }: { x: number; y: number; press?: boolean }) {
  return (
    <span className={cn('pointer', press && 'pointer-press')} style={vars({ '--px': `${x}cqw`, '--py': `${y}cqh` })}>
      <svg viewBox="0 0 24 24">
        <path d="M5 2l14 11.2-6.3.7 3.6 7-2.9 1.4-3.5-7.1L5 19.6z" />
      </svg>
    </span>
  );
}
/** Words arrive one after another, like an answer being written */
function Words({ on, children, gap = 55 }: { on: boolean; children: string; gap?: number }) {
  return (
    <span className={cn('words', on && 'words-on')}>
      {children.split(' ').map((w, i) => (
        <span key={i} style={{ transitionDelay: on ? `${i * gap}ms` : '0ms' }}>
          {w}{' '}
        </span>
      ))}
    </span>
  );
}
function Tick({ on }: { on: boolean }) {
  return <span className={cn('tick', on && 'tick-on')}>{on && <Check />}</span>;
}

/* ---- 1. Web apps: a page goes from sketch to finished, then to a phone ---- */
function TourPage({ step, small }: { step: number; small?: boolean }) {
  return (
    <div className={cn('tour', small && 'tour-small')}>
      <div className={cn('tour-nav sketch', step >= 1 && 'done')}>
        <b>
          <Plane /> Island Air
        </b>
        {!small && <span>Routes</span>}
        {!small && <span>Prices</span>}
        <em>Sign in</em>
      </div>
      <div className={cn('tour-hero sketch', step >= 2 && 'done')} style={vars({ '--pic': 'url(/routes/islands-l.webp)' })}>
        <strong>See the islands from the air</strong>
        <em>{step >= 6 && !small ? 'Seat booked' : 'Book a seat'}</em>
      </div>
      <div className="tour-cards">
        {[
          ['Sunset loop', '45 min'],
          ['Three islands', '2 hours'],
          ['Night lights', '1 hour'],
        ].map(([name, time], i) => (
          <div key={name} className={cn('sketch', step >= 3 && 'done')} style={{ transitionDelay: `${i * 110}ms` }}>
            <b>{name}</b>
            <span>{time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
const code: SceneSet = {
  times: [900, 700, 900, 1200, 1300, 700, 1900],
  Main: ({ step }) => (
    <Win title="Your new website">
      <TourPage step={step} />
      <Cursor x={step >= 5 ? 21 : 78} y={step >= 5 ? 73 : 90} press={step === 6} />
    </Win>
  ),
  Side: ({ step }) => (
    <At on={step >= 4} from="up" className="h-full">
      <Phone>
        <TourPage step={step >= 4 ? 5 : 0} small />
      </Phone>
    </At>
  ),
};

/* ---- 2. Online shops: a customer pays, the owner sees it ---- */
const shopping: SceneSet = {
  times: [900, 800, 1100, 800, 900, 1500, 1800],
  Main: ({ step }) => (
    <Win title="Your shop" lock>
      <div className="shop">
        <div className="shop-item">
          <div className="shop-photo">
            <img src="/services/shopping.webp" alt="" />
          </div>
          <div>
            <h5>Everyday tote</h5>
            <p className="price-tag">₹1,299</p>
            <p>Ships in 2 days. Free returns.</p>
            <span className={cn('press', step === 1 && 'press-down')}>
              <ShoppingCart /> Add to cart
            </span>
          </div>
        </div>
        <At on={step >= 2} className="shop-cart">
          <p>
            Everyday tote <b>₹1,299</b>
          </p>
          <p>
            Delivery <b>Free</b>
          </p>
          <span className={cn('press press-wide', step === 3 && 'press-down', step >= 5 && 'press-ok')}>{step >= 5 ? 'Paid. Order placed' : step === 4 ? 'Checking payment' : 'Pay ₹1,299 by UPI'}</span>
        </At>
      </div>
      <Cursor x={step >= 3 ? 84 : 60} y={step >= 3 ? 88 : step >= 1 ? 45 : 70} press={step === 1 || step === 3} />
    </Win>
  ),
  Side: ({ step }) => (
    <Win title="Owner's dashboard" className="win-low">
      <div className="orders">
        <h5>Today's orders</h5>
        <At on={step >= 5} from="down" className="order order-new">
          <b>Everyday tote</b>
          <span>₹1,299</span>
        </At>
        <div className={cn('orders-old', step >= 5 && 'orders-shift')}>
          <div className="order">
            <b>Canvas pouch</b>
            <span>₹499</span>
          </div>
          <div className="order">
            <b>Travel mug</b>
            <span>₹749</span>
          </div>
        </div>
        <div className="orders-foot">
          <p>
            Totes in stock <b>{step >= 5 ? 11 : 12}</b>
          </p>
          <At on={step >= 6} from="left">
            <p className="ok">
              <Mail /> Receipt emailed
            </p>
          </At>
        </div>
      </div>
    </Win>
  ),
};

/* ---- 3. Android apps: keeps working without signal ---- */
const STOPS = ['Hubli depot', 'Station Road', 'Airport cargo'];
const android: SceneSet = {
  times: [1000, 1100, 1000, 1500, 1200, 2200],
  Main: ({ step }) => (
    <Phone className="mobile-main">
      <div className={cn('launcher', step >= 1 && 'launcher-gone')}>
        {['#3ddc84', '#ffb84d', '#5aa2ee', '#f2650f', '#8fd3c4', '#e9edea', '#ff8a5c', '#2f7d62'].map((c, i) => (
          <span key={c} style={{ background: c }} className={cn(i === 3 && 'launcher-app', i === 3 && step === 0 && 'launcher-tap')}>
            {i === 3 && <MapPin />}
          </span>
        ))}
      </div>
      <div className={cn('app', step >= 1 && 'app-open')}>
        <h5>Deliveries</h5>
        <p className={cn('app-net', step === 3 && 'app-off', step >= 4 && 'app-ok')}>
          {step === 3 ? <CloudOff /> : <Wifi />}
          {step === 3 ? 'Offline, saved here' : step >= 4 ? 'Back online, synced' : 'Online'}
        </p>
        {STOPS.map((s, i) => (
          <div key={s} className={cn('app-row', (i === 0 && step >= 2) || (i === 1 && step >= 3) ? 'app-done' : '')}>
            <Tick on={(i === 0 && step >= 2) || (i === 1 && step >= 3)} />
            <span>{s}</span>
          </div>
        ))}
      </div>
      <At on={step >= 5} from="down" className="app-note">
        <Bell />
        <span>
          <b>New delivery</b>
          Market Street, 2 km away
        </span>
      </At>
    </Phone>
  ),
  Side: ({ step }) => (
    <Win title="Deliveries.kt" dark className="win-low">
      <pre className="source">
        {[
          ['@Composable', -1],
          ['fun Deliveries(vm: Trips) {', 1],
          ['  val stops by vm.stops', 1],
          ['    .collectAsState()', 1],
          ['  LazyColumn {', 2],
          ['    items(stops) {', 2],
          ['      StopRow(it, vm::done)', 2],
          ['    }', -1],
          ['  }', -1],
          ['}', -1],
          ['// no signal? Room keeps it', 3],
          ['room.stops().upsert(stop)', 3],
          ['sync.enqueue(stop)', 4],
          ['push.onMessage(::notify)', 5],
        ].map(([text, at], i) => (
          <span key={i} className={cn(at === step && 'source-now')}>
            {text}
          </span>
        ))}
      </pre>
    </Win>
  ),
};

/* ---- 4. Consulting: a slow site gets fixed ---- */
const FIXES = ['Shrink the oversized images', 'Drop scripts nobody uses', 'Cache what rarely changes', 'Close the open API'];
const SCORES = [38, 38, 57, 71, 84, 96, 96];
const LOADS = ['6.2', '6.2', '4.1', '2.9', '1.8', '1.4', '1.4'];
const consulting: SceneSet = {
  times: [1200, 900, 1000, 1000, 1000, 1000, 1800],
  Main: ({ step }) => (
    <Win title="Site check-up">
      <div className="audit">
        <div className="audit-top">
          <div className="gauge" data-good={step >= 4 || undefined}>
            <svg viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="43" />
              <circle cx="50" cy="50" r="43" pathLength={100} strokeDasharray="100 100" style={{ strokeDashoffset: 100 - SCORES[step] }} />
            </svg>
            <b>{SCORES[step]}</b>
          </div>
          <div>
            <h5>Page opens in</h5>
            <p className="audit-time">{LOADS[step]} s</p>
          </div>
        </div>
        <ul>
          {FIXES.map((f, i) => (
            <li key={f} className={cn(step >= i + 2 && 'fixed-row')}>
              <Tick on={step >= i + 2} />
              {f}
            </li>
          ))}
        </ul>
      </div>
    </Win>
  ),
  Side: ({ step }) => (
    <Win title="What loads, and when" className="win-low">
      <div className="falls">
        {[
          ['Page', 0, 16, 0, 12, 9],
          ['Styles', 12, 22, 8, 10, 9],
          ['Images', 24, 76, 14, 20, 2],
          ['Scripts', 30, 58, 14, 16, 3],
          ['Fonts', 40, 34, 16, 9, 4],
          ['API', 60, 40, 22, 12, 5],
        ].map(([name, x, w, x2, w2, at]) => {
          const fixed = step >= Number(at);
          return (
            <div key={name}>
              <span>{name}</span>
              <i>
                <b className={cn(fixed && 'falls-good')} style={{ transform: `translateX(${fixed ? x2 : x}%) scaleX(${Number(fixed ? w2 : w) / 100})` }} />
              </i>
            </div>
          );
        })}
      </div>
    </Win>
  ),
};

/* ---- 5. Flask APIs: ask, answer ---- */
const backend: SceneSet = {
  times: [1100, 700, 1500, 1500, 2400],
  Main: ({ step }) => (
    <Win title="Try the API">
      <div className="api">
        <p className="api-line">
          <b>POST</b> /predict-delay
          <span className={cn('press', step === 1 && 'press-down')}>
            <Send /> Send
          </span>
        </p>
        <pre>{'{\n  "flight": "HX 204",\n  "rain": true\n}'}</pre>
        <At on={step >= 2} className="api-answer">
          <p>
            {step >= 3 ? <em>200 OK</em> : 'Working'}
            {step >= 3 && <span>38 ms</span>}
          </p>
          <pre>
            <At on={step >= 3}>{'{\n  "delay_minutes": 25,\n  "confidence": 0.82,\n  "tell_passengers": true\n}'}</At>
          </pre>
        </At>
      </div>
      <Cursor x={step >= 1 ? 86 : 60} y={step >= 1 ? 12 : 50} press={step === 1} />
    </Win>
  ),
  Side: ({ step }) => (
    <Win title="Server" dark className="win-low">
      <div className="log">
        {['Listening', 'Request received', 'Token checked', 'Model answered: 25 min', 'Saved to PostgreSQL', 'Reply sent'].map((l, i) => {
          const on = i === 0 || (i < 3 ? step >= 2 : step >= 3);
          return (
            <At key={l} on={on} from="left">
              <p style={{ transitionDelay: `${(i % 3) * 200}ms` }}>
                <Tick on />
                {l}
              </p>
            </At>
          );
        })}
      </div>
    </Win>
  ),
};

/* ---- 6. AI: answers from the company's own documents ---- */
const DOCS = ['Baggage rules', 'Travel policy', 'Refund steps', 'Crew handbook'];
const ai: SceneSet = {
  times: [600, 1300, 1700, 2600, 2200],
  Main: ({ step }) => (
    <Win title="Ask anything">
      <div className="chat">
        <At on={step >= 1} from="pop" className="bubble bubble-me">
          Can I change my flight after check-in?
        </At>
        <At on={step >= 2} from="pop" className="bubble">
          {step < 3 ? (
            <span className="thinking">
              <Search /> Reading your documents
            </span>
          ) : (
            <Words on={step >= 3}>Yes, up to 60 minutes before departure. Your seat is released, so please check in again for the new flight.</Words>
          )}
        </At>
        <At on={step >= 4} from="left" className="cite">
          <FileText /> Travel policy, page 4
        </At>
        <div className="chat-box">
          <span>Type a question</span>
          <Send />
        </div>
      </div>
    </Win>
  ),
  Side: ({ step }) => (
    <Win title="Your documents" className="win-low">
      <div className="docs">
        {DOCS.map((d, i) => (
          <div key={d} className={cn('doc', step === 2 && 'doc-scan', step >= 3 && (i === 1 ? 'doc-hit' : 'doc-miss'))} style={vars({ '--i': i })}>
            <FileText />
            <span>
              <b>{d}</b>
              {step >= 3 && i === 1 ? 'Answer found here' : 'PDF'}
            </span>
          </div>
        ))}
      </div>
    </Win>
  ),
};

/* ---- 7. n8n: one enquiry, four jobs, no hands ---- */
const JOBS = [
  { at: 1, x: 17, y: 50, icon: Inbox, name: 'New enquiry' },
  { at: 2, x: 47, y: 50, icon: Sparkles, name: 'AI sorts it' },
  { at: 3, x: 80, y: 18, icon: Sheet, name: 'Add to sheet' },
  { at: 3, x: 80, y: 50, icon: Mail, name: 'Send reply' },
  { at: 4, x: 80, y: 82, icon: Users, name: 'Alert the team' },
];
const automation: SceneSet = {
  times: [900, 1100, 1300, 1200, 1200, 2400],
  Main: ({ step }) => (
    <Win title="Enquiry workflow">
      <div className="flow">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {[
            ['M17 50H47', 2],
            ['M47 50C64 50 62 18 80 18', 3],
            ['M47 50H80', 3],
            ['M47 50C64 50 62 82 80 82', 4],
          ].map(([d, at]) => (
            <g key={d as string}>
              <path d={d as string} />
              <path d={d as string} className={cn('flow-live', step >= Number(at) && 'flow-on')} />
            </g>
          ))}
        </svg>
        {JOBS.map(({ at, x, y, icon: Icon, name }) => (
          <div key={name} className={cn('job', step >= at && 'job-on')} style={{ left: `${x}%`, top: `${y}%` }}>
            <span>
              <Icon />
              <Tick on={step > at} />
            </span>
            {name}
          </div>
        ))}
      </div>
    </Win>
  ),
  Side: ({ step }) => (
    <div className="results">
      <At on={step >= 1} from="left" className="result">
        <Inbox />
        <span>
          <b>From your website</b>
          "Need 40 seats for a wedding"
        </span>
      </At>
      <At on={step >= 4} from="left" className="result">
        <Sheet />
        <span>
          <b>Row 128 added</b>
          Group booking, 40 seats
        </span>
      </At>
      <At on={step >= 4} from="left" className="result">
        <Mail />
        <span>
          <b>Reply sent</b>
          "Thanks! Here are the group fares"
        </span>
      </At>
      <At on={step >= 5} from="left" className="result">
        <Users />
        <span>
          <b>Sales team alerted</b>
          Big enquiry, call today
        </span>
      </At>
    </div>
  ),
};

/* ---- 8. Deployment: push, and it is live ---- */
const deploy: SceneSet = {
  times: [1200, 900, 1000, 900, 900, 2800],
  Main: ({ step }) => (
    <Win title="Terminal" dark>
      <div className="term">
        <p>
          <i>$</i> <Words on gap={160}>git push origin main</Words>
        </p>
        {['Code received', 'Site built', 'Tests passed', 'Copied to servers near your visitors'].map((l, i) => (
          <At key={l} on={step >= i + 1} from="left">
            <p>
              <Tick on={step >= i + 2} />
              {l}
            </p>
          </At>
        ))}
        <At on={step >= 5} from="pop" className="term-live">
          <Check /> Your site is live
        </At>
      </div>
    </Win>
  ),
  Side: ({ step }) => (
    <Win title={step >= 5 ? 'Your website' : 'Waiting'} lock={step >= 5} className="win-low">
      <div className={cn('golive', step >= 5 && 'golive-on')}>
        <TourPage step={5} small />
        <span className="golive-wait">
          Nothing here yet <ArrowRight />
        </span>
      </div>
    </Win>
  ),
};

/** Keyed by the service icon */
export const SCENES: Record<string, SceneSet> = { code, shopping, android, consulting, backend, ai, automation, deploy };
