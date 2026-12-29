"""Draws src/qr.svg, the code on the flyer, from the address in src/site.json.

    python marketing/qr.py        needs opencv-python

Run it after changing the address, then render the kit. render.mjs stops when
the code and the address differ.
"""

import json
from pathlib import Path

import cv2

src = Path(__file__).parent / "src"
url = "https://" + json.loads((src / "site.json").read_text("utf8"))["address"] + "/"
params = cv2.QRCodeEncoder_Params()
params.correction_level = cv2.QRCodeEncoder_CORRECT_LEVEL_Q
code = cv2.QRCodeEncoder_create(params).encode(url)
dark = [(x, y) for y, row in enumerate(code) for x, v in enumerate(row) if v < 128]
left, top = min(x for x, _ in dark), min(y for _, y in dark)
size = max(x for x, _ in dark) - left + 1
quiet = 4  # modules of clear ground the standard asks for on every side
path = "".join(f"M{x - left + quiet} {y - top + quiet}h1v1h-1z" for x, y in dark)
side = size + 2 * quiet
(src / "qr.svg").write_text(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {side} {side}" shape-rendering="crispEdges">\n'
    f"  <title>{url}</title>\n"
    f'  <rect width="{side}" height="{side}" fill="#fff"/>\n'
    f'  <path fill="#0d2c36" d="{path}"/>\n'
    "</svg>\n",
    encoding="utf8",
    newline="\n",
)
print(url, f"{size} modules")
