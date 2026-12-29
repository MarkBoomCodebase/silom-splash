"""Run python cast/bake.py then node cast/build.mjs from studio/previews/silom.

Authoring only. The supplied Motion Kit and its NumPy/SciPy dependencies
produce springs.json. Ordinary Node builds and both game players use no Python.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2] / 'tools' / 'motion-kit'))
import motion


# Measured lever arms in native painting coordinates. Each tuple describes
# tip relative to pivot, natural frequency, damping, inertia, gravity and
# maximum extra rotation. Props move the least at the hand attachment.
SPRINGS = {
    'Mali': {
        'HairL': ((-80, 280), 2.4, .48, .92, .26, 5.1),
        'HairR': ((37, 195), 2.85, .45, .70, .26, 4.2),
        'GoldL': ((-10, 53), 3.1, .36, .34, .52, 11.2),
        'GoldR': ((10, 53), 3.3, .37, .34, .52, 11.2),
        'Hibiscus': ((-55, -72), 3.75, .54, .34, .11, 4.9),
        'Offering': ((27, -62), 3.9, .6, .085, .2, 1.45),
    },
    'Chang': {
        'EarL': ((-192, 8), 2.45, .47, .72, .08, 5.9),
        'EarR': ((172, 21), 2.7, .49, .79, .08, 5.9),
        'Flower': ((-32, -50), 3.82, .41, .31, .08, 5.2),
        'Garland': ((-7, 86), 3.12, .4, .57, .48, 7.8),
        'Trunk': ((237, -62), 3.62, .54, .57, .1, 3.85),
    },
    'Ton': {
        'BlasterHands': ((241, -79), 3.82, .53, .54, .075, 2.4),
        'Glasses': ((97, -21), 4.8, .54, .28, .15, 2.5),
        'Necklace': ((22, 56), 2.94, .39, .62, .38, 6.4),
    }
}
# Relative follow-through for an accessory that also responds to the body.
# Each follower receives the delayed local rotation of its source.
FOLLOW = {
    'Mali': ('Hibiscus', 'Head', -.41, 3.5),
    'Chang': ('Flower', 'Trunk', .32, 4.25),
    'Ton': ('Glasses', 'Head', -.28, 2.75),
}
ENERGY = {'Idle': .39, 'Ready': .59, 'Invite': .66, 'Draw': .82,
          'Catch': .85, 'Cast': 1., 'Boost': 1.08, 'Refill': .97,
          'Cheer': .96, 'Celebrate': 1.1, 'Triumph': 1.2, 'Jackpot': 1.28}
UNIT = 1000


def physical_rig(arm, regions):
    # Work in the native painting's coordinate system. Rotation is invariant
    # to uniform root scale, as is the acceleration / length ratio in physics.
    root = arm['bone'][0]
    assert root['name'] == 'Root' and root['transform'] == {'scX': .8, 'scY': .8}
    assert arm['frameRate'] == 60
    root['transform'] = {}
    # Only physical pieces enter the spring simulation. The original stream,
    # eye, droplet and star visibility/scale tracks stay in DragonBones.
    physical = {b['name'] for b in arm['bone']
                if not b['name'].startswith(('Droplet', 'Lid', 'Stream', 'Jewelry', 'Gleam'))}
    for clip in arm['animation']:
        clip['bone'] = [b for b in clip['bone'] if b['name'] in physical]
        clip['slot'] = []
    rig = motion.Rig.load({'armature': [arm]})
    # The game uses rigid image slots. For numerical checks only, attach two
    # triangles covering each painted region to its actual joint. Nothing is
    # remeshed, reskinned or re-exported from this virtual verification rig.
    sizes = {r['name']: np.array([r['width'], r['height']]) for r in regions}
    for slot in arm['skin'][0]['slot']:
        name = slot['name']
        if name not in physical:
            continue
        i = rig.bone(name)
        d = slot['display'][0]
        uv = np.array([[0, 0], [1, 0], [1, 1], [0, 1]])
        centre = rig.rest[i] + [d['transform']['x'], d['transform']['y']]
        vertices = centre + (uv - .5) * sizes[name]
        weights = np.zeros((4, len(rig.names)))
        weights[:, i] = 1.
        triangles = np.array([[0, 1, 2], [0, 2, 3]])
        rig.slots[name] = motion.Slot(name, vertices, uv, triangles, weights, d)
    return rig


def run(actor, clip):
    rig = clip.rig
    before = clip.P.copy()
    energy = ENERGY[clip.name]
    follower, source, share, delay = FOLLOW[actor]
    for joint, (tip, hz, damping, inertia, gravity, limit) in SPRINGS[actor].items():
        if joint == follower:
            clip.follow(joint, source, r=share * energy, lag=delay, clampr=2.65)
        endpoint = rig.rest[rig.bone(joint)] + tip
        clip.physics(joint, hz=hz, damp=damping, inertia=inertia*energy,
                     gravity=gravity, limit=limit*min(energy, 1.),
                     tips={joint: endpoint}, settle=11, sigma=1.35,
                     wind=.95 if clip.loop and joint.startswith(('Hair', 'Ear')) else 0.)
    values = {}
    jumps = {}
    for joint in SPRINGS[actor]:
        i = rig.bone(joint)
        base = before[:, i, motion.R]
        physical = clip.P[:, i, motion.R]
        # End one-shots exactly at their authored resting pose and close Idle.
        if clip.loop:
            physical[-1] = physical[0]
        else:
            physical[-2:] = base[-2:]
        samples = np.rint(physical * UNIT).astype(int)
        values[joint] = samples[:-1].tolist()
        # Check precisely the quantized values that the player will receive.
        clip.key(joint, r=samples/UNIT - physical)
        delta = clip.P[:, i, motion.R] - base
        jumps[joint] = round(float(np.max(abs(delta))), 3)
        if not np.any(abs(delta) > .01):
            raise ValueError(f'{actor} {clip.name} {joint}: no dynamic response')
    result = clip.check(stretch=1.001, folds=0)
    assert result['seam'] == 0.0
    return values, jumps


def main():
    # Always recreate the unbaked source. Repeated invocations cannot feed
    # a previous physics pass back into the next one.
    source = subprocess.check_output(['node', 'build.mjs', '--motion-source'], cwd=HERE)
    actors = {}
    for line in source.splitlines():
        raw = json.loads(line)
        name = raw['arm']['name']
        rig = physical_rig(**raw)
        actors[name] = {}
        for data in rig.arm['animation']:
            clip = motion.read(rig, data['name'])
            rotations, peaks = run(name, clip)
            actors[name][clip.name] = rotations
            print(name, clip.name, clip.N, 'frames, peak extra degrees', peaks)
    assert set(actors) == set(SPRINGS)
    baked = {'fps': 60, 'unit': UNIT, 'actors': actors}
    result = HERE / 'springs.json'
    text = json.dumps(baked, separators=(',', ':')) + '\n'
    if '--check' in sys.argv:
        if text != result.read_text(encoding='utf8'):
            raise SystemExit('Stale cast/springs.json. Run python cast/bake.py')
    else:
        result.write_text(text, encoding='utf8', newline='\n')
    print('Verified', sum(map(len, actors.values())), 'clips at 60 fps.')


if __name__ == '__main__':
    main()
