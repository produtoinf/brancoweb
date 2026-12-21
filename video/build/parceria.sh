#!/bin/sh
# Vídeo de parceria ClubPay × DarkSheep (9:16, 1080x1920, 60 fps) com os efeitos sonoros enviados.
# uso: sh parceria.sh   (precisa de node + playwright, python3 + numpy e ffmpeg)
set -e
cd "$(dirname "$0")"
FPS=60 node render.mjs parceria.html 1080 1920 parceria
python3 parceria_sfx.py
ffmpeg -v error -y -i parceria_mudo.mp4 -i parceria.wav -map 0:v -map 1:a -c:v copy \
  -af "loudnorm=I=-14:TP=-1.0:LRA=11" -ar 48000 -ac 2 -c:a aac -b:a 192k -shortest -movflags +faststart ../parceria-clubpay-darksheep.mp4
echo ok
