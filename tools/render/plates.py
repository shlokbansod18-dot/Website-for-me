"""Seat the two real Regan cut-outs on the same sweep as the rendered shots,
so the product grid reads as one shoot instead of two."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cloth import backdrop, blur
from PIL import Image
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
IMG  = os.path.abspath(os.path.join(HERE, '..', '..', 'assets', 'img', 'regan'))
W, H = 600, 780

def plate(src, out, scale=0.86):
    g = Image.open(src).convert('RGBA')
    s = min(W*scale/g.width, H*scale/g.height)
    g = g.resize((max(1,int(g.width*s)), max(1,int(g.height*s))), Image.LANCZOS)
    lay = Image.new('RGBA', (W, H), (0,0,0,0))
    lay.paste(g, ((W-g.width)//2, int((H-g.height)*0.46)), g)
    a   = np.asarray(lay)[:, :, 3].astype(np.float32)/255.0
    rgb = np.asarray(lay)[:, :, :3].astype(np.float32)/255.0

    canvas = backdrop((H, W), (246,241,233), (221,209,194))
    cast = np.zeros_like(a); dy, dx = int(H*0.020), int(W*0.018)
    cast[dy:, dx:] = a[:-dy, :-dx]
    canvas *= (1.0 - np.clip(blur(cast, 20.0), 0, 1)*0.42)[:, :, None]
    canvas *= (1.0 - np.clip(blur(cast,  6.0), 0, 1)*0.26)[:, :, None]
    canvas *= (1.0 - np.clip(blur(a, 2.4) - a, 0, 1)*0.45)[:, :, None]
    aa = np.clip(blur(a, 0.6), 0, 1)[:, :, None]
    canvas = canvas*(1-aa) + rgb*aa
    canvas += (np.random.default_rng(3).standard_normal((H, W))*0.005)[:, :, None]
    Image.fromarray((np.clip(canvas,0,1)*255).astype(np.uint8)).save(
        out, quality=86, optimize=True, progressive=True)
    print(os.path.basename(out), os.path.getsize(out)//1024, 'KB')

plate(f'{IMG}/shirt-hero.png',  f'{IMG}/shirt-plate.jpg',  0.84)
plate(f'{IMG}/jacket-hero.png', f'{IMG}/jacket-plate.jpg', 0.88)
