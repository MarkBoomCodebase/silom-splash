"""python test_motion.py : every tool against numbers that are known, against rough use, and against all finished characters of the games. Changes no game file."""
import glob, json, math, os, sys, tempfile, time
import numpy as np
sys.dont_write_bytecode = True
from motion import *
rng = np.random.default_rng(7); ok = bad = 0
def t(name, good, info=''):
    global ok, bad; ok += bool(good); bad += not good; print('ok  ' if good else 'FAIL', name, info)
def stops(name, fn):
    try: fn()
    except MotionError as e: t('refuses: '+name, True, '- '+str(e)[:90]); return
    except Exception as e: t('refuses: '+name, False, repr(e)); return
    t('refuses: '+name, False, 'did not stop')
def toy():
    B = [('root', None, 0, 0), ('hip', 'root', 0, -100), ('up', 'hip', 10, -40), ('low', 'up', 0, 60), ('foot', 'low', 5, 50), ('c1', 'hip', -30, 0), ('c2', 'c1', -40, 0), ('c3', 'c2', -40, 0), ('c4', 'c3', -40, 0)]
    g = np.stack(np.meshgrid(np.linspace(-100, 100, 21), np.linspace(-200, 0, 21)), -1).reshape(-1, 2); T = [q for j in range(20) for i in range(20) for a in [j*21+i] for q in (a, a+1, a+22, a, a+22, a+21)]; w = [z for _ in g for z in (1, 1, 1)]
    return Rig.load({'frameRate': 30, 'armature': [{'name': 'toy', 'frameRate': 30, 'bone': [{'name': n, **({'parent': p} if p else {}), 'transform': {'x': x, 'y': y}} for n, p, x, y in B], 'slot': [{'name': 'm', 'parent': 'root'}], 'skin': [{'slot': [{'name': 'm', 'display': [{'type': 'mesh', 'name': 'm', 'vertices': g.ravel().tolist(), 'uvs': ((g+[100, 200])/200).ravel().tolist(), 'triangles': T, 'weights': w}]}]}], 'animation': []}]})
def wild(u, t_):
    a = 2*math.pi*u; return {'root': dict(x=40*math.sin(a), y=-30*abs(math.sin(a)), r=15*math.sin(a), sx=1.1, sy=1.1), 'hip': dict(r=20*math.cos(a), x=9*math.sin(2*a)), 'up': dict(r=30*math.sin(a))}
