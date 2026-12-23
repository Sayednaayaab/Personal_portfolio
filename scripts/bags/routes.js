// The islands behind "What I work with": every project is an airport with its own little town.
// Positions match src/components/portfolio/route-map.ts.
import { sendShots } from './send.js';
import { plane } from './airport.js';
import { THREE, phys, box, photo, noiseTexture, grain } from './studio.js';

const PITCH = Math.PI / 4, FAR = 2600;
const MAPS = {
  l: { size: [1800, 680], zoom: 1.6, unit: 1, land: 112, hub: [-130, 225], groups: [[[60, -85], [-75, -235], [185, -245], [225, 35], [335, -120]], [[520, -300], [645, -185]], [[430, 150], [585, 50], [290, 268], [690, 190], [530, 290]]] },
  p: { size: [390, 480], zoom: 3, unit: 0.56, land: 56, hub: [0, 262], groups: [[[-128, -165], [-118, -285], [8, -290], [-6, -172], [-128, -45]], [[130, -275], [126, -160]], [[14, -30], [130, -38], [-112, 90], [14, 105], [128, 88]]] },
};

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
const fbm = (x, y, n = 5) => { let s = 0, p = 0.5; for (let i = 0; i < n; i++) { s += noise(x, y) * p; x = x * 2.03 + 17; y = y * 2.03 + 9; p /= 2; } return s; };
const ridged = (x, y) => { let s = 0, p = 0.55; for (let i = 0; i < 5; i++) { s += (1 - Math.abs(noise(x, y) * 2 - 1)) ** 2 * p; x = x * 2.1 + 5; y = y * 2.1 + 3; p /= 2.1; } return s; };
const smooth = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
const lamp = (c, p) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(p) });

