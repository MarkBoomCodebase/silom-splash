"""Skin each painted pose to its joints.

A pose keeps its original pixels. This builds a small grid over the painting
and measures, through the painted shape only, how near every point is to each
bone. The result goes to assets/resources/Poses.json, which Puppet.ts expands
into DragonBones meshes over the textures that the game already loads.

Run: python studio/previews/silom-creator/pose-rig.py   (numpy, scipy, Pillow)
"""
import base64, importlib.util, json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage, sparse
from scipy.sparse.csgraph import dijkstra

HERE = Path(__file__).parent
spec = importlib.util.spec_from_file_location('bones', HERE / 'pose-bones.py')
src = importlib.util.module_from_spec(spec); spec.loader.exec_module(src)
FINE, KEEP = 4, 4


def graph(solid, walls):
    """Walking on paint is cheap, across a gap dear, over a cut dearest."""
    h, w = solid.shape
    cost = np.where(solid, 1., 16.) + walls * 90.
    ids = np.arange(h * w).reshape(h, w)
    rows, cols, vals = [], [], []
    for dy, dx, far in ((0, 1, 1), (1, 0, 1), (1, 1, 1.414), (1, -1, 1.414)):
        a = ids[:h - dy, max(0, -dx):w - max(0, dx)]
        b = ids[dy:, max(0, dx):w + min(0, dx)]
        rows.append(a.ravel()); cols.append(b.ravel())
        vals.append((cost.ravel()[a.ravel()] + cost.ravel()[b.ravel()]) / 2 * far * FINE)
    n = h * w
    return sparse.csr_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), (n, n))


