// The vending machine for services: eight toys, a cabinet, its shelves and the turning coil.
import { THREE, PITCH, Bag, M, phys, box, cyl, tube, roundRect, photo, noiseTexture, grain, scuffs } from './studio.js';

const C = Math.cos(PITCH), SN = Math.sin(PITCH);
const white = phys({ color: '#e9eeeb', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 });
const green = phys({ color: '#2b7a5c', roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 });
const mint = phys({ color: '#84c9a3', roughness: 0.75, bumpMap: noiseTexture(grain(110, 150), 3), bumpScale: 0.5 });
const gloss = phys({ color: '#07100d', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
const glow = (color, power = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });
const lathe = (pts) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 72);

function screen(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w * 8;
  c.height = h * 8;
  const g = c.getContext('2d');
  g.scale(8, 8);
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
}
const bar = (g, x, y, w, h, color, r = h / 2) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const face = (mesh, x, y, z) => (mesh.position.set(x, y, z), mesh);

function gear(R, teeth, d) {
  const s = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2, st = (Math.PI * 2) / teeth;
    [[0, R], [0.18, R * 1.17], [0.42, R * 1.17], [0.6, R]].forEach(([t, q], j) => s[i + j ? 'lineTo' : 'moveTo'](Math.cos(a + t * st) * q, Math.sin(a + t * st) * q));
  }
  s.closePath();
  for (let i = 0; i < 5; i++) { const p = new THREE.Path(), a = (i / 5) * Math.PI * 2; p.absarc(Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.6, R * 0.19, 0, Math.PI * 2); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 1.2, bevelThickness: 1.2, bevelSegments: 3, curveSegments: 20 });
  return g.translate(0, 0, -d / 2);
}

