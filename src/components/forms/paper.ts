/** A sheet of paper that really folds: every crease cuts the sheet, and each piece remembers how it was folded.
 *  The sheet is 2 wide and SHEET_H high, with the later nose of the plane at the middle of its top edge. */
export const SHEET_H = 2.83;
type V2 = [number, number];
type V3 = [number, number, number];

interface Crease {
  at: V2;
  /** Unit vector along the crease, and the one pointing to the side that moves */
  along: V2;
  moves: V2;
  /** Which step it belongs to, and how far it turns; positive is towards the viewer */
  step: number;
  angle: number;
}
interface Piece {
  /** Corners on the flat sheet, and where they are once all creases so far are folded */
  sheet: V2[];
  now: V2[];
  folds: Crease[];
  layer: number;
}

const NOSE: V2 = [0, SHEET_H];
const crease = (to: V2, side: number, step: number, degrees: number): Crease => {
  const [x, y] = [to[0] - NOSE[0], to[1] - NOSE[1]];
  const l = Math.hypot(x, y);
  const along: V2 = [x / l, y / l];
  // Of the two directions across the crease, the one facing away from the middle
  const s = -along[1] * side > 0 ? 1 : -1;
  return { at: NOSE, along, moves: [-along[1] * s, along[0] * s], step, angle: (degrees * Math.PI) / 180 };
};
const side = (c: Crease, [x, y]: V2) => (x - c.at[0]) * c.moves[0] + (y - c.at[1]) * c.moves[1];
const mix = (a: V2, b: V2, t: number): V2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function cut(p: Piece, c: Crease): [Piece | null, Piece | null] {
  const part = (keep: 1 | -1): Piece | null => {
    const [sheet, now]: [V2[], V2[]] = [[], []];
    p.now.forEach((a, i) => {
      const j = (i + 1) % p.now.length;
      const [da, db] = [side(c, a) * keep, side(c, p.now[j]) * keep];
      if (da >= -1e-6) {
        sheet.push(p.sheet[i]);
        now.push(a);
      }
      if ((da > 1e-6 && db < -1e-6) || (da < -1e-6 && db > 1e-6)) {
        const t = da / (da - db);
        sheet.push(mix(p.sheet[i], p.sheet[j], t));
        now.push(mix(a, p.now[j], t));
      }
    });
    return sheet.length > 2 && now.some((v) => side(c, v) * keep > 1e-4) ? { ...p, sheet, now, folds: [...p.folds] } : null;
  };
  return [part(-1), part(1)];
}

function build(): Piece[] {
  const half = (s: number): Piece[] => {
    let pieces: Piece[] = [{ sheet: [NOSE, [s, SHEET_H], [s, 0], [0, 0]], now: [NOSE, [s, SHEET_H], [s, 0], [0, 0]], folds: [], layer: 0 }];
    // Corners in, edges in, then the wings out again while the middle folds down into the keel
    for (const c of [crease([s, SHEET_H - 1], s, 0, 178), crease([s, SHEET_H - 2.414], s, 1, 177), crease([s * 0.3, 0], s, 2, 76)]) {
      const top = Math.max(...pieces.map((p) => p.layer));
      pieces = pieces.flatMap((p) => {
        const [stay, move] = cut(p, c);
        if (move) {
          move.folds.push(c);
          if (c.step < 2) {
            move.now = move.now.map((v): V2 => { const d = side(c, v); return [v[0] - 2 * d * c.moves[0], v[1] - 2 * d * c.moves[1]]; });
            move.layer = 2 * top + 1 - p.layer;
          }
        }
        return [stay, move].filter((x): x is Piece => !!x);
      });
    }
    const middle: Crease = { at: NOSE, along: [0, -1], moves: [s, 0], step: 2, angle: (-70 * Math.PI) / 180 };
    pieces.forEach((p) => p.folds.push(middle));
    return pieces;
  };
  return [...half(-1), ...half(1)];
}
const PIECES = build();