def rig(name, text):
    image = Image.open(HERE / f'assets/resources/art/{name}.webp').convert('RGBA')
    alpha = np.asarray(image)[:, :, 3]
    # The wide group pictures use a slightly larger cell.
    CELL = 16 if image.width > 720 else 12
    H, W = alpha.shape
    bones, spots = [], []
    for line in text.strip().splitlines():
        key, parent, *n = line.split()
        (bones if len(n) == 5 else spots).append((key, parent, *map(int, n)))
    names = [b[0] for b in bones]
    assert len(set(names)) == len(names), name
    for key, parent, *_ in bones + spots:
        assert parent == '-' or parent in names, (name, key, parent)
    fh, fw = H // FINE, W // FINE
    solid = alpha[:fh * FINE, :fw * FINE].reshape(fh, FINE, fw, FINE).max((1, 3)) > 70
    wall = Image.new('L', (fw, fh)); pen = ImageDraw.Draw(wall)
    for cut in src.CUTS.get(name, []):
        pen.line([(x / FINE, y / FINE) for x, y in cut], fill=1, width=1)
    net = graph(solid, np.asarray(wall, float))
    near = []
    for key, parent, x0, y0, x1, y1, reach in bones:
        steps = max(2, int(np.hypot(x1 - x0, y1 - y0) / FINE) + 1)
        xs = np.clip(np.linspace(x0, x1, steps) / FINE, 0, fw - 1).astype(int)
        ys = np.clip(np.linspace(y0, y1, steps) / FINE, 0, fh - 1).astype(int)
        far = dijkstra(net, directed=False, indices=np.unique(ys * fw + xs), min_only=True).reshape(fh, fw)
        near.append(np.maximum(0, far - reach * .8))
    near = np.array(near)

    # Loose coins, petals and drops each float on a bone of their own.
    body = ndimage.binary_dilation(alpha > 60, iterations=5)
    label, count = ndimage.label(body)
    sizes = ndimage.sum(alpha > 60, label, range(1, count + 1))
    touched = {label[min(H - 1, y), min(W - 1, x)] for b in bones for x, y in ((b[2], b[3]), (b[4], b[5]))}
    loose = [i + 1 for i in np.argsort(-sizes) if i + 1 not in touched and sizes[i] > 60][:14]

    gw, gh = -(-W // CELL), -(-H // CELL)
    owner = np.zeros((gh, gw), int) - 1
    for gy in range(gh):
        for gx in range(gw):
            box = np.s_[gy * CELL:(gy + 1) * CELL, gx * CELL:(gx + 1) * CELL]
            if alpha[box].max() < 5: continue
            ids = np.bincount(label[box][alpha[box] > 60], minlength=count + 1)[1:] if count else np.zeros(1)
            best = int(np.argmax(ids)) + 1 if ids.size and ids.max() else 0
            owner[gy, gx] = loose.index(best) + 1 if best in loose else 0
    # Faint edges follow the piece next to them.
    for _ in range(2):
        for gy, gx in np.argwhere(owner == 0):
            box = np.s_[gy * CELL:(gy + 1) * CELL, gx * CELL:(gx + 1) * CELL]
            if alpha[box].max() > 60: continue
            around = owner[max(0, gy - 1):gy + 2, max(0, gx - 1):gx + 2]
            if (around > 0).any() and (around == 0).sum() <= 4: owner[gy, gx] = around.max()

    out = [[b[0], names.index(b[1]) if b[1] != '-' else -1, b[2], b[3], b[4], b[5]] for b in bones]
    for i, comp in enumerate(loose):
        cy, cx = ndimage.center_of_mass(label == comp)
        out.append([f'bit{i}', -1, round(cx), round(cy), round(cx), round(cy) - 10])
    start = len(out)
    for key, parent, x, y, rx, ry in spots:
        out.append([key, names.index(parent), x, y, x, y - ry])

    index, verts, weights = {}, [], []
    def vertex(own, gx, gy):
        spot = (own, gx, gy)
        if spot in index: return index[spot]
        x, y = min(W, gx * CELL), min(H, gy * CELL)
        w = np.zeros(len(out))
        if own: w[len(bones) + own - 1] = 1
        else:
            d = near[:, min(fh - 1, y // FINE), min(fw - 1, x // FINE)]
            w[:len(bones)] = 1 / (d + 5) ** 3
            w[w < w.max() * .02] = 0
            w /= w.sum()
            for j, (_, _, ex, ey, rx, ry) in enumerate(spots):
                r = np.hypot((x - ex) / rx, (y - ey) / ry)
                s = np.clip((1.75 - r) / .75, 0, 1); s = s * s * (3 - 2 * s)
                w *= 1 - s; w[start + j] = s
        top = np.argsort(-w)[:KEEP]
        q = np.round(255 * w[top] / w[top].sum()).astype(int); q[0] += 255 - q.sum()
        verts.append((x, y))
        weights.append([(int(b), int(v)) for b, v in zip(top, q) if v > 0])
        return index.setdefault(spot, len(verts) - 1)
    cells = []
    for gy, gx in np.argwhere(owner >= 0):
        o = owner[gy, gx]
        cells.append([vertex(o, gx, gy), vertex(o, gx + 1, gy), vertex(o, gx, gy + 1), vertex(o, gx + 1, gy + 1)])
    # Bytes: vertex columns and rows, cell corners, then pairs of bone and weight.
    grid = bytes(v for x, y in verts for v in (-(-x // CELL), -(-y // CELL)))
    quads = np.array(cells, '<u2').tobytes()
    skin = bytes(v for w in weights for p in ([len(w)], *w) for v in p)
    pack = lambda b: base64.b64encode(b).decode()
    print(f'{name:18} {len(verts):5} points {len(cells):5} cells {len(out):3} bones {len(loose)} loose')
    return {'w': W, 'h': H, 'cell': CELL, 'bones': out, 'grid': pack(grid), 'quads': pack(quads), 'skin': pack(skin)}


if __name__ == '__main__':
    only = sys.argv[1:]
    target = HERE / 'assets/resources/Poses.json'
    data = json.loads(target.read_text()) if only and target.exists() else {}
    for name, text in src.POSES.items():
        if not only or name in only: data[name] = rig(name, text)
    target.write_text(json.dumps(data, separators=(',', ':')), newline='\n')
    print(round(target.stat().st_size / 1024), 'KB')
