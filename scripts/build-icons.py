#!/usr/bin/env python3
"""
Draws every app icon size from mobile/assets/icon.svg.

    pip install cairosvg pillow
    python3 scripts/build-icons.py

Only needed after changing the drawing. The PNG files are committed.
"""
import io
from pathlib import Path

import cairosvg
from PIL import Image, ImageDraw

MOBILE = Path(__file__).resolve().parent.parent / "mobile"
SOURCE = MOBILE / "assets" / "icon.svg"
IOS = MOBILE / "ios" / "App" / "Images.xcassets" / "AppIcon.appiconset"
ANDROID = MOBILE / "android" / "app" / "src" / "main" / "res"
WEB = MOBILE / "web" / "icons"

IOS_SIZES = {
    "1024x1024": 1024, "20x20@2x": 40, "20x20@3x": 60, "29x29@2x": 58, "29x29@3x": 87,
    "40x40@2x": 80, "40x40@3x": 120, "60x60@2x": 120, "60x60@3x": 180,
}
ANDROID_SIZES = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
WEB_SIZES = {"favicon-48.png": 48, "apple-touch-icon.png": 180, "icon-192.png": 192, "icon-512.png": 512}


def draw(size):
    png = cairosvg.svg2png(url=str(SOURCE), output_width=size, output_height=size)
    # The App Store refuses an icon with an alpha channel.
    return Image.open(io.BytesIO(png)).convert("RGB")


def draw_round(size):
    mask = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    icon = draw(size).convert("RGBA")
    icon.putalpha(mask.resize((size, size), Image.LANCZOS))
    return icon


def save(image, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path)
    print(path.relative_to(MOBILE.parent), image.size[0])


for name, size in IOS_SIZES.items():
    save(draw(size), IOS / f"AppIcon-{name}.png")
for density, size in ANDROID_SIZES.items():
    save(draw(size), ANDROID / f"mipmap-{density}" / "ic_launcher.png")
    save(draw_round(size), ANDROID / f"mipmap-{density}" / "ic_launcher_round.png")
for name, size in WEB_SIZES.items():
    save(draw(size), WEB / name)