function place(p: Piece, [x, y]: V2, steps: number[]): V3 {
  let v: V3 = [x, y, 0];
  for (const c of p.folds) {
    const [dx, dy] = [v[0] - c.at[0], v[1] - c.at[1]];
    const u = dx * c.along[0] + dy * c.along[1];
    const s = dx * c.moves[0] + dy * c.moves[1];
    const a = c.angle * steps[c.step];
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    const d = s * cos - v[2] * sin;
    v = [c.at[0] + u * c.along[0] + d * c.moves[0], c.at[1] + u * c.along[1] + d * c.moves[1], s * sin + v[2] * cos];
  }
  return v;
}

export interface Pose {
  x: number;
  y: number;
  /** Pixels per sheet unit */
  scale: number;
  /** Direction of the nose on the screen (0 = right, up is positive), and how it leans */
  heading: number;
  roll: number;
  tilt: number;
  /** How far each of the three folding steps is, 0 to 1 */
  steps: number[];
  alpha: number;
}

/** Draws the sheet; `face` is what is written on it, 2 : SHEET_H */
export function drawPaper(q: CanvasRenderingContext2D, face: HTMLCanvasElement, o: Pose, dpr: number) {
  const turn = o.heading - Math.PI / 2;
  const [cz, sz, cx, sx, cy, sy] = [Math.cos(turn), Math.sin(turn), Math.cos(o.tilt), Math.sin(o.tilt), Math.cos(o.roll), Math.sin(o.roll)];
  // Turns about the middle of the sheet, sliding towards the middle of the plane as it takes shape
  const middle = SHEET_H * (0.5 - 0.06 * o.steps[2]);
  const view = ([x, y, z]: V3): V3 => {
    y -= middle;
    [x, z] = [x * cy + z * sy, z * cy - x * sy];
    [y, z] = [y * cx - z * sx, y * sx + z * cx];
    return [(x * cz - y * sz) * o.scale + o.x, o.y - (x * sz + y * cz) * o.scale, z];
  };
  const parts = PIECES.map((p) => {
    // The same folds move every point of a piece, so three points tell where all of it goes
    const [a, b, c] = ([[0, 0], [1, 0], [0, 1]] as V2[]).map((v) => view(place(p, v, o.steps)));
    const at = (v: V2) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * v[0] + (c[i] - a[i]) * v[1]);
    const spots = p.sheet.map(at);
    const [u, w] = [[b[0] - a[0], a[1] - b[1], (b[2] - a[2]) * o.scale], [c[0] - a[0], a[1] - c[1], (c[2] - a[2]) * o.scale]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    const front = n[2] > 0;
    const light = Math.abs((n[0] * -0.35 + n[1] * 0.5 + n[2] * 0.8) / l);
    return { a, b, c, spots, front, light, depth: spots.reduce((s, v) => s + v[2], 0) / spots.length + p.layer * 0.012 };
  });
  parts.sort((m, n) => m.depth - n.depth);
  q.globalAlpha = o.alpha;
  for (const { a, b, c, spots, front, light } of parts) {
    q.setTransform(dpr, 0, 0, dpr, 0, 0);
    q.beginPath();
    spots.forEach((v, i) => (i ? q.lineTo(v[0], v[1]) : q.moveTo(v[0], v[1])));
    q.closePath();
    q.fillStyle = front ? '#f7f4ed' : '#ece7db';
    q.strokeStyle = q.fillStyle;
    q.lineWidth = 0.7;
    q.fill();
    q.stroke();
    if (front) {
      q.save();
      q.clip();
      q.transform((b[0] - a[0]) / 1, (b[1] - a[1]) / 1, c[0] - a[0], c[1] - a[1], a[0], a[1]);
      // The picture hangs down from the top edge, while the sheet counts upwards
      q.transform(1, 0, 0, -1, -1, SHEET_H);
      q.drawImage(face, 0, 0, 2, SHEET_H);
      q.restore();
    }
    q.fillStyle = `rgba(14,32,25,${(0.42 * (1 - Math.min(1, light * 1.12))).toFixed(3)})`;
    q.fill();
    // A new sheet has no creases yet
    q.strokeStyle = `rgba(14,32,25,${0.13 * Math.min(1, o.steps[0] * 3)})`;
    q.stroke();
  }
  q.globalAlpha = 1;
  q.setTransform(dpr, 0, 0, dpr, 0, 0);
}
