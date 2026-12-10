"""Render a translated copy of a SANA History video: erase the burned-in Kazakh text and draw the translation.
Usage: python3 -I render.py KEY LANG SRC OUT.mp4 [--ss S --t T] [--frames t1,t2,... OUTDIR]"""
import sys, os, json, subprocess, argparse
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from texts import SUBS, END_Q, END_TAG, CARDS

ap = argparse.ArgumentParser()
ap.add_argument('key'); ap.add_argument('lang'); ap.add_argument('src'); ap.add_argument('out')
ap.add_argument('--ss', type=float, default=0); ap.add_argument('--t', type=float, default=0)
ap.add_argument('--bitrate', default='')
a = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 1280, 720, 30
S = W / 1920  # 1080p -> 720p
li = 0 if a.lang == 'ru' else 1
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', a.src], capture_output=True, text=True).stdout)
segs = json.load(open(f'{HERE}/{a.key}/segs.json'))
texts = SUBS[a.key]
assert len(texts) == len(segs), (len(texts), len(segs))

# ---- subtitle masks: one static mask per segment, from its fully visible frame
BY0, BY1 = 575, 700
def sub_mask(frame):
    band = frame[BY0:BY1]
    b, g, r = [band[..., i].astype(int) for i in range(3)]
    bright = (r > 222) & (g > 212) & (b > 185)
    dark = cv2.dilate(((r + g + b) < 260).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    m = (bright & dark).astype(np.uint8)
    return cv2.dilate(m, np.ones((9, 9), np.uint8))
cap = cv2.VideoCapture(a.src)
def frame_at(t):
    cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000); ok, f = cap.read()
    return cv2.resize(f, (W, H), interpolation=cv2.INTER_AREA)
for s in segs:
    m = None
    for t in np.linspace(s['start'] + 0.2, s['end'] - 0.2, 4):  # union over the segment
        mm = sub_mask(frame_at(t)); m = mm if m is None else (m | mm)
    s['mask'] = m
cap.release()

# ---- ink regions (title cards, end card): dark text on paper, detected per frame
ends = {'tomiris': (129.5, 133.4, 460, 870), 'kerey': (82.6, 85.0, 460, 856), 'kenesary': (96.5, 100.8, 406, 826)}[a.key]
cards = [c for c in CARDS[a.key] if c[a.lang] is not None]
cards += [{'rect': (380, 340, 1540, 545), 't': (ends[0], dur), a.lang: END_Q[li], 'style': 'Question', 'pos': (960, ends[2])},
          {'rect': (420, 790, 1500, 925), 't': (ends[1], dur), a.lang: END_TAG[li], 'style': 'Tag', 'pos': (960, ends[3])}]
def ink_mask(frame, rect):
    x0, y0, x1, y1 = [int(v * S) for v in rect]
    lum = cv2.cvtColor(frame[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY)
    bg = cv2.morphologyEx(lum, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
    bg = cv2.GaussianBlur(bg, (0, 0), 6)
    m = ((bg.astype(int) - lum.astype(int)) > 16).astype(np.uint8)
    m = cv2.dilate(m, np.ones((5, 5), np.uint8))
    full = np.zeros((H, W), np.uint8); full[y0:y1, x0:x1] = m
    return full

# ---- ASS subtitles
def ts(t):
    t = max(0, t - a.ss); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h}:{m:02d}:{s:05.2f}'
ass = ['[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 1920', 'PlayResY: 1080', 'WrapStyle: 0', 'ScaledBorderAndShadow: yes', '',
       '[V4+ Styles]',
       'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
       'Style: Sub,Liberation Serif,50,&H00D4ECF6,&H00D4ECF6,&H00141A20,&H96000000,-1,0,0,0,100,100,0.5,0,1,2.6,1.5,2,250,250,72,1',
       'Style: Title,Liberation Serif,128,&H00262A2E,&H00262A2E,&H00000000,&H00000000,-1,0,0,0,100,100,12,0,1,0,0,5,0,0,0,1',
       'Style: Subtitle2,Liberation Serif,40,&H00454B52,&H00454B52,&H00000000,&H00000000,0,-1,0,0,100,100,1,0,1,0,0,5,0,0,0,1',
       'Style: Question,Liberation Serif,84,&H00282C30,&H00282C30,&H00000000,&H00000000,-1,0,0,0,100,100,1,0,1,0,0,5,0,0,0,1',
       'Style: Label,Liberation Serif,34,&H00383C40,&H00383C40,&H00000000,&H00000000,0,-1,0,0,100,100,0.5,0,1,0,0,5,0,0,0,1',
       'Style: Word,Liberation Serif,112,&H00646A70,&H00646A70,&H00000000,&H00000000,-1,0,0,0,100,100,18,0,1,0,0,5,0,0,0,1',
       'Style: Tag,Liberation Serif,34,&H00505660,&H00505660,&H00000000,&H00000000,0,-1,0,0,100,100,0.5,0,1,0,0,5,0,0,0,1',
       '', '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text']
for s, tx in zip(segs, texts):
    ass.append(f"Dialogue: 0,{ts(s['start'] - 0.25)},{ts(s['end'] + 0.3)},Sub,,0,0,0,,{{\\fad(250,300)}}{tx[li]}")
for c in cards:
    style = 'Subtitle2' if c['style'] == 'Sub' else c['style']
    t0, t1 = c['t']; x, y = c['pos']
    ass.append(f"Dialogue: 1,{ts(t0 + 0.2)},{ts(min(t1, dur))},{style},,0,0,0,,{{\\pos({x},{y})\\fad(600,400)\\blur0.6}}{c[a.lang]}")
assf = a.out + '.ass'
open(assf, 'w').write('\n'.join(ass) + '\n')

# ---- decode → erase → encode
start, length = a.ss, (a.t or dur - a.ss)
dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(length), '-i', a.src, '-vf', f'scale={W}:{H}:flags=area',
                        '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
br = a.bitrate or f"{min(1400, int(22 * 8192 / dur) - 96)}k"
enc_cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-ss', str(start), '-t', str(length), '-i', a.src, '-map', '0:v', '-map', '1:a',
           '-vf', f"ass={assf}", '-c:v', 'libx264', '-preset', 'slow', '-b:v', br, '-maxrate', br, '-bufsize', '3000k',
           '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', '-shortest', a.out]
enc = subprocess.Popen(enc_cmd, stdin=subprocess.PIPE)
n = 0
while True:
    buf = dec.stdout.read(W * H * 3)
    if len(buf) < W * H * 3: break
    f = np.frombuffer(buf, np.uint8).reshape(H, W, 3).copy()
    t = start + n / FPS; n += 1
    mask = np.zeros((H, W), np.uint8)
    for s in segs:
        if s['start'] - 0.6 <= t <= s['end'] + 0.7:
            mask[BY0:BY1] |= s['mask']
    for c in cards:
        if c['t'][0] - 0.3 <= t <= c['t'][1] + 0.1:
            mask |= ink_mask(f, c['rect'])
    if mask.any():
        ys = np.where(mask.any(axis=1))[0]; y0, y1 = max(0, ys[0] - 12), min(H, ys[-1] + 13)
        f[y0:y1] = cv2.inpaint(f[y0:y1], mask[y0:y1] * 255, 7, cv2.INPAINT_TELEA)
    enc.stdin.write(f.tobytes())
enc.stdin.close(); enc.wait(); dec.wait()
print('frames', n, '->', a.out, os.path.getsize(a.out) // 1024, 'KiB')
