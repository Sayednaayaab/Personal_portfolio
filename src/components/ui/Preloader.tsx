import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { lazy, Suspense, useId, useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { Terminal } from 'lucide-react';
import { developerInfo } from '@/data/developer';
import { MoonwalkEmployee } from './MoonwalkEmployee';
import { loadAvatarBuffer } from './avatarAsset';

// The 3D character (three.js) is a separate chunk. If it can't load, the 2D character takes over.
type Walker3DProps = import('react').ComponentProps<typeof import('./MoonwalkEmployee3D').default>;
function WalkerLoadFailed({ onFail }: Walker3DProps) {
  useEffect(() => onFail?.(), [onFail]);
  return null;
}
type AvatarProps = import('react').ComponentProps<typeof import('./MoonwalkAvatar3D').default>;
function AvatarLoadFailed({ onFail }: AvatarProps) {
  useEffect(() => onFail?.(), [onFail]);
  return null;
}
// Preferred: the realistic rigged character with the motion-capture moonwalk (GLB)
const MoonwalkAvatar3D = lazy(() =>
  import('./MoonwalkAvatar3D').catch(() => ({ default: AvatarLoadFailed as typeof import('./MoonwalkAvatar3D').default }))
);
const MoonwalkEmployee3D = lazy(() =>
  import('./MoonwalkEmployee3D').catch(() => ({ default: WalkerLoadFailed as typeof import('./MoonwalkEmployee3D').default }))
);

// Start fetching the 3D chunk as soon as the splash module loads
if (typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  void import('./MoonwalkAvatar3D').catch(() => undefined);
  void import('./MoonwalkEmployee3D').catch(() => undefined);
  // Start downloading the character model now; the avatar reuses this same download
  void loadAvatarBuffer().catch(() => undefined);
}

interface TrackRect {
  left: number;
  width: number;
  barTop: number;
}

interface PreloaderProps {
  /** Called when the reveal begins, so the site can mount and animate in underneath */
  onRevealStart: () => void;
  /** Called when the reveal has finished and the preloader can unmount */
  onComplete: () => void;
}

/**
 * loading → charge (UI clears, logo glows) → seam (light cracks down the middle)
 * → open (the two halves slide apart like blast doors) → unmount
 */
type Phase = 'loading' | 'charge' | 'seam' | 'open';

// Whole sequence is ~4.3 seconds: 3.2s loading + 0.22s charge + 0.18s seam + 0.65s doors
const LOADING_MS = 3200;
const CHARGE_MS = 220;
const SEAM_MS = 180;
const DOORS_MS = 650;
// The bar holds at 0 until the character is on screen, but never waits longer than this
const MAX_WALKER_WAIT_MS = 2600;
// Length of the 2D character's fade-in (matches .walker-in in index.css)
const WALKER_FADE_MS = 520;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const EASE_DOORS = 'cubic-bezier(0.76, 0, 0.24, 1)';

const bootLogs = [
  'INITIALIZING SYSTEM CORE...',
  'COMPILING REACT & TYPESCRIPT ENGINE...',
  'CONNECTING PYTHON, ODOO & NODE APIS...',
  'CALIBRATING 3D SHADERS & PARALLAX...',
  'EXPERIENCE READY.',
];

interface SplashScreenProps {
  progress: number;
  logIndex: number;
  isLoading: boolean;
  /** Show the 2D character (reduced motion is handled by hiding it; this is for when 3D is unavailable) */
  showFallbackWalker: boolean;
}

/** The full splash screen. Rendered once per door, each clipped to its half. */
function SplashScreen({ progress, logIndex, isLoading, showFallbackWalker }: SplashScreenProps) {
  const fadeOut = { opacity: isLoading ? 1 : 0, y: isLoading ? 0 : 10 };
  const uid = `wm${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <div className="absolute inset-0 bg-[#07090e] text-foreground flex flex-col items-center justify-center p-6 select-none overflow-hidden">
      {/* Ambient background mesh glow */}
      <div
        className="absolute w-[800px] h-[800px] rounded-full opacity-25 pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.9) 0%, rgba(6,182,212,0.45) 22%, rgba(6,182,212,0.12) 42%, transparent 62%)' }}
      />
      <div
        className="absolute -bottom-52 -right-52 w-[700px] h-[700px] rounded-full opacity-20 pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.9) 0%, rgba(139,92,246,0.3) 25%, rgba(139,92,246,0.08) 45%, transparent 65%)' }}
      />

      {/* Cyber Grid Pattern Overlay */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* Centerpiece Content */}
      <div className="relative z-10 flex flex-col items-center max-w-md w-full text-center space-y-8">
        {/* Water-fill wordmark: the liquid level follows the load fraction (--load) */}
        <motion.div
          animate={{ scale: isLoading ? 1 : 1.06 }}
          transition={{ duration: 0.22, ease: EASE_OUT }}
          className="relative flex w-full items-center justify-center"
        >
          {/* Ambient glow behind the letters */}
          <div
            className="splash-pulse absolute inset-x-4 top-1/2 h-28 -translate-y-1/2 rounded-full opacity-70 blur-3xl"
            style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.4), rgba(59,130,246,0.22) 50%, transparent 70%)' }}
          />
          {/* Burst when loading completes */}
          {!isLoading && <span className="splash-burst pointer-events-none absolute left-1/2 top-1/2 size-40 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/70" />}
          <svg
            viewBox="64 8 272 112"
            className="relative h-auto w-full max-w-[24rem] overflow-visible sm:max-w-[30rem]"
            style={{
              filter: isLoading ? 'drop-shadow(0 0 16px rgba(34,211,238,0.28))' : 'drop-shadow(0 0 30px rgba(34,211,238,0.85))',
              transition: 'filter 0.22s',
              WebkitBoxReflect: 'below -14px linear-gradient(transparent 55%, rgba(255,255,255,0.14))',
            }}
            role="img"
            aria-label="Sayed"
          >
            <defs>
              <clipPath id={`${uid}-text`}>
                <text x="200" y="92" textAnchor="middle" fontSize="104" fontWeight="800" letterSpacing="-3" className="splash-wordmark">
                  Sayed
                </text>
              </clipPath>
              {/* Deep blue at the bottom, bright aqua near the surface */}
              <linearGradient id={`${uid}-water`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#a5f3fc" />
                <stop offset="0.12" stopColor="#22d3ee" />
                <stop offset="0.55" stopColor="#2563eb" />
                <stop offset="1" stopColor="#4c1d95" />
              </linearGradient>
              <linearGradient id={`${uid}-outline`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="rgba(255,255,255,0.7)" />
                <stop offset="0.5" stopColor="rgba(103,232,249,0.35)" />
                <stop offset="1" stopColor="rgba(167,139,250,0.55)" />
              </linearGradient>
              <linearGradient id={`${uid}-glint`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="white" stopOpacity="0" />
                <stop offset="0.5" stopColor="white" stopOpacity="0.55" />
                <stop offset="1" stopColor="white" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Empty glass: faint body and a gradient hairline edge */}
            <text
              x="200" y="92" textAnchor="middle" fontSize="104" fontWeight="800" letterSpacing="-3"
              className="splash-wordmark" fill="rgba(255,255,255,0.04)" stroke={`url(#${uid}-outline)`} strokeWidth="1.2"
            >
              Sayed
            </text>

            {/* Liquid, clipped to the letters */}
            <g clipPath={`url(#${uid}-text)`}>
              <g data-load style={{ transform: 'translateY(calc(130px - var(--load, 0) * 150px))' }}>
                {/* The whole body sways gently, like liquid in a glass */}
                <g className="splash-slosh">
                  <g className="splash-wave-back" opacity="0.4">
                    <path d="M-200 8 Q-150 -12 -100 8 T0 8 T100 8 T200 8 T300 8 T400 8 T500 8 T600 8 V220 H-200 Z" fill={`url(#${uid}-water)`} />
                  </g>
                  <g className="splash-wave-mid" opacity="0.65">
                    <path d="M-200 8 Q-150 2 -100 8 T0 8 T100 8 T200 8 T300 8 T400 8 T500 8 T600 8 V220 H-200 Z" fill={`url(#${uid}-water)`} />
                  </g>
                  <g className="splash-wave-front">
                    <path d="M-200 8 Q-150 -4 -100 8 T0 8 T100 8 T200 8 T300 8 T400 8 T500 8 T600 8 V220 H-200 Z" fill={`url(#${uid}-water)`} />
                    {/* Bright foam line along the surface */}
                    <path d="M-200 8 Q-150 -4 -100 8 T0 8 T100 8 T200 8 T300 8 T400 8 T500 8 T600 8" fill="none" stroke="white" strokeOpacity="0.75" strokeWidth="1.6" strokeLinecap="round" />
                  </g>
                  {/* Bubbles rising to the surface */}
                  {[
                    { x: 70, r: 2.2, d: 0, t: 3.4 },
                    { x: 128, r: 1.6, d: 1.1, t: 2.8 },
                    { x: 190, r: 2.6, d: 0.5, t: 3.8 },
                    { x: 245, r: 1.8, d: 1.9, t: 3.1 },
                    { x: 300, r: 2.4, d: 0.9, t: 3.6 },
                    { x: 340, r: 1.4, d: 2.4, t: 2.9 },
                  ].map((b) => (
                    <circle key={b.x} cx={b.x} cy="125" r={b.r} fill="white" className="splash-bubble" style={{ animationDelay: `${b.d}s`, animationDuration: `${b.t}s` }} />
                  ))}
                </g>
              </g>
            </g>

            {/* A soft glint sweeps across the letters now and then */}
            <g clipPath={`url(#${uid}-text)`} style={{ pointerEvents: 'none' }}>
              <g transform="skewX(-18)">
                <rect x="-120" y="-10" width="90" height="160" fill={`url(#${uid}-glint)`} className="splash-glint" />
              </g>
            </g>
          </svg>
        </motion.div>

        {/* Identity & Subtitle */}
        <motion.div className="space-y-1.5" animate={fadeOut} transition={{ duration: 0.3 }}>
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center justify-center gap-2"
          >
            <span>{developerInfo.name}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/30 font-mono">
              PORTFOLIO
            </span>
          </motion.h2>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest">{developerInfo.heroSubtitle}</p>
        </motion.div>

        {/* Precision Progress Bar & Large Percentage */}
        <motion.div className="w-full space-y-3 pt-2" animate={fadeOut} transition={{ duration: 0.3, delay: 0.05 }}>
          <div className="flex items-baseline justify-between font-mono text-xs text-muted-foreground px-1">
            <span className="flex items-center gap-1.5 text-accent">
              <Terminal className="size-3 animate-pulse" />
              <span>SYS_BOOT</span>
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-foreground font-mono tabular-nums">
              <span className="inline-block min-w-[3ch] text-right">{progress}</span>
              <span className="text-xs text-primary font-normal ml-0.5">%</span>
            </span>
          </div>

          {/* The employee moonwalks along the bar as it fills, so the bar's wrapper leaves room above it */}
          <div className="relative pt-[172px] sm:pt-[196px]">
            {showFallbackWalker && <MoonwalkEmployee progress={progress} />}
            <div data-moonwalk-bar className="w-full h-1 bg-secondary/80 rounded-full overflow-hidden border border-border/40 relative">
              {/* Driven by the --load variable every frame (no React render, no layout), so it glides */}
              <div
                data-load
                className="h-full w-full origin-left bg-gradient-to-r from-primary via-accent to-emerald-400 rounded-full"
                style={{ transform: 'scaleX(var(--load, 0))' }}
              />
            </div>
          </div>

          <div className="h-6 flex items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.p
                key={logIndex}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.2 }}
                className="text-[11px] font-mono text-muted-foreground/80 tracking-wider flex items-center gap-1.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
                <span>{bootLogs[logIndex]}</span>
              </motion.p>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      <motion.p
        className="absolute bottom-6 left-0 right-0 text-center text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground/60"
        initial={{ opacity: 0 }}
        animate={{ opacity: isLoading ? 1 : 0 }}
        transition={{ delay: isLoading ? 0.4 : 0, duration: 0.3 }}
      >
        Click or press any key to skip
      </motion.p>
    </div>
  );
}

