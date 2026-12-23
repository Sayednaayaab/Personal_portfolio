// Offline 3D studio for the baggage scanner. Renders bags, belt and machine to images; nothing here ships.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PITCH = (10 * Math.PI) / 180;
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
document.body.append(renderer.domElement);

/* ---------- textures ---------- */
function noiseTexture(draw, repeat = 1, size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  return t;
}
const grain = (lo, hi) => (g, s) => {
  const d = g.createImageData(s, s);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = lo + Math.random() * (hi - lo);
    d.data.set([v, v, v, 255], i);
  }
  g.putImageData(d, 0, 0);
};
const weave = (g, s) => {
  g.fillStyle = '#777';
  g.fillRect(0, 0, s, s);
  const n = 64, u = s / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const up = (x + y) % 2;
    const l = 120 + Math.random() * 50 + (up ? 50 : -30);
    g.fillStyle = `rgb(${l},${l},${l})`;
    up ? g.fillRect(x * u, y * u + u * 0.15, u, u * 0.7) : g.fillRect(x * u + u * 0.15, y * u, u * 0.7, u);
  }
};
/** Faint scuffs and fingerprints, so nothing looks factory perfect */
const scuffs = (base, n) => (g, s) => {
  g.fillStyle = `rgb(${base},${base},${base})`;
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) {
    const v = base + (Math.random() - 0.4) * 90;
    g.strokeStyle = `rgba(${v},${v},${v},${0.15 + Math.random() * 0.4})`;
    g.lineWidth = Math.random() * 1.6;
    const x = Math.random() * s, y = Math.random() * s, a = Math.random() * 6.3, l = Math.random() ** 3 * 160;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const x = Math.random() * s, y = Math.random() * s, r = 30 + Math.random() * 90;
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, 'rgba(255,255,255,0.12)');
    f.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = f;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
};
function textTexture(text, color, w, h, size) {
  const c = document.createElement('canvas');
  c.width = w * 4;
  c.height = h * 4;
  const g = c.getContext('2d');
  g.font = `800 ${size * 4}px Archivo`;
  g.fontStretch = 'expanded';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, c.width / 2, c.height / 2 + size * 0.2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- materials ---------- */
const phys = (o) => new THREE.MeshPhysicalMaterial(o);
const M = {
  shell: phys({ map: noiseTexture(scuffs(228, 260), 1), color: '#f2500f', roughness: 0.5, roughnessMap: noiseTexture(scuffs(170, 500), 1), clearcoat: 0.55, clearcoatRoughness: 0.28, bumpMap: noiseTexture(grain(90, 160), 5), bumpScale: 0.5 }),
  shellDark: phys({ color: '#b93306', roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
  black: phys({ color: '#121615', roughness: 0.55, bumpMap: noiseTexture(grain(90, 170), 3), bumpScale: 0.4 }),
  rubber: phys({ color: '#0d100f', roughness: 0.85, bumpMap: noiseTexture(grain(60, 200), 4), bumpScale: 0.8 }),
  chrome: phys({ color: '#d9dedc', roughness: 0.18, metalness: 1 }),
  alu: phys({ color: '#b9c2be', roughness: 0.36, metalness: 1, roughnessMap: noiseTexture(scuffs(190, 700), 1) }),
  steel: phys({ color: '#9aa5a0', roughness: 0.3, metalness: 1 }),
  laminate: phys({ map: noiseTexture(scuffs(228, 260), 1), color: '#235c48', roughness: 0.62, bumpMap: noiseTexture(grain(40, 220), 6), bumpScale: 1.1 }),
  fabric: phys({ color: '#5f9c7b', roughness: 0.95, bumpMap: noiseTexture(weave, 0.012), bumpScale: 2.2, sheen: 0.6, sheenColor: new THREE.Color('#b9e2cb'), sheenRoughness: 0.5 }),
  fabricDark: phys({ color: '#28533f', roughness: 0.95, bumpMap: noiseTexture(weave, 0.02), bumpScale: 2 }),
  leather: phys({ color: '#8a4a20', roughness: 0.6, bumpMap: noiseTexture(grain(60, 200), 2), bumpScale: 1 }),
  paint: phys({ map: noiseTexture(scuffs(228, 260), 1), color: '#cfd8d3', roughness: 0.42, roughnessMap: noiseTexture(scuffs(180, 900), 1), clearcoat: 0.35, clearcoatRoughness: 0.35, bumpMap: noiseTexture(grain(100, 150), 4), bumpScale: 0.6 }),
  orange: phys({ color: '#f2500f', roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
  machine: phys({ color: '#33463e', roughness: 0.55, metalness: 0.25, bumpMap: noiseTexture(grain(60, 200), 0.01), bumpScale: 0.7 }),
  zip: phys({ color: '#16221c', roughness: 0.5, metalness: 0.4 }),
};

/* ---------- X-ray materials: how strongly red, green and blue are absorbed per unit of thickness ---------- */
const RAY = { organic: [0.1, 0.52, 1.05], mixed: [0.95, 0.36, 0.8], metal: [1.25, 0.72, 0.3] };

/* ---------- geometry helpers ---------- */
const box = (w, h, d, r = 4) => new RoundedBoxGeometry(w, h, d, 6, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01));
const cyl = (r, h, r2 = r) => new THREE.CylinderGeometry(r, r2, h, 40);
const tube = (pts, r) => {
  const p = pts.map((q) => new THREE.Vector3(...q));
  const cap = (v) => new THREE.SphereGeometry(r * 0.98, 14, 10).translate(v.x, v.y, v.z);
  return mergeGeometries([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, 'centripetal'), 90, r, 14), cap(p[0]), cap(p[p.length - 1])]);
};
const arc = (R, r, n = 24) => tube(Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * Math.PI) * R, Math.sin((i / n) * Math.PI) * R, 0]), r);
function roundRect(w, h, rt, rb = rt, C = THREE.Shape) {
  const s = new C(), x = w / 2, y = h / 2;
  s.moveTo(-x + rb, -y);
  s.lineTo(x - rb, -y);
  s.absarc(x - rb, -y + rb, rb, -Math.PI / 2, 0);
  s.lineTo(x, y - rt);
  s.absarc(x - rt, y - rt, rt, 0, Math.PI / 2);
  s.lineTo(-x + rt, y);
  s.absarc(-x + rt, y - rt, rt, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + rb);
  s.absarc(-x + rb, -y + rb, rb, Math.PI, Math.PI * 1.5);
  return s;
}
/** A stuffed cushion: rings of the outline, shrinking to the middle while the surface bulges out */
function pillow(w, h, rt, rb, d, wrinkle = 0) {
  const line = roundRect(w, h, rt, rb).getSpacedPoints(240).slice(0, 240), rings = 70, pos = [], uv = [], idx = [], n = line.length;
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let k = 0; k <= rings; k++) {
      const t = Math.sin((k / rings) * Math.PI * 0.5), z = (d / 2) * Math.pow(Math.max(0, 1 - t ** 5), 1 / 2.2);
      for (const p of line) {
        const x = p.x * t, y = p.y * t;
        const fold = wrinkle * (Math.sin(x * 0.05 + y * 0.023) + Math.sin(y * 0.07 - x * 0.017 + 2) + 0.6 * Math.sin(x * 0.11 + y * 0.09)) * (1 - t ** 6);
        pos.push(x, y, side * (z + fold));
        uv.push(x, y);
      }
    }
    for (let k = 0; k < rings; k++) for (let i = 0; i < n; i++) {
      const a = base + k * n + i, b = base + k * n + ((i + 1) % n), c = a + n, e = b + n;
      side > 0 ? idx.push(a, c, b, b, c, e) : idx.push(a, b, c, b, e, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** Height of a cushion's front at x, y, so zips, straps and prints can lie on it */
function surface(geo, ox, oy, oz) {
  const m = new THREE.Mesh(geo), ray = new THREE.Raycaster();
  return (x, y, lift = 0) => {
    ray.set(new THREE.Vector3(x - ox, y - oy, 500), new THREE.Vector3(0, 0, -1));
    return (ray.intersectObject(m)[0]?.point.z ?? 0) + oz + lift;
  };
}

/** Collects parts; every part exists in the photo, in the X-ray, or both */
class Bag {
  solid = new THREE.Group();
  ray = new THREE.Group();
  add(geo, mat, pos = [0, 0, 0], { rot = [0, 0, 0], ray, k = 0.01, wall = 0 } = {}) {
    const place = (m) => (m.position.set(...pos), m.rotation.set(...rot), m);
    if (mat) {
      const m = place(new THREE.Mesh(geo, mat));
      m.castShadow = m.receiveShadow = true;
      this.solid.add(m);
    }
    if (ray) {
      const m = place(new THREE.Mesh(geo));
      m.userData.k = new THREE.Vector3(...RAY[ray]).multiplyScalar(k);
      this.ray.add(m);
      if (wall) {
        // Hollow: take the inside away again
        geo.computeBoundingBox();
        const size = geo.boundingBox.getSize(new THREE.Vector3());
        const inner = place(new THREE.Mesh(geo));
        inner.scale.set(1 - (2 * wall) / size.x, 1 - (2 * wall) / size.y, 1 - (2 * wall) / size.z);
        inner.userData.k = m.userData.k.clone().negate();
        this.ray.add(inner);
      }
    }
  }
  label(text, color, x, y, z, w, size, drape) {
    const g = new THREE.PlaneGeometry(w, size * 1.6, drape ? 50 : 1, drape ? 12 : 1);
    if (drape) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, drape(x + p.getX(i), y + p.getY(i), 1.2) - z);
      g.computeVertexNormals();
    }
    const m = new THREE.Mesh(g, phys({ map: textTexture(text, color, w, size * 1.6, size), transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    this.solid.add(m);
  }
  wheel(x, z, r = 15) {
    this.add(box(26, 20, 34, 8), M.black, [x, r * 2 + 1, z], { ray: 'mixed', k: 0.006 });
    for (const s of [-8, 8]) this.add(cyl(r, 11), M.rubber, [x + s, r, z], { rot: [0, 0, Math.PI / 2], ray: 'mixed', k: 0.012 });
    this.add(cyl(4, 34), M.steel, [x, r, z], { rot: [0, 0, Math.PI / 2], ray: 'metal', k: 0.05 });
  }
}

/* ---------- the four bags; every one takes its size, so phones get an upright version ---------- */
const D = 170;
const BAGS = {
  frontend(b, W, H) {
    const y = 30 + H / 2, f = D / 2;
    b.add(box(W, H, D, 40), M.shell, [0, y, 0], { ray: 'organic', k: 0.0125, wall: 6 });
    const n = Math.round(W / 44), gap = (W - 84) / (n - 1);
    for (let i = 0; i < n; i++) {
      const x = -(W - 84) / 2 + i * gap;
      b.add(box(gap * 0.46, H - 64, 14, 6), M.shell, [x, y, f - 1], { ray: 'organic', k: 0.012 });
      b.add(box(gap * 0.46, 14, D - 70, 6), M.shell, [x, y + H / 2 - 1, 0]);
    }
    const pw = Math.min(W - 70, 330), ph = W > 400 ? 92 : 66;
    b.add(box(pw, ph, 18, 9), M.shell, [0, y, f + 3], { ray: 'organic', k: 0.01 });
    b.label('Frontend', '#1c0a03', 0, y, f + 12.6, pw, W > 400 ? 54 : 32);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) b.add(box(66, 66, D + 8, 32), M.shellDark, [sx * (W / 2 - 30), y + sy * (H / 2 - 30), 0], { ray: 'organic', k: 0.003 });
    const top = 30 + H;
    for (const s of [-1, 1]) b.add(box(26, 18, 34, 6), M.chrome, [s * 62, top + 4, 10], { ray: 'metal', k: 0.03 });
    b.add(tube([[-62, top + 6, 10], [-54, top + 26, 10], [-34, top + 32, 10], [34, top + 32, 10], [54, top + 26, 10], [62, top + 6, 10]], 8), M.black, [0, 0, 0], { ray: 'organic', k: 0.03 });
    for (const s of [-1, 1]) b.add(cyl(5, H + 40), M.chrome, [s * 80, 30 + H / 2 + 14, -f + 16], { ray: 'metal', k: 0.03 });
    b.add(box(190, 16, 22, 8), M.black, [0, top + 38, -f + 16], { ray: 'mixed', k: 0.02 });
    for (const s of [-1, 1]) for (const z of [-1, 1]) b.wheel(s * (W / 2 - 60), z * (f - 26));
  },
  backend(b, W, H) {
    const y = 30 + H / 2, f = D / 2, e = 15;
    b.add(box(W - 10, H - 10, D - 10, 3), M.laminate, [0, y, 0], { ray: 'organic', k: 0.005, wall: 8 });
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      b.add(box(W, e, e, 3), M.alu, [0, y + s * (H / 2 - e / 2), t * (f - e / 2)], { ray: 'metal', k: 0.02 });
      b.add(box(e, H, e, 3), M.alu, [s * (W / 2 - e / 2), y, t * (f - e / 2)], { ray: 'metal', k: 0.02 });
      b.add(box(e, e, D, 3), M.alu, [s * (W / 2 - e / 2), y + t * (H / 2 - e / 2), 0], { ray: 'metal', k: 0.0025 });
      for (const u of [-1, 1]) {
        b.add(new THREE.SphereGeometry(17, 40, 30), M.chrome, [s * (W / 2 - 9), y + t * (H / 2 - 9), u * (f - 9)], { ray: 'metal', k: 0.02 });
        b.add(box(46, 46, 5, 2), M.steel, [s * (W / 2 - 22), y + t * (H / 2 - 22), u * (f + 1)], { ray: 'metal', k: 0.02 });
      }
    }
    const lid = y + H * 0.17;
    b.add(box(W - 4, 20, D + 5, 3), M.alu, [0, lid, 0], { ray: 'metal', k: 0.0016 });
    b.add(box(W - 2, 2, D + 8, 0.9), M.black, [0, lid, 0]);
    for (const s of [-1, 1]) {
      const x = s * (W * 0.31);
      b.add(box(62, 72, 6, 3), M.steel, [x, lid, f + 5], { ray: 'metal', k: 0.03 });
      b.add(box(48, 58, 6, 3), M.black, [x, lid, f + 6.4]);
      b.add(box(38, 42, 6, 3), M.chrome, [x, lid - 2, f + 10], { ray: 'metal', k: 0.05 });
      b.add(cyl(10, 8), M.steel, [x, lid, f + 14], { rot: [Math.PI / 2, 0, 0], ray: 'metal', k: 0.05 });
      b.add(box(30, 7, 8, 3), M.chrome, [x, lid, f + 18], { rot: [0, 0, 0.5] });
      for (const u of [-1, 1]) for (const v of [-1, 1]) b.add(new THREE.SphereGeometry(3, 16, 12), M.chrome, [x + u * 27, lid + v * 32, f + 8], { ray: 'metal', k: 0.08 });
    }
    b.label('Backend', '#e9f1ed', 0, y - H * 0.17, f - 4.4, W - 40, W > 400 ? 60 : 42);
    const top = 30 + H;
    for (const s of [-1, 1]) b.add(box(30, 10, 40, 4), M.steel, [s * 70, top + 3, 0], { ray: 'metal', k: 0.03 });
    b.add(tube([[-70, top + 4, 0], [-66, top + 24, 0], [-46, top + 30, 0], [46, top + 30, 0], [66, top + 24, 0], [70, top + 4, 0]], 8), M.black, [0, 0, 0], { ray: 'organic', k: 0.03 });
    for (const s of [-1, 1]) for (const z of [-1, 1]) b.wheel(s * (W / 2 - 60), z * (f - 26));
  },
  mobile(b, W, H0) {
    const H = H0 + 26, y = H / 2 + 2, big = W > 400, d = D - 10;
    const body = pillow(W, H, big ? 120 : 92, 44, d, 1.3);
    b.add(body, M.fabric, [0, y, -14], { ray: 'organic', k: 0.006, wall: 7 });
    const on = surface(body, 0, y, -14);
    // Main zip runs over the top like on any daypack
    const zw = W / 2 - 34, zh = H / 2 - 30, zr = big ? 95 : 68, zip = [];
    for (let i = 0; i <= 8; i++) zip.push([-zw, y - 34 + ((zh - zr + 34) * i) / 8]);
    for (let i = 1; i <= 10; i++) { const a = Math.PI - (i / 10) * (Math.PI / 2); zip.push([-zw + zr + Math.cos(a) * zr, y + zh - zr + Math.sin(a) * zr]); }
    for (let i = 1; i <= 8; i++) zip.push([-zw + zr + ((2 * zw - 2 * zr) * i) / 8, y + zh]);
    for (let i = 1; i <= 10; i++) { const a = Math.PI / 2 - (i / 10) * (Math.PI / 2); zip.push([zw - zr + Math.cos(a) * zr, y + zh - zr + Math.sin(a) * zr]); }
    for (let i = 1; i <= 8; i++) zip.push([zw, y + zh - zr - ((zh - zr + 34) * i) / 8]);
    b.add(tube(zip.map(([x, q]) => [x, q, on(x, q, 0)]), 6.5), M.fabricDark);
    b.add(tube(zip.map(([x, q]) => [x, q, on(x, q, 4)]), 3.4), M.zip, [0, 0, 0], { ray: 'metal', k: 0.03 });
    b.add(box(8, 30, 4, 1.8), M.leather, [W * 0.2, y + zh - 16, on(W * 0.2, y + zh - 16, 5)], { rot: [-0.25, 0, -0.2], ray: 'metal', k: 0.03 });
    const pw = W * 0.7, ph = H * 0.42, py = ph / 2 + 24, pz = on(0, py) - 4;
    const pocket = pillow(pw, ph, 40, 34, 74, 1.2);
    b.add(pocket, M.fabric, [0, py, pz], { ray: 'organic', k: 0.004 });
    const onP = surface(pocket, 0, py, pz), pzip = Array.from({ length: 21 }, (_, i) => { const x = (i / 20 - 0.5) * (pw - 62), q = py + ph * 0.27; return [x, q, onP(x, q)]; });
    b.add(tube(pzip, 6), M.fabricDark);
    b.add(tube(pzip.map(([x, q, z]) => [x, q, z + 4]), 3), M.zip, [0, 0, 0], { ray: 'metal', k: 0.03 });
    b.add(box(8, 28, 4, 1.8), M.leather, [pw / 4, py + ph * 0.27 - 15, onP(pw / 4, py + ph * 0.27 - 15, 6)], { rot: [0.1, 0, 0.12], ray: 'metal', k: 0.03 });
    b.add(box(70, 38, 5, 2.4), M.leather, [0, py - 14, onP(0, py - 14, 1)], { ray: 'organic', k: 0.02 });
    for (const s of [-1, 1]) {
      const x = s * (W / 2 - 17), strap = Array.from({ length: 12 }, (_, i) => { const q = y - H * 0.3 + (i / 11) * H * 0.44; return [x, q, on(x, q, -3)]; });
      b.add(tube(strap, 9), M.fabricDark, [0, 0, 0], { ray: 'organic', k: 0.012 });
      b.add(box(30, 24, 14, 4), M.black, [x, y - 8, on(x, y - 8, 5)], { rot: [0, s * 0.7, 0], ray: 'mixed', k: 0.03 });
    }
    b.label('Mobile', '#0b1a13', 0, y + H * 0.17, 0, big ? 300 : 210, big ? 60 : 42, on);
    b.add(tube([[-34, H - 12, -20], [-30, H + 20, -20], [0, H + 30, -20], [30, H + 20, -20], [34, H - 12, -20]], 7), M.fabricDark, [0, 0, 0], { ray: 'organic', k: 0.02 });
  },
  tools(b, W, H) {
    const f = D / 2, h = H * 0.62, y = 12 + h / 2;
    b.add(box(W, h, D, 7), M.paint, [0, y, 0], { ray: 'metal', k: 0.0055, wall: 5 });
    b.add(box(W + 6, 12, D + 6, 4), M.paint, [0, 18, 0], { ray: 'metal', k: 0.001 });
    // Hip-roof lid, folded from sheet steel
    const lh = H - h + 6, s = new THREE.Shape();
    s.moveTo(-f - 4, 0); s.lineTo(f + 4, 0); s.lineTo(f + 4, lh * 0.42); s.lineTo(f * 0.5, lh); s.lineTo(-f * 0.5, lh); s.lineTo(-f - 4, lh * 0.42); s.closePath();
    const lidGeo = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: true, bevelSize: 4, bevelThickness: 4, bevelSegments: 5 });
    lidGeo.translate(0, 0, -W / 2);
    lidGeo.rotateY(Math.PI / 2);
    const ly = 12 + h + 2;
    b.add(lidGeo, M.paint, [0, ly, 0], { ray: 'metal', k: 0.0012 });
    b.add(box(W + 9, 3, D + 11, 1.2), M.black, [0, ly - 1, 0]);
    for (const t of [-1, 1]) {
      const x = t * W * 0.32;
      b.add(box(54, 40, 9, 3), M.steel, [x, ly + 26, f + 8], { ray: 'metal', k: 0.03 });
      b.add(box(44, 72, 12, 5), M.orange, [x, ly + 2, f + 14], { ray: 'organic', k: 0.03 });
      b.add(box(30, 12, 8, 3), M.black, [x, ly - 22, f + 20]);
      b.add(box(54, 26, 9, 3), M.steel, [x, ly - 34, f + 5], { ray: 'metal', k: 0.03 });
    }
    const top = ly + lh;
    for (const t of [-1, 1]) {
      b.add(box(16, 46, 30, 5), M.steel, [t * 92, top + 14, 0], { ray: 'metal', k: 0.02 });
      b.add(cyl(9, 10), M.chrome, [t * 104, top + 26, 0], { rot: [0, 0, Math.PI / 2] });
    }
    b.add(cyl(11, 176), M.black, [0, top + 26, 0], { rot: [0, 0, Math.PI / 2], ray: 'metal', k: 0.02 });
    for (const t of [-1, 1]) b.add(box(W - 60, 7, 6, 3), M.paint, [0, y - 10 + t * (h / 2 - 34), f + 0.5], { ray: 'metal', k: 0.01 });
    b.label('AI & tools', '#10201a', 0, y - 10, f + 0.6, W - 20, W > 400 ? 62 : 38);
    for (const a of [-1, 1]) for (const z of [-1, 1]) b.add(cyl(15, 14), M.rubber, [a * (W / 2 - 40), 7, z * (f - 24)], { ray: 'organic', k: 0.02 });
  },
};

