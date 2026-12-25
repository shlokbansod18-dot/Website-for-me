import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cloth import compose
from PIL import Image
import os

PLUM=(73,33,74); CAMEL=(194,140,106); IVORY=(228,216,198); TEAL=(34,99,104)
NAVY=(31,42,61); OLIVE=(98,94,64); BLACK=(40,34,42); CLAY=(142,99,73)
BRASS=(206,168,116); STEEL=(178,180,186); BONE=(242,237,227); GUM=(52,44,46)
SAND=(214,186,150); INK=(34,28,38)
L=((246,241,233),(221,209,194))

# slug, symbol, body, bodymat, accent, accentmat, stud, drape
P = [
 ('coat-plum',    'gm-coat',    PLUM,  'canvas', CAMEL, 'leather', BRASS, 1.10),
 ('jacket-field', 'gm-jacket',  OLIVE, 'canvas', SAND,  'canvas',  STEEL, 1.05),
 ('shirt-camel',  'gm-shirt',   CAMEL, 'poplin', IVORY, 'poplin',  BRASS, 0.95),
 ('shirt-ivory',  'gm-shirt',   IVORY, 'poplin', CAMEL, 'poplin',  BRASS, 0.95),
 ('tee-ink',      'gm-tee',     INK,   'cloth',  CAMEL, 'cloth',   BRASS, 0.85),
 ('cami-ivory',   'gm-top',     IVORY, 'silk',   CAMEL, 'silk',    BRASS, 0.70),
 ('knit-clay',    'gm-knit',    CLAY,  'knit',   CAMEL, 'knit',    BRASS, 1.00),
 ('knit-navy',    'gm-knit',    NAVY,  'knit',   IVORY, 'knit',    STEEL, 1.00),
 ('trouser-plum', 'gm-trousers',PLUM,  'cloth',  PLUM,  'cloth',   STEEL, 1.00),
 ('jogger-camel', 'gm-joggers', CAMEL, 'knit',   CLAY,  'knit',    BRASS, 1.00),
 ('jean-navy',    'gm-jeans',   NAVY,  'denim',  CAMEL, 'leather', BRASS, 1.00),
 ('skirt-camel',  'gm-skirt',   CAMEL, 'cloth',  IVORY, 'poplin',  BRASS, 0.62),
 ('dress-ivory',  'gm-dress',   IVORY, 'silk',   CAMEL, 'silk',    BRASS, 0.80),
 ('dress-plum',   'gm-dress',   PLUM,  'silk',   CAMEL, 'silk',    BRASS, 0.80),
 ('shoe-camel',   'gm-shoe',    CLAY,  'leather',GUM,   'leather', BRASS, 0.40),
 ('shoe-bone',    'gm-shoe',    BONE,  'leather',GUM,   'leather', STEEL, 0.40),
 ('shoe-navy',    'gm-shoe',    NAVY,  'leather',GUM,   'leather', BRASS, 0.40),
 ('watch-bronze', 'gm-watch',   INK,   'metal',  CLAY,  'leather', BRASS, 0.35),
 ('watch-bone',   'gm-watch',   (58,52,56),'metal',SAND,'leather', STEEL, 0.35),
 ('watch-mid',    'gm-watch',   INK,   'metal',  NAVY,  'leather', STEEL, 0.35),
 ('set-ivory',    'gm-lingerie',IVORY, 'silk',   CAMEL, 'silk',    BRASS, 0.70),
 ('set-camel',    'gm-lingerie',CAMEL, 'silk',   IVORY, 'silk',    BRASS, 0.70),
 ('set-plum',     'gm-lingerie',PLUM,  'silk',   CAMEL, 'silk',    BRASS, 0.70),
 ('robe-ivory',   'gm-coat',    (236,226,210),'silk', CAMEL, 'silk', BRASS, 1.00),
]

HERE=os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(HERE,'build'), exist_ok=True)
OUT=os.path.abspath(os.path.join(HERE,'..','..','assets','img','shot'))
os.makedirs(OUT, exist_ok=True)
FACE = {'watch-bronze': INK, 'watch-bone': (46,40,44), 'watch-mid': (24,32,48)}

for slug, gid, b, bm, a, am, st, dr in P:
    tmp=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build', f'_{slug}.jpg')
    parts=[('body',b,bm,dr), ('accent',a,am,dr),
           ('face', FACE.get(slug, b), 'metal', 0.3), ('stud',st,'metal',1.0)]
    compose(gid, parts, L, tmp)
    im=Image.open(tmp).resize((600,780), Image.LANCZOS)
    im.save(f'{OUT}/{slug}.jpg', quality=84, optimize=True, progressive=True)
    print(slug, os.path.getsize(f'{OUT}/{slug}.jpg')//1024, 'KB')
