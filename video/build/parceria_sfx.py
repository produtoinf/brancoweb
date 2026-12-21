# Mixa a trilha do vídeo de parceria com os efeitos enviados (pasta sfx_parceria/), na lista salva pelo render.mjs.
# uso: python3 parceria_sfx.py   (parceria_sfx.json => parceria.wav)
import json, wave, pathlib
import numpy as np
here = pathlib.Path(__file__).parent
SR = 44100
def ler(n):
    w = wave.open(str(here / "sfx_parceria" / f"{n}.wav"))
    return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
d = json.loads((here / "parceria_sfx.json").read_text())
buf = np.zeros(int((d["dur"] + .5) * SR), np.float32)
for e in d["sfx"]:
    s = ler(e["k"])
    if e.get("rev"): s = s[::-1].copy()
    i = int(e["t"] * SR); s = s[: len(buf) - i]
    buf[i:i + len(s)] += s * e.get("g", 1)
buf /= max(1, np.abs(buf).max() / .95)
out = (buf * 32767).astype(np.int16)
with wave.open(str(here / "parceria.wav"), "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
print("parceria.wav", len(d["sfx"]), "efeitos")
