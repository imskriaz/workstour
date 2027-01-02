"""Joins the frames of logo-3d.mjs into moving pictures. Needs Pillow."""

from pathlib import Path

from PIL import Image

root = Path(__file__).parent.parent
frames = [
    Image.open(path).convert("RGBA")
    for path in sorted((root / "test-results/logo-3d").glob("*.png"))
]


def save(path, size, step, quality=80, ground=None):
    shown = [f.resize((size, size), Image.LANCZOS) for f in frames[::step]]
    options = {"quality": quality, "method": 3}
    if ground:
        shown = [
            Image.alpha_composite(Image.new("RGBA", f.size, ground), f).convert("RGB")
            for f in shown
        ]
        options = {"optimize": True}
    shown[0].save(
        path,
        save_all=True,
        append_images=shown[1:],
        duration=4800 * step // len(frames),
        loop=0,
        **options,
    )
    print(path.relative_to(root), path.stat().st_size // 1024, "KB")


# The site shows it small; the kit keeps a large one and a GIF for the places
# that take no WebP.
save(root / "public/logo-3d.webp", 144, 2)
save(root / "assets/out/logo-3d-512.webp", 512, 2)
save(root / "assets/out/logo-3d-480.gif", 480, 2, ground="#123a46")
frames[0].save(root / "assets/out/logo-3d-still-512.png")
