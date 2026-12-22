import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

const COLS = 8;
const ROWS = 5;
const FLIP_MS = 320;

interface Picture {
  src: string;
  /** Stock photos are shown in greyscale, real screenshots in colour */
  stock: boolean;
}

const pictureClass = (p: Picture) => cn('object-cover', p.stock ? 'grayscale' : 'object-top');

/** A picture on a split-flap display: when `src` changes, tiles fall over one after another to show the new one */
export function PictureFlaps({ src, stock, className }: Picture & { className?: string }) {
  const reduce = useReducedMotion();
  const gridRef = useRef<HTMLDivElement>(null);
  const [base, setBase] = useState<Picture>({ src, stock });
  const [next, setNext] = useState<Picture | null>(null);

  // Wait until the new picture is ready, so no tile ever turns over blank
  useEffect(() => {
    let stale = false;
    const img = new Image();
    img.src = src;
    img
      .decode()
      .catch(() => undefined)
      .then(() => !stale && setNext({ src, stock }));
    return () => {
      stale = true;
    };
  }, [src, stock]);

  useEffect(() => {
    if (!next || !gridRef.current) return;
    const tiles = Array.from(gridRef.current.children) as HTMLElement[];
    const flips = tiles.map((tile, i) =>
      tile.animate(
        [
          { transform: 'rotateX(-92deg)' },
          { transform: 'rotateX(14deg)', offset: 0.75 },
          { transform: 'none' },
        ],
        { duration: reduce ? 0 : FLIP_MS, delay: reduce ? 0 : (i % COLS) * 26 + Math.floor(i / COLS) * 32 + Math.random() * 40, easing: 'ease-out', fill: 'both' }
      )
    );
    let stale = false;
    Promise.all(flips.map((f) => f.finished))
      .then(() => !stale && setBase(next))
      .catch(() => undefined);
    return () => {
      stale = true;
      setBase(next);
    };
  }, [next, reduce]);

  return (
    <div className={cn('relative overflow-hidden bg-card', className)}>
      <img src={base.src} alt="" className={cn('absolute inset-0 h-full w-full', pictureClass(base))} />
      {next && next.src !== base.src && (
        <div
          key={next.src}
          ref={gridRef}
          className="absolute inset-0 grid"
          style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)`, perspective: 900 }}
        >
          {Array.from({ length: COLS * ROWS }, (_, i) => (
            <span key={i} className="relative origin-top overflow-hidden [backface-visibility:hidden]">
              <img
                src={next.src}
                alt=""
                className={cn('absolute max-w-none', pictureClass(next))}
                style={{ width: `${COLS * 100}%`, height: `${ROWS * 100}%`, left: `${-(i % COLS) * 100}%`, top: `${-Math.floor(i / COLS) * 100}%` }}
              />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
