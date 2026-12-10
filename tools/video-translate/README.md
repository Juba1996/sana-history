# Video translation (ru/en copies of the history videos)

The site plays `assets/video/<id>.<lang>.mp4` when the interface language is ru or en
(see `srcFor` in `videos.js`). The copies keep the Kazakh narration; burned-in subtitles,
title cards, map labels and the end card are erased and redrawn in the target language.

- `segs.py VIDEO OUTDIR` finds the burned-in subtitle segments (cream text with a dark outline,
  band y 880–1030 in 1080p) and writes `OUTDIR/segs.json`. The saved results are in `<key>/segs.json`.
- `texts.py` holds the translations: `SUBS[key]` (one line per segment, in order), `END_Q`, `END_TAG`,
  `CARDS[key]` (title cards and labels: rect, time window, text).
- `inkline.py SRC T0 T1 x0,y0,x1,y1 ...` prints when a label is on screen inside a rect, to time `CARDS`.
- `render.py KEY LANG SRC OUT.mp4` renders one copy at 1280x720: OpenCV inpainting (TELEA) of the
  original text, then ASS subtitles (Liberation Serif) burned by ffmpeg, bitrate kept under 25 MiB
  (Cloudflare's per-file limit).
- `run.sh TOMIRIS.mp4 KEREY.mp4 KENESARY.mp4` renders all six copies into `out/`.

Needs ffmpeg, fonts-liberation, Python with `numpy opencv-python-headless pillow`.
To add a video: run `segs.py`, add its lines to `SUBS` and its cards to `CARDS`, render, copy to
`assets/video/`, and add `langs:['ru','en']` to its entry in `videos.js`.