function world({ unit: k, land, hub, groups }) {
  const g = new THREE.Group(), all = [...groups, [hub]], spots = all.flat();
  const far = (x, z) => Math.min(...spots.map(([a, b]) => Math.hypot(x - a, z - b)));
  // Kept clear of peaks on the viewer's side, so no mountain hides a runway
  const open = (x, z) => Math.min(...spots.map(([a, b]) => Math.hypot(x - a, z - Math.min(Math.max(z, b), b + 34 * k))));
  const height = (x, z) => {
    const f = all.map((s) => s.reduce((t, [a, b]) => t + Math.exp(-(((x - a) ** 2 + (z - b) ** 2) / land ** 2)), 0)).sort((a, b) => b - a);
    const c = f[0] - f[1] * 0.95 - 0.5 + (fbm(x / (58 * k), z / (58 * k)) - 0.48) * 0.95;
    if (c < 0) return Math.max(-14, c * 60) * k;
    const flat = smooth(30 * k, 78 * k, open(x, z));
    return (3 + 11 * smooth(0, 0.22, c) * (0.35 + 0.65 * flat) + ridged(x / (72 * k), z / (72 * k)) ** 1.5 * 74 * smooth(0.1, 0.6, c) * flat) * k;
  };
  const W = 2600 * (k < 1 ? 0.4 : 1), D = 1700 * (k < 1 ? 0.7 : 1), nx = 900, nz = 700;
  const geo = new THREE.PlaneGeometry(W, D, nx, nz).rotateX(-Math.PI / 2), p = geo.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const n = geo.attributes.normal, tones = { sand: '#c2a272', low: '#4a8a55', wood: '#2a6b49', rock: '#7b6f62', snow: '#f0ece4' };
  for (const t in tones) tones[t] = new THREE.Color(tones[t]);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / k, s = n.getY(i), v = fbm(p.getX(i) / (14 * k), p.getZ(i) / (14 * k), 3) - 0.45;
    c.copy(tones.sand).lerp(tones.low, smooth(3.2, 4.8, y + v * 3)).lerp(tones.wood, smooth(9, 22, y + v * 16)).lerp(tones.rock, Math.max(smooth(30, 46, y + v * 20), 1 - smooth(0.5, 0.68, s))).lerp(tones.snow, smooth(50, 58, y + v * 16) * smooth(0.5, 0.72, s)).multiplyScalar(0.85 + v * 0.7);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const ground = new THREE.Mesh(geo, phys({ vertexColors: true, roughness: 1 })); ground.castShadow = ground.receiveShadow = true; g.add(ground);
  // Shallows glow through near the shore
  const deep = new THREE.Color('#0f4145'), shoal = new THREE.Color('#2f9c90'), sg = new THREE.PlaneGeometry(W, D, 420, 320).rotateX(-Math.PI / 2), sp = sg.attributes.position, sc = new Float32Array(sp.count * 3);
  for (let i = 0; i < sp.count; i++) { c.copy(shoal).lerp(deep, smooth(0, 13, -height(sp.getX(i), sp.getZ(i)) / k)); sc.set([c.r, c.g, c.b], i * 3); }
  sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const waves = noiseTexture((q, s) => { grain(100, 156)(q, s); q.filter = 'blur(2px)'; q.drawImage(q.canvas, 0, 0); }, 1); waves.repeat.set(W / (90 * k), D / (40 * k));
  const sea = new THREE.Mesh(sg, phys({ vertexColors: true, roughness: 0.3, bumpMap: waves, bumpScale: 1.6 })); sea.position.y = 0.6 * k; sea.receiveShadow = true; g.add(sea);

  // Runways and towns
  const inst = (gm, mt, list) => { const m = new THREE.InstancedMesh(gm, mt, list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = m.receiveShadow = true; g.add(m); };
  const at = (x, y, z, sx, sy, sz, r = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(sx, sy, sz));
  const tarmac = [], marks = [], edge = [], pale = [], darker = [], windows = [], trees = [];
  for (const [x, z] of spots) {
    const home = x === hub[0] && z === hub[1], turn = home ? 0.25 : Math.atan2(-(hub[1] - z), hub[0] - x), big = (home ? 1.35 : 1) * k, y = height(x, z);
    const along = (a, b) => [x + Math.cos(turn) * a * big + Math.sin(turn) * b * big, z - Math.sin(turn) * a * big + Math.cos(turn) * b * big];
    tarmac.push(at(x, y + 1.4 * k, z, 62 * big, 2.4 * k, 9.5 * big, turn));
    for (let i = -3; i <= 3; i++) { const [a, b] = along(i * 8, 0); marks.push(at(a, y + 2.75 * k, b, 4.6 * big, 0.3 * k, 0.8 * big, turn)); }
    for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) { const [a, b] = along(i * 6, s * 6); edge.push(at(a, y + 2.6 * k, b, 1.5 * big, 1.5 * big, 1.5 * big)); }
    for (let i = 0; i < (home ? 120 : 74); i++) {
      const r = (13 + 34 * rnd() ** 0.8) * big, a = rnd() * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, off = Math.abs(-(px - x) * Math.sin(turn) * -1 + (pz - z) * Math.cos(turn)), hy = height(px, pz);
      if (off < 11 * big && r < 42 * big) continue; if (hy < 3 * k) continue;
      const h = (3 + rnd() ** 3 * 13) * big * Math.max(0.5, 1.3 - r / (50 * big)), w = (3 + rnd() * 3.4) * big, d = (3 + rnd() * 3.4) * big;
      (rnd() < 0.6 ? pale : darker).push(at(px, hy + h / 2, pz, w, h, d, turn));
      if (rnd() < 0.72) windows.push(at(px, hy + h * 0.52, pz, w * 1.05, Math.max(1.1 * k, h * 0.26), d * 1.05, turn));
    }
  }
  const [tw, td] = k < 1 ? [230, 340] : [860, 420];
  for (let i = 0; i < 60000; i++) { const x = (rnd() * 2 - 1) * tw + (k < 1 ? 0 : 200), z = (rnd() * 2 - 1) * td, y = height(x, z); if (y > 7 * k && y < 46 * k && far(x, z) > 40 * k && fbm(x / (30 * k), z / (30 * k), 3) > 0.44) { const s = (1.3 + rnd() * 1.5) * k; trees.push(at(x, y + s * 0.7, z, s, s * 1.35, s)); } }
  const cube = box(1, 1, 1, 0.08);
  inst(cube, phys({ color: '#1d2927', roughness: 0.9 }), tarmac); inst(cube, lamp('#f5f1e6', 0.9), marks); inst(new THREE.SphereGeometry(0.5, 8, 6), lamp('#ffc26a', 4), edge);
  inst(cube, phys({ color: '#d9d5ca', roughness: 0.7 }), pale); inst(cube, phys({ color: '#77827c', roughness: 0.7 }), darker); inst(cube, lamp('#ffb45c', 2.1), windows);
  inst(new THREE.IcosahedronGeometry(1, 1), phys({ color: '#1f5a3a', roughness: 1 }), trees);
  return g;
}
function eye(w, h, blur) {
  const cam = new THREE.PerspectiveCamera((2 * Math.atan(h / 2 / FAR) * 180) / Math.PI, w / h, 200, 7000), o = new THREE.Vector3();
  const move = (a, r) => { const q = blur * Math.sqrt(r), x = Math.cos(a * 6.283) * q, y = Math.sin(a * 6.283) * q; cam.position.set(x, Math.sin(PITCH) * FAR + y * Math.cos(PITCH), Math.cos(PITCH) * FAR - y * Math.sin(PITCH)); cam.lookAt(o); };
  move(0, 0);
  return { cam, move };
}
sendShots(async (name, samples) => {
  if (name === 'jet') {
    const W = 100, H = 90, K = 1.8, sheet = document.createElement('canvas'); sheet.width = 8 * W * K; sheet.height = 8 * H * K; const g = sheet.getContext('2d');
    for (let i = 0; i < 64; i++) {
      const p = plane(); p.position.y = -9; const spin = new THREE.Group(); spin.add(p); spin.rotation.y = (i / 64) * Math.PI * 2;
      const cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 4000); cam.position.set(0, Math.sin(PITCH) * 2000, Math.cos(PITCH) * 2000); cam.lookAt(0, 0, 0);
      const im = new Image(); im.src = await photo(spin, [-W / 2, W / 2, -H / 2, H / 2], K, { keyAt: [-900, 620, -300], keyTint: '#ffb27a', skyTint: '#cfe6e4', shadowFloor: false, samples: Math.min(samples, 24), env: 0.95, sun: 0.9, skyPower: 1.5, reach: 90, view: { cam } }); await im.decode();
      g.drawImage(im, (i % 8) * W * K, Math.floor(i / 8) * H * K);
    }
    return sheet.toDataURL('image/png');
  }
  const m = MAPS[name], [w, h] = m.size; seed = 11;
  return photo(world(m), [-w / 2, w / 2, -h / 2, h / 2], m.zoom, { keyAt: [-1000, 430, -330], keyTint: '#ff9d5e', skyTint: '#8fc3cf', shadowFloor: false, samples, env: 0.34, sun: 1.15, skyPower: 0.8, reach: m.unit < 1 ? 420 : 1050, view: eye(w, h, 9) });
});
