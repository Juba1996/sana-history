"""The pencil sketches that a student paints over (gallery.js). Run by hand after gallery-data.js changes: python3 scripts/sketches.py"""
import re
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageOps
root = Path(__file__).resolve().parent.parent
(root / 'assets/sketch').mkdir(exist_ok=True)
W, H = 1000, 666
for unit, name, fx, fy in re.findall(r"'?([\w-]+)'?: \['([\w-]+)', ([\d.]+), ([\d.]+)\]", (root / 'gallery-data.js').read_text()):
    im = Image.open(root / f'assets/{name}.webp').convert('RGB')
    k = max(W / im.width, H / im.height); w, h = W / k, H / k
    x, y = (im.width - w) * float(fx), (im.height - h) * float(fy)  # the same cut as cover() in gallery.js
    g = im.resize((W, H), Image.LANCZOS, box=(x, y, x + w, y + h)).convert('L')
    g = ImageOps.autocontrast(g, cutoff=1)
    a, b = np.asarray(g, float), np.asarray(ImageOps.invert(g).filter(ImageFilter.GaussianBlur(9)), float)
    line = np.clip(255 - (255 - np.clip(a * 255 / (256 - b), 0, 255)) * 1.5, 0, 255)[..., None] / 255
    out = np.array([244, 235, 212.]) * line + np.array([84, 74, 70.]) * (1 - line)
    Image.fromarray(out.astype('uint8')).resize((800, 533), Image.LANCZOS).save(root / f'assets/sketch/{unit}.webp', quality=48, method=6)
    print(unit, (root / f'assets/sketch/{unit}.webp').stat().st_size // 1024, 'KB')
