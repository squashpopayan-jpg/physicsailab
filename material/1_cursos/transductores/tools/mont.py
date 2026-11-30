"""Hojas de contacto (8 simulaciones por imagen) a partir de shots/all/."""
import glob, os
from PIL import Image, ImageDraw

root = os.path.join(os.path.dirname(__file__), '..', 'shots')
files = sorted(glob.glob(os.path.join(root, 'all', '*.png')))
W, H = 640, 420
for k in range(0, len(files), 8):
    sheet = Image.new('RGB', (W * 2, H * 4), 'white')
    d = ImageDraw.Draw(sheet)
    for i, f in enumerate(files[k:k + 8]):
        im = Image.open(f).convert('RGB')
        im.thumbnail((W, H - 14))
        x, y = (i % 2) * W, (i // 2) * H
        sheet.paste(im, (x, y + 14))
        d.text((x + 4, y + 2), os.path.basename(f), fill=(200, 0, 0))
        d.rectangle([x, y, x + W - 1, y + H - 1], outline=(150, 150, 150))
    sheet.save(os.path.join(root, f'sheet{k // 8}.png'))
print(len(files), 'capturas en', (len(files) + 7) // 8, 'hojas')
