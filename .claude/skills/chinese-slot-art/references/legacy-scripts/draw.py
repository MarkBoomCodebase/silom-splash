"""Draws slot-game art in the approved style with the local ComfyUI + SDXL. Free, nothing leaves the computer.

  draw.py serve                                   start a private ComfyUI (leave running, Ctrl+C or stop the task to end)
  draw.py make KIND NAME "what it is" [options]   KIND: character dragon object symbol background scene medallion
        --seeds 1,2,3   --not "things to avoid"   --size 896x1152   --out folder
        --from picture.png --strength 0.65        repaint an existing picture (keeps pose and layout)
  draw.py cut in.png out.png [--width 600]        plain background -> transparent, without a pale rim
  draw.py sheet out.jpg a.png b.png ...           numbered sheet for choosing
        a gap closed in by the subject (between legs, under an arm) stays filled: clear it by hand

Run with ComfyUI's own Python (has numpy, scipy, Pillow). "python draw.py where" prints it.
"""
import argparse, glob, json, os, shutil, subprocess, sys, time, urllib.request as U

PORT = int(os.environ.get('SLOT_ART_PORT', 8199))
API = f'http://127.0.0.1:{PORT}'
WORK = os.environ.get('SLOT_ART_WORK') or os.path.join(os.environ.get('TEMP', '.'), 'slot-art')
BASE = os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Comfy-Desktop')
MODEL = os.environ.get('SLOT_ART_MODEL', 'sd_xl_base_1.0.safetensors')

PAINT = '(polished 2D digital painting:1.25), thin clean lines, smooth soft airbrush shading'
GOLD = 'glossy polished gold with bright specular highlights'
LIGHT = 'vivid saturated colors, bright cheerful lighting'
NOT = '(3d render, cgi, photo, product photography:1.3), flat vector, comic, thick outlines, sketch, text, letters, chinese characters, watermark, logo, blurry, low quality, cropped'
ISO = 'single object, centered, isolated on plain light grey background'
FACE = '(very round chubby face, plump cheeks:1.12), rosy cheeks, happy crescent eyes, big warm smile'
# words after the subject, words to avoid, size, steps, cfg
KINDS = {
    'character': (f'{FACE}, front view, symmetrical bust portrait, head and hat fully visible, premium casino slot game character illustration, {PAINT}, glowing healthy skin, {GOLD}, {LIGHT}, isolated on plain light grey background',
                  '(halo, ring, disc, wings, aura, ornament behind the head:1.3), slim, thin face, long neck, realistic proportions, frame, border, dark background, dull colors, scary, angry, third eye, forehead mark, clay, plastic toy, weapon, sword, extra fingers, fused fingers, deformed hands, extra arms, bad anatomy, cropped hat', (896, 1152), 28, 6.5),
    'dragon': (f'chinese loong dragon with huge head, polished gold antlers and gold mane plates, ruby red flame fins, long golden whiskers, big glossy scales with bright highlights, thick coiled serpentine body, crisp clean silhouette, epic, luxurious, strong contrast, bright rim light, {ISO}, premium chinese casino slot game asset, {PAINT}, {GOLD}, {LIGHT}',
               'wings, western dragon, two heads, extra heads, straight body, thin body, small head, rider, human, frame, border, dull, muddy brown, dark, signature, ground, shadow, disconnected limbs, extra limbs', (896, 1152), 26, 7),
    'object': (f'{ISO}, premium chinese casino slot game asset, {PAINT}, {GOLD}, {LIGHT}',
               'person, face, hands, multiple, pile, frame, border, floor, table, cast shadow, vignette', (1024, 1024), 26, 7),
    'symbol': (f'slot machine symbol, close-up filling the whole picture, richly glowing background, premium chinese casino slot game asset, {PAINT}, {GOLD}, {LIGHT}',
               'person, face, hands, multiple, frame, border', (1024, 1024), 26, 7),
    'background': (f'empty background scenery, simple uncluttered, soft bright glow in the center, light rays, swirling chinese clouds, luminous, very bright, premium chinese casino slot game asset, {PAINT}, {LIGHT}',
                   'person, face, objects, building, dark, frame, dragon, lantern', (704, 1472), 26, 7),
    'scene': (f'fantasy chinese mobile game background painting, no people, wide empty center, painterly, vivid, luminous, highly detailed edges, premium chinese casino slot game asset, {PAINT}, {LIGHT}',
              'person, character, statue, dragon, frame, border', (704, 1472), 26, 7),
    'medallion': (f'round golden medallion relief emblem, thick carved golden ring border, front view, perfectly round, rich jewel enamel background, {ISO}, premium chinese casino slot game asset, {PAINT}, {GOLD}, {LIGHT}',
                  'person, two animals, cute cartoon, chain, pendant loop, ribbon, coin hole', (1024, 1024), 26, 7),
}