/* ---------- things people really pack; only the scanner ever sees them ---------- */
const THINGS = {
  laptop(b, x, y, r, s) {
    const g = new Bag();
    g.add(box(230 * s, 156 * s, 12, 5), null, [0, 0, 0], { ray: 'mixed', k: 0.02 });
    for (let i = 0; i < 4; i++) g.add(box(46 * s, 50 * s, 6, 2), null, [(-78 + i * 52) * s, -42 * s, 2], { ray: 'metal', k: 0.045 });
    for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) g.add(box(13 * s, 11 * s, 4, 1), null, [(-94 + i * 17) * s, (14 + j * 15) * s, 6], { ray: 'mixed', k: 0.03 });
    g.add(cyl(4, 210 * s), null, [0, 76 * s, 0], { rot: [0, 0, Math.PI / 2], ray: 'metal', k: 0.05 });
    put(b, g, x, y, r, -30);
  },
  charger(b, x, y, r, s) {
    const g = new Bag();
    g.add(box(58 * s, 38 * s, 24, 6), null, [0, 0, 0], { ray: 'metal', k: 0.022 });
    g.add(box(34 * s, 24 * s, 16, 2), null, [0, 0, 0], { ray: 'metal', k: 0.04 });
    const pts = [];
    for (let i = 0; i < 40; i++) pts.push([(62 + Math.cos(i * 0.62) * (30 + i * 0.3)) * s, (Math.sin(i * 0.62) * (28 + i * 0.25)) * s, i * 0.5 - 10]);
    g.add(tube(pts, 2.6), null, [0, 0, 0], { ray: 'metal', k: 0.07 });
    put(b, g, x, y, r, 10);
  },
  headphones(b, x, y, r, s) {
    const g = new Bag();
    g.add(arc(58 * s, 6 * s), null, [0, 0, 0], { ray: 'metal', k: 0.03 });
    for (const t of [-1, 1]) {
      g.add(pillow(34 * s, 62 * s, 16 * s, 16 * s, 40), null, [t * 58 * s, -20 * s, 0], { ray: 'organic', k: 0.014 });
      g.add(cyl(15 * s, 12), null, [t * 58 * s, -20 * s, 0], { rot: [Math.PI / 2, 0, 0], ray: 'metal', k: 0.06 });
    }
    put(b, g, x, y, r, 20);
  },
  mug(b, x, y, r, s) {
    const g = new Bag();
    g.add(cyl(32 * s, 76 * s, 28 * s), null, [0, 0, 0], { ray: 'mixed', k: 0.022, wall: 6 });
    g.add(new THREE.TorusGeometry(20 * s, 5 * s, 14, 40), null, [40 * s, 2, 0], { ray: 'mixed', k: 0.035 });
    put(b, g, x, y, r, 20);
  },
  bottle(b, x, y, r, s) {
    const prof = [[0, -84], [26, -84], [28, -78], [28, 34], [24, 50], [14, 60], [14, 74], [18, 75], [18, 94], [0, 94]].map((p) => new THREE.Vector2(p[0] * s, p[1] * s));
    const g = new Bag();
    g.add(new THREE.LatheGeometry(prof, 48), null, [0, 0, 0], { ray: 'metal', k: 0.018, wall: 5 });
    g.add(cyl(23 * s, 88 * s), null, [0, -34 * s, 0], { ray: 'organic', k: 0.009 });
    put(b, g, x, y, r, 0);
  },
  keys(b, x, y, r, s) {
    const g = new Bag();
    g.add(new THREE.TorusGeometry(18 * s, 2.4 * s, 12, 40), null, [0, 26 * s, 0], { ray: 'metal', k: 0.12 });
    [-0.5, 0.05, 0.6].forEach((a, i) => {
      const k = new Bag();
      k.add(cyl(13 * s, 4), null, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], ray: 'metal', k: 0.14 });
      k.add(box(8 * s, 46 * s, 4, 1), null, [0, -32 * s, 0], { ray: 'metal', k: 0.14 });
      for (let t = 0; t < 3; t++) k.add(box(7 * s, 5 * s, 4, 1), null, [6 * s, (-32 - t * 9) * s, 0], { ray: 'metal', k: 0.14 });
      put(g, k, Math.sin(a) * 18 * s, 8 * s, a, i * 5);
    });
    put(b, g, x, y, r, 30);
  },
  phone(b, x, y, r, s) {
    const g = new Bag();
    g.add(box(62 * s, 124 * s, 9, 4), null, [0, 0, 0], { ray: 'mixed', k: 0.035 });
    g.add(box(44 * s, 66 * s, 5, 2), null, [0, -14 * s, 0], { ray: 'metal', k: 0.06 });
    for (const t of [0, 1]) g.add(cyl(8 * s, 8), null, [-16 * s, (46 - t * 20) * s, 3], { rot: [Math.PI / 2, 0, 0], ray: 'metal', k: 0.1 });
    put(b, g, x, y, r, 24);
  },
  umbrella(b, x, y, r, s) {
    const g = new Bag();
    g.add(cyl(3.5, 230 * s), null, [0, 0, 0], { rot: [0, 0, Math.PI / 2], ray: 'metal', k: 0.1 });
    for (let i = 0; i < 6; i++) g.add(cyl(1.6, 170 * s), null, [16 * s, Math.sin(i * 1.05) * 11 * s, Math.cos(i * 1.05) * 11], { rot: [0, 0, Math.PI / 2 + (i - 2.5) * 0.02], ray: 'metal', k: 0.14 });
    g.add(cyl(15 * s, 176 * s, 9 * s), null, [16 * s, 0, 0], { rot: [0, 0, Math.PI / 2], ray: 'organic', k: 0.013 });
    g.add(arc(15 * s, 5 * s), null, [-118 * s, -15 * s, 0], { rot: [0, 0, Math.PI / 2], ray: 'organic', k: 0.03 });
    put(b, g, x, y, r, 30);
  },
};
function put(to, bag, x, y, r, z) {
  if (to.solid.children.length) bag.ray.traverse((m) => m.userData.k?.multiplyScalar(0.55));
  bag.ray.position.set(x, y, z);
  bag.ray.rotation.set(0.05, 0.1, r);
  to.ray.add(bag.ray);
}
const PACK = {
  frontend: { l: [['laptop', -150, 150, 0.08, 1.15], ['headphones', 205, 180, -0.35, 1], ['charger', 60, 80, 0.3, 1], ['bottle', 205, 85, 1.5, 0.7]], p: [['laptop', -20, 200, 0.12, 0.86], ['headphones', 60, 110, -0.3, 0.85], ['charger', -70, 85, 0.2, 0.7]] },
  backend: { l: [['laptop', 140, 160, -0.06, 1.2], ['mug', -230, 100, 0.12, 1.05], ['charger', -90, 200, -0.3, 1.1], ['charger', 180, 75, 0.1, 0.8]], p: [['laptop', 10, 215, -0.08, 0.86], ['mug', 55, 90, 0.12, 0.9], ['charger', -70, 100, -0.3, 0.8]] },
  mobile: { l: [['phone', -190, 170, 0.2, 1], ['keys', 215, 120, -0.4, 1.15], ['bottle', 60, 150, 0.1, 1], ['phone', -90, 100, 1.4, 0.85], ['charger', 130, 230, 0.2, 0.8]], p: [['phone', -70, 190, 0.15, 0.95], ['keys', 75, 110, -0.4, 1], ['bottle', 60, 200, 0.12, 0.8], ['charger', -70, 80, 0.1, 0.65]] },
  tools: { l: [['umbrella', 90, 90, 0.08, 1.2], ['laptop', -140, 140, 0.05, 0.95], ['charger', 170, 170, -0.2, 1], ['keys', 10, 170, 0.5, 0.9]], p: [['umbrella', 5, 75, 0.1, 0.8], ['charger', -70, 150, -0.2, 0.8], ['phone', 70, 160, -0.2, 0.85]] },
};

