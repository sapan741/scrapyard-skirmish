import sys
from PIL import Image
key, W, H, sky = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4].split(',')
S = 0.5
w, h = int(W*S), int(H*S)
def hexc(c): return tuple(int(c[i:i+2],16) for i in (1,3,5))+(255,)
top, bot = Image.new('RGBA',(w,h),hexc(sky[0])), Image.new('RGBA',(w,h),hexc(sky[2]))
im = Image.composite(bot, top, Image.linear_gradient('L').resize((w,h)))
for name, hz in [('far', 0.42), ('mid', 0.6)]:
    L = Image.open(f'assets/maps/{key}-{name}.webp').convert('RGBA')
    lw = int((W+2400)*S); L = L.resize((lw, int(760*S)))
    y = int(h*hz) - L.height + int(120*S)
    crop = L.crop((int(1200*S), 0, int(1200*S)+w, L.height))
    # extend bottom pixel band downwards to the bottom of the canvas (matching in-game render.js)
    bot_col = crop.getpixel((w // 2, crop.height - 1))
    if y + L.height < h:
        im.paste(bot_col, (0, y + L.height, w, h))
    im.alpha_composite(crop, (0, max(-L.height, y)))
for n in ('bg','fg'):
    L = Image.open(f'assets/maps/{key}-{n}.webp').convert('RGBA').resize((w,h))
    im.alpha_composite(L)
im.convert('RGB').save(f'/tmp/prev-{key}.png')
print(im.size)

# thumbnail for the map picker: a 16:9 crop of the whole-map preview, 640x360
crops = {'village': (345, 0, 2656, 1300), 'jungle': (300, 200, 2700, 1550), 'stepwell': (500, 150, 2900, 1500), 'goldcity': (150, 50, 2290, 1254), 'caves': (300, 0, 2900, 1462)}
idx = {'village': 0, 'jungle': 1, 'stepwell': 2, 'goldcity': 3, 'caves': 4}
if key in crops:
    x0, y0, x1, y1 = [int(v * S) for v in crops[key]]
    im.crop((x0, y0, x1, y1)).convert('RGB').resize((640, 360), Image.LANCZOS).save(f'assets/maps/map-{idx[key]}.jpg', quality=86)
