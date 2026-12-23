/** Ground plan of the model airport and the camera it was photographed with; the numbers match scripts/bags/airport.js */
const PITCH = (35 * Math.PI) / 180;
const SIN = Math.sin(PITCH);
const COS = Math.cos(PITCH);
const FAR = 2600;
const AIM = -94;

export interface Site {
  x: number;
  z: number;
  /** Highest point of the building, where its name tag floats */
  top: number;
}
/** Keyed by the service icon */
export const SITES: Record<string, Site> = {
  code: { x: -480, z: -270, top: 84 },
  consulting: { x: -160, z: -270, top: 202 },
  android: { x: 160, z: -270, top: 172 },
  deploy: { x: 480, z: -270, top: 136 },
  shopping: { x: -480, z: 85, top: 100 },
  backend: { x: -160, z: 85, top: 64 },
  ai: { x: 160, z: 85, top: 68 },
  automation: { x: 480, z: 85, top: 98 },
};
const LANES = [-120, 220];
const LINKS = [-690, 0, 690];
export const RUNWAY = 316;

/** Ground plan to picture, in picture units from its middle */
export function project(x: number, z: number, y = 0) {
  const d = z - AIM;
  const scale = FAR / (FAR - d * COS - y * SIN);
  return { x: x * scale, y: (d * SIN - y * COS) * scale, scale };
}

type Point = [x: number, z: number];
export interface Pose {
  x: number;
  z: number;
  /** Degrees, anticlockwise from "pointing right" */
  heading: number;
}
export const parked = (s: Site): Pose => ({ x: s.x, z: s.z + 92, heading: 90 });
const laneOf = (z: number) => (z < 50 ? LANES[0] : LANES[1]);
const TURN = 36;

/** Straight lines with rounded corners, as evenly spaced points */
function smooth(corners: Point[]): Point[] {
  const out: Point[] = [];
  const line = (a: Point, b: Point) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
    for (let i = 0; i < n; i++) out.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  };
  let from = corners[0];
  for (let i = 1; i < corners.length - 1; i++) {
    const [p, c, q] = [corners[i - 1], corners[i], corners[i + 1]];
    const toward = (t: Point): Point => {
      const l = Math.hypot(t[0] - c[0], t[1] - c[1]) || 1;
      const k = Math.min(TURN, l / 2) / l;
      return [c[0] + (t[0] - c[0]) * k, c[1] + (t[1] - c[1]) * k];
    };
    const [a, b] = [toward(p), toward(q)];
    line(from, a);
    for (let k = 0; k < 14; k++) {
      const t = k / 14;
      out.push([(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]]);
    }
    from = b;
  }
  line(from, corners[corners.length - 1]);
  out.push(corners[corners.length - 1]);
  return out;
}

export interface Leg {
  points: Point[];
  backwards: boolean;
}
/** From wherever the plane is now to a stand: push back from the gate, taxi along the lanes, turn in */
export function route(from: Pose, atGate: boolean, to: Site): Leg[] {
  const goal = parked(to);
  const [a, b] = [laneOf(from.z), laneOf(goal.z)];
  const link = a === b ? null : LINKS.reduce((best, l) => (Math.abs(from.x - l) + Math.abs(goal.x - l) < Math.abs(from.x - best) + Math.abs(goal.x - best) ? l : best));
  const way = Math.sign((link ?? goal.x) - from.x) || 1;
  const taxi: Point[] = [atGate ? [from.x - way * TURN * 1.2, a] : [from.x, from.z]];
  if (!atGate && Math.abs(from.z - a) > 3) taxi.push([from.x, a]);
  if (link !== null) taxi.push([link, a], [link, b]);
  taxi.push([goal.x, b], [goal.x, goal.z]);
  const legs: Leg[] = [{ points: smooth(taxi.filter((p, i) => !i || Math.hypot(p[0] - taxi[i - 1][0], p[1] - taxi[i - 1][1]) > 1)), backwards: false }];
  if (atGate) legs.unshift({ points: smooth([[from.x, from.z], [from.x, a], taxi[0]]), backwards: true });
  return legs;
}

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const nearest = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/** Plays a route; returns a function that stops it where it is */
export function drive(from: Pose, legs: Leg[], show: (p: Pose) => void, arrived: () => void) {
  const times = legs.map((l) => (l.backwards ? 650 : Math.min(2600, 700 + l.points.length * 6)));
  const pose = { ...from };
  let leg = 0;
  let began = performance.now();
  let last = began;
  let frame = requestAnimationFrame(function step(now) {
    const { points, backwards } = legs[leg];
    const t = Math.min(1, Math.max(0, (now - began) / times[leg]));
    const at = ease(t) * (points.length - 1);
    const i = Math.min(points.length - 2, Math.floor(at));
    const [p, q] = [points[i], points[i + 1]];
    pose.x = p[0] + (q[0] - p[0]) * (at - i);
    pose.z = p[1] + (q[1] - p[1]) * (at - i);
    const wanted = (Math.atan2(-(q[1] - p[1]), q[0] - p[0]) * 180) / Math.PI + (backwards ? 180 : 0);
    const most = Math.min(50, now - last) * 0.42;
    pose.heading += Math.max(-most, Math.min(most, nearest(wanted - pose.heading)));
    last = now;
    show(pose);
    if (t === 1 && ++leg < legs.length) began = now;
    if (leg < legs.length) frame = requestAnimationFrame(step);
    else arrived();
  });
  return () => cancelAnimationFrame(frame);
}

/** Which of the 64 photos of the plane to show; things off to the side are seen a little from the side */
export function planeFrame({ x, heading }: Pose) {
  const seen = heading + (Math.atan2(x, FAR * COS) * 180) / Math.PI;
  return ((Math.round(seen / 5.625) % 64) + 64) % 64;
}
