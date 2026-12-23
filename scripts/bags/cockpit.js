// The flight deck behind "What I work with". Every number is a screen unit from the middle of the picture.
import './vending.js';
import { sendShots } from './send.js';
import { THREE, PITCH, Bag, M, phys, box, cyl, photo, noiseTexture, grain, scuffs } from './studio.js';

const C = Math.cos(PITCH), S = Math.sin(PITCH);
const flat = { rot: [Math.PI / 2, 0, 0] };
const shellPaint = phys({ color: '#2b3a34', roughness: 0.6, metalness: 0.15, bumpMap: noiseTexture(grain(60, 200), 0.01), bumpScale: 0.6 });
const base = phys({ color: '#1b2723', roughness: 0.7, bumpMap: noiseTexture(grain(60, 200), 0.01), bumpScale: 0.5 });
const plate = phys({ color: '#36463f', map: noiseTexture(scuffs(232, 160), 0.003), roughness: 0.55, metalness: 0.1, clearcoat: 0.15, clearcoatRoughness: 0.5, bumpMap: noiseTexture(grain(70, 190), 0.012), bumpScale: 0.5 });
const hood = phys({ color: '#141a18', roughness: 0.82, bumpMap: noiseTexture(grain(30, 230), 0.02), bumpScale: 1.4 });
const well = phys({ color: '#060908', roughness: 0.8 });
const gloss = phys({ color: '#070b0a', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 });

/** Polygon with rounded corners */
function poly(points, r, K = THREE.Path) {
  const s = new K(), n = points.length, v = points.map((p) => new THREE.Vector2(...p));
  v.forEach((p, i) => {
    const a = p.clone().add(v[(i + n - 1) % n].clone().sub(p).setLength(r)), b = p.clone().add(v[(i + 1) % n].clone().sub(p).setLength(r));
    i ? s.lineTo(a.x, a.y) : s.moveTo(a.x, a.y);
    s.quadraticCurveTo(p.x, p.y, b.x, b.y);
  });
  s.closePath();
  return s;
}

function deck({ w, top, bottom, panes, shield, screen, plates, wells, dials = [], extras }) {
  const b = new Bag(), at = (x, y, z) => [x, y + z * S, z];
  const bolt = (x, y, z = 10) => { b.add(cyl(4.6, 3), M.steel, at(x, y, z), flat); b.add(box(6.4, 1.3, 1, 0.4), M.black, at(x, y, z + 1.7), { rot: [0, 0, (x * 7 + y) % 3] }); };

  // Window frame, with the panes cut out and a rubber seal round each
  const wall = poly([[-w / 2 - 30, shield - 30], [-w / 2 - 30, top + 30], [w / 2 + 30, top + 30], [w / 2 + 30, shield - 30]], 1, THREE.Shape);
  const grown = (p, k) => { const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cy = p.reduce((s, q) => s + q[1], 0) / p.length; return p.map(([x, y]) => [x + Math.sign(x - cx) * k, y + Math.sign(y - cy) * k]); };
  for (const p of panes) {
    wall.holes.push(poly(grown(p, 7), 24));
    const seal = poly(grown(p, 9), 25, THREE.Shape);
    seal.holes.push(poly(p, 20));
    b.add(new THREE.ExtrudeGeometry(seal, { depth: 34, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, -44), M.rubber);
    for (const [x, y] of grown(p, 17)) if (y > shield + 40) bolt(x * 0.995, y, 5);
  }
  b.add(new THREE.ExtrudeGeometry(wall, { depth: 40, bevelEnabled: true, bevelSize: 4, bevelThickness: 5, bevelSegments: 6, curveSegments: 16 }).translate(0, 0, -44), shellPaint);

  // Panel and the padded hood that shades it
  const h = shield - bottom + 40;
  b.add(box(w + 60, h, 40, 2), base, [0, shield - h / 2, -20]);
  const pad = new THREE.Shape();
  pad.moveTo(-w / 2 - 40, -12); pad.lineTo(w / 2 + 40, -12); pad.lineTo(w / 2 + 40, 4);
  pad.quadraticCurveTo(0, 34, -w / 2 - 40, 4);
  b.add(new THREE.ExtrudeGeometry(pad, { depth: 70, bevelEnabled: true, bevelSize: 6, bevelThickness: 9, bevelSegments: 10, curveSegments: 80 }), hood, at(0, shield, 10));

  for (const [x, y, pw, ph] of plates) {
    b.add(box(pw, ph, 14, 6), plate, at(x, y, 3));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) bolt(x + sx * (pw / 2 - 11), y + sy * (ph / 2 - 11));
  }
  for (const [x, y, cw, ch] of wells) b.add(box(cw + 6, ch + 6, 4, 1.9), well, at(x, y, 9));
  for (const [x, y, r] of dials) {
    b.add(cyl(r + 9, 12), M.black, at(x, y, 12), flat);
    b.add(new THREE.TorusGeometry(r + 2.5, 3.4, 18, 90), M.steel, at(x, y, 18));
    b.add(cyl(r, 1), gloss, at(x, y, 18.4), flat);
  }
  const [sx, sy, sw, sh] = screen;
  b.add(box(sw + 44, sh + 44, 22, 9), M.black, at(sx, sy, 8));
  b.add(box(sw + 8, sh + 8, 6, 2.8), gloss, at(sx, sy, 18));
  for (const x of [-1, 1]) for (const y of [-1, 1]) bolt(sx + x * (sw / 2 + 12), sy + y * (sh / 2 + 12), 19);
  extras?.(b, at, bolt);
  b.solid.scale.y = 1 / C;
  return b.solid;
}