# ---- curves
x = np.linspace(0, 1, 1001); e = ease(x); t('curve starts, ends, rises', abs(e[0]) < 1e-9 and abs(e[-1]-1) < 1e-9 and (np.diff(e) >= -1e-12).all())
t('curve is the true bezier', np.abs(ease(x, 0, 0, 1, 1)-x).max() < 1e-9 and abs(ease(.5)-.5) < 1e-9)
k = track(60, [(10, 0.), (40, 5.)], True); t('looping track closes', abs(k[0]-k[-1]) < 1e-9 and abs(k[40]-5) < 1e-9)
# ---- IK
r = toy(); a = 2*np.pi*np.arange(91)/90; tip = r.rest[r.bone('foot')]
c = Clip(r, 'a', 90, True, wild); hip = c.at('up'); T = hip+np.stack([np.cos(a), np.sin(a)], -1)*(55+35*np.sin(3*a))[:, None]*1.1; c.ik('up', 'low', tip, T); t('IK reaches a moving point under a wildly moving body', np.abs(c.at('foot')-T).max() < 1e-6, f"off by {np.abs(c.at('foot')-T).max():.1e}")
s1 = [Clip(r, 'a', 90, True, wild).ik('up', 'low', tip, T, bend=b) for b in (1, -1)]; el = [q.at('low')-q.at('up') for q in s1]; f = [q.at('foot')-q.at('up') for q in s1]; sg = [np.sign(p[:, 0]*q[:, 1]-p[:, 1]*q[:, 0]) for p, q in zip(el, f)]; t('IK elbow side can be chosen and never flips', (sg[0] == sg[0][0]).all() and (sg[1] == -sg[0][0]).all())
c = Clip(r, 'a', 90, True, wild).ik('up', 'low', tip, [5000, 0]); L = np.hypot(*(c.at('foot')-c.at('up')).T); t('IK out of reach: stretched straight, no broken numbers', np.isfinite(c.P).all() and np.abs(L-L.max()).max() < 1e-3)
c = Clip(r, 'a', 90, True, wild); c.ik('up', 'low', tip, c.at('up')); t('IK on its own shoulder does not break', np.isfinite(c.P).all())
far = Clip(r, 'a', 90).ik('up', 'low', tip, np.stack([np.full(91, 10.), -140+np.linspace(60, 140, 91)], -1), soft=12); v = np.diff(far.P[:, r.bone('low'), R]); hard = np.diff(Clip(r, 'a', 90).ik('up', 'low', tip, np.stack([np.full(91, 10.), -140+np.linspace(60, 140, 91)], -1)).P[:, r.bone('low'), R]); t('IK soft: no snap when the leg gets straight', np.abs(np.diff(v)).max() < .4*np.abs(np.diff(hard)).max(), f'{np.abs(np.diff(v)).max():.2f} against {np.abs(np.diff(hard)).max():.2f} degrees')
c = Clip(r, 'a', 90, True, wild).pin('foot'); t('pin: foot stands still', np.abs(c.at('foot')-tip).max() < 1e-6 and np.abs(c.world()[:, r.bone('foot'), 1, 0]).max() < 1e-9)
c = Clip(r, 'a', 90, True, wild).aim('c1', r.rest[r.bone('c2')], [300, 50]); p, q = c.at('c1'), c.at('c2'); d1, d2 = q-p, np.array([300, 50])-p; t('aim points at the place', np.abs(wrap(angle(d1)-angle(d2))).max() < 1e-6)
# ---- path
pts = np.array([[-200, -50], [-100, -160], [0, -60], [100, -150], [220, -80]]); c = Clip(r, 'a', 90).path(['c1', 'c2', 'c3', 'c4'], pts, track(90, [(0, 0.), (90, 250.)])); dd = np.r_[0, np.cumsum(np.sqrt(np.hypot(*np.diff(pts, axis=0).T)))]; line = CubicSpline(dd, pts, bc_type='natural')(np.linspace(0, dd[-1], 6000)); t('path: every joint lies on the curve', max(np.hypot(*(line[None]-c.at(b)[:, None]).transpose(2, 0, 1)).min(1).max() for b in ('c1', 'c2', 'c3', 'c4')) < .15, f"off by at most {max(np.hypot(*(line[None]-c.at(b)[:, None]).transpose(2, 0, 1)).min(1).max() for b in ('c1', 'c2', 'c3', 'c4')):.3f}")
t('path: turns without jumps', np.abs(np.diff(c.P[:, r.bone('c2'), R])).max() < 15)
ring = np.stack([np.cos(np.arange(8)*np.pi/4), np.sin(np.arange(8)*np.pi/4)], -1)*150; c = Clip(r, 'a', 90).path(['c1', 'c2', 'c3'], ring, 0, closed=True); t('path: closed ring keeps its radius', np.abs(np.hypot(*c.at('c2').T)-150).max() < 1)
# ---- follow
c = Clip(r, 'a', 90, True, wild); s0 = c.P[:, r.bone('hip'), R].copy(); c.follow('c1', 'hip', r=.5, lag=10); t('follow: half the turn, 10 frames later, loop stays closed', np.abs(c.P[:90, r.bone('c1'), R]-.5*np.roll(s0[:90], 10)).max() < 1e-9 and abs(c.P[0, r.bone('c1'), R]-c.P[-1, r.bone('c1'), R]) < 1e-9)
c = Clip(r, 'a', 90, True, wild).copy_world('foot', 'c1'); M = c.world(); t('copy_world: carried exactly', np.abs(c.at('foot')-put(M[:, r.bone('c1')], tip-r.rest[r.bone('c1')])).max() < 1e-6)
# ---- physics
w = 2*math.pi*2; n = 4800; dt = 1/2400; g = spring(lambda k, x: 100., w, .2, dt, n, False); tt = np.arange(n+1)*dt; wd = w*math.sqrt(1-.04); true = 100/w/w*(1-np.exp(-.2*w*tt)*(np.cos(wd*tt)+.2*w/wd*np.sin(wd*tt))); t('spring equals the formula from the book', np.abs(g-true).max() < 1e-9, f'{np.abs(g-true).max():.0e}')
c = Clip(r, 'a', 90).physics(['c1', 'c2', 'c3']); t('physics: nothing moves, nothing swings', np.abs(c.P[:, :, R]).max() < 1e-6)
worst = seam = 0; T0 = time.time()
for i in range(60):
    amp, f1, f2 = rng.uniform(0, 160), *rng.integers(1, 5, 2); lim = rng.uniform(5, 60); c = Clip(r, 'a', int(rng.integers(20, 150)), True, lambda u, _: {'root': dict(x=amp*math.sin(6.283185307*f1*u), y=-amp*abs(math.sin(6.283185307*f2*u)), r=amp/4*math.sin(6.283185307*u))}); c.physics(['c1', 'c2', 'c3', 'c4'], hz=rng.uniform(.5, 9), damp=rng.uniform(.08, 1.2), gravity=rng.uniform(0, 1), wind=rng.uniform(0, 20), limit=lim); q = c.P[:, 5:, R]; worst = max(worst, np.abs(q).max()/lim); seam = max(seam, np.abs(q[0]-q[-1]).max())
