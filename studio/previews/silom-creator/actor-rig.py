"""Cut the painted part sheets into jointed DragonBones actors.

python actor-rig.py            writes assets/resources/actors/{mali,chang,ton}_{ske,tex}
Sheets are in paint/actors/. Bones, pivots and drawing order are listed below.
Every bone rests without rotation, limbs hanging straight down, feet on y = 0.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = Path(__file__).parent
PAINT, OUT = HERE / 'paint/actors', HERE / 'assets/resources/actors'
FACES = ['Joy', 'Laugh', 'Smile', 'Wow', 'Focus', 'Wink']

def pieces(name, small=1500, row=340):
    im = Image.open(PAINT / (name + '.webp')).convert('RGBA')
    px = np.array(im); a = px[..., 3]
    # The sheets carry a faint veil between the parts.
    px[..., 3] = np.clip((a.astype(int) - 14) * 255 // 236, 0, 255)
    lab, n = nd.label(nd.binary_closing(a > 60, iterations=2)); box = nd.find_objects(lab)
    size = nd.sum(a > 60, lab, range(1, n + 1)); found = []
    for i in range(n):
        if size[i] < small: continue
        near = nd.binary_dilation(lab == i + 1, iterations=3)
        y, x = box[i]; y = slice(max(0, y.start - 3), y.stop + 3); x = slice(max(0, x.start - 3), x.stop + 3)
        cut = px[y, x].copy(); cut[..., 3] = np.where(near[y, x], cut[..., 3], 0)
        found.append((round((y.start + y.stop) / 2 / row), x.start, Image.fromarray(cut)))
    return [f[2] for f in sorted(found, key=lambda f: f[:2])]

def wipe(im, *shapes):
    """Remove soft-edged polygons, in fractions of the piece."""
    from PIL import ImageDraw, ImageFilter, ImageChops
    m = Image.new('L', im.size, 255); d = ImageDraw.Draw(m)
    for s in shapes: d.polygon([(x * im.width, y * im.height) for x, y in s], fill=0)
    im = im.copy(); im.putalpha(ImageChops.multiply(im.getchannel('A'), m.filter(ImageFilter.GaussianBlur(1.2)))); return im

# bone: parent, (piece the parent is drawn with, x, y as fractions of that piece)
# piece: sheet index, scale, bone that carries it, pivot on the piece, further joints on it
ACTORS = {
 'mali': dict(pieces={
   'torso': (3, 1, 'chest', (.57, .93), []), 'skirt': (4, 1, 'hip', (.52, .10), []),
   'armN': (5, .84, 'armN', (.50, .17), []), 'armF': (5, .80, 'armF', (.50, .17), []),
   'openN': (6, .80, 'foreN', (.48, .09), [('handN', .50, .60)]), 'gripN': (7, .80, 'foreN', (.50, .09), [('handN', .50, .62)]),
   'openF': (6, .76, 'foreF', (.48, .09), [('handF', .50, .60)]), 'gripF': (7, .76, 'foreF', (.50, .09), [('handF', .50, .62)]),
   'legN': (9, .84, 'legN', (.50, .13), []), 'legF': (11, .80, 'legF', (.50, .13), []),
   'shinN': (10, .86, 'shinN', (.42, .11), [('footN', .40, .80)]), 'shinF': (12, .82, 'shinF', (.42, .11), [('footF', .40, .80)]),
   'head': (0, 1, 'head', (.655, .955), []),
   'hair': (2, 1.02, 'hair1', (.62, .30), [('hair2', .50, .58), ('hair3', .42, .80)]),
   'sash': (13, .8, 'sash1', (.93, .12), [('sash2', .60, .38), ('sash3', .30, .62)]),
   'bowl': (8, .80, 'propN', (.50, .42), []), 'petals': ('props', 4, .62, 'propN', (.50, .42), []),
   'parasol': ('props', 3, .95, 'propF', (.50, .86), []),
  }, bones=[
   ('chest', 'hip', None), ('head', 'chest', ('torso', .60, .10)), ('armN', 'chest', ('torso', .235, .20)), ('armF', 'chest', ('torso', .865, .20)),
   ('foreN', 'armN', ('armN', .50, .86)), ('foreF', 'armF', ('armF', .50, .86)),
   ('propN', 'handN', ('gripN', .50, .86)), ('propF', 'handF', ('gripF', .50, .86)),
   ('legN', 'hip', ('skirt', .34, .30)), ('legF', 'hip', ('skirt', .66, .30)), ('shinN', 'legN', ('legN', .50, .90)), ('shinF', 'legF', ('legF', .50, .90)),
   ('hair1', 'head', ('head', .52, .40)), ('sash1', 'hip', ('skirt', .16, .08)),
  ], order=['sash', 'hair', 'parasolB', 'armFB', 'foreFB', 'shinF', 'legF', 'shinN', 'legN', 'skirt', 'torso', 'head', 'armFT', 'parasolT', 'foreFT', 'armN', 'propN', 'foreN']),
 'chang': dict(pieces={
   'torso': (6, 1, 'chest', (.50, .84), []),
   'armN': (2, .86, 'armN', (.55, .17), []), 'armF': (8, .82, 'armF', (.45, .17), []),
   'openN': (7, .74, 'foreN', (.55, .10), [('handN', .53, .58)]), 'openF': (9, .70, 'foreF', (.48, .10), [('handF', .48, .58)]),
   'legN': (10, .84, 'legN', (.5, .2), []), 'legF': (12, .80, 'legF', (.5, .2), []),
   'shinN': (11, .80, 'shinN', (.45, .12), [('footN', .42, .72)]), 'shinF': (13, .76, 'shinF', (.45, .12), [('footF', .42, .72)]),
   'head': (0, 1.16, 'head', (.56, .93), []),
   'earN': (3, 1.08, 'earN', (.92, .52), []), 'earF': (4, 1.0, 'earF', (.10, .50), []),
   'trunk': (5, .92, 'trunk1', (.50, .10), [('trunk2', .50, .30), ('trunk3', .51, .49), ('trunk4', .52, .67), ('trunk5', .52, .83)]),
  }, bones=[
   ('chest', 'hip', None), ('head', 'chest', ('torso', .52, .10)), ('armN', 'chest', ('torso', .17, .27)), ('armF', 'chest', ('torso', .80, .25)),
   ('foreN', 'armN', ('armN', .42, .83)), ('foreF', 'armF', ('armF', .56, .83)),
   ('legN', 'hip', ('torso', .30, .86)), ('legF', 'hip', ('torso', .66, .86)), ('shinN', 'legN', ('legN', .5, .86)), ('shinF', 'legF', ('legF', .5, .86)),
   ('earN', 'head', ('head', .25, .56)), ('earF', 'head', ('head', .90, .50)), ('trunk1', 'head', ('head', .715, .60)),
  ], order=['armFB', 'foreFB', 'shinF', 'legF', 'shinN', 'legN', 'torso', 'earF', 'earN', 'head', 'trunk', 'armFT', 'foreFT', 'armN', 'foreN']),
 'ton': dict(pieces={
   'torso': (3, 1, 'chest', (.52, .88), []), 'hips': (10, .94, 'hip', (.52, .22), []),
   'armN': (5, .92, 'armN', (.5, .2), []), 'armF': (8, .88, 'armF', (.5, .2), []),
   'gripN': (7, .84, 'foreN', (.50, .10), [('handN', .48, .66)]), 'openN': (9, .84, 'foreN', (.40, .10), [('handN', .42, .52)]), 'gripF': (7, .80, 'foreF', (.50, .10), [('handF', .48, .66)]), 'openF': (9, .80, 'foreF', (.40, .10), [('handF', .42, .52)]),
   'legN': (4, .84, 'legN', (.5, .18), []), 'legF': (6, .80, 'legF', (.5, .18), []),
   'shinN': (11, .82, 'shinN', (.44, .13), [('footN', .36, .80)]), 'shinF': (12, .78, 'shinF', (.44, .13), [('footF', .36, .80)]),
   'head': (0, 1.12, 'head', (.54, .93), []),
   'tail': (13, .62, 'tail1', (.93, .15), [('tail2', .60, .45), ('tail3', .30, .60)]),
   'gun': (2, .92, 'propN', (.27, .72), []),
  }, bones=[
   ('chest', 'hip', None), ('head', 'chest', ('torso', .57, .10)), ('armN', 'chest', ('torso', .17, .25)), ('armF', 'chest', ('torso', .87, .25)),
   ('foreN', 'armN', ('armN', .47, .84)), ('foreF', 'armF', ('armF', .47, .84)),
   ('propN', 'handN', ('gripN', .50, .84)),
   ('legN', 'hip', ('hips', .27, .55)), ('legF', 'hip', ('hips', .70, .55)), ('shinN', 'legN', ('legN', .5, .84)), ('shinF', 'legF', ('legF', .5, .84)),
   ('tail1', 'hip', ('hips', .10, .16)),
  ], order=['tail', 'armFB', 'foreFB', 'shinF', 'legF', 'shinN', 'legN', 'hips', 'torso', 'head', 'armFT', 'foreFT', 'armN', 'propN', 'foreN']),
}
def build(name):
    art, face, props = pieces(name), pieces(name + '-faces', 9000, 9999), pieces('props')
    A = ACTORS[name]; P = A['pieces']
    if '--list' in sys.argv:
        for i, a in enumerate(art): print(name, i, a.size)
        for i, a in enumerate(props): print('props', i, a.size)
        return
    if name == 'mali': art[3] = wipe(art[3], [(-.1, .12), (.17, .06), (.24, .24), (.27, .62), (-.1, .62)], [(.93, .1), (1.1, .1), (1.1, .5), (.97, .5)])
    heads = [art[0], art[1]] + [f.resize(art[0].size, Image.LANCZOS) for f in face]
    image, place = {}, {}
    for key, spec in P.items():
        src = art
        if spec[0] == 'props': src, spec = props, spec[1:]
        i, scale, bone, pivot, joints = spec
        image[key] = (src[i], scale); place[key] = (bone, pivot, joints)
    size = lambda k: (image[k][0].width * image[k][1], image[k][0].height * image[k][1])
    # Rest positions of all bones.
    rest = {'root': (0, 0), 'hip': (0, 0), 'chest': (0, 0)}; parent = {'root': None, 'hip': 'root', 'chest': 'hip'}; order = ['root', 'hip', 'chest']
    def add(b, p, at): rest[b] = at; parent[b] = p; order.append(b)
    def inner(b):
        for k, (bone, pivot, joints) in place.items():
            if bone != b: continue
            prev = b
            for j, x, y in joints:
                if j not in rest: w, h = size(k); add(j, prev, (rest[b][0] + (x - pivot[0]) * w, rest[b][1] + (y - pivot[1]) * h))
                prev = j
    for b, p, at in A['bones']:
        if at:
            k, x, y = at; w, h = size(k); base, pivot, _ = place[k]
            if k == 'torso' and p == 'hip': base = 'chest'
            add(b, p, (rest[base][0] + (x - pivot[0]) * w, rest[base][1] + (y - pivot[1]) * h))
        inner(b)
    # Straight legs reach the ground: lift everything above the near sole.
    _, h = size('shinN'); sole = rest['shinN'][1] + (1 - place['shinN'][1][1]) * h
    for b in rest:
        if b != 'root': rest[b] = (rest[b][0], rest[b][1] - sole)
    # Pack every picture once.
    slots, used = [], {}
    def show(key, bone, pivot, joints, pic, scale):
        pid = id(pic)
        if pid not in used: used[pid] = (f'p{len(used)}', pic)
        return dict(tex=used[pid][0], pic=pic, scale=scale, bone=bone, pivot=pivot, joints=joints)
    for s in A['order']:
        base = s[:-1] if s[-1] in 'BT' and s[:-1] in ('armF', 'foreF', 'parasol') else s
        keys = {'foreN': ['openN', 'gripN'], 'foreF': ['openF', 'gripF'], 'propN': ['bowl', 'petals', 'gun']}.get(base, [base])
        if s == 'head': ds = [show(s, *place['head'], h, image['head'][1]) for h in heads]
        else: ds = [show(k, *place[k], *image[k]) for k in keys if k in image]
        slots.append((s, base, ds))
    W, x, y, high, atlas = 2048, 2, 2, 0, []
    for tex, pic in sorted(used.values(), key=lambda t: -t[1].height):
        if x + pic.width + 4 > W: x, y, high = 2, y + high + 4, 0
        atlas.append((tex, pic, x, y)); x += pic.width + 4; high = max(high, pic.height)
    H = (y + high + 5) // 4 * 4; page = Image.new('RGBA', (W, H))
    for tex, pic, x, y in atlas: page.paste(pic, (x, y))
    ids = {b: i for i, b in enumerate(order)}
    def display(d, base):
        pic, sc = d['pic'], d['scale']; w, h = pic.size; bx, by = rest[d['bone']]
        ox, oy = bx - d['pivot'][0] * w * sc, by - d['pivot'][1] * h * sc
        bend = base in ('torso', 'skirt')
        if not d['joints'] and not bend:
            return dict(name=d['tex'], path=d['tex'], type='image', transform=dict(x=round((.5 - d['pivot'][0]) * w * sc, 2), y=round((.5 - d['pivot'][1]) * h * sc, 2), scX=sc, scY=sc))
        a = np.array(pic)[..., 3]; cell = 22; nx, ny = -(-w // cell), -(-h // cell); pid, pts, tri = {}, [], []
        def pt(i, j):
            if (i, j) not in pid: pid[i, j] = len(pts); pts.append((min(w, i * cell), min(h, j * cell)))
            return pid[i, j]
        for j in range(ny):
            for i in range(nx):
                if a[j * cell:(j + 1) * cell, i * cell:(i + 1) * cell].max() > 3:
                    q = pt(i, j), pt(i + 1, j), pt(i, j + 1), pt(i + 1, j + 1); tri += [q[0], q[1], q[2], q[1], q[3], q[2]]
        sm = lambda t: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, t)))
        chain = [(d['bone'], *d['pivot'])] + list(d['joints']); line = [np.array([c[1] * w, c[2] * h]) for c in chain]
        weights = []
        for px, py in pts:
            if base == 'torso':
                t = sm((py / h - .72) / .28) * .75; ws = {'chest': 1 - t, 'hip': t}
            elif base == 'skirt':
                low = sm((py / h - .22) / .6) * .8; side = sm((px / w - .2) / .6); ws = {'hip': 1 - low, 'legN': low * (1 - side), 'legF': low * side}
            else:
                # Distance along the chain decides the bone; joints blend softly.
                p = np.array([px, py]); best, s = 1e9, 0; cum = 0; marks = [0]
                for n in range(len(line) - 1):
                    v = line[n + 1] - line[n]; L = np.hypot(*v); t = (p - line[n]) @ v / L / L
                    t = min(t, 1) if n < len(line) - 2 else t; t = max(t, 0) if n else t
                    dist = np.hypot(*(p - line[n] - v * t))
                    if dist < best: best, s = dist, cum + t * L
                    cum += L; marks.append(cum)
                ws, left = {}, 1.
                for n in range(len(chain) - 1, 0, -1):
                    r = .42 * (marks[n] - marks[n - 1]); t = sm((s - marks[n] + r) / (2 * r)); ws[chain[n][0]] = left * t; left *= 1 - t
                ws[chain[0][0]] = left
            ws = {b: v for b, v in ws.items() if v > .004}; tot = sum(ws.values())
            weights.append(len(ws))
            for b, v in ws.items(): weights += [ids[b], round(v / tot, 4)]
        use = sorted({b for b in weights_bones(weights)}); pose = []
        for b in use: pose += [b, 1, 0, 0, 1, round(rest[order[b]][0], 2), round(rest[order[b]][1], 2)]
        V = [round(v, 2) for px, py in pts for v in (ox + px * sc, oy + py * sc)]
        return dict(type='mesh', name=d['tex'], path=d['tex'], width=w, height=h, vertices=V, uvs=[round(v, 5) for px, py in pts for v in (px / w, py / h)], triangles=tri,
                    weights=weights, slotPose=[1, 0, 0, 1, 0, 0], bonePose=pose)
    bones = [dict(name='root')] + [dict(name=b, parent=parent[b], transform=dict(x=round(rest[b][0] - rest[parent[b]][0], 2), y=round(rest[b][1] - rest[parent[b]][1], 2))) for b in order[1:]]
    title = 'Actor-' + name; skin, slot = [], []
    for s, base, ds in slots:
        # A mesh is written in armature space, so its slot hangs on the root.
        mesh = bool(ds[0]['joints']) or base in ('torso', 'skirt')
        slot.append(dict(name=s, parent='root' if mesh else ds[0]['bone'], displayIndex=-1 if s[-1] == 'T' or base in ('propN', 'parasol') else 0))
        skin.append(dict(name=s, display=[display(d, base) for d in ds]))
    ske = dict(name=title, version='5.5', compatibleVersion='5.5', frameRate=60, armature=[dict(name=title, type='Armature', frameRate=60, bone=bones, slot=slot, skin=[dict(name='default', slot=skin)], animation=[])])
    tex = dict(name=title, imagePath=name + '_tex.webp', width=W, height=H, SubTexture=[dict(name=t, x=x, y=y, width=p.width, height=p.height) for t, p, x, y in atlas])
    OUT.mkdir(exist_ok=True)
    (OUT / (name + '_ske.json')).write_text(json.dumps(ske, separators=(',', ':')), encoding='utf8'); (OUT / (name + '_tex.json')).write_text(json.dumps(tex, separators=(',', ':')), encoding='utf8')
    page.save(OUT / (name + '_tex.webp'), quality=93, method=6)
    print(name, len(order), 'bones', len(slots), 'slots', page.size)

def weights_bones(w):
    i = 0
    while i < len(w):
        n = w[i]; i += 1
        for _ in range(n): yield w[i]; i += 2

for n in [a for a in sys.argv[1:] if a[0] != '-'] or ACTORS: build(n)
