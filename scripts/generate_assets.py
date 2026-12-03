from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
PUBLIC = ROOT / "public"
ASSETS.mkdir(exist_ok=True)
PUBLIC.mkdir(exist_ok=True)

BLACK = (7, 7, 7)
WHITE = (255, 255, 255)
LIME = (184, 246, 93)


def draw_capsule(draw, p1, p2, width, fill):
    draw.line((p1, p2), fill=fill, width=width)
    r = width / 2
    for x, y in (p1, p2):
        draw.ellipse((x - r, y - r, x + r, y + r), fill=fill)


def draw_luma_mark(draw, cx, cy, scale, color=BLACK, dot_color=LIME):
    # Angular L with rounded ends.
    x = cx - 0.095 * scale
    y_top = cy - 0.175 * scale
    y_bottom = cy + 0.145 * scale
    x_right = cx + 0.11 * scale
    width = max(14, int(0.05 * scale))
    draw_capsule(draw, (x, y_top), (x, y_bottom), width, color)
    draw_capsule(draw, (x, y_bottom), (x_right, y_bottom), width, color)
    # Orbital dot.
    dot_r = 0.053 * scale
    dot = (cx + 0.19 * scale, cy - 0.185 * scale)
    draw.ellipse(
        (dot[0] - dot_r, dot[1] - dot_r, dot[0] + dot_r, dot[1] + dot_r),
        fill=dot_color,
    )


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
    draw_luma_mark(draw, size // 2, size // 2, size)
    return image


icon = app_icon()
icon.save(ASSETS / "icon.png")
icon.save(PUBLIC / "icon-512.png")
icon.resize((192, 192), Image.LANCZOS).save(PUBLIC / "icon-192.png")

fg = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
fd = ImageDraw.Draw(fg)
fd.rounded_rectangle((222, 222, 802, 802), radius=110, fill=WHITE)
draw_luma_mark(fd, 512, 512, 1024)
fg.save(ASSETS / "android-icon-foreground.png")

Image.new("RGB", (1024, 1024), BLACK).save(ASSETS / "android-icon-background.png")

# Monochrome icon: L mark + dot, white, no tile.
mono = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
md = ImageDraw.Draw(mono)
draw_luma_mark(md, 512, 512, 1500, (255, 255, 255, 255), (255, 255, 255, 255))
mono.save(ASSETS / "android-icon-monochrome.png")

splash = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
sd = ImageDraw.Draw(splash)
sd.rounded_rectangle((212, 212, 812, 812), radius=120, fill=WHITE)
draw_luma_mark(sd, 512, 512, 1024)
splash.save(ASSETS / "splash-icon.png")

fav = app_icon(256)
fav.save(ASSETS / "favicon.png")
fav.resize((180, 180), Image.LANCZOS).save(PUBLIC / "apple-touch-icon.png")

web = app_icon(512)
web.save(ASSETS / "web-icon.png")

print("Generated the new Luma logo mark, app icons and PWA icons")
