"""The view from the flight deck: the hero runway with the dark hillside squeezed, so sunset and runway lights share a low window.

python3 scripts/hero/cockpit.py   (reads public/runway.webp, writes public/cockpit/view.webp)
"""
import numpy as np
from PIL import Image

im = np.asarray(Image.open('public/runway.webp').convert('RGB'), np.float32)
H, W = im.shape[:2]
unit = W / 1400
# How many source rows go into each output row, from sky to hills to airfield
src = np.arange(0, 650 * unit)
squeeze = np.interp(src / unit, [0, 405, 440, 505, 528, 650], [2, 2, 3, 3, 1, 1])
out_y = np.cumsum(1 / squeeze)
rows = np.interp(np.arange(int(out_y[-1])), out_y, src)
# Average the rows that fall together, which keeps the hills free of jaggies
c = np.concatenate([np.zeros((1, W, 3)), im.astype(np.float64).cumsum(0)])
def upto(y):
    y = np.clip(y, 0, H - 1); k = y.astype(int)
    return c[k] + (y - k)[:, None, None] * im[k]
edge = np.concatenate([rows, [rows[-1] + 1]])
pic = (upto(edge[1:]) - upto(edge[:-1])) / np.diff(edge)[:, None, None]
w = 2600
out = Image.fromarray(np.clip(pic + 0.5, 0, 255).astype('uint8')).resize((w, round(len(pic) * w / W)), Image.LANCZOS)
out.save('public/cockpit/view.webp', quality=86, method=6)
print(out.size)