const TOYS = {
  code(b) {
    b.add(cyl(24, 4, 26), white, [0, 2, 0]);
    b.add(box(16, 24, 9, 4), white, [0, 14, -4]);
    b.add(box(108, 80, 26, 13), M.orange, [0, 64, 0]);
    b.add(box(94, 66, 8, 7), gloss, [0, 64, 10.4]);
    b.solid.add(face(screen(88, 60, (g) => {
      bar(g, 0, 0, 88, 60, '#0c211a', 4);
      ['#ff6124', '#f3c14b', '#7fd3a4'].forEach((c, i) => bar(g, 5 + i * 6, 4, 4, 4, c));
      [[5, 26, '#ff6124'], [11, 40, '#7fd3a4'], [11, 24, '#e9f1ed'], [17, 46, '#7fd3a4'], [11, 32, '#f3c14b'], [5, 14, '#ff6124']].forEach(([x, w, c], i) => bar(g, x, 14 + i * 7.2, w, 3.6, c));
      bar(g, 60, 30, 23, 23, '#ff6124', 5);
    }), 0, 64, 14.6));
  },
  shopping(b) {
    const g = new THREE.BoxGeometry(84, 88, 42, 1, 1, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * 1.08, p.getY(i), p.getZ(i) * 0.9);
    g.computeVertexNormals();
    b.add(g, mint, [0, 44, 0]);
    b.add(new THREE.BoxGeometry(82, 1, 33), phys({ color: '#234' , roughness: 1 }), [0, 88.2, 0]);
    for (const z of [18, -18]) b.add(tube([[-20, 80, z], [-19, 102, z * 0.9], [0, 114, z * 0.8], [19, 102, z * 0.9], [20, 80, z]], 2.6), M.orange);
    for (const x of [-20, 20]) b.add(cyl(4, 2), M.chrome, [x, 80, 19.4], { rot: [Math.PI / 2, 0, 0] });
    b.add(cyl(21, 2.4), white, [0, 40, 20.6], { rot: [Math.PI / 2 - 0.02, 0, 0] });
    b.solid.add(face(screen(40, 40, (g) => {
      g.strokeStyle = '#f2500f'; g.lineWidth = 3.6; g.lineCap = g.lineJoin = 'round';
      g.beginPath(); g.moveTo(8, 11); g.lineTo(12.5, 11); g.lineTo(16, 25); g.lineTo(28.5, 25); g.lineTo(31.5, 15); g.lineTo(13.5, 15); g.stroke();
      bar(g, 15, 28.4, 4.6, 4.6, '#f2500f'); bar(g, 25, 28.4, 4.6, 4.6, '#f2500f');
    }), 0, 40, 22.4));
  },
  android(b) {
    b.add(box(48, 9, 40, 4), M.orange, [0, 4.5, 0]);
    b.add(box(62, 114, 9, 4.4), M.steel, [0, 64, 2]);
    b.add(box(58.5, 110.5, 9, 4.4), gloss, [0, 64, 2.7]);
    b.solid.add(face(screen(54, 105, (g) => {
      const f = g.createLinearGradient(0, 0, 54, 105); f.addColorStop(0, '#12523c'); f.addColorStop(1, '#0a2a20');
      g.fillStyle = f; g.beginPath(); g.roundRect(0, 0, 54, 105, 6); g.fill();
      bar(g, 24, 3.5, 6, 6, '#050a08');
      bar(g, 6, 15, 42, 26, '#ff6124', 5); bar(g, 11, 21, 22, 4, '#fff'); bar(g, 11, 29, 14, 3.4, '#ffd2bf');
      ['#7fd3a4', '#f3c14b', '#e9f1ed', '#e9f1ed', '#ff6124', '#7fd3a4'].forEach((c, i) => bar(g, 6 + (i % 3) * 15, 48 + Math.floor(i / 3) * 16, 12, 12, c, 3.6));
      bar(g, 6, 84, 42, 14, '#1d6a4f', 7); bar(g, 21, 89.5, 12, 3, '#cfeede');
    }), 0, 64, 7.4));
  },
  consulting(b) {
    b.add(lathe([[0, 0], [25, 0], [26, 1.5], [36, 96], [37.5, 98], [36, 100], [0, 100]]), white);
    b.add(lathe([[28.4, 26], [29.6, 26], [34.9, 72], [33.6, 72]]), M.leather);
    b.add(lathe([[36, 97], [38.6, 97], [39.4, 100], [38.6, 103], [34, 104], [33, 112], [31, 114], [0, 114]]), M.black);
    b.add(box(13, 2.4, 5, 1), M.rubber, [0, 114.4, 22]);
    b.solid.add(face(screen(30, 24, (g) => { bar(g, 1, 1, 28, 17, '#f6efe6', 6); g.fillStyle = '#f6efe6'; g.beginPath(); g.moveTo(7, 16); g.lineTo(7, 23); g.lineTo(14, 17); g.fill(); [8, 15, 22].forEach((x) => bar(g, x - 1.8, 7.8, 3.6, 3.6, '#8a4a20')); }), 0, 49, 34));
  },
  backend(b) {
    b.add(lathe([[0, 3], [40, 3], [42.6, 7], [41.5, 12], [28.5, 47], [0, 47]]), phys({ color: '#ff4a08', roughness: 0.15, emissive: '#d83200', emissiveIntensity: 0.35, clearcoat: 1 }));
    [[-12, 22, 26, 4], [14, 32, 21, 3], [4, 15, 33, 5], [-4, 38, 22, 2.6], [22, 17, 27, 2.6]].forEach(([x, y, z, r]) => b.add(new THREE.SphereGeometry(r, 24, 18), phys({ color: '#ffc7a6', roughness: 0.1, transparent: true, opacity: 0.75 }), [x, y, z]));
    const glass = phys({ color: '#5f8f7c', roughness: 0.03, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1, envMapIntensity: 1.2, side: THREE.DoubleSide, depthWrite: false });
    const g = lathe([[0, 0], [42, 0], [46, 4], [45.5, 11], [14, 84], [13, 90], [13, 110], [17, 112], [17, 116], [12, 116]]);
    b.add(g, glass);
    b.solid.children.at(-1).castShadow = false;
    b.add(new THREE.TorusGeometry(15, 2.4, 14, 60), phys({ color: '#e6f7f0', roughness: 0.05, transparent: true, opacity: 0.7, clearcoat: 1 }), [0, 114, 0], { rot: [Math.PI / 2, 0, 0] });
    b.add(lathe([[0, 104], [10.5, 104], [13.5, 124], [12, 126], [0, 126]]), M.leather);
  },
  ai(b) {
    for (const s of [-1, 1]) { b.add(box(22, 12, 30, 5), M.orange, [s * 17, 6, 2]); b.add(cyl(6, 12), M.steel, [s * 17, 14, 0]); b.add(box(12, 28, 16, 6), M.orange, [s * 36, 34, 0], { rot: [0, 0, s * 0.16] }); b.add(cyl(9, 8), M.orange, [s * 45, 84, 0], { rot: [0, 0, Math.PI / 2] }); }
    b.add(box(56, 38, 38, 13), white, [0, 36, 0]);
    b.add(cyl(8, 3), M.orange, [0, 38, 19], { rot: [Math.PI / 2, 0, 0] });
    b.add(cyl(9, 10), M.steel, [0, 57, 0]);
    b.add(box(84, 54, 48, 20), white, [0, 84, 0]);
    b.add(box(68, 36, 12, 5.9), gloss, [0, 84, 19.4]);
    for (const s of [-1, 1]) b.add(new THREE.CapsuleGeometry(5, 6, 10, 24), glow('#8ff5c2', 1.5), [s * 15, 86, 24]);
    b.add(tube([[-7, 75, 25.6], [0, 72.5, 25.6], [7, 75, 25.6]], 1.4), glow('#8ff5c2', 1.5));
    b.add(cyl(1.8, 12), M.steel, [0, 116, 0]);
    b.add(new THREE.SphereGeometry(5.5, 30, 20), M.orange, [0, 123, 0]);
  },
  automation(b) {
    b.add(box(104, 12, 44, 5), green, [0, 6, 0]);
    b.add(box(96, 14, 10, 3), green, [0, 18, -10]);
    b.add(gear(30, 14, 13), M.orange, [-17, 53, 2], { rot: [0, 0, 0.1] });
    b.add(gear(18, 9, 13), M.steel, [33, 36, 2], { rot: [0, 0, 0.32] });
    b.add(gear(20, 10, 13), white, [23, 88, 2], { rot: [0, 0, 0.2] });
    for (const [x, y, r] of [[-17, 53, 7], [33, 36, 5], [23, 88, 5]]) { b.add(cyl(r, 22), M.chrome, [x, y, 2], { rot: [Math.PI / 2, 0, 0] }); b.add(box(8, y - 14, 6, 2.5), M.black, [x, y / 2 + 6, -12]); }
  },
  deploy(b) {
    b.add(lathe([[0, 14], [15, 14], [21, 24], [25, 44], [24, 66], [18, 88], [14, 97]]), white);
    b.add(lathe([[14.3, 96], [10, 107], [5, 116], [0, 121]]), M.orange);
    b.add(lathe([[0, 6], [13, 6], [10, 15], [0, 15]]), M.steel);
    b.add(new THREE.TorusGeometry(10, 2.6, 16, 50), M.chrome, [0, 64, 22.4], { rot: [-0.1, 0, 0] });
    b.add(new THREE.SphereGeometry(9.6, 40, 24), gloss, [0, 64, 16.4]);
    const s = new THREE.Shape();
    s.moveTo(20, 50); s.quadraticCurveTo(44, 38, 43, 1); s.lineTo(35, 1); s.quadraticCurveTo(32, 18, 17, 20); s.closePath();
    const fin = new THREE.ExtrudeGeometry(s, { depth: 5, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 1.6, bevelSegments: 4 }).translate(0, 0, -2.5);
    for (const a of [-0.35, Math.PI + 0.35, -Math.PI / 2 - 0.0]) b.add(fin, M.orange, [0, 0, 0], { rot: [0, a, 0] });
    b.add(lathe([[25.2, 36], [25.8, 40], [25.8, 44], [25.2, 46]]), M.orange);
  },
};

