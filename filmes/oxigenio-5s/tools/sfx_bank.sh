#!/bin/bash
# Monta public/sfx (não vai para o git): sons CC0 do sfx-kit + sons realistas gerados com o earshot.
# Requer: clones de github.com/gabrielcft/sfx-kit e github.com/gabrielcft/earshot (pip install -e earshot).
#   tools/sfx_bank.sh /caminho/sfx-kit /caminho/earshot-venv/bin/earshot
set -e
cd "$(dirname "$0")/.."
KIT=${1:-/home/user/gabrielcft/sfx-kit}; ES=${2:-/home/user/es-venv/bin/earshot}
mkdir -p public/sfx
for id in appear-dissolve appear-materialise appear-poof bass-808-short bass-sub-drop-medium boom-drop-strong boom-hit-strong cinematic-drum-big cinematic-drum-massive cinematic-metal-big data-bar-grow data-chart-reveal data-countup-long data-countup-medium data-decrease-long data-decrease-medium data-decrease-short data-number-land data-progress-long data-progress-short data-tick digital-blip-clear digital-breach digital-denied digital-glitch-clear digital-power-down digital-power-up digital-process-clear digital-process-subtle digital-scan-clear digital-scramble digital-signal-drop faller-2s-strong impact-deep-hard impact-heavy-hard notification-alert-clear notification-alert-soft notification-error-clear notification-error-soft notification-failure-pluck notification-failure-thud notification-success-chime notification-success-pluck notification-success-soft notification-success-sparkle pop-large-in pop-medium-in pop-medium-out pop-small-in reverse-whoosh-long-strong reverse-whoosh-medium-strong reverse-whoosh-short-strong riser-2s-strong riser-4s-strong shimmer-long-bright shimmer-long-sparkle shimmer-medium-bright shimmer-medium-soft sting-bold-short sting-bright-long sting-tech-short time-alarm time-clock-fast time-clock time-countdown time-stopwatch time-timer tone-ding-high tone-step-1 tone-step-2 tone-step-3 tone-step-4 tone-step-5 whoosh-fast-hard whoosh-fast-medium whoosh-medium-hard whoosh-medium-medium whoosh-slow-hard ; do cp "$(find $KIT/sounds -name "$id.wav" | head -1)" public/sfx/; done
while IFS='|' read n q; do [ -s public/sfx/$n.wav ] || $ES make "$q" -o public/sfx/$n.wav; done <<'LIST'
car-start|a car engine starting, the starter cranking then idling
city|busy city street ambience with traffic and people walking, loop
fire-camp|a crackling campfire of branches
fire-large|a large roaring fire
fire-whoosh|a burst of flame whooshing up
stove|a gas stove lit, the igniter clicking and the flame catching
gasp|a sharp gasp of surprise
pant|someone panting out of breath after running
heart|a heart beating up close, lub-dub lub-dub
bubbles|a few bubbles rising in water
underwater|the rush of water heard under water
wind|wind blowing over open land
car-pass|a vehicle driving past
horn|a car horn honking
air-pass|something flying past fast, a whoosh that sweeps from one side to the other
waves|small waves breaking on a sandy beach
crowd|a busy restaurant with murmuring voices and clinking dishes
splash|a small splash in water
fall-air|a rush of air falling away and fading out
match|a match struck and flaring into flame
LIST
echo "public/sfx pronto (o motor engasgando, sputter.wav, sai de car-start.wav: veja o histórico do commit)"