def find(*patterns):
    for p in patterns:
        hit = sorted(glob.glob(p))
        if hit: return hit[0]
    sys.exit('Not found: ' + ' or '.join(patterns) + '. Set COMFY_DIR to the folder that holds main.py.')


def comfy():
    d = os.environ.get('COMFY_DIR') or os.path.dirname(find(BASE + '/ComfyUI-Installs/*/ComfyUI/main.py'))
    return d, find(d + '/.venv/Scripts/python.exe', d + '/.venv/bin/python')


def serve():
    d, py = comfy()
    for f in ('in', 'out', 'temp', 'user'): os.makedirs(os.path.join(WORK, f), exist_ok=True)
    y = os.path.join(WORK, 'paths.yaml')
    with open(y, 'w', encoding='utf-8') as f:
        f.write('shared:\n  base_path: ' + (BASE + '/ComfyUI-Shared/models').replace('\\', '/') + '\n  checkpoints: checkpoints/\n')
    w = lambda n: os.path.join(WORK, n)
    # own port, own folders, no add-ons: never touches the user's ComfyUI work
    sys.exit(subprocess.call([py, '-s', d + '/main.py', '--port', str(PORT), '--listen', '127.0.0.1', '--disable-all-custom-nodes',
        '--disable-auto-launch', '--extra-model-paths-config', y, '--output-directory', w('out'), '--input-directory', w('in'),
        '--temp-directory', w('temp'), '--user-directory', w('user'), '--database-url', 'sqlite:///' + w('user').replace('\\', '/') + '/comfy.db']))


def get(p): return json.load(U.urlopen(API + p, timeout=30))


def ready(limit=100):
    t = time.time()
    while True:
        try: return get('/system_stats')
        except OSError:
            if time.time() - t > limit: sys.exit('ComfyUI does not answer. Start it first: draw.py serve')
            time.sleep(1)


def make(a):
    style, avoid, size, steps, cfg = KINDS[a.kind]
    w, h = map(int, a.size.split('x')) if a.size else size
    ready()
    jobs = []
    for seed in (int(s) for s in a.seeds.split(',')):
        g = {'1': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': MODEL}},
             '2': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['1', 1], 'text': f'{a.what}, {style}'}},
             '3': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['1', 1], 'text': ', '.join(x for x in (NOT, avoid, a.avoid) if x)}},
             '4': {'class_type': 'EmptyLatentImage', 'inputs': {'width': w, 'height': h, 'batch_size': 1}},
             '5': {'class_type': 'KSampler', 'inputs': {'model': ['1', 0], 'positive': ['2', 0], 'negative': ['3', 0], 'latent_image': ['4', 0],
                   'seed': seed, 'steps': steps, 'cfg': cfg, 'sampler_name': 'dpmpp_2m', 'scheduler': 'karras', 'denoise': 1}},
             '6': {'class_type': 'VAEDecodeTiled', 'inputs': {'samples': ['5', 0], 'vae': ['1', 2], 'tile_size': 512, 'overlap': 64, 'temporal_size': 64, 'temporal_overlap': 8}},
             '7': {'class_type': 'SaveImage', 'inputs': {'images': ['6', 0], 'filename_prefix': f'{a.name}_{seed}'}}}
        if a.source:
            src = f'src_{a.name}' + os.path.splitext(a.source)[1]
            shutil.copy(a.source, os.path.join(WORK, 'in', src))
            g['4'] = {'class_type': 'LoadImage', 'inputs': {'image': src}}
            g['8'] = {'class_type': 'VAEEncode', 'inputs': {'pixels': ['4', 0], 'vae': ['1', 2]}}
            g['5']['inputs'].update(latent_image=['8', 0], denoise=a.strength)
        r = U.Request(API + '/prompt', json.dumps({'prompt': g}).encode(), {'Content-Type': 'application/json'})
        jobs.append((seed, json.load(U.urlopen(r))['prompt_id']))
    os.makedirs(a.out, exist_ok=True)
    for seed, i in jobs:
        while i not in (h := get('/history/' + i)): time.sleep(1)
        if h[i]['status']['status_str'] != 'success': sys.exit(json.dumps(h[i]['status'])[-900:])
        for o in h[i]['outputs'].values():
            for im in o.get('images', []):
                to = os.path.join(a.out, f'{a.name}_{seed}.png')
                shutil.copy(os.path.join(WORK, 'out', im['subfolder'], im['filename']), to); print(to, flush=True)


