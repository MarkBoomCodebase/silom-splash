"""motion.py - the studio's own movement tools for DragonBones characters.

DragonBones plays bones, weighted meshes and bent meshes, but has no good way to MAKE rich movement. These tools work it
out here and write the result as ordinary DragonBones keys, so the game needs no new code and stays as fast as before.

    rig  = Rig.load('cat_ske.json', 'cat_tex.json')
    clip = Clip(rig, 'idle', 120, loop=True, pose=my_pose)      # my_pose(u, t) -> {bone: dict(x, y, r, sx, sy)}
    clip.ik('armL', 'handL', tip, target)                       # IK
    clip.pin('footL')                                           # foot stays on the floor
    clip.path(['tail1', 'tail2', 'tail3'], points, offset)      # Path
    clip.swim(['b0', 'b1', 'b2'], points, way, wave=40)         # Path for a long flying body with depth
    clip.follow('hat', 'head', r=.8, lag=2)                     # Transform constraint
    clip.physics(['bow', 'bow2'], hz=2.2, damp=.25)             # Physics, swinging
    clip.jiggle('belly', hz=2.6)                                # Physics, soft place; before the clip: rig.soft('belly', 'body', centre, radius, 'hip')
    clip.turn(['head', 'eye0'], depth, pivot, yaw, pitch)       # Deform: the painted head turns a little
    clip.check(); rig.save('cat_ske.json', [clip])
Mesh and weights: rig.remesh(slot, alpha), rig.auto_weights(slot, {...}), rig.paint(...).  Clipping: ClipFrame.ts beside this file.

Units are the units of the skeleton file, y points down, angles in degrees, time in frames. Original work, written for the studio.
"""
import json, math
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import Delaunay

RAD = math.pi/180
X, Y, R, SX, SY = range(5)


class MotionError(Exception):
    """A tool was used in a way that cannot give a good result."""


# ---------------------------------------------------------------- curves
def ease(t, x1=.42, y1=0., x2=.58, y2=1.):
    """Bezier timing curve, same idea as the graph editor. t may be an array; 0..1 in, 0..1 out (y may overshoot)."""
    if not (0 <= x1 <= 1 and 0 <= x2 <= 1): raise MotionError('ease: x1 and x2 must be between 0 and 1')
    t = np.clip(np.asarray(t, float), 0, 1); lo, hi = np.zeros_like(t), np.ones_like(t)
    bx = lambda s, a, b: 3*(1-s)**2*s*a+3*(1-s)*s*s*b+s**3
    for _ in range(40):
        m = (lo+hi)/2; big = bx(m, x1, x2) > t; hi = np.where(big, m, hi); lo = np.where(big, lo, m)
    return bx((lo+hi)/2, y1, y2)


EASES = {'linear': (0, 0, 1, 1), 'smooth': (.42, 0, .58, 1), 'in': (.5, 0, .9, .6), 'out': (.1, .4, .5, 1), 'back': (.34, 1.5, .64, 1), 'snap': (.1, .9, .2, 1)}


def track(frames, keys, loop=False):
    """keys: [(frame, value or point, ease name or 4 numbers)], the ease leads INTO that key. Returns one value per frame, 0..frames."""
    keys = sorted((float(k[0]), np.asarray(k[1], float), k[2] if len(k) > 2 else 'smooth') for k in keys) if len({k[0] for k in keys}) == len(keys) else None
    if not keys: raise MotionError('track: no keys, or two keys on the same frame')
    if loop:
        if keys[-1][0]-keys[0][0] > frames: raise MotionError('track: keys longer than the loop')
        a, b = keys[0], keys[-1]
        if b[0]-a[0] < frames: keys = [(b[0]-frames, b[1], b[2])]+keys+[(a[0]+frames, a[1], a[2])]
    f = np.arange(frames+1, dtype=float); out = np.empty((frames+1,)+keys[0][1].shape); out[:] = keys[0][1]
    for a, b in zip(keys, keys[1:]):
        m = (f >= a[0]) & (f <= b[0]); e = b[2]; k = ease((f[m]-a[0])/(b[0]-a[0]), *(EASES[e] if isinstance(e, str) else e)); out[m] = a[1]+(b[1]-a[1])*k.reshape((-1,)+(1,)*a[1].ndim)
    out[f > keys[-1][0]] = keys[-1][1]
    return out


# ---------------------------------------------------------------- small matrix helpers, arrays of 3x3
def mat(x, y, r, sx, sy):
    c, s = np.cos(r*RAD), np.sin(r*RAD); m = np.zeros(np.shape(x)+(3, 3)); m[..., 0, 0] = c*sx; m[..., 0, 1] = -s*sy; m[..., 0, 2] = x; m[..., 1, 0] = s*sx; m[..., 1, 1] = c*sy; m[..., 1, 2] = y; m[..., 2, 2] = 1
    return m


def put(m, p):
    p = np.asarray(p, float); return np.einsum('...ij,...j->...i', m[..., :2, :2], np.broadcast_to(p, m.shape[:-2]+(2,)))+m[..., :2, 2]


def wrap(a): return (np.asarray(a)+180) % 360-180
def angle(v): return np.arctan2(v[..., 1], v[..., 0])/RAD
def falloff(q): return np.clip(1-q*q, 0, 1)**2


# ---------------------------------------------------------------- the character
class Slot:
    """One painted layer: V rest points, UV, T triangles, W weights (points x bones)."""
    def __init__(s, name, V, UV, T, W, disp): s.name, s.V, s.UV, s.T, s.W, s.disp = name, V, UV, T, W, disp


