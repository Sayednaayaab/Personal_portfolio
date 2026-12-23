"""Builds the hero landscape: an airport at sunset, cleaned up and graded to the site's colours.

python3 scripts/hero/runway.py <photo> <out dir>
Photo: Ryuta, https://unsplash.com/photos/0m4xSQuTorc (Unsplash License)
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

photo, out = sys.argv[1:3]
W = 3200
GROUND = np.array([10, 22, 17], np.float32) / 255  # --background
im = Image.open(photo).convert('RGB')
im = im.resize((W, round(W * im.height / im.width)), Image.LANCZOS)
H = im.height
f = np.asarray(im, np.float32) / 255
y = np.linspace(0, 1, H, dtype=np.float32)[:, None]


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def box(a, r):
    """Mean over a (2r+1) square, for each channel"""
    p = np.pad(a.astype(np.float64), [(r + 1, r), (r + 1, r)] + [(0, 0)] * (a.ndim - 2), 'edge')
    c = p.cumsum(0).cumsum(1)
    n = 2 * r + 1
    return ((c[n:, n:] - c[:-n, n:] - c[n:, :-n] + c[:-n, :-n]) / n**2).astype(np.float32)


def clean(a, r, eps):
    """Guided filter steered by brightness: flattens grain, keeps edges"""
    g = box(a @ np.array([0.3, 0.59, 0.11], np.float32), 2)[..., None]
    mg, ma = box(g, r), box(a, r)
    k = (box(g * a, r) - mg * ma) / (box(g * g, r) - mg * mg + eps)
    return box(k, r) * g + box(ma - k * mg, r)


# The photo's own little plane would fight with the animated one: fill it from the sky either side
px, py = round(0.5245 * W), round(0.408 * H)
bw, bh = 40, 24
box_ = f[py - bh:py + bh, px - bw:px + bw]
left = f[py - bh:py + bh, px - bw - 30:px - bw].mean(1, keepdims=True)
right = f[py - bh:py + bh, px + bw:px + bw + 30].mean(1, keepdims=True)
t = np.linspace(0, 1, bw * 2, dtype=np.float32)[None, :, None]
box_[:] = left * (1 - t) + right * t

# Outline of the hills: the first row, going down, where it gets dark and stays dark
lum = box(f @ np.array([0.3, 0.59, 0.11], np.float32), 3)
top = round(0.59 * H)
dark = lum[top:round(0.72 * H)] < 0.2
ridge = top + np.where(dark.any(0), dark.argmax(0), dark.shape[0])
rows = np.arange(H)[:, None]
land = np.clip((rows - ridge[None, :]) / 3 + 0.5, 0, 1).astype(np.float32)[..., None]

sky = clean(clean(f, 14, 0.004), 10, 0.0015)
low = clean(f, 5, 0.0008)
glow = smooth(0.16, 0.42, f.max(2))[..., None]  # lamps stay exactly as shot
low = low * (1 - glow) + f * glow

# Sky: pink and violet become apricot, and the band behind the name is lifted so the letters read
r, g, b = sky[..., 0], sky[..., 1], sky[..., 2]
over = np.clip(b - g, 0, 1)
sky = np.stack([r + over * 0.25, g + over * 0.42, b - over * 0.3], -1)
l = (sky @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]
cream = np.array([1.0, 0.905, 0.76], np.float32)
gold = np.array([1.0, 0.80, 0.52], np.float32)
tone = cream + (gold - cream) * smooth(0.34, 0.62, y)[..., None]
lift = (0.62 - 0.42 * smooth(0.36, 0.63, y))[..., None]
sky = np.clip(sky * np.array([1.17, 1.1, 1.04], np.float32), 0, 1)
sky = sky * (1 - lift) + tone * (0.72 + 0.4 * l) * lift

# Hills and airfield: navy moves towards the site's forest green, black settles on the page colour
r, g, b = low[..., 0], low[..., 1], low[..., 2]
cold = np.clip(b - np.maximum(r, g), 0, 1)
low = np.stack([r, g + cold * 0.55, b - cold * 0.45], -1)
low = np.clip(low * (1 + 0.25 * glow), 0, 1)
low = GROUND * 0.9 + low * (1 - GROUND)

pic = np.clip(sky * (1 - land) + low * land, 0, 1)
fade = smooth(0.87, 0.97, y)[..., None]
pic = pic * (1 - fade) + GROUND * fade
rng = np.random.default_rng(3)


def save(a, name, q):
    a = a + (rng.random(a.shape[:2])[..., None] - 0.5) / 255
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype('uint8')).save(f'{out}/{name}.webp', quality=q, method=6)


def scale(a, w, h):
    return np.asarray(Image.fromarray((a * 255 + 0.5).astype('uint8')).resize((w, h), Image.LANCZOS), np.float32) / 255


# Wide: hills at 0.487 of the height
wide = np.concatenate([pic[round(0.06 * H):], np.broadcast_to(GROUND, (round(0.25 * H), W, 3))]).astype(np.float32)
save(wide, 'runway', 88)

# Tall: hills at 0.347, airfield close beneath, sky stretched to fill above
w, h = 1500, 1850
s = scale(pic, w, round(H * w / W))
cut = round(0.60 * s.shape[0])
ridge_at = round(0.347 * h)
upper = scale(s[round(0.2 * s.shape[0]):cut], w, ridge_at - round(0.04 * s.shape[0]))
tall = np.concatenate([upper, s[cut:]])
tall = np.concatenate([tall, np.broadcast_to(GROUND, (h - len(tall), w, 3))]).astype(np.float32)
save(tall, 'runway-tall', 86)
