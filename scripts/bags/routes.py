"""Packs the route map photos for the site: python3 scripts/bags/routes.py <folder with l.png, p.png, jet.png>"""
import os, sys
import numpy as np
from PIL import Image

src, out = sys.argv[1], 'public/routes'
os.makedirs(out, exist_ok=True)
for n in 'lp':
    Image.open(f'{src}/{n}.png').convert('RGB').save(f'{out}/islands-{n}.webp', quality=80, method=6)
p = np.asarray(Image.open(f'{src}/jet.png')).copy()
p[p[..., 3] < 14] = 0
Image.fromarray(p).save(f'{out}/jet.webp', quality=80, alpha_quality=70, method=6)
for f in sorted(os.listdir(out)): print(f, os.path.getsize(f'{out}/{f}') // 1024, 'KB')
