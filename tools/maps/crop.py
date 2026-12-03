# Close-up of a map region at full size: sky + bg + fg. Usage: crop.py key x0 y0 x1 y1 out
import sys
from PIL import Image
key, x0, y0, x1, y1, out = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6]
fg = Image.open(f'assets/maps/{key}-fg.webp').convert('RGBA')
bg = Image.open(f'assets/maps/{key}-bg.webp').convert('RGBA')
k = fg.width / bg.width
w, h = x1 - x0, y1 - y0
im = Image.new('RGBA', (w, h), (176, 205, 222, 255))
im.alpha_composite(bg.crop((x0, y0, x1, y1)))
im.alpha_composite(fg.crop((int(x0 * k), int(y0 * k), int(x1 * k), int(y1 * k))).resize((w, h), Image.LANCZOS))
im.convert('RGB').save(out)
