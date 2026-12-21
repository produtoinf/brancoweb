# Mixa a narração (cartao_voz.wav, de ../cartao/narracao.mp3) com os efeitos de sfx_parceria/, na lista salva pelo render.mjs.
# uso: python3 cartao_audio.py   (cartao_sfx.json => cartao.wav)
import json, wave, pathlib
import numpy as np
here = pathlib.Path(__file__).parent
SR = 44100
def ler(f):
    w = wave.open(str(f)); return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
d = json.loads((here / "cartao_sfx.json").read_text())
voz_src = ler(here / "cartao_voz.wav")
N = int((d["dur"] + .5) * SR)
voz = np.zeros(N, np.float32); fx = np.zeros(N, np.float32)
def put(buf, s, t, g=1):
    i = int(t * SR); s = s[: max(0, len(buf) - i)]; buf[i:i + len(s)] += s * g
for e in d["sfx"]:
    if e["k"] == "voz":
        s = voz_src[int(e["a"] * SR): int(e["b"] * SR)].copy()
        f = int(.012 * SR); s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f)
        put(voz, s, e["t"])
    else:
        s = ler(here / "sfx_parceria" / f"{e['k']}.wav")
        if e.get("rev"): s = s[::-1].copy()
        put(fx, s, e["t"], e.get("g", 1) * .55)
# abaixa os efeitos enquanto a voz fala
env = np.convolve(np.abs(voz), np.ones(2205) / 2205, mode="same")
duck = 1 - .5 * np.clip(env / .03, 0, 1)
mix = voz + fx * duck
mix /= max(1, np.abs(mix).max() / .95)
with wave.open(str(here / "cartao.wav"), "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("cartao.wav", d["dur"], "s")
