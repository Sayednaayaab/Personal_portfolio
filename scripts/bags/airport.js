// The model airport behind "What I can do for you". x runs right, y up, z towards the viewer; the matching
// projection lives in src/components/portfolio/airport-map.ts.
import { sendShots } from './send.js';
import { THREE, Bag, M, phys, box, cyl, photo, noiseTexture, grain, scuffs } from './studio.js';

const PITCH = (35 * Math.PI) / 180, FAR = 2600, AIM = -94, TALL = 610;
const SITES = { code: [-480, -270], consulting: [-160, -270], android: [160, -270], deploy: [480, -270], shopping: [-480, 85], backend: [-160, 85], ai: [160, 85], automation: [480, 85] };
const LANES = [-120, 220], LINKS = [-690, 0, 690], RUNWAY = 316;

const speck = noiseTexture(grain(80, 180), 0.02);
const plain = (color, o = {}) => phys({ color, roughness: 0.75, bumpMap: speck, bumpScale: 0.3, ...o });
const wall = plain('#dfe5e0'), stone = plain('#a9b5ae'), roof = plain('#8d9b93'), dark = plain('#23302b'), orange = plain('#f2500f', { roughness: 0.5 }), white = plain('#f4f3ec', { roughness: 0.5 });
const asphalt = phys({ color: '#1f2e2d', roughness: 0.95, map: noiseTexture(scuffs(225, 500), 0.004), bumpMap: noiseTexture(grain(60, 200), 0.03), bumpScale: 0.4 });
const concrete = phys({ color: '#5d6a63', roughness: 0.92, map: noiseTexture(scuffs(228, 400), 0.004) });
const grass = phys({ color: '#225a3d', roughness: 1, map: noiseTexture(grain(120, 255), 0.012), bumpMap: noiseTexture(grain(20, 235), 0.06), bumpScale: 1.5 });
const paint = (c) => phys({ color: c, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -4 });
const yellow = paint('#f6b32c'), line = paint('#e9ece6');
const lamp = (color, power) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });

/** Soft pool of light lying on the ground */
const poolMap = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 10; i++) f.addColorStop(i / 10, `rgba(255,255,255,${(1 - i / 10) ** 2.4})`);
  g.fillStyle = f; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
function pool(to, x, z, w, d, color, power, y = 1.4) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: poolMap, color: new THREE.Color(color).multiplyScalar(power), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); to.add(m);
}

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
/** Glass front: panes glow one by one, so a building at night looks lived in */
function glass(w, h, cols, rows, on, { warm = '#ffb765', frame = '#dfe5e0', some = 0.35 } = {}) {
  const k = 6, make = (draw) => { const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const pw = (w * k) / cols, ph = (h * k) / rows, gap = 5, power = Array.from({ length: cols * rows }, () => (on ? 0.72 + rnd() * 0.28 : rnd() < some ? 0.35 + rnd() * 0.4 : 0.07));
  const panes = (g, f) => power.forEach((p, i) => { g.fillStyle = f(p); g.fillRect((i % cols) * pw + gap / 2, Math.floor(i / cols) * ph + gap / 2, pw - gap, ph - gap); });
  const map = make((g) => { g.fillStyle = frame; g.fillRect(0, 0, w * k, h * k); panes(g, () => '#0f2a26'); });
  const glow = make((g) => { g.fillStyle = '#000'; g.fillRect(0, 0, w * k, h * k); panes(g, (p) => { const c = new THREE.Color(warm); return `rgb(${c.r ** (1 / 2.2) * 255 * p},${c.g ** (1 / 2.2) * 255 * p},${c.b ** (1 / 2.2) * 255 * p})`; }); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), phys({ map, emissiveMap: glow, emissive: '#ffffff', emissiveIntensity: on ? 2.6 : 0.8, roughness: 0.2, clearcoat: 0.6 }));
}
function picture(w, h, draw, on, k = 6) {
  const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), phys({ color: '#000', emissiveMap: t, emissive: '#fff', emissiveIntensity: on ? 1.9 : 0.45, roughness: 0.3 }));
}
const put = (b, mesh, x, y, z, ry = 0) => { mesh.position.set(x, y, z); mesh.rotation.y = ry; mesh.receiveShadow = true; b.solid.add(mesh); };
const block = (b, w, h, d, mat, x = 0, y = 0, z = 0, r = 2) => b.add(box(w, h, d, r), mat, [x, y + h / 2, z]);

