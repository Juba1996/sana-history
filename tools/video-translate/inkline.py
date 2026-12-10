"""Print when dark ink appears inside rects (1080p coords): python3 -I inkline.py SRC T0 T1 x0,y0,x1,y1 ..."""
import sys, subprocess, numpy as np, cv2
src, t0, t1 = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
rects = [tuple(int(v) for v in r.split(',')) for r in sys.argv[4:]]
W, H = 960, 540
raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t0), '-t', str(t1 - t0), '-i', src, '-vf', f'fps=5,scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W)
for ri, (x0, y0, x1, y1) in enumerate(rects):
    x0, y0, x1, y1 = x0 // 2, y0 // 2, x1 // 2, y1 // 2
    line = []
    for f in fr:
        lum = f[y0:y1, x0:x1]
        bg = cv2.GaussianBlur(cv2.morphologyEx(lum, cv2.MORPH_CLOSE, np.ones((13, 13), np.uint8)), (0, 0), 3)
        line.append(int(((bg.astype(int) - lum) > 16).sum()))
    on = [i for i, c in enumerate(line) if c > 25]
    print(ri, 'on' if on else 'never', f"{t0 + on[0] / 5:.1f}-{t0 + on[-1] / 5:.1f}" if on else '', 'max', max(line))
