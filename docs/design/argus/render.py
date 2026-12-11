"""Rasterize the approved Argus SVG masters and compose launcher previews with Pillow."""

from pathlib import Path
import re
from xml.etree import ElementTree

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
ROOT = HERE.parents[2]
MOBILE = ROOT / "apps/mobile/assets/images"
EVIDENCE = ROOT / "docs/evidence/T12/branding"
AA = 4
RESAMPLE = Image.Resampling.LANCZOS
PEACOCK = "#0B3742"


def render(name, size):
    svg = ElementTree.parse(HERE / name).getroot()
    left, top, width, height = map(float, svg.attrib["viewBox"].split())
    assert width == height
    pixels = size * AA
    image = Image.new("RGBA", (pixels, pixels))
    ratio = pixels / width

    def draw(node, scale=1.0, dx=0.0, dy=0.0):
        for op, values in re.findall(r"(translate|scale)\(([^)]+)\)", node.get("transform", "")):
            args = list(map(float, values.split()))
            if op == "translate":
                dx += args[0] * scale
                dy += args[1] * scale
            else:
                scale *= args[0]

        def box(x0, y0, x1, y1):
            return tuple(
                round((v * scale + offset - origin) * ratio)
                for v, offset, origin in [(x0, dx, left), (y0, dy, top), (x1, dx, left), (y1, dy, top)]
            )

        tag = node.tag.split("}")[-1]
        if tag == "rect":
            ImageDraw.Draw(image).rectangle(
                box(0, 0, float(node.attrib["width"]), float(node.attrib["height"])),
                fill=node.attrib["fill"],
            )
        elif tag == "path":
            # Each approved path uses two horizontal half-arcs per ellipse. The
            # second ellipse removes the interior of the ring.
            ellipses = re.findall(r"M(\d+) (\d+) a(\d+) (\d+) ", node.attrib["d"])
            assert len(ellipses) == 2 and node.attrib["fill-rule"] == "evenodd"
            mask = Image.new("L", image.size)
            for (x, y, rx, ry), alpha in zip(ellipses, (255, 0)):
                x, y, rx, ry = map(int, (x, y, rx, ry))
                ImageDraw.Draw(mask).ellipse(box(x, y - ry, x + 2 * rx, y + ry), fill=alpha)
            layer = Image.new("RGBA", image.size, node.attrib["fill"])
            layer.putalpha(mask)
            image.alpha_composite(layer)
        else:
            assert tag in ("svg", "g")
            for child in node:
                draw(child, scale, dx, dy)

    draw(svg)
    return image.resize((size, size), RESAMPLE)


def launcher_preview(foreground, monochrome, *, dark, themed):
    wallpaper, mid, low, text = (
        ("#20252D", "#2E4148", "#182F35", "#F4F4F5")
        if dark else ("#ECEFEB", "#DCE6DF", "#C5D6CC", "#142529")
    )
    preview = Image.new("RGB", (720, 1080), wallpaper)
    draw = ImageDraw.Draw(preview)
    draw.polygon([(0, 660), (720, 383), (720, 1080), (0, 1080)], fill=mid)
    draw.polygon([(0, 935), (720, 718), (720, 1080), (0, 1080)], fill=low)
    font_path = Path("C:/Windows/Fonts/segoeui.ttf")
    font = ImageFont.truetype(str(font_path), 29)
    label = ImageFont.truetype(str(font_path), 24)

    # Android masks the inner 72dp of the 108dp adaptive layer.
    size = 1080 // 7
    art = monochrome if themed else foreground
    edge = art.width / 6
    inner = art.resize((size, size), RESAMPLE, box=(edge, edge, art.width - edge, art.height - edge))
    tile = Image.new("RGB", inner.size, "#214943" if themed else PEACOCK)
    mask = inner.getchannel("A")
    tile.paste("#BFE9DB" if themed else inner.convert("RGB"), (0, 0), mask)
    clip = Image.new("L", (size * AA, size * AA))
    ImageDraw.Draw(clip).ellipse((0, 0, clip.width - 1, clip.height - 1), fill=255)
    preview.paste(tile, ((preview.width - size) // 2, 390), clip.resize(tile.size, RESAMPLE))
    draw.text((360, 562), "Moneta", font=font, anchor="mt", fill=text)
    draw.text((360, 1009), "Pre-build launcher preview", font=label, anchor="mt", fill=text)
    return preview


def main():
    EVIDENCE.mkdir(parents=True, exist_ok=True)
    foreground = render("argus-foreground-1024.svg", 1024)
    mono = render("argus-monochrome-1024.svg", 1024)
    foreground.save(MOBILE / "android-icon-foreground.png", optimize=True)
    mono.save(MOBILE / "android-icon-monochrome.png", optimize=True)
    render("argus-splash-motif.svg", 1024).save(MOBILE / "splash-icon.png", optimize=True)
    render("argus-store-512.svg", 1024).convert("RGB").save(MOBILE / "icon.png", optimize=True)
    store = ROOT / "docs/release/assets/moneta-icon-512.png"
    store.parent.mkdir(parents=True, exist_ok=True)
    render("argus-store-512.svg", 512).convert("RGB").save(store, optimize=True)

    for name, dark, themed in [("light", False, False), ("dark", True, False), ("themed", True, True)]:
        launcher_preview(foreground, mono, dark=dark, themed=themed).save(
            EVIDENCE / f"argus-launcher-{name}.png", optimize=True
        )


if __name__ == "__main__":
    main()
