from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
PUBLIC = ROOT / "public"
ASSETS.mkdir(exist_ok=True)
PUBLIC.mkdir(exist_ok=True)

BLACK = (7, 7, 7)
WHITE = (255, 255, 255)


def draw_face(draw, cx, cy, size, color=BLACK):
    eye_r = size * 0.033
    eye_y = cy - size * 0.055
    eye_x = size * 0.077
    draw.ellipse(
        (cx - eye_x - eye_r, eye_y - eye_r, cx - eye_x + eye_r, eye_y + eye_r),
        fill=color,
    )
    draw.ellipse(
        (cx + eye_x - eye_r, eye_y - eye_r, cx + eye_x + eye_r, eye_y + eye_r),
        fill=color,
    )
    mouth_w = size * 0.155
    mouth_h = size * 0.11
    draw.arc(
        (cx - mouth_w, cy - size * 0.005, cx + mouth_w, cy + mouth_h * 2),
        start=15,
        end=165,
        fill=color,
        width=max(8, int(size * 0.028)),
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
    draw_face(draw, size // 2, size // 2, size)
    return image


icon = app_icon()
icon.save(ASSETS / "icon.png")
icon.save(PUBLIC / "icon-512.png")
icon.resize((192, 192), Image.LANCZOS).save(PUBLIC / "icon-192.png")

# Adaptive foreground: transparent, white keycap + black face inside safe zone.
fg = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
fd = ImageDraw.Draw(fg)
fd.rounded_rectangle((222, 222, 802, 802), radius=110, fill=WHITE)
draw_face(fd, 512, 512, 1024)
fg.save(ASSETS / "android-icon-foreground.png")

Image.new("RGB", (1024, 1024), BLACK).save(ASSETS / "android-icon-background.png")

# Monochrome: just the smiley, in white, no tile.
mono = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
md = ImageDraw.Draw(mono)
draw_face(md, 512, 512, 1500, (255, 255, 255, 255))
mono.save(ASSETS / "android-icon-monochrome.png")

# Splash icon
splash = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
sd = ImageDraw.Draw(splash)
sd.rounded_rectangle((212, 212, 812, 812), radius=120, fill=WHITE)
draw_face(sd, 512, 512, 1024)
splash.save(ASSETS / "splash-icon.png")

# Favicon
fav = app_icon(256)
fav.save(ASSETS / "favicon.png")
fav.resize((180, 180), Image.LANCZOS).save(PUBLIC / "apple-touch-icon.png")

# In-app web icon
web = app_icon(512)
web.save(ASSETS / "web-icon.png")

print("Generated friendly bot logo, app icons and PWA icons")