/** Every building faces the viewer and has its door at the front edge, z = 45 */
const BUILD = {
  code(b, on) { // Terminal: a long glass hall under a wave of a roof
    block(b, 236, 50, 84, stone, 0, 0, 0);
    put(b, glass(230, 44, 23, 4, on), 0, 25, 42.6);
    for (const s of [-1, 1]) put(b, glass(78, 44, 8, 4, on), s * 118.6, 25, 0, (s * Math.PI) / 2);
    const s = new THREE.Shape(); const top = (x) => 60 + 15 * Math.cos((x / 140) * Math.PI) + 5 * Math.cos((x / 47) * Math.PI);
    s.moveTo(-140, top(-140) - 5); for (let x = -140; x <= 140; x += 4) s.lineTo(x, top(x)); for (let x = 140; x >= -140; x -= 4) s.lineTo(x, top(x) - 5);
    b.add(new THREE.ExtrudeGeometry(s, { depth: 116, bevelEnabled: true, bevelSize: 1, bevelThickness: 1, bevelSegments: 2 }).translate(0, 0, -54), white);
    for (let x = -100; x <= 100; x += 50) b.add(cyl(2.2, 58), white, [x, 29, 58]);
    for (let i = -3; i <= 3; i++) block(b, 20, 2.5, 50, lamp('#ffd9a0', on ? 1.6 : 0.25), i * 34, top(i * 34) + 0.2, 2, 1);
  },
  consulting(b, on) { // Control tower
    block(b, 150, 32, 70, wall); put(b, glass(140, 20, 14, 2, on), 0, 17, 35.6); block(b, 156, 4, 76, roof, 0, 32, 0);
    b.add(cyl(15, 104, 20), white, [0, 82, -4]);
    for (let i = 0; i < 5; i++) b.add(cyl(16.4 + (4 - i) * 0.8, 2.6), orange, [0, 52 + i * 16, -4]);
    b.add(cyl(38, 8, 22), white, [0, 136, -4]);
    b.add(new THREE.CylinderGeometry(42, 35, 22, 12, 1, true), phys({ color: '#0f2a26', emissive: '#ffb765', emissiveIntensity: on ? 2.4 : 0.55, roughness: 0.15, clearcoat: 1 }), [0, 151, -4]);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.add(cyl(1, 23), white, [Math.sin(a) * 39, 151, -4 + Math.cos(a) * 39], { rot: [Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3] }); }
    b.add(cyl(44, 5), white, [0, 164.5, -4]); b.add(cyl(20, 5), dark, [0, 169, -4]); b.add(cyl(0.9, 26), M.steel, [0, 184, -4]); b.add(new THREE.SphereGeometry(3, 16, 12), lamp('#ff3a1c', on ? 5 : 2), [0, 197, -4]);
  },
  android(b, on) { // A phone the size of a house
    block(b, 170, 40, 78, wall); put(b, glass(160, 26, 14, 2, on, { warm: '#c9f28a' }), 0, 21, 39.6); block(b, 176, 5, 84, roof, 0, 40, 0);
    b.add(box(66, 122, 9, 7), dark, [0, 106, 4]); b.add(box(68, 124, 6, 7), M.alu, [0, 106, 3]);
    put(b, picture(58, 112, (g) => {
      const f = g.createLinearGradient(0, 0, 0, 112); f.addColorStop(0, '#12503a'); f.addColorStop(1, '#0a2a20'); g.fillStyle = f; g.fillRect(0, 0, 58, 112);
      const r = (x, y, w, h, c, q = 3) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, q); g.fill(); };
      r(6, 8, 26, 4, '#e9f5ee', 2); r(44, 6, 8, 8, '#ff7a3d', 4); r(6, 19, 46, 28, '#3ddc84', 4); r(10, 37, 22, 3.4, '#0a2a20', 1.7); r(10, 42, 14, 2.4, '#0a2a2099', 1.2);
      for (let i = 0; i < 4; i++) { r(6 + (i % 2) * 24, 52 + Math.floor(i / 2) * 22, 22, 18, ['#ffb765', '#7cc7ff', '#e9f5ee', '#ff7a3d'][i], 3); } r(6, 99, 46, 8, '#e9f5ee', 4);
    }, on), 0, 106, 9);
  },
  deploy(b, on) { // Hangar with its doors open
    const R = 84, arch = (r, t) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI); s.absarc(0, 0, r - t, Math.PI, 0, true); return s; };
    b.add(new THREE.ExtrudeGeometry(arch(R, 5), { depth: 92, bevelEnabled: false, curveSegments: 60 }).translate(0, 0, -47), white);
    for (let i = 0; i < 6; i++) b.add(new THREE.ExtrudeGeometry(arch(R + 2.4, 5), { depth: 3, bevelEnabled: false, curveSegments: 60 }).translate(0, 0, -47 + i * 17.8), roof);
    const back = new THREE.Shape(); back.absarc(0, 0, R - 4, 0, Math.PI);
    b.add(new THREE.ShapeGeometry(back, 60).translate(0, 0, -40), phys({ color: '#8d7a5c', emissive: '#ffa64d', emissiveIntensity: on ? 1.5 : 0.22 }));
    block(b, 156, 1.6, 84, phys({ color: '#7d6d55', emissive: '#ff9d45', emissiveIntensity: on ? 0.7 : 0.08 }));
    for (const x of [-46, 0, 46]) block(b, 5, 2, 76, lamp('#ffe2b5', on ? 3 : 0.5), x, 62 - Math.abs(x) * 0.28, 0, 1);
    const tri = new THREE.Shape(); tri.moveTo(-24, 0); tri.lineTo(24, 0); tri.lineTo(0, 42); tri.closePath();
    b.add(new THREE.ExtrudeGeometry(tri, { depth: 4, bevelEnabled: true, bevelSize: 1, bevelThickness: 1 }).translate(0, 89, 34), lamp('#fff6e8', on ? 2.2 : 0.5)); b.add(cyl(2, 10), M.steel, [0, 86, 36]);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) block(b, 15, 46 - i * 14, 4, stone, s * (74 + i * 15), 0, 46 + i * 4, 1);
  },
  shopping(b, on) { // Shop with a striped awning and a bag on the roof
    block(b, 190, 42, 78, wall); put(b, glass(178, 27, 9, 1, on, { some: 0.8 }), 0, 15.5, 39.6); block(b, 196, 5, 84, roof, 0, 42, 0);
    for (let i = 0; i < 12; i++) b.add(box(15.4, 2.4, 26, 1), i % 2 ? white : orange, [-84.7 + i * 15.4, 33, 49], { rot: [0.5, 0, 0] });
    b.add(box(40, 42, 20, 3), orange, [0, 68, 4]);
    b.add(new THREE.TorusGeometry(9, 1.7, 12, 40, Math.PI), white, [0, 88, 10]); b.add(new THREE.TorusGeometry(9, 1.7, 12, 40, Math.PI), white, [0, 88, -3]);
    for (const x of [-70, -44, 48, 72]) block(b, 14, 9, 14, stone, x, 47, -6, 2);
  },
  backend(b, on) { // Database tanks beside a server hall
    [[-66, 0, 58], [-2, -14, 46]].forEach(([x, z, h]) => {
      b.add(cyl(29, h), white, [x, h / 2, z]);
      for (let i = 1; i < 3; i++) { b.add(cyl(30, 3), dark, [x, (h / 3) * i, z]); b.add(cyl(30.2, 1.2), lamp('#5fe3b0', on ? 2.6 : 0.5), [x, (h / 3) * i, z]); }
      b.add(cyl(30, 3), roof, [x, h, z]); b.add(cyl(10, 4), stone, [x, h + 2, z]);
    });
    block(b, 76, 44, 70, dark, 64, 0, 0); block(b, 80, 4, 74, roof, 64, 44, 0);
    put(b, picture(68, 38, (g) => { g.fillStyle = '#0a1512'; g.fillRect(0, 0, 68, 38); for (let r = 0; r < 4; r++) for (let y = 0; y < 8; y++) { g.fillStyle = '#1e332c'; g.fillRect(2 + r * 16.5, 2 + y * 4.4, 14, 3.2); for (let k = 0; k < 4; k++) { g.fillStyle = rnd() < 0.75 ? '#5fe3b0' : '#ff8a3d'; g.fillRect(3.4 + r * 16.5 + k * 3, 2.9 + y * 4.4, 1.8, 1.5); } } }, on, 10), 64, 21, 35.6);
    for (const y of [8, 14]) b.add(cyl(2.4, 60), M.steel, [0, y, 22], { rot: [0, 0, Math.PI / 2] });
  },
  ai(b, on) { // Geodesic dome that glows from within
    block(b, 150, 14, 84, wall); block(b, 154, 3, 88, roof, 0, 14, 0); put(b, glass(60, 9, 8, 1, on, { warm: '#7fe9ff' }), 0, 7, 42.6);
    const geo = new THREE.IcosahedronGeometry(44, 3);
    b.add(geo, phys({ color: '#16423f', emissive: '#35cfe0', emissiveIntensity: on ? 0.95 : 0.13, roughness: 0.25, clearcoat: 1, flatShading: true }), [0, 20, -2]);
    const edges = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(44.6, 3), 0.1).attributes.position, bar = new THREE.CylinderGeometry(0.75, 0.75, 1, 6);
    const bars = new THREE.InstancedMesh(bar, on ? lamp('#c9fbff', 1.7) : white, edges.count / 2), o = new THREE.Object3D();
    for (let i = 0; i < edges.count; i += 2) { const a = new THREE.Vector3().fromBufferAttribute(edges, i), z = new THREE.Vector3().fromBufferAttribute(edges, i + 1); o.position.copy(a).add(z).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), z.clone().sub(a).normalize()); o.scale.set(1, a.distanceTo(z), 1); o.updateMatrix(); bars.setMatrixAt(i / 2, o.matrix); }
    bars.position.set(0, 20, -2); b.solid.add(bars);
    for (const x of [-60, 60]) { b.add(cyl(1.6, 20), white, [x, 26, 8]); b.add(new THREE.SphereGeometry(10, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.4), white, [x, 40, 8], { rot: [2.3, 0, x > 0 ? 0.4 : -0.4] }); }
  },
  automation(b, on) { // Sorting hall: boxes ride out on a belt, robot arms on top
    block(b, 190, 40, 64, wall, 0, 0, -8); block(b, 196, 5, 70, roof, 0, 40, -8); put(b, glass(180, 14, 18, 1, on), 0, 31, 24.6);
    for (const x of [-58, 58]) put(b, picture(44, 22, (g) => { g.fillStyle = '#ff9d45'; g.fillRect(0, 0, 44, 22); g.fillStyle = '#b85a1a'; for (let i = 0; i < 5; i++) g.fillRect(0, i * 4.6, 44, 0.8); }, on), x, 11, 24.7);
    block(b, 186, 9, 17, dark, 0, 0, 38, 4); block(b, 182, 1.4, 13, asphalt, 0, 9, 38, 0.6);
    for (let i = 0; i < 7; i++) { const h = 9 + (i % 3) * 3; block(b, 13, h, 11, i % 3 === 1 ? orange : i % 3 ? white : plain('#b98a55'), -78 + i * 26, 10.4, 38, 1); }
    for (const [x, s] of [[-44, 1], [40, -1]]) {
      b.add(cyl(12, 7), dark, [x, 48, -6]); b.add(cyl(7, 10), orange, [x, 55, -6]);
      b.add(box(7, 38, 7, 3), orange, [x + s * 8, 74, -6], { rot: [0, 0, -s * 0.45] }); b.add(new THREE.SphereGeometry(6, 20, 14), dark, [x + s * 17, 91, -6]);
      b.add(box(6, 32, 6, 2.6), orange, [x + s * 30, 86, -6], { rot: [0, 0, s * 1.95] }); b.add(box(12, 4, 8, 1), dark, [x + s * 45, 78, -6]);
    }
  },
};
const GLOW = { code: '#ffb060', consulting: '#ffb060', android: '#a8f07a', deploy: '#ff9d45', shopping: '#ffb060', backend: '#5fe3b0', ai: '#4fdcf0', automation: '#ffa550' };