export function Preloader({ onRevealStart, onComplete }: PreloaderProps) {
  const [progress, setProgress] = useState(0);
  const [logIndex, setLogIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('loading');
  const reduceMotion = useReducedMotion();
  const [walker, setWalker] = useState<'avatar' | '3d' | 'fallback'>('avatar');
  const [track, setTrack] = useState<TrackRect | null>(null);
  // The loading clock starts once the character is visible, so it always walks on from 0%
  const [walkerReady, setWalkerReady] = useState(false);
  const readyRef = useRef(false);
  // Give the canvas's fade-in a moment so the figure is fully visible when it starts walking
  // The 3D figures call this when their fade-in has finished
  const handleWalkerReady = useCallback(() => {
    readyRef.current = true;
    setWalkerReady(true);
  }, []);
  const handleAvatarFail = useCallback(() => setWalker('3d'), []);
  const startWithFallback = useCallback(() => {
    readyRef.current = true;
    setWalker('fallback');
    window.setTimeout(() => setWalkerReady(true), WALKER_FADE_MS);
  }, []);
  const handleWalkerFail = startWithFallback;

  useEffect(() => {
    if (reduceMotion) {
      setWalkerReady(true);
      return;
    }
    // Slow connection: switch to the lightweight 2D character instead of letting the 3D one pop in mid-bar
    const timer = setTimeout(() => {
      if (!readyRef.current) startWithFallback();
    }, MAX_WALKER_WAIT_MS);
    return () => clearTimeout(timer);
  }, [reduceMotion, startWithFallback]);

  // The bar and 2D character read the exact fraction from a --load variable set every frame on just
  // those elements ([data-load]), so only they restyle: no React render, no page-wide style recalc
  const loadRef = useRef(0);
  const setLoad = useCallback((value: number) => {
    if (value <= loadRef.current) return;
    loadRef.current = value;
    document.querySelectorAll<HTMLElement>('[data-load]').forEach((el) => el.style.setProperty('--load', String(value)));
  }, []);

  // Measure the loading bar so the 3D character can be laid over it
  useLayoutEffect(() => {
    const bar = document.querySelector('[data-moonwalk-bar]');
    if (!bar) return;
    const measure = () => {
      const r = bar.getBoundingClientRect();
      setTrack((prev) =>
        prev && Math.abs(prev.left - r.left) < 0.5 && Math.abs(prev.width - r.width) < 0.5 && Math.abs(prev.barTop - r.top) < 0.5
          ? prev
          : { left: r.left, width: r.width, barTop: r.top }
      );
    };
    measure();
    const settle = window.setTimeout(measure, 400); // after web fonts settle
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    window.addEventListener('resize', measure);
    return () => {
      window.clearTimeout(settle);
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // While the splash covers the screen, the site's background animations pause (see StarfieldBackground)
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (phase === 'loading' || phase === 'charge') root.dataset.splash = 'on';
    else delete root.dataset.splash;
    return () => {
      delete root.dataset.splash;
    };
  }, [phase]);

  const leftDoorRef = useRef<HTMLDivElement>(null);
  const rightDoorRef = useRef<HTMLDivElement>(null);
  const seamRef = useRef<HTMLSpanElement>(null);

  // Keep the latest callbacks without restarting the progress timer
  const callbacks = useRef({ onRevealStart, onComplete });
  callbacks.current = { onRevealStart, onComplete };

  // Any click or key skips the rest of the loading bar
  useEffect(() => {
    if (phase !== 'loading') return;
    const skip = () => {
      setLoad(1);
      setProgress(100);
      setLogIndex(4);
      setPhase('charge');
    };
    window.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip);
    return () => {
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
    };
  }, [phase]);

  useEffect(() => {
    if (!walkerReady) return;
    const startTime = performance.now();
    let rafId: number;

    const tick = (currentTime: number) => {
      const progressFraction = Math.min(1, (currentTime - startTime) / LOADING_MS);
      setLoad(progressFraction);
      setProgress((current) => Math.max(current, Math.min(100, Math.floor(progressFraction * 100))));

      if (progressFraction < 1) rafId = requestAnimationFrame(tick);
      else setPhase((current) => (current === 'loading' ? 'charge' : current));
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [walkerReady]);

  // Charge: UI clears and the logo glows. Mount the site now, hidden behind the doors,
  // so its heavy first render is done before they open.
  useEffect(() => {
    if (phase !== 'charge') return;
    callbacks.current.onRevealStart();
    if (reduceMotion) {
      callbacks.current.onComplete();
      return;
    }
    const timer = setTimeout(() => setPhase('seam'), CHARGE_MS);
    return () => clearTimeout(timer);
  }, [phase, reduceMotion]);

  // Seam: a line of light cracks down the middle
  useLayoutEffect(() => {
    if (phase !== 'seam' || !seamRef.current) return;
    const crack = seamRef.current.animate(
      [
        { transform: 'translateX(-50%) scaleY(0)', opacity: 1 },
        { transform: 'translateX(-50%) scaleY(1)', opacity: 1 },
      ],
      { duration: SEAM_MS, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
    );
    let cancelled = false;
    crack.finished
      .then(() => {
        if (!cancelled) setPhase('open');
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      crack.cancel();
    };
  }, [phase]);

  // Open: the halves slide apart (transform only, on the compositor), then unmount
  useLayoutEffect(() => {
    if (phase !== 'open') return;
    const left = leftDoorRef.current;
    const right = rightDoorRef.current;
    const seam = seamRef.current;
    if (!left || !right || !seam) return;

    const doorTiming: KeyframeAnimationOptions = { duration: DOORS_MS, easing: EASE_DOORS, fill: 'forwards' };
    const edges = [...left.querySelectorAll('[data-door-edge]'), ...right.querySelectorAll('[data-door-edge]')];

    // Each door is a full-screen copy clipped to one half, so -52%/52% fully clears the viewport
    const animations = [
      left.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-52%)' }], doorTiming),
      right.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(52%)' }], doorTiming),
      seam.animate(
        [
          { transform: 'translateX(-50%) scaleY(1)', opacity: 1 },
          { transform: 'translateX(-50%) scaleY(1)', opacity: 0 },
        ],
        { duration: 380, easing: 'ease-out', fill: 'forwards' }
      ),
      ...edges.map((edge) => edge.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1 }], doorTiming)),
    ];

    let cancelled = false;
    animations[0].finished
      .then(() => {
        if (!cancelled) callbacks.current.onComplete();
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      animations.forEach((anim) => anim.cancel());
    };
  }, [phase]);

  // Update telemetry log based on current progress percentage
  useEffect(() => {
    if (progress >= 95) setLogIndex(4);
    else if (progress >= 70) setLogIndex(3);
    else if (progress >= 45) setLogIndex(2);
    else if (progress >= 20) setLogIndex(1);
    else setLogIndex(0);
  }, [progress]);

  const isLoading = phase === 'loading';
  const showFallbackWalker = walker === 'fallback';
  const splash = <SplashScreen progress={progress} logIndex={logIndex} isLoading={isLoading} showFallbackWalker={showFallbackWalker} />;

  // 3D character overlay: sits on the loading bar, stays through the 'charge' beat, fades before the doors open
  const figureHeight = track ? Math.round(Math.min(170, Math.max(120, track.width * 0.38))) : 150;
  const overlayPad = Math.round(figureHeight * 0.45);
  const overlayHeight = Math.round(figureHeight * 1.3);
  const exit = { opacity: 0, transition: { duration: reduceMotion ? 0.3 : 0.1 } };

  return (
    <>
      {/* Left door: full splash clipped to the left half */}
      <motion.div
        ref={leftDoorRef}
        className="fixed inset-0 z-[9999] will-change-transform"
        style={{ clipPath: 'inset(0 50% 0 0)' }}
        exit={exit}
        aria-hidden={!isLoading}
      >
        {splash}
        <span
          data-door-edge
          aria-hidden="true"
          className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-full bg-accent opacity-0 shadow-[0_0_24px_4px_rgba(34,211,238,0.6)]"
        />
      </motion.div>

      {/* Right door: identical copy clipped to the right half (hidden from screen readers) */}
      <motion.div
        ref={rightDoorRef}
        className="fixed inset-0 z-[9999] will-change-transform"
        style={{ clipPath: 'inset(0 0 0 50%)' }}
        exit={exit}
        aria-hidden="true"
      >
        {splash}
        <span
          data-door-edge
          aria-hidden="true"
          className="absolute inset-y-0 left-1/2 w-[2px] bg-accent opacity-0 shadow-[0_0_24px_4px_rgba(34,211,238,0.6)]"
        />
      </motion.div>

      {/* Cinematic 3D employee moonwalking along the bar (above both doors, below the seam) */}
      {(walker === 'avatar' || walker === '3d') && track && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[9999] transition-opacity duration-200"
          style={{
            left: track.left - overlayPad,
            width: track.width + overlayPad * 2,
            height: overlayHeight,
            top: track.barTop - overlayHeight + 2,
            opacity: phase === 'loading' || phase === 'charge' ? 1 : 0,
            WebkitBoxReflect: 'below 0px linear-gradient(transparent 84%, rgba(255,255,255,0.14))',
          }}
        >
          <Suspense fallback={null}>
            {walker === 'avatar' ? (
              <MoonwalkAvatar3D
                progress={progress}
                trackStart={overlayPad}
                trackWidth={track.width}
                figureHeight={figureHeight}
                reducedMotion={!!reduceMotion}
                onFail={handleAvatarFail}
                onReady={handleWalkerReady}
              />
            ) : (
              <MoonwalkEmployee3D
                progress={progress}
                trackStart={overlayPad}
                trackWidth={track.width}
                figureHeight={figureHeight}
                reducedMotion={!!reduceMotion}
                onFail={handleWalkerFail}
                onReady={handleWalkerReady}
              />
            )}
          </Suspense>
        </div>
      )}

      {/* The seam of light that cracks down the middle before the doors open */}
      <span
        ref={seamRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 left-1/2 z-[10000] w-[2px] bg-[#e0fbff] opacity-0 shadow-[0_0_36px_10px_rgba(34,211,238,0.65)]"
        style={{ transform: 'translateX(-50%) scaleY(0)' }}
      />
    </>
  );
}
