#!/bin/bash
cd /home/user/universo-3d-shorts../filmes/estrela-neutrons
TOTAL=$(python3 -c "import json,math;d=json.load(open('src/timeline.json'));print(math.ceil((d['duration']+3.2)*30))")
STEP=300; mkdir -p build/parts
for ((s=0; s<TOTAL; s+=STEP)); do
  e=$((s+STEP-1)); [ $e -ge $TOTAL ] && e=$((TOTAL-1))
  out=build/parts/p$(printf %05d $s).mp4
  [ -s "$out" ] && continue
  for try in 1 2 3; do
    timeout 1800 npx remotion render build/bundle Film "$out.tmp.mp4" --frames=$s-$e --muted --crf=18 --gl=swangle --concurrency=1 --image-format=png --browser-executable=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome > build/parts/log-$s.txt 2>&1 && mv "$out.tmp.mp4" "$out" && break
    pkill -f chrome-linux64/chrome; sleep 2
  done
  echo "part $s: $(ls $out 2>/dev/null) $(date +%T)"
done