function land(on) {
  const g = new THREE.Group(), b = new Bag(); g.add(b.solid);
  const slab = (w, d, mat, x, z, y = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; g.add(m); };
  slab(4200, 2400, grass, 0, -200);
  // Aprons, taxiways, runway
  slab(1300, 210, concrete, 0, -225, 0.3); for (const s of [-1, 1]) slab(500, 200, concrete, s * 320, 120, 0.3);
  for (const z of LANES) slab(1450, 56, asphalt, 0, z, 0.6);
  for (const x of LINKS) slab(56, 340, asphalt, x, 50, 0.6);
  for (const x of [-690, 690]) slab(56, 90, asphalt, x, 262, 0.6);
  slab(4200, 92, asphalt, 0, RUNWAY, 0.7);
  for (let x = -2000; x < 2000; x += 74) slab(42, 3.4, line, x, RUNWAY, 0.9);
  for (const s of [-1, 1]) slab(4200, 1.8, line, 0, RUNWAY + s * 42, 0.9);
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) slab(40, 5, line, e * 590, RUNWAY - 32 + i * 12.8, 0.9);
  for (const z of LANES) slab(1382, 2, yellow, 0, z, 0.9);
  for (const x of LINKS) slab(2, 340, yellow, x, 50, 0.9);
  for (const x of [-690, 690]) slab(2, 96, yellow, x, 268, 0.9);
  for (const [x, z] of Object.values(SITES)) { slab(2, 60, yellow, x, z + 45 + 73, 0.95); slab(26, 2, yellow, x, z + 60, 0.95); }
  for (let x = -640; x <= 640; x += 80) { slab(0.8, 200, dark, x, -225, 0.5); if (Math.abs(x) > 60) slab(0.8, 190, dark, x, 120, 0.5); }
  // Edge lights
  const dot = (x, z, c, p = 3, r = 1.7) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), lamp(c, p)); m.position.set(x, 1.6, z); g.add(m); pool(g, x, z, 26, 26, c, 0.5); };
  for (let x = -1100; x <= 1100; x += 44) for (const s of [-1, 1]) dot(x, RUNWAY + s * 50, Math.abs(x) > 760 ? '#ff4a26' : '#ffc46b', 3.4, 2);
  for (const z of LANES) for (let x = -640; x <= 640; x += 40) for (const s of [-1, 1]) if (!LINKS.some((l) => Math.abs(l - x) < 34) && !(z > 0 && s > 0)) dot(x, z + s * 31, '#38e0c0', 2.2, 1.3);
  for (const x of LINKS) for (let z = -60; z <= 172; z += 42) for (const s of [-1, 1]) dot(x + s * 31, z, '#38e0c0', 2.2, 1.3);
  // Road, car park and street lamps behind the terminals
  slab(4200, 34, asphalt, 0, -372, 0.5); for (let x = -1500; x < 1500; x += 40) slab(18, 1.4, line, x, -372, 0.8);
  slab(420, 74, asphalt, -330, -440, 0.5); slab(420, 74, asphalt, 330, -440, 0.5);
  const cars = ['#f2500f', '#e9ece6', '#3f8f74', '#20302a', '#cfd8d3', '#f6b32c'].map((c) => phys({ color: c, roughness: 0.3, clearcoat: 1 }));
  const car = (x, z, turn = 0) => { const c = new THREE.Group(), q = new Bag(); q.add(box(19, 5, 9, 2.2), cars[Math.floor(rnd() * cars.length)], [0, 4, 0]); q.add(box(10, 4.6, 8, 2), M.black, [-1, 7.6, 0]); c.add(q.solid); c.position.set(x, 0.5, z); c.rotation.y = turn; g.add(c); };
  for (const s of [-1, 1]) for (let i = 0; i < 24; i++) for (const r of [0, 1]) if (rnd() < 0.68) car(s * 330 - 190 + i * 16.4, -458 + r * 36, Math.PI / 2);
  for (let i = 0; i < 16; i++) car(-820 + i * 108 + rnd() * 50, i % 2 ? -364 : -380, i % 2 ? 0 : Math.PI);
  for (let x = -900; x <= 900; x += 100) { b.add(cyl(0.9, 30), M.steel, [x, 15, -350]); b.add(new THREE.SphereGeometry(2.6, 12, 10), lamp('#ffc98a', 4), [x, 31, -350]); pool(g, x, -355, 90, 80, '#ff9d4a', 0.3); }
  // Service vehicles on the aprons
  const cart = (x, z, c = orange) => { block(b, 15, 7, 9, c, x, 1, z, 2); block(b, 6, 5, 8, M.black, x + 3, 8, z, 1.5); for (let i = 1; i <= 3; i++) { block(b, 11, 5, 8, stone, x - 3 - i * 15, 1.5, z, 1); block(b, 8, 4, 6, i % 2 ? white : plain('#a35a2a'), x - 3 - i * 15, 6.5, z, 1.2); } };
  cart(-290, -178); cart(352, -190, white); cart(-608, 152); cart(-262, 166, white); cart(618, 160);
  for (const [x, z] of [[-330, -205], [30, -190], [330, 142]]) { block(b, 34, 11, 13, white, x, 2, z, 2); block(b, 9, 12, 13, orange, x + 20, 2, z, 2); }
  // Trees
  const bark = plain('#4a3324'), leaf = ['#1f5a3c', '#2a6b46', '#174a34', '#35764a'].map((c) => plain(c, { roughness: 1 })), ball = new THREE.IcosahedronGeometry(1, 2);
  const tree = (x, z, r) => { b.add(cyl(r * 0.14, r), bark, [x, r * 0.5, z]); const m = new THREE.Mesh(ball, leaf[Math.floor(rnd() * 4)]); m.scale.set(r * (0.8 + rnd() * 0.2), r * (0.95 + rnd() * 0.4), r * 0.85); m.position.set(x, r * 1.5, z); m.castShadow = m.receiveShadow = true; g.add(m); };
  for (let i = 0; i < 230; i++) tree(-1400 + rnd() * 2800, -500 - rnd() * 330, 11 + rnd() * 11);
  for (const s of [-1, 1]) for (let i = 0; i < 46; i++) tree(s * (775 + rnd() * 420), -330 + rnd() * 560, 9 + rnd() * 9);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) tree(s * (320 + (rnd() - 0.5) * 60), -30 + rnd() * 40, 6 + rnd() * 4);
  for (const x of [-320, 320]) for (let i = 0; i < 5; i++) tree(x + (rnd() - 0.5) * 50, -290 + i * 14, 7 + rnd() * 4);

  for (const [k, [x, z]] of Object.entries(SITES)) {
    const h = new Bag(); BUILD[k](h, on); h.solid.position.set(x, 0.4, z); g.add(h.solid);
    pool(g, x, z + 74, on ? 330 : 220, on ? 150 : 90, GLOW[k], on ? 1.1 : 0.16);
    if (on) { const l = new THREE.PointLight(GLOW[k], 9000, 260, 2); l.position.set(x, 46, z + 92); g.add(l); }
  }
  return g;
}

