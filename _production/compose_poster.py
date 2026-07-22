from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "_production" / "poster-source-3.webp"
OUTPUT = ROOT / "public" / "poster.png"
THUMB = ROOT / "_production" / "poster-thumb.png"
FONT = "/System/Library/Fonts/Supplemental/Didot.ttc"

source = Image.open(SOURCE).convert("RGB")
# Remove the generated white mat and its poster-like outside edge.
image = source.crop((54, 58, 970, 974)).resize((1024, 1024), Image.Resampling.LANCZOS)
overlay = Image.new("RGBA", image.size, (0, 0, 0, 0))
draw = ImageDraw.Draw(overlay)

# Clear the source's stray pseudo-labels and restore the title safety zone.
draw.rectangle((0, 0, 1024, 122), fill=(0, 0, 0, 255))
for y in range(122, 258):
    alpha = round(255 * (1 - (y - 122) / 136) ** 1.75)
    draw.line((0, y, image.width, y), fill=(0, 0, 0, alpha))

title = "GALAXY WELL"
font = ImageFont.truetype(FONT, 82)
bounds = draw.textbbox((0, 0), title, font=font)
x = (image.width - (bounds[2] - bounds[0])) / 2
draw.text((x + 2, 38 + 3), title, font=font, fill=(0, 0, 0, 170))
draw.text((x, 38), title, font=font, fill=(239, 242, 248, 255))

image = Image.alpha_composite(image.convert("RGBA"), overlay).convert("RGB")
OUTPUT.parent.mkdir(parents=True, exist_ok=True)
image.save(OUTPUT, "PNG", optimize=True)
image.resize((160, 160), Image.Resampling.LANCZOS).save(THUMB, "PNG", optimize=True)
