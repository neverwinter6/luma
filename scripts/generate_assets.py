from pathlib import Path
from PIL import Image, ImageDraw
import math

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
PUBLIC = ROOT / "public"
ASSETS.mkdir(exist_ok=True)
PUBLIC.mkdir(exist_ok=True)

BLACK = (7, 7, 7)
WHITE = (255, 255, 255)


def star_points(cx, cy, outer, inner, points=4):
    pts = []
    for i in range(points * 2):
        angle = -math.pi / 2 + i * math.pi / points
        r = outer if i % 2 == 0 else inner
        pts.append((cx + math.cos(angle) * r, cy + math.sin(angle) * r))
    return pts


def draw_star(draw, cx, cy, outer, color=BLACK):
    draw.polygon(star_points(cx, cy, outer, outer * 0.48), fill=color)


def app_icon(size=1024):
    image = Image.new("RGB", (size, size), BLACK)
    draw = ImageDraw.Draw(image)
    inset = int(size * 0.21)
    radius = int(size * 0.12)
    draw.rounded_rectangle(
        (inset, inset, size - inset, size - inset),
        radius=radius,
        fill=WHITE,
    )
    draw_star(draw, size // 2, size // 2, int(size * 0.19))
    return image


icon = app_icon()
icon.save(ASSETS / "icon.png")
icon.save(PUBLIC / "icon-512.png")
icon.resize((192, 192), Image.LANCZOS).save(PUBLIC / "icon-192.png")

# Adaptive foreground: transparent, white keycap + black spark inside safe zone.
fg = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
fd = ImageDraw.Draw(fg)
fd.rounded_rectangle((222, 222, 802, 802), radius=110, fill=WHITE)
draw_star(fd, 512, 512, 190)
fg.save(ASSETS / "android-icon-foreground.png")

Image.new("RGB", (1024, 1024), BLACK).save(ASSETS / "android-icon-background.png")

mono = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
md = ImageDraw.Draw(mono)
draw_star(md, 512, 512, 250, (255, 255, 255, 255))
mono.save(ASSETS / "android-icon-monochrome.png")

# Splash icon
splash = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
sd = ImageDraw.Draw(splash)
sd.rounded_rectangle((212, 212, 812, 812), radius=120, fill=WHITE)
draw_star(sd, 512, 512, 190)
splash.save(ASSETS / "splash-icon.png")

# Favicon
fav = app_icon(256)
fav.save(ASSETS / "favicon.png")
fav.resize((180, 180), Image.LANCZOS).save(PUBLIC / "apple-touch-icon.png")

# In-app web icon
web = app_icon(512)
web.save(ASSETS / "web-icon.png")

print("Generated dark Grok Bot-style app icons and PWA icons")
