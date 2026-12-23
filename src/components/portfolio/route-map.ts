/** The project islands and the camera they were photographed with; numbers match scripts/bags/routes.js */
const TILT = Math.SQRT1_2; // camera looks down at 45 degrees
const FAR = 2600;

type Spot = [x: number, z: number];
export interface ChartLayout {
  image: string;
  hub: Spot;
  airports: Record<string, Spot>;
  /** Island names, in the open water beside each island */
  islands: { name: string; at: Spot }[];
}

export const WIDE: ChartLayout = {
  image: '/routes/islands-l.webp',
  hub: [-130, 225],
  airports: {
    'airline-irrops-passenger-management': [60, -85],
    'geelo-odoo-communication': [-75, -235],
    'b2b-transport-fleet-management': [185, -245],
    'irrops-communication-module': [225, 35],
    'hotel-pulse': [335, -120],
    'mm-rentals': [520, -300],
    'gym-management-app': [645, -185],
    'vivid-commerce': [430, 150],
    'health-care-website': [585, 50],
    'resume-builder-analyzer': [290, 268],
    'gym-guide-website': [690, 190],
    'farmers-friend-website': [530, 290],
  },
  islands: [
    { name: 'Company', at: [60, -385] },
    { name: 'Freelance', at: [500, -418] },
    { name: 'College', at: [524, -34] },
  ],
};
export const TALL: ChartLayout = {
  image: '/routes/islands-p.webp',
  hub: [0, 262],
  airports: {
    'airline-irrops-passenger-management': [-128, -165],
    'geelo-odoo-communication': [-118, -285],
    'b2b-transport-fleet-management': [8, -290],
    'irrops-communication-module': [-6, -172],
    'hotel-pulse': [-128, -45],
    'mm-rentals': [130, -275],
    'gym-management-app': [126, -160],
    'vivid-commerce': [14, -30],
    'health-care-website': [130, -38],
    'resume-builder-analyzer': [-112, 90],
    'gym-guide-website': [14, 105],
    'farmers-friend-website': [128, 88],
  },
  islands: [],
};

/** Ground plan (and height) to picture, in picture units from its middle */
export function chart(x: number, z: number, y = 0) {
  const scale = FAR / (FAR - (z + y) * TILT);
  return { x: x * scale, y: (z - y) * TILT * scale, scale };
}

export interface Flight {
  id: string;
  /** Position, facing and progress at t = 0..1 */
  at: (t: number) => { x: number; y: number; scale: number; frame: number; groundX: number; groundY: number };
  path: string;
  /** ms */
  delay: number;
  time: number;
}

/** One flight from the hub: a gentle curve over the ground that climbs, cruises and comes down */
export function plan(hub: Spot, to: Spot, id: string, i: number): Flight {
  const [dx, dz] = [to[0] - hub[0], to[1] - hub[1]];
  const length = Math.hypot(dx, dz);
  const bend = (i % 2 ? 1 : -1) * 0.13;
  const mid: Spot = [hub[0] + dx / 2 - dz * bend, hub[1] + dz / 2 + dx * bend];
  const ground = (t: number): Spot => {
    const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
    return [a * hub[0] + b * mid[0] + c * to[0], a * hub[1] + b * mid[1] + c * to[1]];
  };
  const height = (t: number) => 6 + Math.sin(Math.PI * t) ** 0.8 * Math.min(120, length * 0.2);
  const at = (t: number) => {
    const [x, z] = ground(t);
    const [ax, az] = ground(Math.max(0, t - 0.01));
    const [bx, bz] = ground(Math.min(1, t + 0.01));
    const facing = (Math.atan2(-(bz - az), bx - ax) * 180) / Math.PI;
    const below = chart(x, z, 6);
    return { ...chart(x, z, height(t)), frame: ((Math.round(facing / 5.625) % 64) + 64) % 64, groundX: below.x, groundY: below.y };
  };
  const path = Array.from({ length: 33 }, (_, k) => at(k / 32)).map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
  return { id, at, path, delay: i * 130, time: 1000 + Math.min(1000, length * 1.5) };
}