/* ---------- cabinet; all numbers are what you see on screen, from the middle of a 580 x 644 front ---------- */
const ys = (screenY, z) => (screenY + z * SN) / C;
const SHELF = [106, -84], TRAY = -262;
const back = phys({ color: '#dfe9e4', roughness: 0.7 });

function inside() {
  const b = new Bag();
  b.add(box(560, 420, 10, 2), back, [0, 80, -160]);
  for (const s of [-1, 1]) b.add(box(10, 420, 190, 2), back, [s * 266, 80, -70]);
  for (const sy of SHELF) {
    const y = ys(sy, -30);
    b.add(box(524, 6, 165, 2), M.alu, [0, y - 3, -72]);
    b.add(box(524, 27, 5, 2), white, [0, ys(sy - 21, 12), 12]);
    b.add(box(524, 3, 8, 1.4), M.chrome, [0, ys(sy - 7, 13), 12]);
    for (const x of [-130, 0, 130]) b.add(box(3, 14, 150, 1.4), M.steel, [x, y + 7, -76]);
  }
  const y = ys(TRAY, -30);
  b.add(box(560, 10, 170, 2), M.rubber, [0, y - 5, -60]);
  b.add(box(560, 150, 10, 2), M.black, [0, y + 60, -140]);
  return b.solid;
}
function cabinet() {
  const b = new Bag(), hole = (w, h, r, cy) => new THREE.Path(roundRect(w, h, r).getPoints(20).map((p) => new THREE.Vector2(p.x, p.y + cy)));
  const s = roundRect(570, 634, 30, 22);
  s.holes.push(hole(530, 400, 16, 63), hole(530, 116, 16, -228));
  const g = new THREE.ExtrudeGeometry(s, { depth: 50, bevelEnabled: true, bevelSize: 5, bevelThickness: 6, bevelSegments: 8, curveSegments: 24 });
  const paint = phys({ color: '#f2500f', roughness: 0.42, map: noiseTexture(scuffs(232, 200), 0.002), clearcoat: 0.6, clearcoatRoughness: 0.22 });
  b.add(g.translate(0, 0, -56), paint);
  b.add(box(338, 40, 6, 2.9), M.steel, [-88, 291, 0]);
  b.add(box(330, 32, 6, 2.9), gloss, [-88, 291, 1.4]);
  b.label('SAYED.DEV', '#2a0d03', 176, 290, 0.6, 170, 21);
  for (const x of [-272, 272]) for (const y of [300, -300]) { b.add(cyl(5, 3), M.steel, [x, y, 1], { rot: [Math.PI / 2, 0, 0] }); b.add(box(7, 1.4, 1, 0.4), M.black, [x, y, 2.6], { rot: [0, 0, 0.6] }); }
  b.solid.scale.y = 1 / C;
  for (const x of [-220, 220]) { const f = new Bag(); f.add(box(60, 20, 60, 5), M.rubber, [x, -332, -60]); b.solid.add(f.solid); }
  return b.solid;
}
function coil(phase) {
  const b = new Bag(), pts = [], turns = 2.6;
  for (let i = 0; i <= 160; i++) { const a = (i / 160) * turns * Math.PI * 2 + phase * Math.PI * 2; pts.push([Math.cos(a) * 53, 56 + Math.sin(a) * 53, -118 + (i / 160) * 86]); }
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  b.add(new THREE.TubeGeometry(curve, 400, 2.7, 12), M.steel);
  return b.solid;
}