t('physics: 60 rough random settings stay inside their limit and close the loop', worst <= 1+1e-9 and seam < .02, f'largest {worst:.3f} of the limit, seam {seam:.4f} degrees, {time.time()-T0:.0f} s')
c = Clip(r, 'a', 60, False, lambda u, _: {'root': dict(y=200*float(ease(min(1, u*3))))}).physics(['c1', 'c2']); t('physics: a movement played once ends at rest', np.abs(c.P[-1, 5:, R]).max() < 1e-9 and np.abs(c.P[:, 5:, R]).max() > 1)
rs = toy(); f0 = Clip(rs, 'a', 60, True, wild).points('m'); rs.soft('belly', 'm', (0, -100), 70, 'hip'); t('soft place: picture is exactly as before while it rests', np.abs(Clip(rs, 'a', 60, True, wild).points('m')-f0).max() < 1e-9)
c = Clip(rs, 'a', 60, True, lambda u, _: {'root': dict(y=-20*abs(math.sin(6.2832*u)))}).jiggle('belly'); rep = c.check(folds=0); t('jiggle: moves, no folds, loop closed', np.abs(c.P[:, rs.bone('belly'), :2]).max() > 1 and rep['seam'] < .02, rep)
worst = 0
for i in range(40): am, n = rng.uniform(0, 200), int(rng.integers(1, 5)); c = Clip(rs, 'a', int(rng.integers(20, 120)), True, lambda u, _: {'root': dict(y=-am*abs(math.sin(6.283185307*n*u)), r=20*math.sin(6.283185307*u))}).jiggle('belly', hz=rng.uniform(.5, 9), damp=rng.uniform(.1, 1), amount=rng.uniform(.1, 3), limit=40); worst = max(worst, c.check(9)['seam'], 100*bool(c.report['folded']))
t('jiggle: 40 rough random settings, never a fold, loops closed', worst < .05, f'seam {worst:.4f}')
# ---- turn
ball = lambda x, y: 80*np.sqrt(np.clip(1-(x/100)**2-((y+100)/100)**2, 0, 1)); c = Clip(r, 'a', 60).turn('m', ball, (0, -100, 0), track(60, [(0, 0.), (15, 15.), (45, -15.)], True)); i = int(np.argmin(np.hypot(*(r.slots['m'].V-[0, -100]).T))); t('turn: middle of the face moves by depth x sin(angle)', abs(c.bend['m'][15, i, 0]-80*math.sin(15*RAD)) < 1e-6); t('turn: nothing folds at 15 degrees', not c.check()['folded'])
# ---- mesh and weights
yy, xx = np.mgrid[0:300, 0:300]; al = ((np.hypot(xx-150, yy-190) < 95) | (np.abs(xx-60) < 14) & (yy > 20) & (yy < 230) | (np.hypot(xx-240, yy-60) < 25))*255; r2 = toy(); q = r2.remesh('m', al, 26, 16)
uv = q.UV*300; cov = np.zeros((300, 300), bool); C = np.c_[xx.ravel()+.5, yy.ravel()+.5]
for z in q.T:
    p = uv[z]; s_ = [(p[(k+1) % 3, 0]-p[k, 0])*(C[:, 1]-p[k, 1])-(p[(k+1) % 3, 1]-p[k, 1])*(C[:, 0]-p[k, 0]) for k in range(3)]; s_ = np.array(s_); cov |= ((s_ >= -1e-6).all(0) | (s_ <= 1e-6).all(0)).reshape(300, 300)