export function plane() {
  const b = new Bag(), body = plain('#f7f6f0', { roughness: 0.35, clearcoat: 0.8 });
  const prof = [[0, -39], [1.4, -37], [3.2, -30], [5.2, -18], [5.8, -6], [5.8, 20], [5.2, 28], [3.8, 34], [1.8, 37.6], [0, 38.6]].map((p) => new THREE.Vector2(...p));
  b.add(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(60).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 40), body, [0, 9, 0], { rot: [0, 0, -Math.PI / 2] });
  const fin = (pts, t, mat, pos, rot) => { const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))); b.add(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 2 }).translate(0, 0, -t / 2), mat, pos, { rot }); };
  for (const s of [1, -1]) {
    fin([[10, 0], [-6, 0], [-17, s * 37], [-11, s * 37]], 0.9, body, [0, 7.4, 0], [Math.PI / 2, 0, 0]);
    fin([[-27, 0], [-35, 0], [-39, s * 13], [-35, s * 13]], 0.7, body, [0, 11, 0], [Math.PI / 2, 0, 0]);
    b.add(cyl(2.7, 10, 2.3), orange, [2, 4.6, s * 13.5], { rot: [0, 0, -Math.PI / 2] }); b.add(cyl(2, 0.6), dark, [7.2, 4.6, s * 13.5], { rot: [0, 0, -Math.PI / 2] });
    b.add(box(3, 1, 5, 0.4), orange, [-15, 8, s * 37]);
    for (let i = 0; i < 17; i++) b.add(box(1.2, 1.3, 0.5, 0.2), lamp('#ffcf8a', 1.6), [22 - i * 2.8, 10.6, s * 5.6]);
    b.add(new THREE.SphereGeometry(1.3, 10, 8), lamp(s > 0 ? '#3dff9a' : '#ff3a1c', 5), [-13, 8.4, s * 38]);
    b.add(cyl(1.6, 1.4), dark, [-3, 1.6, s * 5], { rot: [Math.PI / 2, 0, 0] });
  }
  fin([[-25, 11], [-35, 11], [-41, 28], [-34, 28]], 1.1, orange, [0, 0, 0], [0, 0, 0]);
  b.add(box(5, 2, 7, 0.9), dark, [31.4, 12.4, 0], { rot: [0, 0, -0.35] }); b.add(cyl(1.4, 1.4), dark, [27, 1.4, 0], { rot: [Math.PI / 2, 0, 0] });
  b.add(new THREE.SphereGeometry(1.5, 10, 8), lamp('#fff3da', 6), [38, 8, 0]);
  return b.solid;
}

