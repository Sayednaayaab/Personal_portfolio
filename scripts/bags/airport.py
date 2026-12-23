"""Cuts the airport photos for the site: python3 scripts/bags/airport.py <folder with off.png, on.png, plane.png>"""
import math, os, sys
import numpy as np
from PIL import Image

src, out = sys.argv[1], 'public/airport'
os.makedirs(out, exist_ok=True)
K, SIN, COS, FAR, AIM = 1.6, math.sin(math.radians(35)), math.cos(math.radians(35)), 2600, -94
SITES = dict(code=(-480, -270), consulting=(-160, -270), android=(160, -270), deploy=(480, -270), shopping=(-480, 85), backend=(-160, 85), ai=(160, 85), automation=(480, 85))
Image.open(f'{src}/off.png').convert('RGB').save(f'{out}/field.webp', quality=84, method=6)
lit = Image.open(f'{src}/on.png').convert('RGB')
W, F = round(360 * K), 44 * K
gx = np.clip(np.minimum(np.arange(W), W - 1 - np.arange(W)) / F, 0, 1)
soft = lambda t: t * t * (3 - 2 * t)
for name, (x, z) in SITES.items():
    # The front row stops short of the lights of the building behind it
    up, edge = (240, 44) if z < 0 else (130, 16)
    H = round((up + 100) * K)
    y = np.arange(H)
    gy = np.clip(np.minimum(y / (edge * K), (H - 1 - y) / F), 0, 1)
    mask = Image.fromarray((soft(gy)[:, None] * soft(gx)[None] * 255).astype('uint8'))
    d = z + 45 - AIM
    s = FAR / (FAR - d * COS)
    left, top = round((900 + x * s - 180) * K), round((305 + d * SIN * s - up) * K)
    crop = lit.crop((left, top, left + W, top + H))
    crop.putalpha(mask)
    crop.save(f'{out}/{name}.webp', quality=82, method=6)
p = np.asarray(Image.open(f'{src}/plane.png').resize((1760, 1440), Image.LANCZOS)).copy()
p[p[..., 3] < 14] = 0  # shadow too faint to see, but not to store
Image.fromarray(p).save(f'{out}/plane.webp', quality=80, alpha_quality=70, method=6)
for f in sorted(os.listdir(out)): print(f, os.path.getsize(f'{out}/{f}') // 1024, 'KB')
