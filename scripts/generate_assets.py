from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
PUBLIC = ROOT / "public"
ASSETS.mkdir(exist_ok=True)
PUBLIC.mkdir(exist_ok=True)

ORANGE = (245, 80, 54)
BLACK = (12, 12, 12)
CREAM = (244, 244, 239)
WHITE = (255, 255, 255)


def star_points(cx, cy, outer, inner, points=4):
    pts = []
    import math

    for i in range(points * 2):
        angle = -math.pi / 2 + i * math.pi / points
        r = outer if i % 2 == 0 else inner
        pts.append((cx + math.cos(angle) * r, cy + math.sin(angle) * r))
    return pts


def draw_mark(base, cx, cy, outer, color=BLACK):
    d = ImageDraw.Draw(base)
    d.polygon(star_points(cx, cy, outer, outer * 0.48), fill=color)


# App icon: flat orange field with black spark.
icon = Image.new("RGB", (1024, 1024), ORANGE)
draw_mark(icon, 512, 512, 250)
icon.save(ASSETS / "icon.png")

# Android adaptive foreground: transparent, black mark in safe zone.
fg = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
draw_mark(fg, 512, 512, 215)
fg.save(ASSETS / "android-icon-foreground.png")

bg = Image.new("RGB", (1024, 1024), ORANGE)
bg.save(ASSETS / "android-icon-background.png")

mono = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
draw_mark(mono, 512, 512, 260, (255, 255, 255, 255))
mono.save(ASSETS / "android-icon-monochrome.png")

# Splash: orange tile with black spark on transparent.
splash = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
sd = ImageDraw.Draw(splash)
sd.rounded_rectangle((212, 212, 812, 812), radius=120, fill=ORANGE)
draw_mark(splash, 512, 512, 210)
splash.save(ASSETS / "splash-icon.png")

# Favicon
fav = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
fd = ImageDraw.Draw(fav)
fd.rounded_rectangle((0, 0, 255, 255), radius=52, fill=ORANGE)
draw_mark(fav, 128, 128, 64)
fav.save(ASSETS / "favicon.png")

# Web icons
web = Image.new("RGB", (512, 512), ORANGE)
draw_mark(web, 256, 256, 125)
web.save(ASSETS / "web-icon.png")
web.save(PUBLIC / "icon-512.png")
web.resize((192, 192), Image.LANCZOS).save(PUBLIC / "icon-192.png")

apple = Image.new("RGB", (180, 180), ORANGE)
draw_mark(apple, 90, 90, 44)
apple.save(PUBLIC / "apple-touch-icon.png")

print("Generated Groq-style app icons and PWA icons")
