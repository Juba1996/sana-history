#!/bin/bash
# Re-render the translated videos. Usage: tools/video-translate/run.sh TOMIRIS.mp4 KEREY.mp4 KENESARY.mp4
# Needs ffmpeg, Liberation Serif and: pip install numpy opencv-python-headless
set -e
cd "$(dirname "$0")"
T="$1"; K="$2"; N="$3"; OUT=out; mkdir -p $OUT
for lang in ru en; do
  python3 -I render.py tomiris $lang "$T" $OUT/tomiris.$lang.mp4 &
  python3 -I render.py kerey $lang "$K" $OUT/kerey-zhanibek.$lang.mp4 &
  python3 -I render.py kenesary $lang "$N" $OUT/kenesary.$lang.mp4 &
done
wait
echo "Done: copy $OUT/*.mp4 to assets/video/ (each file must stay under 25 MiB)"
