"""Find burned-in subtitle segments: sample the subtitle band, track bright text pixels, split on changes.
Usage: python3 -I segs.py VIDEO OUTDIR"""
import subprocess, sys, json, os
import numpy as np
from PIL import Image

video, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
FPS = 10
X0, X1, Y0, Y1 = 120, 1800, 880, 1030   # subtitle band in 1920x1080
W, H = (X1 - X0) // 2, (Y1 - Y0) // 2
cmd = ['ffmpeg', '-v', 'error', '-i', video, '-vf', f'fps={FPS},crop={X1-X0}:{Y1-Y0}:{X0}:{Y0},scale={W}:{H}',
       '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
raw = subprocess.run(cmd, capture_output=True, check=True).stdout
frames = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)

def mask(f):
    r, g, b = f[..., 0].astype(int), f[..., 1].astype(int), f[..., 2].astype(int)
    # cream text: bright, warm; outlined by dark pixels
    m = (r > 225) & (g > 210) & (b > 170)
    # require a dark neighbour within 3 px (the outline), which plain paper lacks
    dark = (r + g + b) < 200
    from numpy.lib.stride_tricks import sliding_window_view
    pad = np.pad(dark, 3)
    near = sliding_window_view(pad, (7, 7)).any(axis=(-1, -2))
    return m & near

masks = [mask(f) for f in frames]
counts = [int(m.sum()) for m in masks]
segs, cur = [], None
for i, (m, c) in enumerate(zip(masks, counts)):
    on = c > 120
    if cur and on:
        inter = (m & cur['m']).sum(); uni = (m | cur['m']).sum()
        if inter / max(uni, 1) < 0.5:
            cur['end'] = i; segs.append(cur); cur = None
    if on and not cur:
        cur = {'start': i, 'm': m, 'best': i, 'bc': c}
    elif on and cur and c > cur['bc']:
        cur['best'], cur['bc'] = i, c
    if not on and cur:
        cur['end'] = i; segs.append(cur); cur = None
if cur:
    cur['end'] = len(masks); segs.append(cur)
segs = [s for s in segs if s['end'] - s['start'] >= 5]
res = []
for k, s in enumerate(segs):
    t0, t1 = s['start'] / FPS, s['end'] / FPS
    img = Image.fromarray(frames[s['best']])
    img.save(f'{out}/s{k:02d}.png')
    res.append({'i': k, 'start': round(t0, 2), 'end': round(t1, 2)})
json.dump(res, open(f'{out}/segs.json', 'w'), indent=1)
# contact sheet: stacked crops with index labels
from PIL import ImageDraw
sheet = Image.new('RGB', (W + 70, H * len(res)), 'white')
d = ImageDraw.Draw(sheet)
for r in res:
    sheet.paste(Image.open(f"{out}/s{r['i']:02d}.png"), (70, H * r['i']))
    d.text((5, H * r['i'] + 30), f"{r['i']}\n{r['start']}", fill='black')
sheet.save(f'{out}/sheet.png')
print(len(res), 'segments'); [print(r) for r in res]
