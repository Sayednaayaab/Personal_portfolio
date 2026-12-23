"""Builds the hero landscape: a sharp forest photo rising out of pale mist.

python3 scripts/hero/forest.py <photo> <out dir>
Photo: Joshua Kettle, https://unsplash.com/photos/DhT_Mm14-34 (Unsplash License)
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

photo, out = sys.argv[1:3]
W, H = 3200, 2163
TOP = 0.235  # where the photo starts, as a share of the height

src = Image.open(photo).convert('RGB')
src = src.resize((W, round(W * src.height / src.width)), Image.LANCZOS)
src = src.filter(ImageFilter.UnsharpMask(1.1, 45, 2))
top = round(H * TOP)
rows = min(src.height, H - top)
f = np.asarray(src, np.float32)[:rows] / 255


def soft(a, r):
    """Blur a 0..1 map; done small because only the broad shape matters"""
    k = 8
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
    im = im.resize((im.width // k, im.height // k), Image.BOX).filter(ImageFilter.GaussianBlur(r / k))
    return np.asarray(im.resize((a.shape[1], a.shape[0]), Image.BICUBIC), np.float32) / 255


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# Lift the haze: stretch contrast against the broad surroundings
small = src.resize((W // 8, src.height // 8), Image.BOX).filter(ImageFilter.GaussianBlur(14)).resize(src.size, Image.BICUBIC)
wide = np.asarray(small, np.float32)[:rows] / 255
f = np.clip(f + (f - wide) * 0.5, 0, 1)

# Daylight grade: the photo is dusk-blue, the portrait was shot under bright cloud
f = f * np.array([1.05, 1.06, 0.93], np.float32)
f = np.clip(f, 0, 1) ** 0.86
lum = (f @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]
f = np.clip(lum + (f - lum) * 1.4, 0, 1)
f = np.clip(f + (f - 0.5) * 0.10, 0, 1)

# Mist: thick at the top, thinner over near (greener) crowns so they stand out against it
near = soft(np.clip((f[..., 1] - f[..., 2]) * 5 + 0.25, 0, 1), 28)
y = np.linspace(0, rows / src.height, rows, dtype=np.float32)[:, None]
rng = np.random.default_rng(7)
noise = Image.fromarray((rng.random((5, 9)) * 255).astype('uint8')).resize((W, rows), Image.BICUBIC)
noise = np.asarray(noise, np.float32) / 255 - 0.5
edge = y + noise * 0.10 + near * 0.13
m = 1 - smooth(0.04, 0.23, edge) * smooth(0.0, 0.13, y + noise * 0.05)  # always solid mist where the photo begins
m = m[..., None]

# Same pale cloud as in the portrait's own photo
v = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
fog = np.broadcast_to((np.array([224, 230, 232]) * (1 - v) + np.array([232, 235, 236]) * v) / 255, (H, W, 3)).astype(np.float32)

full = fog.copy()
full[top:top + rows] = f * (1 - m) + fog[top:top + rows] * m
full += (rng.random(full.shape[:2])[..., None] - 0.5) / 255
img = Image.fromarray((np.clip(full, 0, 1) * 255 + 0.5).astype('uint8'))

img.save(f'{out}/forest.webp', quality=62, method=6)
# Tall screens only ever see the middle, so they get that part at full detail
cut = round(W * 0.56)
x = (W - cut) // 2
img.crop((x, 0, x + cut, H)).resize((1500, round(1500 * H / cut)), Image.LANCZOS).save(f'{out}/forest-tall.webp', quality=62, method=6)
