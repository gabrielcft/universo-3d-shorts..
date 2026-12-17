#!/bin/bash
# Renderiza quadros soltos (para conferência) e monta uma folha: tools/stills.sh saida.png seg1 seg2 ...
cd "$(dirname "$0")/.."
OUT=$1; shift
TMP=$(mktemp -d); IN=""; i=0
for s in "$@"; do
  f=$(python3 -c "print(int(float('$s')*30))")
  npx remotion still build/bundle Film $TMP/$i.png --frame=$f --gl=swangle --browser-executable=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome --scale=0.25 >/dev/null 2>&1 || echo "falhou $s"
  IN="$IN -i $TMP/$i.png"; i=$((i+1))
done
ffmpeg -v error -y $IN -filter_complex "hstack=inputs=$i" $OUT
