"""Render a garment flat as a photographed product shot.

The weave is real: it is high-passed out of the brand's own poster
photography. Everything else here is a small cloth shader - a height
field of folds and seams, normals off it, a three-light studio rig,
then a contact shadow on a sweep backdrop.
"""
from PIL import Image, ImageFilter, ImageChops
import numpy as np, os

MASKS = os.path.join(os.path.dirname(__file__), 'masks')
TEX   = os.path.join(os.path.dirname(__file__), 'tex')
rng   = np.random.default_rng(7)

def _box(a, r):
    if r < 1: return a
    k = 2*r + 1
    c = np.cumsum(np.pad(a, ((r+1, r), (0, 0)), mode='edge'), axis=0)
    a = (c[k:] - c[:-k]) / k
    c = np.cumsum(np.pad(a, ((0, 0), (r+1, r)), mode='edge'), axis=1)
    return (c[:, k:] - c[:, :-k]) / k

def blur(a, s):
    """Three box passes approximate a Gaussian, and unlike PIL's it takes
    signed floats, which the height field needs."""
    a = a.astype(np.float32)
    r = max(1, int(round(s * 0.90)))
    for _ in range(3): a = _box(a, r)
    return a

def alpha(name):
    return np.asarray(Image.open(f'{MASKS}/{name}.png'))[:, :, 3].astype(np.float32) / 255.0