def cut(a):
    import numpy as np
    from PIL import Image
    from scipy import ndimage as N
    I = np.asarray(Image.open(a.src).convert('RGB')).astype(np.float32); H, W = I.shape[:2]
    # background = pale, smooth area joined to the picture's edge. Following it step by step
    # also copes with a darker corner or a soft glow behind the subject; a white beard is stopped by its outline.
    G = N.gaussian_filter(I, (1, 1, 0)); sat = G.max(2) - G.min(2)
    step = np.max([np.hypot(N.sobel(G[..., c], 0), N.sobel(G[..., c], 1)) / 8 for c in range(3)], 0)
    e = np.zeros((H, W), bool); e[:6] = e[:, :6] = e[:, -6:] = True
    calm = (step < a.threshold) & (sat < np.median(sat[e]) + 22)
    l, n = N.label(calm); ids = np.unique(l[e]); bg = np.isin(l, ids[ids > 0])
    m = N.binary_opening(~N.binary_dilation(bg, iterations=2, mask=sat < 30), iterations=2); l, n = N.label(m)
    m = N.binary_fill_holes(l == 1 + np.argmax(N.sum(m, l, range(1, n + 1))))
    # colour near the edge is taken from inside, so no grey rim is left on a dark game background
    al = np.clip(N.gaussian_filter(N.binary_erosion(m, iterations=2).astype(np.float32), 1.3) * 1.3 - .15, 0, 1)
    ix = N.distance_transform_edt(~N.binary_erosion(m, iterations=5), return_distances=False, return_indices=True)
    ys, xs = np.where(al > .02)
    q = Image.fromarray(np.dstack([I[ix[0], ix[1]], al * 255]).clip(0, 255).astype(np.uint8), 'RGBA').crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    if a.width: q = q.resize((a.width, round(q.height * a.width / q.width)), Image.LANCZOS)
    q.save(a.dst); print(a.dst, q.size)


def sheet(a):
    from PIL import Image, ImageDraw, ImageFont
    n = len(a.files); c = min(n, 4); r = -(-n // c); S = Image.new('RGB', (c * 520, r * 700), '#5c0a10'); D = ImageDraw.Draw(S)
    try: f = ImageFont.truetype('arialbd.ttf', 44)
    except OSError: f = ImageFont.load_default(44)
    for i, p in enumerate(a.files):
        im = Image.open(p).convert('RGBA'); im.thumbnail((500, 620)); X, Y = i % c * 520, i // c * 700
        S.paste(im, (X + (520 - im.width) // 2, Y + 66 + (620 - im.height) // 2), im); D.text((X + 260, Y + 34), str(i + 1), '#ffd36b', f, 'mm')
    S.save(a.dst, quality=92); print(a.dst, S.size)


p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); q = p.add_subparsers(dest='cmd', required=True)
q.add_parser('serve'); q.add_parser('where')
m = q.add_parser('make'); m.add_argument('kind', choices=KINDS); m.add_argument('name'); m.add_argument('what'); m.add_argument('--seeds', default='1,2,3')
m.add_argument('--not', dest='avoid', default=''); m.add_argument('--size'); m.add_argument('--out', default='art'); m.add_argument('--from', dest='source'); m.add_argument('--strength', type=float, default=.65)
c = q.add_parser('cut'); c.add_argument('src'); c.add_argument('dst'); c.add_argument('--width', type=int); c.add_argument('--threshold', type=float, default=2.2, help='higher removes more background')
s = q.add_parser('sheet'); s.add_argument('dst'); s.add_argument('files', nargs='+')
if __name__ == '__main__':
    a = p.parse_args(); {'serve': serve, 'where': lambda: print(comfy()[1]), 'make': lambda: make(a), 'cut': lambda: cut(a), 'sheet': lambda: sheet(a)}[a.cmd]()
