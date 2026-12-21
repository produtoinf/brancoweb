#!/bin/sh
# Reels do cartão fidelidade digital DarkSheep × ClubPay (9:16, 1080x1920, 30 fps, ~44 s) com narração, legendas e efeitos.
# uso: sh cartao.sh   (precisa de node + playwright, python3 + numpy e ffmpeg)
set -e
cd "$(dirname "$0")"
ffmpeg -v error -y -i ../cartao/narracao.mp3 -ac 1 -ar 44100 cartao_voz.wav
FPS=30 node render.mjs cartao.html 1080 1920 cartao
python3 cartao_audio.py
ffmpeg -v error -y -i cartao_mudo.mp4 -i cartao.wav -map 0:v -map 1:a -c:v copy \
  -af "loudnorm=I=-14:TP=-1.0:LRA=11" -ar 48000 -ac 2 -c:a aac -b:a 192k -shortest -movflags +faststart ../cartao-fidelidade-darksheep-clubpay.mp4
echo ok