def noise(shape, cells, seed=0, ax=1.0, ay=1.0):
    """Smooth value noise by upsampling a small random grid."""
    h, w = shape
    g = np.random.default_rng(seed).random((max(2,int(cells*ay)), max(2,int(cells*ax))))
    return np.asarray(Image.fromarray((g*255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(np.float32)/255.0

def fractal(shape, cells, seed, ax=1.0, ay=1.0, oct=4):
    out = np.zeros(shape, np.float32); amp = 1.0; tot = 0.0
    for i in range(oct):
        out += amp * noise(shape, cells*(2**i), seed+i*17, ax, ay); tot += amp; amp *= 0.5
    return out / tot

def warp(f, shape, seed, amt=26.0):
    """Push a fold field sideways by a slow wave so the folds wander like
    cloth instead of running dead straight like boards."""
    h, w = shape
    d = (fractal(shape, 2, seed+303, ax=0.5, ay=2.2) - 0.5) * 2.0 * amt
    xi = np.clip(np.arange(w)[None, :] + d, 0, w-1)
    x0 = np.floor(xi).astype(np.int32); x1 = np.clip(x0+1, 0, w-1); t = xi - x0
    r = np.arange(h)[:, None]
    return f[r, x0]*(1-t) + f[r, x1]*t

def weave(name, shape, scale=1.0):
    t = Image.open(f'{TEX}/{name}.png').convert('L')
    if scale != 1.0:
        t = t.resize((max(8,int(t.width*scale)), max(8,int(t.height*scale))), Image.LANCZOS)
    h, w = shape; tw, th = t.size
    tiled = Image.new('L', (w + tw, h + th))
    for y in range(0, h + th, th):
        for x in range(0, w + tw, tw): tiled.paste(t, (x, y))
    return (np.asarray(tiled.crop((0, 0, w, h))).astype(np.float32) - 128.0) / 128.0

def normals(H, strength):
    gy, gx = np.gradient(H * strength)
    nz = np.ones_like(H)
    L = np.sqrt(gx*gx + gy*gy + nz*nz)
    return -gx/L, -gy/L, nz/L

def unit(v):
    v = np.array(v, np.float32); return v / np.linalg.norm(v)

MATERIALS = {
  #            fold  weave  spec  exp   sheen            ambient
  'cloth':   dict(fold=0.92, wv=0.20, spec=0.14, exp=18,  sheen=(1.00,.97,.93), amb=0.30, wtex='weave-twill'),
  'poplin':  dict(fold=0.72, wv=0.26, spec=0.20, exp=30,  sheen=(1.00,.99,.96), amb=0.34, wtex='weave-poplin'),
  'canvas':  dict(fold=0.98, wv=0.26, spec=0.09, exp=12,  sheen=(1.00,.96,.90), amb=0.28, wtex='weave-canvas'),
  'bonded':  dict(fold=0.85, wv=0.18, spec=0.26, exp=40,  sheen=(1.00,.98,.95), amb=0.32, wtex='weave-bonded'),
  'knit':    dict(fold=1.05, wv=0.34, spec=0.07, exp=9,   sheen=(1.00,.95,.88), amb=0.26, wtex='weave-canvas'),
  'denim':   dict(fold=1.00, wv=0.30, spec=0.11, exp=15,  sheen=(.98,.98,1.00), amb=0.27, wtex='weave-twill'),
  'silk':    dict(fold=0.80, wv=0.10, spec=0.62, exp=90,  sheen=(1.00,.98,.96), amb=0.33, wtex='weave-poplin'),
  'leather': dict(fold=0.55, wv=0.16, spec=0.46, exp=55,  sheen=(1.00,.96,.90), amb=0.30, wtex='weave-bonded'),
  'metal':   dict(fold=0.22, wv=0.04, spec=1.15, exp=160, sheen=(1.00,.97,.90), amb=0.38, wtex='weave-poplin'),
}

KEY  = unit((-0.42, -0.70, 0.58))
FILL = unit(( 0.68, -0.18, 0.52))
RIM  = unit(( 0.25,  0.72, 0.34))
VIEW = unit(( 0.0,   0.0,  1.0))

def shade(mask, base, mat, seed, seam=None, drape=1.0):
    """mask -> lit RGB for one material region."""
    m = MATERIALS[mat]; shp = mask.shape
    soft = blur(mask, 7.0)
    dome = blur(mask, 60.0); dome = dome / (dome.max() + 1e-6)  # volume: thick in the middle
    # Folds hang: stretched hard along y, narrow in x, with a second
    # coarser set crossing them so the drape is not a corduroy pattern.
    f1 = warp((fractal(shp, 5, seed,    ax=3.6*drape, ay=0.17) - 0.5)*2.0, shp, seed, 30.0)
    f2 = warp((fractal(shp, 3, seed+41, ax=1.5*drape, ay=0.60) - 0.5)*2.0, shp, seed+7, 18.0)
    micro = (fractal(shp, 16, seed+91, ax=1.2, ay=0.9) - 0.5) * 2.0
    gate = 0.42 + 0.58*dome
    H = dome*34.0 + (f1*17.5 + f2*11.0)*m['fold']*gate + micro*3.0*m['fold']
    if seam is not None:
        H -= blur(seam, 2.2) * 17.0                            # creases pull the surface in
    H = blur(H, 1.4)
    nx, ny, nz = normals(H, 0.82)

    def lam(L): return np.clip(nx*L[0] + ny*L[1] + nz*L[2], 0, None)
    hv = unit(KEY + VIEW)
    spec = np.clip(nx*hv[0] + ny*hv[1] + nz*hv[2], 0, None) ** m['exp']

    ao = np.clip(0.30 + 0.70*dome, 0, 1)                       # darker toward the edges
    lit = m['amb']*ao + 0.92*lam(KEY)*ao + 0.34*lam(FILL) + 0.20*lam(RIM)*(1.0-dome)

    wv = (weave(m['wtex'], shp, 0.55)*0.65 + weave(m['wtex'], shp, 1.6)*0.35) * m['wv'] * 1.5
    alb = np.array(base, np.float32)[None, None, :] / 255.0
    rgb = alb * (lit * (1.0 + wv))[:, :, None]
    rgb += (spec * m['spec'])[:, :, None] * np.array(m['sheen'], np.float32)[None, None, :]
    if seam is not None:                                       # topstitch: a bright thread in the crease
        st = blur(seam, 0.7) * 0.5
        rgb += st[:, :, None] * np.array(m['sheen'], np.float32)[None, None, :] * 0.12
    return np.clip(rgb, 0, 1), soft

def backdrop(shp, top, bot, warm=True):
    h, w = shp
    y = np.repeat(np.linspace(0, 1, h)[:, None] ** 1.25, w, axis=1)
    g = (np.array(top, np.float32)[None, None, :]*(1-y)[:, :, None]
         + np.array(bot, np.float32)[None, None, :]*y[:, :, None]) / 255.0
    xx = np.linspace(-1, 1, w)[None, :]; yy = np.linspace(-1, 1, h)[:, None]
    pool = np.broadcast_to(np.exp(-((xx**2)/0.78 + ((yy+0.34)**2)/0.60)), (h, w))        # the light pool behind the piece
    g *= (0.80 + 0.30*pool)[:, :, None]
    vig = np.broadcast_to(np.exp(-((xx**2)/2.1 + (yy**2)/2.3)), (h, w))
    g *= (0.74 + 0.26*vig)[:, :, None]
    g += (rng.standard_normal(g.shape[:2]) * 0.0045)[:, :, None]
    return np.clip(g, 0, 1)

def compose(garment, parts, bg, out, size=(900, 1170), shadow=0.56, lift=0.0):
    """parts: list of (layer, colour, material, drape). Later entries paint on top."""
    shp = (size[1], size[0])
    body = alpha(f'{garment}-body')
    canvas = backdrop(shp, *bg)

    sil = np.clip(body + alpha(f'{garment}-accent'), 0, 1)
    # Cast: the silhouette itself, pushed down-right and softened. Close to
    # the piece, so it sits on the sweep instead of hovering over a blob.
    cast = np.zeros_like(sil)
    dy, dx = int(size[1]*0.022), int(size[0]*0.020)
    cast[dy:, dx:] = sil[:-dy, :-dx]
    canvas *= (1.0 - np.clip(blur(cast, 22.0), 0, 1)*shadow*0.70)[:, :, None]
    canvas *= (1.0 - np.clip(blur(cast,  7.0), 0, 1)*shadow*0.42)[:, :, None]
    # Contact: a dark hairline where the cloth meets its own shadow
    canvas *= (1.0 - np.clip(blur(sil, 2.5) - sil, 0, 1)*0.55)[:, :, None]

    seam = alpha(f'{garment}-seam')
    # Painted in SVG order, so a bezel can sit over a case and a dial over
    # the bezel without the layers fighting each other.
    for i, (layer, col, mat, drape) in enumerate(parts):
        a = alpha(f'{garment}-{layer}')
        if a.max() < 0.01: continue
        rgb, soft = shade(a, col, mat, 11 + i*31, seam=seam*a if layer != 'stud' else None, drape=drape)
        aa = np.clip(blur(a, 0.7), 0, 1)[:, :, None]
        canvas = canvas*(1-aa) + rgb*aa

    canvas += (rng.standard_normal(canvas.shape[:2]) * 0.006)[:, :, None]   # film grain
    Image.fromarray((np.clip(canvas, 0, 1)*255).astype(np.uint8)).save(out, quality=92)
    return out