t('mesh: covers every painted pixel', (cov | (al == 0)).all(), f'{len(q.V)} points, {int((~cov & (al > 0)).sum())} pixels missing'); P3 = q.V[q.T]; ar = np.abs((P3[:, 1, 0]-P3[:, 0, 0])*(P3[:, 2, 1]-P3[:, 0, 1])-(P3[:, 1, 1]-P3[:, 0, 1])*(P3[:, 2, 0]-P3[:, 0, 0]))/2; t('mesh: picture and points still fit', np.abs(q.V-((q.UV*200)-[100, 200])).max() < 1e-6)
r2.auto_weights('m', {'hip': ((0, -120), (0, -40)), 'c1': ((-60, -180), (-60, -110))}); W = q.W; t('weights: sums 1, at most 4 bones', np.abs(W.sum(1)-1).max() < 1e-12 and (W > 0).sum(1).max() <= 4); i = np.argmin(np.hypot(*(q.V-[-60, -170]).T)); j = np.argmin(np.hypot(*(q.V-[30, -70]).T)); t('weights: each place follows its own bone', W[i, r2.bone('c1')] > .8 and W[j, r2.bone('hip')] > .9, f"{W[i, r2.bone('c1')]:.2f} {W[j, r2.bone('hip')]:.2f}")
r2.paint('m', 'c4', (30, -70), 40, 1.); t('brush: full in the middle, sums stay 1', q.W[j, r2.bone('c4')] > .8 and np.abs(q.W.sum(1)-1).max() < 1e-12)
# ---- clear refusals
stops('unknown bone', lambda: Clip(r, 'a', 30).physics('nose')); stops('too fast to show', lambda: Clip(r, 'a', 30).physics('c1', hz=20)); stops('turn too far', lambda: Clip(r, 'a', 30).turn('m', ball, (0, 0, 0), 40)); stops('path over a gap', lambda: Clip(r, 'a', 30).path(['c1', 'c3'], pts)); stops('soft place beside the picture', lambda: toy().soft('x', 'm', (900, 900), 40, 'hip')); stops('wobble wider than its place', lambda: Clip(rs, 'a', 30).jiggle('belly', limit=60)); stops('carried by its own child', lambda: Clip(r, 'a', 30).copy_world('hip', 'foot'))
def broken(): c = Clip(r, 'a', 30, True); c.P[4, 2, R] = np.nan; c.check()
stops('broken numbers', broken)
def jump(): c = Clip(r, 'a', 30, True); c.P[-1, 1, X] = 9; c._w = None; c.check()
stops('a jump in the loop', jump)
# ---- file: write, read back like the player, compare every point of every frame
c = Clip(r2, 'full', 90, True, wild).physics(['c1', 'c2', 'c3']).turn('m', ball, (0, -100, 0), 10*np.sin(a)); f = os.path.join(tempfile.gettempdir(), 'motion_test_ske.json'); r2.save(f, [c]); z = read(Rig.load(f), 'full'); d = np.abs(z.points('m')-c.points('m')).max(); keys = len(c.data()['ffd'][0]['frame']); t('file says the same as the tools', d < 1.2, f'at most {d:.2f} units off, {keys} of 91 bend keys, {os.path.getsize(f)//1024} KB'); os.remove(f)
def eel(n=20): return Rig.load({'name': 'e', 'frameRate': 30, 'armature': [{'type': 'Armature', 'name': 'e', 'frameRate': 30, 'bone': [{'name': 'root'}]+[{'name': f'b{i}', 'parent': 'root', 'transform': {'x': i*50., 'y': 0}} for i in range(n)], 'slot': [], 'skin': [{'name': 'default', 'slot': []}], 'animation': []}]})
EB = [f'b{i}' for i in range(20)]; WP = [(1500, 0, .4), (900, 50, .5), (300, -200, .5), (-100, 100, .6), (-300, 900, .6)]; go = np.linspace(900, 1900, 61); se = Clip(eel(), 'a', 60, False).swim(EB, WP, go); J = np.stack([se.at(b) for b in EB], 1)
t('swim: every joint passes where the head has passed', max(np.hypot(*(J[:, 0]-J[60, k]).T).min() for k in range(1, 14)) < 9, 'head and joints on one line'); gp = np.hypot(*np.diff(J, axis=1).transpose(2, 0, 1))/(50*se.P[:, 1:20, SX]); t('swim: body is never pulled or squeezed', gp.min() > .93 and gp.max() < 1.03, f'{gp.min():.3f} to {gp.max():.3f}')
sw = Clip(eel(), 'a', 60, False).swim(EB, WP, go, wave=30, length=500, drift=.5); J = np.stack([sw.at(b) for b in EB], 1); t('swim: with waves no joint jumps', np.abs(np.diff(J, n=2, axis=0)).max() < 6, f'{np.abs(np.diff(J, n=2, axis=0)).max():.2f}')
stops('swim with a chain', lambda: Clip(toy(), 'a', 30).swim(['c1', 'c2', 'c3'], WP, 0)); stops('swim with size nothing', lambda: Clip(eel(), 'a', 30).swim(EB, [(0, 0, 1), (100, 0, 0), (200, 0, 1)], 0))
def heavy():
    q = toy(); q.arm['skin'][0]['slot'] += [json.loads(json.dumps(q.arm['skin'][0]['slot'][0]).replace('"m"', f'"m{k}"')) for k in range(6)]; q.arm['slot'] += [{'name': f'm{k}', 'parent': 'root'} for k in range(6)]; q = Rig.load(q.doc); Clip(q, 'a', 90).deform(list(q.slots), lambda V, f: 30*np.sin(V*.1+f*f)).data()
stops('more bending than the player can hold', heavy)
# ---- all finished characters
for f in sorted(glob.glob(os.path.dirname(os.path.abspath(__file__))+'/samples/*_ske.json')):
    n = os.path.basename(f)[:-9]
    try:
        r = Rig.load(f); o = os.path.join(tempfile.gettempdir(), 'motion_test_ske.json'); worst = 0
        for an in r.arm['animation']:
            c = read(r, an['name']); r.save(o, [c]); z = read(Rig.load(o), an['name'])
            for s in r.slots: worst = max(worst, np.abs(z.points(s)-c.points(s)).max())
        t('real character '+n, worst < 1.2, f"{len(r.arm['animation'])} clips, at most {worst:.2f} units off")
    except Exception as e: t('real character '+n, False, repr(e)[:160])
print(f'\n{ok} passed, {bad} failed'); sys.exit(bad > 0)
