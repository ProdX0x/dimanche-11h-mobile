#!/usr/bin/env bash
# Prépare la vidéo d'ouverture à partir de l'original 16:9 (1920x1080, 10,4 s, 24 i/s).
# - carré autour du symbole : il remplit la largeur d'un téléphone, le noir continue jusqu'aux bords ;
# - 2,6 s à 60 i/s : chaque image est la moyenne de sous-images, pour un tracé accéléré sans saccades ;
# - noir pur, sans son : la vidéo se fond dans l'écran noir du système et reste très légère.
# Usage : scripts/prepare-opening-video.sh original.mov
set -euo pipefail
OUT=assets/video
DUREE=2.6
SOURCE=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$1")
K=$(python3 -c "import sys; print($DUREE/float(sys.argv[1]))" "$SOURCE")
ffmpeg -v error -y -i "$1" -an -vf "crop=900:900:512:61,setpts=PTS*$K,framerate=fps=480:interp_start=0:interp_end=255:scene=100,tmix=frames=8:weights='1 1 1 1 1 1 1 1',fps=60,lutyuv=y='if(lt(val,20),16,val)',format=yuv420p" \
  -c:v libx264 -preset veryslow -profile:v high -level 4.0 -crf 22 -g 30 -bf 0 -movflags +faststart \
  -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 "$OUT/opening.mp4"
# Dernière image : relais fixe pendant le fondu, et image affichée si les animations sont réduites.
ffmpeg -v error -y -sseof -0.05 -i "$OUT/opening.mp4" -frames:v 1 -c:v libwebp -quality 88 "$OUT/opening-end.webp"