const grid = (x, y, cols, rows, pw, ph) => Array.from({ length: cols * rows }, (_, i) => [x + ((i % cols) - (cols - 1) / 2) * pw, y - (Math.floor(i / cols) - (rows - 1) / 2) * ph]);
const mirror = (p) => p.map(([x, y]) => [-x, y]).reverse();
const LARGE = (() => {
  const front = [[-15, 126], [-15, 340], [-430, 328], [-520, 126]], side = [[-552, 126], [-462, 326], [-742, 300], [-850, 126]];
  const wells = [];
  for (const [x, y, skip] of [[-475, -29, 3], [475, -29, 0], [-475, -243, -1], [475, -243, -1]]) grid(x, y - 12, 4, 2, 117, 84).forEach((p, i) => i % 4 !== skip && wells.push([...p, 108, 76]));
  return {
    w: 1800, top: 360, bottom: -360, shield: 100, panes: [front, mirror(front), side, mirror(side)], screen: [0, -136, 396, 372],
    plates: [-1, 1].flatMap((s) => [[s * 475, -29, 486, 204], [s * 475, -243, 486, 204], [s * 812, -29, 160, 204], [s * 812, -243, 160, 204]]),
    wells, dials: [[-299.5, -41, 48], [299.5, -41, 48]],
    extras(b, at) {
      for (const s of [-1, 1]) {
        // Air vent, switches and speaker grille out by the side windows
        b.add(new THREE.TorusGeometry(46, 9, 20, 80), M.black, at(s * 800, -29, 14));
        b.add(cyl(44, 4), well, at(s * 800, -29, 11), flat);
        for (let i = -3; i <= 3; i++) b.add(box(2 * Math.sqrt(42 ** 2 - (i * 12) ** 2), 4, 16, 1.6), M.black, at(s * 800, -29 + i * 12, 16), { rot: [0.5, 0, 0] });
        for (let i = 0; i < 3; i++) {
          const x = s * (760 + i * 40);
          b.add(cyl(11, 5), M.steel, at(x, -190, 12), flat);
          b.add(cyl(3.4, 34, 5.4), M.chrome, at(x, -190 + (i % 2 ? -9 : 9), 26), { rot: [i % 2 ? 2.1 : 1.05, 0, 0] });
        }
        for (const [x, y] of grid(s * 800, -278, 8, 7, 13, 13)) b.add(cyl(3.6, 3), well, at(x, y, 9.4), flat);
      }
    },
  };
})();
const SMALL = (() => {
  const front = [[-8, 184], [-8, 304], [-262, 298], [-304, 184]];
  return {
    w: 640, top: 320, bottom: -352, shield: 163, panes: [front, mirror(front)], screen: [0, 0, 334, 206],
    plates: [[0, -262, 376, 164]], wells: grid(0, -262, 4, 2, 90, 74).map((p) => [...p, 84, 66]),
  };
})();

function cap(w, h) {
  const b = new Bag();
  b.add(box(w - 2, h - 2, 18, 7), phys({ color: '#1d2824', roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.3, bumpMap: noiseTexture(grain(90, 160), 0.02), bumpScale: 0.3 }), [0, 0, 0]);
  b.add(box(w - 14, h - 14, 3, 1.4), phys({ color: '#0f1715', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.18 }), [0, 1.4, 8.4]);
  b.solid.scale.y = 1 / C;
  return b.solid;
}

export async function shoot(name, samples) {
  const o = { shadowFloor: false, samples };
  if (name === 'deck-l') return photo(deck(LARGE), [-900, 900, -360, 360], 1.6, { ...o, reach: 1000, env: 0.8 });
  if (name === 'deck-p') return photo(deck(SMALL), [-320, 320, -352, 320], 2.5, { ...o, reach: 480, env: 0.8 });
  if (name === 'cap-l') return photo(cap(108, 76), [-60, 60, -44, 44], 3, { ...o, env: 0.9 });
  return photo(cap(84, 66), [-48, 48, -39, 39], 3.5, { ...o, env: 0.9 });
}
sendShots(shoot);
