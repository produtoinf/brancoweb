import sys; sys.path.insert(0, sys.argv[3])
from PIL import Image, ImageFilter; import numpy as np, potrace
from scipy import ndimage
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); K = 4
big = im.resize((im.width*K, im.height*K), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))
a = np.array(big).astype(float); lum = a.mean(2)
sat = a.max(2) - a.min(2)
dark = lum < 110
lab, _ = ndimage.label(dark)
edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
bg = np.isin(lab, list(edge))
sil = ndimage.binary_fill_holes(~bg)
white = (lum >= 128) & sil
tongue = (sat > 60) & sil
def path(mask):
    bm = potrace.Bitmap(~mask)
    pl = bm.trace(turdsize=8, alphamax=1.0, opticurve=True, opttolerance=0.2)
    d = []
    for c in pl:
        s = c.start_point; d.append(f'M{s.x:.1f},{s.y:.1f}')
        for seg in c.segments:
            if seg.is_corner: d.append(f'L{seg.c.x:.1f},{seg.c.y:.1f}L{seg.end_point.x:.1f},{seg.end_point.y:.1f}')
            else: d.append(f'C{seg.c1.x:.1f},{seg.c1.y:.1f} {seg.c2.x:.1f},{seg.c2.y:.1f} {seg.end_point.x:.1f},{seg.end_point.y:.1f}')
        d.append('Z')
    return ''.join(d)
ys, xs = np.where(sil); pad = 6
x0, y0, x1, y1 = xs.min()-pad, ys.min()-pad, xs.max()+pad, ys.max()+pad
tc = a[tongue].mean(0).astype(int) if tongue.any() else [230,120,120]
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {x1-x0} {y1-y0}">
<path class="sil" d="{path(sil)}" fill="#000"/>
<path class="wht" d="{path(white & ~tongue)}" fill="#fff" fill-rule="evenodd"/>
<path class="tng" d="{path(tongue)}" fill="rgb({tc[0]},{tc[1]},{tc[2]})"/>
</svg>'''
open(out, 'w').write(svg); print('ok', x1-x0, y1-y0, tongue.sum(), tc)