export const COIL_FRAMES = 12;
const shots = window.shots, take = shots.take;
shots.vend = [...Object.keys(TOYS).map((k) => `toy_${k}`), 'vendinside', 'vendcabinet', ...Array.from({ length: COIL_FRAMES }, (_, i) => `coil_${String(i).padStart(2, '0')}`)];
shots.take = async (name, samples) => {
  const [kind, id] = name.split('_');
  if (kind === 'toy') { const b = new Bag(); TOYS[id](b); b.solid.rotation.y = id === 'android' ? -0.22 : id === 'ai' || id === 'code' ? 0.16 : id === 'shopping' ? -0.3 : 0; return photo(b.solid, [-65, 65, -20, 130], 3, { shadowFloor: false, samples, env: 0.85 }); }
  if (kind === 'coil') return photo(coil(-Number(id) / COIL_FRAMES), [-65, 65, -20, 130], 1.5, { shadowFloor: false, samples: Math.min(samples, 24), env: 1 });
  if (name === 'vendinside') return photo(inside(), [-290, 290, -322, 322], 2, { shadowFloor: false, samples, env: 1 });
  if (name === 'vendcabinet') return photo(cabinet(), [-310, 310, -362, 362], 2, { shadowFloor: false, samples });
  return take(name, samples);
};