function eye(w, h) {
  const cam = new THREE.PerspectiveCamera((2 * Math.atan(h / 2 / FAR) * 180) / Math.PI, w / h, 200, 7000), aim = new THREE.Vector3(0, 0, AIM);
  // Moving the lens a little for every exposure blurs what is near and far, as in a photo of a real model
  const move = (a, r) => { const q = 17 * Math.sqrt(r), x = Math.cos(a * 6.283) * q, y = Math.sin(a * 6.283) * q; cam.position.set(x, Math.sin(PITCH) * FAR + y * Math.cos(PITCH), AIM + Math.cos(PITCH) * FAR - y * Math.sin(PITCH)); cam.lookAt(aim); };
  move(0, 0);
  return { cam, move };
}
const DUSK = { keyAt: [-900, 520, -420], keyTint: '#ff9a5c', skyTint: '#8fc3cf' };
async function shoot(name, samples) {
  if (name === 'plane') {
    const W = 110, H = 90, K = 2.5, sheet = document.createElement('canvas'); sheet.width = 8 * W * K; sheet.height = 8 * H * K; const g = sheet.getContext('2d');
    for (let i = 0; i < 64; i++) {
      const p = plane(); p.rotation.y = (i / 64) * Math.PI * 2;
      const cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 4000); cam.position.set(0, Math.sin(PITCH) * 2000, Math.cos(PITCH) * 2000); cam.lookAt(0, 0, 0);
      const im = new Image(); im.src = await photo(p, [-W / 2, W / 2, -H / 2, H / 2], K, { ...DUSK, samples: Math.min(samples, 40), env: 0.75, sun: 0.8, skyPower: 1.3, reach: 90, view: { cam } }); await im.decode();
      g.drawImage(im, (i % 8) * W * K, Math.floor(i / 8) * H * K);
    }
    return sheet.toDataURL('image/png');
  }
  seed = 7;
  return photo(land(name === 'on'), [-900, 900, -TALL / 2, TALL / 2], 1.6, { ...DUSK, shadowFloor: false, samples, env: 0.3, sun: 0.75, skyPower: 0.85, reach: 1150, view: eye(1800, TALL) });
}
if (new URLSearchParams(location.search).get('set') === 'airport') sendShots(shoot);
