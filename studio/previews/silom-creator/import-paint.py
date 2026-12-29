"""Clean fresh paintings and keep them as compact masters in paint/.

python import-paint.py <folder of PNG files> [name ...]
Removes faint matte noise and stray specks, trims the canvas and saves WebP.
artwork.mjs fits the masters to the sizes the Cocos scenes expect.
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

DEST = Path(__file__).resolve().parent/'paint'
LIMIT = {'city': 1600, 'scene': 1440, 'pose': 800, 'trio': 1000, 'spirit': 1200, 'logo': 1050,
         'entry': 1050, 'win': 1125, 'frame': 1500, 'pavilion': 900, 'rim': 1000, 'pill': 700,
         'empty': 740, 'heap': 700, 'market': 1500, 'roof': 1500, 'train': 1300, 'float': 1000,
         'tuktuk': 960, 'tank': 700, 'curl': 1030, 'leaf': 720, 'splash': 1500, 'sea': 1400}
LAYERS = ('body', 'torso', 'head', 'hair', 'blink', 'arm', 'ear', 'trunk', 'bare', 'garland')


def clean(im):
    a = np.array(im.convert('RGBA'))
    alpha = a[..., 3].astype(int)
    alpha = np.where(alpha < 14, 0, np.where(alpha > 244, 255, alpha))
    n, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > 60).astype('uint8'), connectivity=8)
    keep = np.zeros(n, bool)
    keep[1:] = stats[1:, 4] > 90
    solid = cv2.dilate(keep[labels].astype('uint8'), np.ones((9, 9), 'uint8')) > 0
    a[..., 3] = np.where(solid, alpha, 0)
    a[a[..., 3] == 0] = 0
    return Image.fromarray(a.astype('uint8'), 'RGBA')


def convert(path):
    name, target = path.stem, DEST/(path.stem+'.webp')
    im = Image.open(path)
    if 'A' in im.getbands() and im.getchannel('A').getextrema()[0] < 250:
        im = clean(im)
        im = im.crop(im.getbbox())
    else:
        im = im.convert('RGB')
    limit = next((v for k, v in LIMIT.items() if name.startswith(k)), 560)
    im.thumbnail((limit, limit), Image.LANCZOS)
    im.save(target, quality=92, method=6, exact=False)
    return f'{name} {im.size} {im.mode} {target.stat().st_size//1024} KB'


def main():
    source, names = Path(sys.argv[1]), sys.argv[2:]
    jobs = []
    for path in sorted(source.glob('*.png')):
        name, target = path.stem, DEST/(path.stem+'.webp')
        if names and name not in names or name.split('-')[0].rstrip('LR') in LAYERS:
            continue
        # Named files are always redone. Otherwise only new or changed paintings are.
        if names or not target.exists() or not target.stat().st_size or target.stat().st_mtime < path.stat().st_mtime:
            jobs.append(path)
    with ProcessPoolExecutor(4) as pool:
        for line in pool.map(convert, jobs):
            print(line)


if __name__ == '__main__':
    main()
