"""Pictures for the contact email (api/_emailTemplate.js). Email clients need JPEG and GIF, not WebP or CSS animation.
Run from the project folder: python3 scripts/email/make.py"""
from PIL import Image, ImageDraw

SIGNAL, INK, DASH = (255, 102, 36), (14, 32, 25), (147, 165, 157)

# The runway from the home page, cropped to the sky, the hills and the lights
photo = Image.open('public/runway.webp').convert('RGB')
k = photo.width / 1426
photo.crop((int(150 * k), int(222 * k), int(1410 * k), int(642 * k))).resize((1200, 400), Image.LANCZOS).save('public/email/runway.jpg', quality=80, optimize=True, progressive=True)

# The jet from the project passes, flying from the sender to Sayed. It ends landed, and the first picture shows that
# too, because Outlook on Windows only ever shows the first one.
JET = [(50, 0), (47, -3), (42, -4.6), (36, -5), (16, -5), (-13, -47), (-19, -48), (-9, -5), (-34, -4.5), (-46, -17), (-51, -17), (-46, -2)]
JET += [(x, -y) for x, y in reversed(JET[1:])]
W, H, UP = 1096, 76, 3
A, B, Y = 14, W - 14, H / 2


def frame(p):
    im = Image.new('RGBA', (W * UP, H * UP), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    dot = lambda x, r, c: d.ellipse([(x - r) * UP, (Y - r) * UP, (x + r) * UP, (Y + r) * UP], fill=c)
    x = A + 52 + (B - A - 104) * p
    for i in range(int((B - A) / 14)):
        u = A + 26 + i * 14
        if x + 40 < u < B - 20:
            dot(u, 3, DASH)
    if x - 44 > A:
        d.rounded_rectangle([A * UP, (Y - 3) * UP, (x - 44) * UP, (Y + 3) * UP], radius=3 * UP, fill=SIGNAL)
    dot(A, 12, SIGNAL)
    dot(B, 12, SIGNAL if p >= 1 else DASH)
    s = 0.66
    d.polygon([((x + a * s) * UP, (Y + b * s) * UP) for a, b in JET], fill=SIGNAL)
    im = im.resize((W, H), Image.LANCZOS)
    # A GIF pixel is either there or not, so soft edges are decided here
    solid = im.getchannel('A').point(lambda v: 255 if v > 110 else 0)
    flat = Image.new('P', (W, H), 0)
    flat.putpalette([0, 0, 0, *SIGNAL, *DASH] + [0] * (768 - 9))
    r = im.convert('RGB').getchannel('R')
    flat.paste(1, mask=Image.composite(r.point(lambda v: 255 if v > 200 else 0), Image.new('L', (W, H)), solid))
    flat.paste(2, mask=Image.composite(r.point(lambda v: 255 if v <= 200 else 0), Image.new('L', (W, H)), solid))
    return flat


N = 44
ease = lambda t: t * t * (3 - 2 * t)
frames = [frame(1)] + [frame(ease(i / N)) for i in range(N + 1)]
frames[0].save('public/email/route.gif', save_all=True, append_images=frames[1:], duration=[500] + [50] * N + [1600], loop=2, transparency=0, disposal=2, optimize=False)