class Rig:
    @classmethod
    def load(cls, ske, tex=None):
        s = cls(); s.softs = {}; s.doc = json.load(open(ske, encoding='utf8')) if isinstance(ske, str) else json.loads(json.dumps(ske)); s.arm = s.doc['armature'][0]; s.fps = s.arm.get('frameRate', s.doc.get('frameRate', 30)); s.names = [b['name'] for b in s.arm['bone']]; s.ix = {n: i for i, n in enumerate(s.names)}
        s.par = [s.ix[b['parent']] if 'parent' in b else -1 for b in s.arm['bone']]
        for i, b in enumerate(s.arm['bone']):
            t = b.get('transform', {})
            if any(abs(t.get(k, 0)) > 1e-6 for k in ('skX', 'skY')) or any(abs(t.get(k, 1)-1) > 1e-6 for k in ('scX', 'scY')): raise MotionError(f"bone {b['name']} is turned or scaled at rest; these tools expect upright rest bones")
            if s.par[i] >= i: raise MotionError('bones must be listed after their parent')
        s.off = np.array([[b.get('transform', {}).get(k, 0) for k in 'xy'] for b in s.arm['bone']], float); s.rest = s.off.copy()
        for i, p in enumerate(s.par):
            if p >= 0: s.rest[i] += s.rest[p]
        s.tex = {q['name']: q for q in json.load(open(tex, encoding='utf8'))['SubTexture']} if tex else {}; s.slots = {}
        for q in s.arm['skin'][0]['slot']:
            d = q['display'][0]
            if d.get('type') != 'mesh': continue
            V = np.array(d['vertices'], float).reshape(-1, 2); W = np.zeros((len(V), len(s.names))); w = d.get('weights')
            if w:
                p = 0
                for i in range(len(V)):
                    n = w[p]; p += 1
                    for _ in range(n): W[i, w[p]] += w[p+1]; p += 2
            else: W[:, s.ix[next(z['parent'] for z in s.arm['slot'] if z['name'] == q['name'])]] = 1
            s.slots[q['name']] = Slot(q['name'], V, np.array(d['uvs'], float).reshape(-1, 2), np.array(d['triangles']).reshape(-1, 3), W, d)
        return s

    def bone(s, n):
        if n not in s.ix: raise MotionError(f'no bone "{n}"; there are: '+', '.join(s.names))
        return s.ix[n]

    def slot(s, n):
        if n not in s.slots: raise MotionError(f'no mesh "{n}"; there are: '+', '.join(s.slots))
        return s.slots[n]

    def kids(s, i): return [k for k, p in enumerate(s.par) if p == i]

    def reach(s):
        """for every bone: distance to the farthest painted point that it carries, itself or through its children"""
        under = [{i} for i in range(len(s.names))]
        for i in range(len(s.names)-1, -1, -1):
            if s.par[i] >= 0: under[s.par[i]] |= under[i]
        out = np.zeros(len(s.names))
        for i, u in enumerate(under):
            for q in s.slots.values(): m = q.W[:, sorted(u)].max(1) > .02; out[i] = max(out[i], np.hypot(*(q.V[m]-s.rest[i]).T).max() if m.any() else 0)
        return out

    # ---- Mesh
    def remesh(s, name, alpha, inner=40., edge=22., margin=3.):
        """New mesh that follows the outline of the picture. alpha: 2D array 0..255 of this layer (the whole picture that UV 0..1 spans). inner, edge, margin: distances in skeleton units."""
        from scipy import ndimage as N
        q = s.slot(name); a = np.asarray(alpha) > 2; h, w = a.shape
        if not a.any(): raise MotionError('remesh: the picture is empty')
        A = np.linalg.lstsq(np.c_[q.UV, np.ones(len(q.UV))], q.V, rcond=None)[0]; scale = (abs(A[0, 0])/w+abs(A[1, 1])/h)/2     # skeleton units per pixel
        pad = int(math.ceil(margin/scale))+3; m = np.pad(a, pad); big = N.distance_transform_edt(~m) <= margin/scale; big = N.binary_fill_holes(big) if N.label(~m)[1] == 1 else big; ins = N.distance_transform_edt(big)
        def pick(pts, d, have):
            r = d*d; keep = list(have); g = {}
            cell = lambda p: (int(p[0]//d), int(p[1]//d))
            for p in keep: g.setdefault(cell(p), []).append(p)
            for p in pts:
                c = cell(p)
                if all((p[0]-z[0])**2+(p[1]-z[1])**2 >= r for i in (-1, 0, 1) for j in (-1, 0, 1) for z in g.get((c[0]+i, c[1]+j), ())): keep.append(tuple(p)); g.setdefault(c, []).append(tuple(p))
            return keep
        ys, xs = np.nonzero(big & (ins < 1.5)); rim = np.c_[xs, ys].astype(float); o = np.lexsort((rim[:, 0], rim[:, 1])); P = pick(rim[o], edge/scale, [])
        st = inner/scale; gx, gy = np.meshgrid(np.arange(0, m.shape[1], st), np.arange(0, m.shape[0], st*.866)); gx[1::2] += st/2; g = np.c_[gx.ravel(), gy.ravel()]; g = g[(g[:, 0] < m.shape[1]-1) & (g[:, 1] < m.shape[0]-1)]; g = g[ins[g[:, 1].astype(int), g[:, 0].astype(int)] > edge/scale*.55]
        P = np.array(P+[tuple(p) for p in g]); py, px = np.nonzero(m); pix = np.c_[px, py].astype(float)
        for _ in range(12):       # grow where the straight sides cut a piece of the picture off
            D = Delaunay(P); f = D.find_simplex(pix); use = np.zeros(len(D.simplices), bool); use[f[f >= 0]] = True; miss = pix[f < 0]
            if not len(miss): break
            c = P.mean(0); far = miss[np.argsort(-np.hypot(*(miss-c).T))]; new = []
            for p in far:
                if all(np.hypot(p[0]-z[0], p[1]-z[1]) > edge/scale*.4 for z in new): new.append(p+(p-c)/np.hypot(*(p-c))*2.5)
                if len(new) > 40: break
            P = np.vstack([P, new])
        else: raise MotionError('remesh: could not cover the whole picture')
        T = D.simplices[use]; ids = np.unique(T); T = np.searchsorted(ids, T); P = P[ids]; e1, e2 = P[T[:, 1]]-P[T[:, 0]], P[T[:, 2]]-P[T[:, 0]]; T[e1[:, 0]*e2[:, 1]-e1[:, 1]*e2[:, 0] < 0] = T[e1[:, 0]*e2[:, 1]-e1[:, 1]*e2[:, 0] < 0][:, ::-1]
        uv = (P-pad+.5)/[w, h]; uvc = np.clip(uv, 0, 1); V = np.c_[uvc, np.ones(len(uvc))]@A; q.W = s._carry(q, V); q.V, q.UV, q.T = V, uvc, T
        return q

    @staticmethod
    def _carry(q, V):
        """weights of the old mesh, read at the places of the new points"""
        d = ((V[:, None]-q.V[None])**2).sum(-1); k = np.argsort(d, 1)[:, :4]; w = 1/(np.take_along_axis(d, k, 1)+1e-6); w /= w.sum(1, keepdims=True); return (q.W[k]*w[..., None]).sum(1)

    # ---- Weights
    def auto_weights(s, name, bones, smooth=6, power=4., most=4):
        """bones: {bone: ((x, y), (x, y))} each with the line it covers, in rest position. Distance is measured THROUGH the mesh, so an arm beside the belly does not pull the belly."""
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import dijkstra
        q = s.slot(name); n = len(q.V); e = np.unique(np.sort(np.concatenate([q.T[:, [0, 1]], q.T[:, [1, 2]], q.T[:, [2, 0]]]), 1), axis=0); L = np.hypot(*(q.V[e[:, 0]]-q.V[e[:, 1]]).T); G = coo_matrix((np.r_[L, L], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); W = np.zeros((n, len(s.names))); size = np.median(L)
        for b, (a, z) in bones.items():
            i = s.bone(b); a, z = np.array(a, float), np.array(z, float); d = z-a; t = np.clip(((q.V-a)@d)/max(d@d, 1e-9), 0, 1); eu = np.hypot(*(q.V-a-t[:, None]*d).T); seed = np.nonzero(eu <= max(size*1.2, eu.min()*1.001))[0]; g = dijkstra(G, indices=seed, min_only=True)+eu[seed].min(); W[:, i] = 1/np.maximum(g, size*.25)**power
        W /= np.maximum(W.sum(1, keepdims=True), 1e-30); lonely = ~np.isfinite(W).all(1) | (W.sum(1) < .5); W[lonely] = 0; W[lonely, s.bone(next(iter(bones)))] = 1; A = G.copy(); A.data[:] = 1; A = A.multiply(1/np.maximum(A.sum(1), 1)).tocsr()
        for _ in range(smooth): W = .5*W+.5*(A@W)
        q.W = W; s.clean(name, most); return q

    def paint(s, name, bone, centre, radius, amount=1., mode='replace'):
        """Weight brush with a soft edge. mode: replace (move towards amount), add, smooth."""
        q = s.slot(name); i = s.bone(bone); rx, ry = radius if np.ndim(radius) else (radius, radius); k = falloff(np.hypot((q.V[:, 0]-centre[0])/rx, (q.V[:, 1]-centre[1])/ry)); w = q.W[:, i]
        if mode == 'smooth':
            for _ in range(3):
                S = np.zeros_like(q.W); c = np.zeros(len(q.V))
                for a, b in ((0, 1), (1, 2), (2, 0)):
                    for f, g in ((a, b), (b, a)): np.add.at(S, q.T[:, f], q.W[q.T[:, g]]); np.add.at(c, q.T[:, f], 1)
                q.W = q.W*(1-k[:, None])+S/np.maximum(c, 1)[:, None]*k[:, None]
        else:
            new = np.clip(w+k*(amount-w) if mode == 'replace' else w+k*amount, 0, 1); rest = 1-w; q.W *= np.where(rest > 1e-6, (1-new)/np.maximum(rest, 1e-6), 0)[:, None]; q.W[:, i] = np.where(rest > 1e-6, new, 1)
        s.clean(name)

    def clean(s, name, most=4):
        """at most 4 bones for one point, tiny shares dropped, every sum exactly 1"""
        q = s.slot(name); W = np.maximum(np.nan_to_num(q.W), 0); cut = np.sort(W, 1)[:, -most][:, None] if W.shape[1] > most else 0; W = np.where((W >= cut) & (W > .004), W, 0); t = W.sum(1, keepdims=True)
        if (t <= 0).any(): raise MotionError(f'{name}: a point follows no bone')
        q.W = W/t

    def add_bone(s, name, parent, at):
        """new bone at a rest position; before any clip is made"""
        if name in s.ix: raise MotionError(f'bone "{name}" is there already')
        i = s.bone(parent); at = np.asarray(at, float); s.arm['bone'].append({'name': name, 'parent': parent, 'transform': {'x': round(float(at[0]-s.rest[i, 0]), 2), 'y': round(float(at[1]-s.rest[i, 1]), 2)}}); s.ix[name] = len(s.names); s.names.append(name); s.par.append(i); t = s.arm['bone'][-1]['transform']; s.off = np.vstack([s.off, [t['x'], t['y']]]); s.rest = np.vstack([s.rest, s.rest[i]+s.off[-1]])
        for q in s.slots.values(): q.W = np.c_[q.W, np.zeros(len(q.W))]

    def soft(s, name, slots, centre, radius, on):
        """A soft place in the painting: a small bone that takes over part of the hold of bone `on`, full in the middle, nothing at the edge. Without jiggle() the picture is exactly as before. All layers that lie there belong into slots, or they come apart."""
        rx, ry = radius if np.ndim(radius) else (radius, radius); j = s.bone(on); s.add_bone(name, on, centre); i = s.ix[name]; most = 0
        for n in ([slots] if isinstance(slots, str) else slots): q = s.slot(n); k = np.minimum(falloff(np.hypot(*((q.V-centre)/[rx, ry]).T)), q.W[:, j]); q.W[:, i] = k; q.W[:, j] -= k; most = max(most, k.max())
        if most < .3: raise MotionError(f'soft: no point of the mesh there follows {on}')
        s.softs[name] = min(rx, ry); return s

    # ---- writing
    def _mesh(s, q):
        d = {k: v for k, v in q.disp.items() if k not in ('vertices', 'uvs', 'triangles', 'weights', 'bonePose', 'slotPose', 'edges', 'userEdges')}; used = np.nonzero(q.W.max(0) > 1e-4)[0]; wl = []
        for r in q.W:
            nz = np.nonzero(r > 1e-4)[0]; v = [round(float(r[k]), 4) for k in nz]; v[int(np.argmax(v))] = round(v[int(np.argmax(v))]+1-sum(v), 4); wl.append(len(nz))
            for k, z in zip(nz, v): wl += [int(k), z]
        d.update(vertices=[round(float(v), 2) for v in q.V.ravel()], uvs=[round(float(v), 5) for v in q.UV.ravel()], triangles=[int(v) for v in q.T.ravel()], edges=[], userEdges=[], weights=wl, slotPose=[1, 0, 0, 1, 0, 0], bonePose=[z for k in used for z in (int(k), 1, 0, 0, 1, round(float(s.rest[k, 0]), 3), round(float(s.rest[k, 1]), 3))])
        return d

    def save(s, path, clips, keep=True):
        """Writes the character with these clips. keep: other animations already in the file stay."""
        doc = json.loads(json.dumps(s.doc)); arm = doc['armature'][0]
        for z in arm['skin'][0]['slot']:
            if z['name'] in s.slots: z['display'][0] = s._mesh(s.slots[z['name']])
        new = {c.name: c.data() for c in clips}; arm['animation'] = [new.pop(a['name'], a) for a in arm['animation'] if keep or a['name'] in new]+list(new.values()); json.dump(doc, open(path, 'w', encoding='utf8'), separators=(',', ':'), allow_nan=False)
        return path


# ---------------------------------------------------------------- springs
def spring(force, w, z, dt, steps, loop, cap=None, tol=1e-4):
    """x'' = -w^2 x - 2 z w x' + force(k, x). The spring itself is solved exactly for every step, so it can never blow up, however stiff. Loops are run until they close."""
    from scipy.linalg import expm
    E = expm(np.array([[0, 1, 0], [-w*w, -2*z*w, 1], [0, 0, 0]])*dt); a, b, c, d, e, f = E[0, 0], E[0, 1], E[0, 2], E[1, 0], E[1, 1], E[1, 2]; q0 = np.asarray(force(0, 0.), float); x = np.zeros_like(q0); v = np.zeros_like(q0); out = np.zeros((steps+1,)+q0.shape); turns = 60 if loop else 1; soft = (lambda q: q) if cap is None else (lambda q: cap*np.tanh(q/cap))
    for n in range(turns):
        x0, v0 = x, v
        for k in range(steps):
            out[k] = x; g = force(k, soft(x)); x, v = a*x+b*v+c*g, d*x+e*v+f*g
        out[steps] = x
        if loop and np.max(np.abs(x-x0)) < tol*max(1, np.abs(out).max()) and np.max(np.abs(v-v0)) < tol*w*max(1, np.abs(out).max()): break
    else:
        if loop: raise MotionError('spring: the swing does not settle into the loop; use more damp')
    return soft(out)


# ---------------------------------------------------------------- one animation
class Clip:
    SUB = 8

    def __init__(s, rig, name, frames, loop=True, pose=None, unit=1., fade=.2):
        """pose(u 0..1, t seconds) -> {bone: dict(x, y, r, sx, sy)}, other names = visibility of a layer 0..1. unit: size of 1 in pose's x and y."""
        if frames < 2: raise MotionError('a clip needs at least 2 frames')
        s.rig, s.name, s.N, s.loop, s.fade = rig, name, int(frames), loop, fade; s.P = np.zeros((s.N+1, len(rig.names), 5)); s.P[..., SX:] = 1; s.bend = {}; s.see = {}; s._w = None; slots = {q['name'] for q in rig.arm['slot']}
        if pose:
            for f in range(s.N+1):
                k = f % s.N if loop else f
                for n, v in pose(k/s.N, k/rig.fps).items():
                    if isinstance(v, dict): i = rig.bone(n); s.P[f, i] = [v.get('x', 0)*unit, v.get('y', 0)*unit, v.get('r', 0), v.get('sx', 1), v.get('sy', 1)]
                    elif n in slots: s.see.setdefault(n, np.zeros(s.N+1))[f] = np.clip(v, 0, 1)
                    else: raise MotionError(f'no layer "{n}"')

    # ---- where everything is
    def world(s):
        if s._w is None:
            g = s.rig; M = np.zeros((s.N+1, len(g.names), 3, 3)); q = s.P
            for i, p in enumerate(g.par): L = mat(g.off[i, 0]+q[:, i, X], g.off[i, 1]+q[:, i, Y], q[:, i, R], q[:, i, SX], q[:, i, SY]); M[:, i] = L if p < 0 else M[:, p]@L
            s._w = M
        return s._w

    def _parent(s, i): return s.world()[:, s.rig.par[i]] if s.rig.par[i] >= 0 else np.broadcast_to(np.eye(3), (s.N+1, 3, 3))
    def _set(s, i, c, v): s.P[:, i, c] = v; s._w = None
    def _amount(s, m): return np.broadcast_to(np.asarray(m, float), (s.N+1,))
    def _lag(s, a, n):
        if not n: return a
        f = np.arange(s.N+1)-n; f = f % s.N if s.loop else np.clip(f, 0, s.N); i = np.floor(f).astype(int); k = (f-i).reshape((-1,)+(1,)*(a.ndim-1)); return a[i]*(1-k)+a[np.minimum(i+1, s.N)]*k

    def at(s, bone, point=None):
        """Path on the screen of a rest point that rides on this bone (default: its joint)."""
        i = s.rig.bone(bone); return put(s.world()[:, i], (0, 0) if point is None else np.asarray(point, float)-s.rig.rest[i])

    def key(s, bone, **ch):
        """Adds tracks: clip.key('head', r=track(...), y=...). sx and sy multiply."""
        i = s.rig.bone(bone)
        for n, v in ch.items():
            if n not in ('x', 'y', 'r', 'sx', 'sy'): raise MotionError(f'key: no channel "{n}"')
            c = ('x', 'y', 'r', 'sx', 'sy').index(n); s._set(i, c, s.P[:, i, c]*v if c >= SX else s.P[:, i, c]+v)
        return s

    def _place(s, i, pos=None, ang=None, mix=1.):
        """moves bone i so that its joint is at pos and its x axis has direction ang, both on the screen"""
        m = s._amount(mix); inv = np.linalg.inv(s._parent(i))
        if ang is not None: d = np.stack([np.cos(ang*RAD), np.sin(ang*RAD)], -1); l = np.einsum('fij,fj->fi', inv[:, :2, :2], d); s.P[:, i, R] += m*wrap(angle(l)-s.P[:, i, R])
        if pos is not None: l = put(inv, pos)-s.rig.off[i]; s.P[:, i, X:R] += m[:, None]*(l-s.P[:, i, X:R])
        s._w = None

    # ---- IK
    def ik(s, upper, lower, tip, target, mix=1., bend=None, soft=0.):
        """Two bones reach for a point. tip: rest point of the paw or foot, on the lower bone. target: (frames+1, 2) or one point. bend: 1 or -1, side of the elbow (default: as it is at rest). soft: eases into full stretch, units."""
        g = s.rig; u, l = g.bone(upper), g.bone(lower)
        if g.par[l] != u: raise MotionError(f'ik: {lower} must hang on {upper}')
        m = s._amount(mix); q = s.P; T = put(np.linalg.inv(s._parent(u)), np.broadcast_to(np.asarray(target, float), (s.N+1, 2)))-g.off[u]-q[:, u, X:R]
        a = (g.off[l]+q[:, l, X:R])*q[:, u, SX:]; b = (np.asarray(tip, float)-g.rest[l])*q[:, l, SX:]
        if np.ptp(q[:, u, SX:]/q[:, u, SX:].mean(1, keepdims=True)) > 1e-3: raise MotionError('ik: the upper bone may not be squashed in one direction')
        b = b*q[:, u, SX:]; A, B = np.hypot(*a.T), np.hypot(*b.T); r = np.hypot(*T.T)
        if min(A.min(), B.min()) < 1e-3: raise MotionError('ik: a bone has no length')
        far = A+B
        if soft > 0: k = r > far-soft; r2 = np.where(k, far-soft*np.exp(-(np.maximum(r-far+soft, 0))/soft), r)
        else: r2 = r
        r2 = np.clip(r2, np.abs(A-B)+1e-6, far-1e-6); c = np.clip((A*A+B*B-r2*r2)/(2*A*B), -1, 1); inner = np.arccos(c); al = np.arccos(np.clip((A*A+r2*r2-B*B)/(2*A*r2), -1, 1))
        if bend is None: a0, b0 = g.off[l], np.asarray(tip, float)-g.rest[l]; bend = 1 if a0[0]*b0[1]-a0[1]*b0[0] >= 0 else -1
        th = angle(T)-bend*al/RAD; ru = th-angle(a); rl = th+bend*(180-inner/RAD)-angle(b)-ru; q[:, u, R] += m*wrap(ru-q[:, u, R]); q[:, l, R] += m*wrap(rl-q[:, l, R]); s._w = None
        for i in (u, l): q[:, i, R] = np.unwrap(q[:, i, R]*RAD)/RAD
        return s

    def aim(s, bone, tip, target, mix=1.):
        """One bone points its tip at a place (one bone IK)."""
        i = s.rig.bone(bone); d = np.broadcast_to(np.asarray(target, float), (s.N+1, 2))-s.at(bone); v = np.asarray(tip, float)-s.rig.rest[i]; s._place(i, ang=angle(d)-angle(v), mix=mix); return s

    def pin(s, bone, mix=1., turn=True, pos=None):
        """Keeps a foot or hand exactly where it is at rest (or at pos), whatever the body does."""
        i = s.rig.bone(bone); m = s._amount(mix); s._place(i, np.broadcast_to(s.rig.rest[i] if pos is None else np.asarray(pos, float), (s.N+1, 2)), np.zeros(s.N+1) if turn else None, m); return s

    # ---- Path
    def path(s, bones, points, start=0., mix=1., closed=False, spread=1.):
        """A chain of bones lies on a curve through points. points: (n, 2), or (frames+1, n, 2) if the curve itself moves. start: place of the first joint, units along the curve, may change with time. spread: >1 pulls the joints apart."""
        g = s.rig; ids = [g.bone(b) for b in bones]
        for a, b in zip(ids, ids[1:]):
            if g.par[b] != a: raise MotionError('path: every bone must hang on the one before')
        Q = np.asarray(points, float); moving = Q.ndim == 3; st = s._amount(start); lens = [np.hypot(*g.off[b]) for b in ids[1:]]; tail = g.kids(ids[-1]); lens.append(np.hypot(*g.off[tail[0]]) if tail else (lens[-1] if lens else 40.)); at = np.r_[0, np.cumsum(lens)]*spread; J = np.zeros((s.N+1, len(at), 2))
        def curve(P):
            if closed: P = np.vstack([P, P[:1]])
            d = np.r_[0, np.cumsum(np.sqrt(np.hypot(*np.diff(P, axis=0).T)))]     # centripetal: no loops between uneven points
            if (np.diff(d) <= 0).any(): raise MotionError('path: two points on the same spot')
            c = CubicSpline(d, P, bc_type='periodic' if closed else 'natural'); t = np.linspace(0, d[-1], 1200); p = c(t); l = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; a0, a1 = p[1]-p[0], p[-1]-p[-2]; a0, a1 = a0/np.hypot(*a0), a1/np.hypot(*a1)
            def f(x):
                if closed: x = x % l[-1]
                o = np.stack([np.interp(x, l, p[:, k]) for k in (0, 1)], -1); return o+np.minimum(x, 0)[:, None]*a0+np.maximum(x-l[-1], 0)[:, None]*a1      # runs straight on past the ends
            return f
        one = None if moving else curve(Q)
        for f in range(s.N+1): J[f] = (curve(Q[f]) if moving else one)(st[f]+at)
        rest = [angle(g.off[b]) for b in ids[1:]]; rest.append(angle(g.off[tail[0]]) if tail else (rest[-1] if rest else 0.))
        for k, i in enumerate(ids): s._place(i, J[:, k], angle(J[:, k+1]-J[:, k])-rest[k], mix)
        for i in ids: s.P[:, i, R] = np.unwrap(s.P[:, i, R]*RAD)/RAD
        s._w = None; return s

    def swim(s, bones, points, start, wave=0., length=700., drift=0., calm=5, size=None):
        """Path for a long body (dragon, eel) whose joints all hang on one bone: every joint passes where the head has passed. points: (n, 3) = x, y, size through which the first joint flies. start: way flown by the first joint in every frame, units. wave: height of the swimming waves at size 1; they lie on the way itself, so the body winds through them; length: from wave to wave; drift: waves a second they move back along the body; calm: joints behind the head where the wave has grown to its full height. The rest pose must lie along x with the head first."""
        g = s.rig; ids = [g.bone(b) for b in bones]; gap = np.diff(g.rest[ids, 0])
        if len({g.par[i] for i in ids}) > 1: raise MotionError('swim: the joints must all hang on the same bone; for a chain use path')
        if (gap <= 0).any() or np.ptp(g.rest[ids, 1]) > 1: raise MotionError('swim: at rest the joints must lie along x, head first')
        P = np.asarray(points, float); d = np.r_[0, np.cumsum(np.sqrt(np.hypot(*np.diff(P[:, :2], axis=0).T)))]
        if P.shape[1] != 3 or (np.diff(d) <= 0).any() or (P[:, 2] <= 0).any(): raise MotionError('swim: points are x, y, size, never two on one spot')
        q = CubicSpline(d, P, bc_type='natural')(np.linspace(0, d[-1], 6000)); l = np.r_[0, np.cumsum(np.hypot(*np.diff(q[:, :2], axis=0).T))]; G = np.arange(0, l[-1], 2.); q = np.stack([np.interp(G, l, q[:, k]) for k in range(3)], 1); q = gaussian_filter1d(q, 12, axis=0, mode='nearest'); t = np.gradient(q[:, :2], axis=0); t /= np.hypot(*t.T)[:, None]; st = s._amount(start)
        if (q[:, 2] <= 0).any(): raise MotionError('swim: the size falls to nothing between two points')
        def on(x, tab):      # runs straight on past the ends
            o = np.stack([np.interp(x, G, tab[:, k]) for k in range(tab.shape[1])], -1); return o
        def place(x):
            o = on(x, q); a = on(x, t); o[:, :2] += np.minimum(x, 0)[:, None]*t[0]+np.maximum(x-G[-1], 0)[:, None]*t[-1]; return o, a/np.hypot(*a.T)[:, None]
        n = len(ids); J = np.zeros((s.N+1, n, 2)); K = np.zeros((s.N+1, n)); x = np.array(st); up = np.minimum(1, (np.arange(n)+.6*calm)/(1.6*calm))
        for i in range(n):
            o, a = place(x); K[:, i] = o[:, 2]; w = wave*o[:, 2]*up[i]*np.sin(2*math.pi*(x/length+drift*np.arange(s.N+1)/g.fps)); J[:, i] = o[:, :2]+np.stack([-a[:, 1], a[:, 0]], -1)*w[:, None]
            if i < n-1:
                for _ in range(6): x = x-gap[i]*place(x)[0][:, 2]/6
        for k, i in enumerate(ids):
            a, b = J[:, max(k-1, 0)], J[:, min(k+1, n-1)]; s._place(i, J[:, k], angle(b-a)); s.P[:, i, SX] = s.P[:, i, SY] = K[:, k]; s.P[:, i, R] = np.unwrap(s.P[:, i, R]*RAD)/RAD
        s._w = None; return s

    # ---- Transform constraint
    def follow(s, bone, source, r=0., x=0., y=0., sx=0., sy=0., lag=0., clampr=None):
        """Bone takes over a share of what the source bone does (its own movement, not the inherited one), lag frames later."""
        i, j = s.rig.bone(bone), s.rig.bone(source); src = s._lag(s.P[:, j].copy(), lag); d = src[:, R]*r
        if clampr: d = clampr*np.tanh(d/clampr)
        s.P[:, i, R] += d; s.P[:, i, X] += src[:, X]*x; s.P[:, i, Y] += src[:, Y]*y; s.P[:, i, SX] *= 1+(src[:, SX]-1)*sx; s.P[:, i, SY] *= 1+(src[:, SY]-1)*sy; s._w = None; return s

    def copy_world(s, bone, source, mix_r=1., mix_pos=1., lag=0.):
        """Bone keeps its rest place and angle relative to the source on the screen, even if it hangs elsewhere (a hand holding a thing)."""
        i, j = s.rig.bone(bone), s.rig.bone(source); k = i
        while k >= 0:
            if k == j: break
            k = s.rig.par[k]
        q = j
        while q >= 0:
            if q == i: raise MotionError('copy_world: the source hangs on this bone')
            q = s.rig.par[q]
        M = s._lag(s.world()[:, j].copy(), lag); s._place(i, put(M, s.rig.rest[i]-s.rig.rest[j]), angle(M[:, :2, 0]), 1.) if mix_r == mix_pos == 1 else (s._place(i, None, angle(M[:, :2, 0]), mix_r), s._place(i, put(M, s.rig.rest[i]-s.rig.rest[j]), None, mix_pos)); return s

    # ---- Physics
    def _acc(s, p, sigma):
        """acceleration of a point on the screen, SUB values for each frame. sigma: frames of smoothing, so that a hard landing is a push and not a hammer"""
        if s.loop: q = gaussian_filter1d(p[:-1], sigma, axis=0, mode='wrap'); q = np.vstack([q, q[:1]]); c = CubicSpline(np.arange(s.N+1), q, bc_type='periodic')
        else: q = gaussian_filter1d(p, sigma, axis=0, mode='nearest'); c = CubicSpline(np.arange(s.N+1), q, bc_type='clamped')
        t = np.arange(s.N*s.SUB)/s.SUB; return c(t, 2)*s.rig.fps**2

    def _tail(s, a, settle):
        if s.loop or not settle: return a
        k = 1-ease((np.arange(s.N+1)-(s.N-settle))/settle); return a*k.reshape((-1,)+(1,)*(a.ndim-1))

    def physics(s, bones, hz=2.2, damp=.25, inertia=1., gravity=.6, wind=0., gusts=2, limit=32., tips=None, settle=8, sigma=1.):
        """Bones swing by themselves, one hanging on the other. hz: swings in a second. damp: 0.1 swings long, 1 not at all. inertia: how much movement throws them. gravity: 0 turns with the parent, 1 always hangs down. wind: degrees, gusts: whole waves in the clip."""
        bones = [bones] if isinstance(bones, str) else bones; g = s.rig; n = s.N*s.SUB; dt = 1/g.fps/s.SUB; w = 2*math.pi*hz
        if not (0 < damp <= 2 and hz > 0 and limit > 0): raise MotionError('physics: hz and limit above 0, damp from 0 to 2')
        if hz > g.fps/3: raise MotionError(f'physics: {hz} swings in a second cannot be shown with {g.fps} pictures')
        for k, b in enumerate(bones):
            i = g.bone(b); kid = g.kids(i); tip = np.asarray((tips or {}).get(b, g.rest[kid[0]] if kid else g.rest[i]+(g.off[i] if np.hypot(*g.off[i]) < 200 else (0, 60))), float)-g.rest[i]; L = np.hypot(*tip)
            if L < 1e-3: raise MotionError(f'physics: {b} has no length, give tips={{"{b}": (x, y)}}')
            acc = s._acc(s.at(b), sigma); pr = np.unwrap(angle(s._parent(i)[:, :2, 0])*RAD)/RAD; rel = s.P[:, i, R].copy()
            t = np.arange(n)/s.SUB; pa = np.interp(t, np.arange(s.N+1), pr); ra = np.interp(t, np.arange(s.N+1), rel); base = angle(tip); gust = wind*w*w*(np.sin(2*math.pi*gusts*t/s.N-.7*k)*.7+np.sin(2*math.pi*(gusts*2+1)*t/s.N-1.3*k)*.3)
            def force(j, x):      # x: angle away from the parent, degrees
                h = (base+pa[j]+ra[j]+x)*RAD; push = -(math.cos(h)*acc[j, 1]-math.sin(h)*acc[j, 0])/L/RAD*inertia; return push-w*w*gravity*wrap(pa[j]+ra[j])+gust[j]
            th = spring(force, w, damp, dt, n, s.loop, cap=limit); s._set(i, R, rel+s._tail(th[::s.SUB], settle))
        return s

    def jiggle(s, soft, hz=2.6, damp=.3, amount=1., limit=26., settle=8, sigma=1.):
        """A soft place made with rig.soft() (belly, cheek) comes after the body and wobbles. amount: how strongly movement throws it."""
        g = s.rig; i = g.bone(soft); w = 2*math.pi*hz
        if soft not in g.softs: raise MotionError(f'jiggle: "{soft}" is no soft place, make it with rig.soft() before the clip')
        if hz > g.fps/3: raise MotionError('jiggle: too fast for the pictures in a second')
        if not (0 < damp <= 2 and hz > 0 and limit > 0): raise MotionError('jiggle: hz and limit above 0, damp from 0 to 2')
        if limit*1.7 > g.softs[soft]: raise MotionError(f'jiggle: {limit} is too far for a soft place only {g.softs[soft]:.0f} wide, the picture would fold')
        acc = s._acc(s.at(soft), sigma); o = spring(lambda j, x: -acc[j]*amount, w, damp, 1/g.fps/s.SUB, s.N*s.SUB, s.loop)[::s.SUB]; r = np.hypot(*o.T)[:, None]; o = s._tail(o*np.where(r > 1e-9, limit*np.tanh(r/limit)/np.maximum(r, 1e-9), 1), settle)
        s._set(i, slice(X, R), s.P[:, i, X:R]+np.einsum('fij,fj->fi', np.linalg.inv(s._parent(i))[:, :2, :2], o)); return s

    # ---- Deform
    def _bend(s, slot, d):
        if d.shape != (s.N+1, len(s.rig.slot(slot).V), 2): raise MotionError('deform: wrong number of points')
        s.bend[slot] = s.bend.get(slot, 0)+d

    def deform(s, slots, fn):
        """Free bending: fn(points (n, 2), frame) -> how far each point moves (n, 2), in rest position."""
        for n in ([slots] if isinstance(slots, str) else slots): V = s.rig.slot(n).V; s._bend(n, np.stack([np.broadcast_to(fn(V, f % s.N if s.loop else f), V.shape) for f in range(s.N+1)]))
        return s

    def turn(s, slots, depth, pivot, yaw=0., pitch=0., most=22.):
        """The flat picture turns like a round thing. depth(x, y) -> height of the painting towards the viewer, units; pivot (x, y, z); yaw to the side, pitch up and down, degrees. The same depth for face, eyes and mouth keeps them together."""
        ya, pi = s._amount(yaw), s._amount(pitch)
        if max(np.abs(ya).max(), np.abs(pi).max()) > most: raise MotionError(f'turn: more than {most} degrees shows sides that were never painted')
        for n in ([slots] if isinstance(slots, str) else slots):
            V = s.rig.slot(n).V; z = np.asarray(depth(V[:, 0], V[:, 1]), float)-pivot[2]; x, y = V[:, 0]-pivot[0], V[:, 1]-pivot[1]; cy, sy, cp, sp = (f(a*RAD)[:, None] for a in (ya, pi) for f in (np.cos, np.sin)); x2 = x*cy+z*sy; z2 = z*cy-x*sy; y2 = y*cp+z2*sp; s._bend(n, np.stack([x2-x, y2-y], -1))
        return s

    def show(s, slot, v): s.see[slot] = np.clip(np.broadcast_to(np.asarray(v, float), (s.N+1,)), 0, 1).copy(); return s

    # ---- result
    def points(s, slot):
        """(frames+1, n, 2): where every point of a layer is on the screen"""
        q = s.rig.slot(slot); return skin(q.V[None]+s.bend.get(slot, 0), q.W, s.world(), s.rig.rest)

    def check(s, stretch=2.6, folds=None):
        """Stops with a clear message if the clip has broken numbers, a jump at the loop, or a picture pulled out of shape. folds: how many folded triangles are allowed (default: only reported). Returns the figures."""
        out = {}
        if not np.isfinite(s.P).all() or not all(np.isfinite(b).all() for b in s.bend.values()): raise MotionError(f'{s.name}: broken numbers')
        if (s.P[..., SX:] <= .05).any(): raise MotionError(f'{s.name}: a bone is squashed to nothing')
        seam = 0; fold = {}; big = 0
        for n, q in s.rig.slots.items():
            if n in s.see and s.see[n].max() <= 0: continue        # never seen
            p = s.points(n); size = np.ptp(q.V, 0).max()
            if s.loop: seam = max(seam, np.abs(p[0]-p[-1]).max())
            e = lambda P: (P[..., q.T[:, 1], 0]-P[..., q.T[:, 0], 0])*(P[..., q.T[:, 2], 1]-P[..., q.T[:, 0], 1])-(P[..., q.T[:, 1], 1]-P[..., q.T[:, 0], 1])*(P[..., q.T[:, 2], 0]-P[..., q.T[:, 0], 0]); a0 = e(q.V); a = e(p); k = a/np.where(np.abs(a0) < 1e-6, 1e-6, a0); f = int((k <= 0).any(0).sum()); fold[n] = f
            for i, j in ((0, 1), (1, 2), (2, 0)): L0 = np.hypot(*(q.V[q.T[:, i]]-q.V[q.T[:, j]]).T); d = p[:, q.T[:, i]]-p[:, q.T[:, j]]; big = max(big, float((np.hypot(d[..., 0], d[..., 1])/np.maximum(L0, 1e-6)).max()))
        if seam > .05: raise MotionError(f'{s.name}: jumps {seam:.2f} at the end of the loop')
        out.update(seam=round(float(seam), 4), folded={k: v for k, v in fold.items() if v}, stretch=round(big, 2)); s.report = out
        if folds is not None and sum(fold.values()) > folds: raise MotionError(f'{s.name}: the picture folds over itself: {out}')
        if big > stretch: raise MotionError(f'{s.name}: the picture is pulled to {big:.1f} times its size: {out}')
        return out

    def data(s, tol=.12, bend=.3):
        """The clip as DragonBones keys. Only keys that are needed: between them the player's straight line stays inside tol, measured in units at the far end of what the bone carries; bend: same for bent meshes."""
        reach = s.rig.reach()
        du = lambda ks: [b-a for a, b in zip(ks, ks[1:])]+[0]; bones = []; slots = []; ffd = []
        def thin(v, t):
            v = v.reshape(len(v), -1); ks = [0]; i = 0
            while i < s.N:
                j = i+1; best = j
                while j <= s.N and j-i <= 40:
                    k = (np.arange(i, j+1)-i)[:, None]/(j-i)
                    if np.abs(v[i]*(1-k)+v[j]*k-v[i:j+1]).max() <= t: best = j; j += 1
                    elif j-best >= 3: break
                    else: j += 1
                i = best; ks.append(i)
            return ks
        for i, n in enumerate(s.rig.names):
            q = s.P[:, i]; e = {'name': n}; far = tol/max(reach[i], 20.)
            for cs, base, t, label, names, nd in (((X, Y), 0, tol, 'translateFrame', ('x', 'y'), 2), ((R,), 0, far/RAD, 'rotateFrame', ('rotate',), 3), ((SX, SY), 1, far, 'scaleFrame', ('x', 'y'), 4)):
                v = q[:, cs]
                if np.abs(v-base).max() <= t/2: continue
                ks = thin(v, t); e[label] = [{'duration': d, 'tweenEasing': 0, **{a: round(float(z), nd) for a, z in zip(names, v[k])}} for k, d in zip(ks, du(ks))]
            if len(e) > 1: bones.append(e)
        for n, v in s.see.items(): v = np.round(v*100); ks = thin(v[:, None], .5); slots.append({'name': n, 'colorFrame': [{'duration': d, 'tweenEasing': 0, 'value': {'aM': int(v[k])}} for k, d in zip(ks, du(ks))]})
        bent = {n: v for n, v in s.bend.items() if np.abs(v).max() >= .05}; size = {n: int((s.rig.slots[n].W > 1e-4).sum())*2 for n in bent}; order = sorted(bent, key=size.get)
        if bent:
            # The player keeps the START of each layer's bend data in a small number (32767 at most) and silently drops a layer that starts later.
            # So: the biggest layer comes last, and if it is still too much, the keys get a little coarser. All layers share the same keys: eyes stay on the face.
            head = sum(len(b.get(k, ()))*2 for b in bones for k in ('translateFrame', 'rotateFrame', 'scaleFrame'))+64; whole = np.concatenate([bent[n].reshape(s.N+1, -1) for n in order], 1); t = bend
            while True:
                ks = thin(whole, t)
                if head+len(ks)*sum(size[n] for n in order[:-1]) < 32000: break
                t *= 1.25
                if t > 1.6: raise MotionError(f'{s.name}: too much bending for the player; bend fewer layers, or use soft places instead')
            s.bend_tol = t
        for n in order:
            v = bent[n]; fr = []
            for k, d in zip(ks, du(ks)):
                z = [round(float(a), 1)+0. for a in v[k].ravel()]; nz = [j for j, a in enumerate(z) if a]; o = nz[0]//2*2 if nz else 0; fr.append({'duration': d, 'tweenEasing': 0, 'offset': o, 'vertices': z[o:nz[-1]+1] if nz else [0, 0]})
            ffd.append({'name': s.rig.slots[n].disp['name'], 'slot': n, 'frame': fr})
        return {'duration': s.N, 'playTimes': 0 if s.loop else 1, 'fadeInTime': s.fade, 'name': s.name, 'bone': bones, 'slot': slots, 'ffd': ffd}


def skin(V, W, M, rest):
    """V (frames or 1, n, 2), W (n, bones), M (frames, bones, 3, 3)"""
    V = np.broadcast_to(V, (len(M),)+V.shape[1:]); out = np.zeros(V.shape)
    for b in np.nonzero(W.max(0) > 0)[0]: d = V-rest[b]; m = M[:, b]; out += W[None, :, b, None]*np.stack([d[..., 0]*m[:, None, 0, 0]+d[..., 1]*m[:, None, 0, 1]+m[:, None, 0, 2], d[..., 0]*m[:, None, 1, 0]+d[..., 1]*m[:, None, 1, 1]+m[:, None, 1, 2]], -1)
    return out


# ---------------------------------------------------------------- reads a finished file the way the player does; used by tests and preview
def read(rig, name):
    """Clip rebuilt only from what is written in the file."""
    a = next((q for q in rig.arm['animation'] if q['name'] == name), None)
    if a is None: raise MotionError(f'no animation "{name}"')
    c = Clip(rig, name, a['duration'], a.get('playTimes', 1) == 0); F = np.arange(c.N+1, dtype=float)
    def line(fr, get): t = np.cumsum([0]+[k['duration'] for k in fr])[:-1]; v = np.array([get(k) for k in fr], float); return np.interp(F, t, v) if v.ndim == 1 else np.stack([np.interp(F, t, v[:, k]) for k in range(v.shape[1])], -1)
    for b in a.get('bone', []):
        i = rig.bone(b['name'])
        for lab, ch in (('translateFrame', (('x', X, 0), ('y', Y, 0))), ('rotateFrame', (('rotate', R, 0),)), ('scaleFrame', (('x', SX, 1), ('y', SY, 1)))):
            if lab in b:
                for k, j, d in ch: c.P[:, i, j] = line(b[lab], lambda z: z.get(k, d))
    for q in a.get('slot', []):
        if 'colorFrame' in q: c.see[q['name']] = line(q['colorFrame'], lambda z: z.get('value', z).get('aM', 100)/100)
    for q in a.get('ffd', []):
        n = len(rig.slot(q['slot']).V)*2
        def full(z): v = np.zeros(n); o = z.get('offset', 0); w = z.get('vertices', []); v[o:o+len(w)] = w; return v
        c.bend[q['slot']] = line(q['frame'], full).reshape(c.N+1, -1, 2)
    return c
