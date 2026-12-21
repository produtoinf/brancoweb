import sys; sys.path.insert(0, sys.argv[3])
from PIL import Image, ImageFilter; import numpy as np, potrace
im = Image.open(sys.argv[1]).convert('RGB'); K = 2
big = im.resize((im.width*K, im.height*K), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1))
a = np.array(big).astype(float); lum = a.mean(2)
ink = lum < 200
club = ink & (a[...,0] - a[...,2] < 140) & (a[...,1] < 60)   # marrom escuro
split = np.where(club.any(0))[0].max()+3
X = np.arange(ink.shape[1])[None,:]
club = ink & (X < split); pay = ink & (X >= split)
def path(mask):
    pl = potrace.Bitmap(~mask).trace(turdsize=20, alphamax=1.0, opticurve=True, opttolerance=0.2)
    d = []
    for c in pl:
        s = c.start_point; d.append(f'M{s.x:.1f},{s.y:.1f}')
        for seg in c.segments:
            if seg.is_corner: d.append(f'L{seg.c.x:.1f},{seg.c.y:.1f}L{seg.end_point.x:.1f},{seg.end_point.y:.1f}')
            else: d.append(f'C{seg.c1.x:.1f},{seg.c1.y:.1f} {seg.c2.x:.1f},{seg.c2.y:.1f} {seg.end_point.x:.1f},{seg.end_point.y:.1f}')
        d.append('Z')
    return ''.join(d)
ys, xs = np.where(ink); pad = 10
x0, y0, x1, y1 = xs.min()-pad, ys.min()-pad, xs.max()+pad, ys.max()+pad
print(club.sum(), pay.sum(), x1-x0, y1-y0)
open(sys.argv[2], 'w').write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {x1-x0} {y1-y0}">
<path class="club" d="{path(club)}" fill="#4f1803"/>
<path class="pay" d="{path(pay)}" fill="#f07a10"/>
</svg>''')