/* ---------- light ---------- */
/** A dark hall with a few big softboxes; this is what metal and lacquer reflect */
function makeEnvironment() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x323d38);
  const panel = (w, h, x, y, z, power, tint = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  panel(9, 3, 0, 8, 3, 7);
  panel(2.2, 7, -8, 2, 4, 5, '#dff3ea');
  panel(1.4, 7, 8, 2, 3, 6, '#ffe6d6');
  panel(12, 3.4, 0, 1.2, 9, 1.15);
  panel(5, 0.5, -2, 3.6, 8, 5);
  panel(12, 6, 0, -7, 2, 0.35);
  return new THREE.PMREMGenerator(renderer).fromScene(s, 0.03).texture;
}
const environment = makeEnvironment();

const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = (frag, uniforms, extra = {}) =>
  new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 v; ${frag}`, depthTest: false, depthWrite: false, ...extra }));
const drawQuad = (q, target) => {
  const s = new THREE.Scene();
  s.add(q);
  renderer.setRenderTarget(target);
  renderer.render(s, quadCam);
};
const floatTarget = (w, h, depth) => new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, depthBuffer: depth, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });

/** Screen-parallel camera; `frame` is [left, right, bottom, top] in design pixels around the point (0,0,0) */
function camera(frame) {
  const c = new THREE.OrthographicCamera(frame[0], frame[1], frame[3], frame[2], 1, 4000);
  c.position.set(0, Math.sin(PITCH) * 2000, Math.cos(PITCH) * 2000);
  c.lookAt(0, 0, 0);
  return c;
}

/** Averages many renders with the lamps moved around, which gives soft shadows, contact shadows and smooth edges */
async function photo(group, frame, scale, { shadowFloor = true, samples = 96, env = 0.62, sun = 1, reach = 520, view, keyAt = [-230, 1050, 820], keyTint = '#fff4ea', skyTint = '#dcefe6', skyPower = 1.5 * sun } = {}) {
  const w = Math.round((frame[1] - frame[0]) * scale), h = Math.round((frame[3] - frame[2]) * scale);
  renderer.setPixelRatio(1);
  renderer.setSize(w, h);
  const cam = view?.cam ?? camera(frame);
  const scene = new THREE.Scene();
  scene.environment = environment;
  scene.environmentIntensity = env;
  scene.add(group);
  if (shadowFloor) {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(3000, 230), new THREE.ShadowMaterial({ opacity: 0.7 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
  }
  const lamp = (color, power) => {
    const l = new THREE.DirectionalLight(color, power);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    Object.assign(l.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 3000 });
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 1.2;
    scene.add(l, l.target);
    l.target.position.set(0, 140, 0);
    return l;
  };
  const key = lamp(keyTint, 2.5 * sun), sky = lamp(skyTint, skyPower);
  const one = floatTarget(w, h, true), sum = floatTarget(w, h, false);
  renderer.setRenderTarget(sum);
  renderer.setClearColor(0, 0);
  renderer.clear();
  const add = quad('uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, v); }', { t: { value: one.texture } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, transparent: true });
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  for (let i = 1; i <= samples; i++) {
    view?.move?.(halton(i, 19), halton(i, 23));
    cam.setViewOffset(w, h, halton(i, 2) - 0.5, halton(i, 3) - 0.5, w, h);
    key.position.set(keyAt[0] + (halton(i, 5) - 0.5) * 380, keyAt[1] + (halton(i, 7) - 0.5) * 200, keyAt[2] + (halton(i, 11) - 0.5) * 420);
    const a = halton(i, 13) * Math.PI * 2, z = 0.12 + halton(i, 17) * 0.88, rr = Math.sqrt(1 - z * z);
    sky.position.set(Math.cos(a) * rr * 1200, 140 + z * 1200, Math.sin(a) * rr * 1200 + 250);
    renderer.autoClear = true;
    renderer.setRenderTarget(one);
    renderer.render(scene, cam);
    renderer.autoClear = false;
    drawQuad(add, sum);
    if (i % 16 === 0) await new Promise((r) => setTimeout(r));
  }
  renderer.autoClear = true;
  // Filmic curve, then sRGB, on un-premultiplied colour
  drawQuad(
    quad(`uniform sampler2D t; uniform float n;
      vec3 film(vec3 x){ x *= .92; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      void main(){ vec4 c = texture2D(t, v) / n; float a = clamp(c.a, 0., 1.); vec3 k = film(c.rgb / max(a, 1e-4)); k = pow(k, vec3(1. / 2.2)); gl_FragColor = vec4(k * a, a); }`, { t: { value: sum.texture }, n: { value: samples } }),
    null
  );
  const url = renderer.domElement.toDataURL('image/png');
  one.dispose();
  sum.dispose();
  return url;
}

/** Real X-ray: add up how much material lies on each ray, then let every colour fade with it */
function xray(group, frame, scale) {
  const w = Math.round((frame[1] - frame[0]) * scale), h = Math.round((frame[3] - frame[2]) * scale), ss = 2;
  renderer.setSize(w, h);
  const cam = camera(frame), scene = new THREE.Scene();
  scene.add(group);
  group.traverse((m) => {
    if (!m.isMesh) return;
    m.material = new THREE.ShaderMaterial({
      uniforms: { k: { value: m.userData.k } }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: 'varying float d; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); d = -p.z - 2000.; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying float d; uniform vec3 k; void main(){ gl_FragColor = vec4((gl_FrontFacing ? -d : d) * k, 0.); }',
    });
  });
  const sum = floatTarget(w * ss, h * ss, false);
  renderer.setRenderTarget(sum);
  renderer.setClearColor(0, 0);
  renderer.render(scene, cam);
  drawQuad(
    quad(`uniform sampler2D t; uniform vec2 px;
      void main(){ vec3 c = vec3(0.); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) c += exp(-max(texture2D(t, v + (vec2(x, y) - .5) * px).rgb, 0.));
        c = pow(c / 4., vec3(.92)); float a = 1. - min(c.r, min(c.g, c.b)); gl_FragColor = vec4(c - (1. - a), a); }`, { t: { value: sum.texture }, px: { value: new THREE.Vector2(1 / (w * ss), 1 / (h * ss)) } }),
    null
  );
  const url = renderer.domElement.toDataURL('image/png');
  sum.dispose();
  return url;
}

/* ---------- belt and machine ---------- */
function belt(width) {
  const b = new Bag();
  b.add(new THREE.BoxGeometry(width * 3, 10, 226), M.rubber, [0, -5, 0]);
  const n = Math.round(width / 83), step = width / n;
  for (let i = -n * 1.5; i <= n * 1.5; i++) b.add(new THREE.BoxGeometry(2.2, 1.5, 222), M.black, [(i + 0.5) * step, 0.6, 0]);
  b.add(box(width * 3, 34, 16, 5), M.alu, [0, -22, 122]);
  b.add(box(width * 3, 7, 5, 2), M.black, [0, -20, 130]);
  for (let i = -n * 1.5; i <= n * 1.5; i++) b.add(cyl(4.5, 5), M.steel, [i * step + step / 4, -33, 130], { rot: [Math.PI / 2, 0, 0] });
  return b.solid;
}
/** The window's edge lies at z = 0, so it lands exactly on the given pixels */
function machine(w, h, edge, hood) {
  const b = new Bag(), c = Math.cos(PITCH), H = h / c;
  const s = roundRect(w + edge * 2, H + edge + hood, 40, 26);
  s.holes.push(new THREE.Path(roundRect(w, H, 22, 22).getPoints(24).map((p) => new THREE.Vector2(p.x, p.y + (edge - hood) / 2))));
  const g = new THREE.ExtrudeGeometry(s, { depth: 70, bevelEnabled: true, bevelSize: 5, bevelThickness: 6, bevelSegments: 6, curveSegments: 24 });
  g.translate(0, (hood - edge) / 2, -76);
  // Bevel grows into the hole; open it up again by the same amount
  b.add(g, M.machine, [0, 0, 0]);
  const top = H / 2 + hood / 2, bolt = (x, y) => {
    b.add(cyl(6.5, 4), M.steel, [x, y, 1], { rot: [Math.PI / 2, 0, 0] });
    b.add(new THREE.CylinderGeometry(3.4, 3.4, 3, 6), M.black, [x, y, 2.4], { rot: [Math.PI / 2, 0, 0] });
  };
  for (const x of [-1, 1]) {
    bolt(x * (w / 2 + edge / 2 - 2), top - 2);
    bolt(x * (w / 2 + edge / 2 - 2), -H / 2 - edge / 2 + 4);
    if (edge > 16) bolt(x * (w / 2 + edge / 2), 0);
  }
  for (const x of [-1, 1]) {
    b.add(box(78, 60, 150, 10), M.machine, [x * (w / 2 + edge + 28), H / 2 + hood / 2 - 24, -90]);
    b.add(box(70, 7, 156, 3), M.alu, [x * (w / 2 + edge + 28), H / 2 + hood / 2 - 56, -88]);
  }
  b.label('SAYED.DEV', '#9db3a9', 0, top, 0.8, 200, hood > 40 ? 18 : 14);
  if (w > 400) {
    b.add(cyl(15, 5), M.steel, [w / 2 - 40, top, 2], { rot: [Math.PI / 2, 0, 0] });
    b.add(cyl(10, 12, 11), M.orange, [w / 2 - 40, top, 6], { rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 9; i++) b.add(box(5, 20, 4, 1.8), M.black, [-w / 2 + 26 + i * 11, top, 0], { rot: [0, 0, -0.3] });
  }
  return b.solid;
}

/* ---------- shot list ---------- */
const FRAME = { l: [-390, 390, -46, 384], p: [-200, 200, -46, 384] };
const SIZE = { l: [600, 270], p: [272, 262] };
window.shots = {
  names: [...Object.keys(BAGS).flatMap((k) => ['l', 'p'].flatMap((v) => [`${k}-${v}`, `${k}-${v}-xray`])), 'belt-l', 'belt-p', 'machine-l', 'machine-p'],
  async take(name, samples) {
    const [kind, v, ray] = name.split('-');
    if (kind === 'belt') { const w = v === 'l' ? 830 : 430; return photo(belt(w), [-w / 2, w / 2, -62, 24], 2, { shadowFloor: false, samples }); }
    if (kind === 'machine') {
      const [w, h, e, t] = v === 'l' ? [692, 490, 26, 46] : [334, 476, 15, 34];
      return photo(machine(w, h, e, t), [-w / 2 - e - 74, w / 2 + e + 74, -h / 2 - e - 12, h / 2 + t + 42], v === 'l' ? 2 : 2.5, { shadowFloor: false, samples });
    }
    const b = new Bag();
    BAGS[kind](b, ...SIZE[v]);
    const scale = v === 'l' ? 2 : 2.5;
    if (!ray) return photo(b.solid, FRAME[v], scale, { samples });
    for (const [thing, x, y, r, s] of PACK[kind][v]) THINGS[thing](b, x, y, r, s);
    return xray(b.ray, FRAME[v], scale);
  },
};
document.fonts.load('800 40px Archivo').then(() => (window.ready = true));

export { THREE, PITCH, Bag, M, phys, box, cyl, tube, arc, roundRect, pillow, photo, noiseTexture, grain, scuffs };
