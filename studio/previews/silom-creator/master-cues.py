"""Build every slot cue and the four scene themes.

Every sound is a Magnific recording: a kalimba, casino stings, coins,
latches, cheers, water and four story scores. No tones are synthesized here.
Stings that carry a key have a second copy ending in "h", a semitone higher,
for the Hold & Spin music.

This replaces the cues that remix-coins.py used to supply.
Python 3 and NumPy, plus an ffmpeg with libmp3lame (see remix-coins.py).
Masters live in silom/audio/slot and are never overwritten.
"""
from pathlib import Path
import math, os, shutil, subprocess
import numpy as np

ROOT = Path(__file__).resolve().parent
MASTER = ROOT.parent/'silom'/'audio'/'slot'
CUES = ROOT/'coin-audio'
THEMES = ROOT.parent/'silom'/'audio'/'bgm'
RATE = 44100
LOCAL = Path('C:/Program Files/FormatFactory/ffmpeg.exe')
FF = os.environ.get('FFMPEG_EXE') or shutil.which('ffmpeg') or (str(LOCAL) if LOCAL.exists() else None)
if not FF:
    raise SystemExit('Set FFMPEG_EXE to a local ffmpeg with libmp3lame.')


def ff(*args, data=None):
    return subprocess.run([FF, '-loglevel', 'error', *map(str, args)],
                          input=data, stdout=subprocess.PIPE, check=True).stdout


def read(name):
    raw = ff('-i', MASTER/(name+'.mp3'), '-ar', RATE, '-ac', 2, '-f', 'f32le', '-')
    return np.frombuffer(raw, '<f4').reshape(-1, 2).astype(float)


def write(path, a, rate='192k'):
    ff('-y', '-f', 'f32le', '-ar', RATE, '-ac', 2, '-i', '-', '-map_metadata', -1,
       '-codec:a', 'libmp3lame', '-b:a', rate, path, data=a.astype('<f4').tobytes())


def unit(a):
    return a/np.abs(a).max()


def rms(a):
    return math.sqrt(np.mean(a*a))


def cut(src, start, length, speed=1.0):
    """Take a passage in milliseconds. A speed above one also raises its pitch."""
    at = start*RATE/1000 + np.arange(round(length*RATE/1000))*speed
    return np.stack([np.interp(at, np.arange(len(src)), src[:, c], right=0) for c in (0, 1)], 1)


def cue(name, a, level=-19.6, fade=60):
    n = len(a)
    t = np.arange(n)/RATE*1000
    a = a*(np.clip(t/1.2, 0, 1)*np.clip((t[-1]-t)/fade, 0, 1)**1.5)[:, None]
    # Soft knee on transients, with headroom for several cues at once.
    goal = 10**(level/20)
    a = np.tanh(a*goal/rms(a)*1.15)
    a *= min(.69/np.abs(a).max(), goal/rms(a))
    write(CUES/(name+'.mp3'), a, '128k')
    print(f'{name:<7}{1000*n/RATE:6.0f} ms  peak {np.abs(a).max():.2f}  rms {20*math.log10(rms(a)):.1f}')


def live(name):
    """A Magnific slot recording, started on its first sound."""
    a = read('live-'+name)
    loud = np.abs(a).max(1)
    return unit(a[max(0, int(np.argmax(loud > loud.max()*.05))-round(.003*RATE)):])


def layer(ms, *parts):
    """Mix (sound, start in ms, gain) parts into one cue."""
    a = np.zeros((round(ms*RATE/1000), 2))
    for sound, at, gain in parts:
        i = round(at*RATE/1000)
        sound = sound[:len(a)-i]
        a[i:i+len(sound)] += sound*gain
    return a


stop, pluck, mallet = read('stop-b'), live('pluck'), live('mallet')
pour, crowd = live('pour'), live('cheer')
# One latch per reel. Each climbs in pitch so the fifth completes the phrase.
for i, speed in enumerate([.92, .98, 1.05, 1.12, 1.20]):
    cue('stop'+str(i+1), cut(stop, 0, 215 if i < 4 else 330, speed), -19.6, 90)
cue('spin', cut(live('spin'), 0, 700), -20.5, 220)
cue('confirm', cut(live('confirm'), 0, 720), -20, 240)
cue('cash', cut(live('cash'), 0, 900), -19.6, 260)
cue('pour', cut(pour, 0, 1900), -19.4, 700)
cue('cheer', cut(crowd, 0, 1500), -20, 600)
# Tuned cues get a second copy a semitone higher for the Hold & Spin music.
for up, tag in [(1, ''), (2**(1/12), 'h')]:
    # The collect ladder: a kalimba (524.1 Hz) over a soft mallet (443 Hz),
    # both tuned to the same step of the G pentatonic scale.
    for i, note in enumerate([587.33, 659.26, 783.99, 880, 987.77, 1174.66, 1318.51, 1567.98]):
        cue(f'coin{i+1}{tag}', layer(420, (cut(pluck, 0, 420, note*up/524.1), 0, 1), (cut(mallet, 0, 420, note*up/443), 0, .45)), -20.5, 160)
    cue('medal'+tag, cut(live('medal'), 0, 700, up), -19.8, 260)
    cue('rankup'+tag, layer(1500, (cut(live('rankup'), 0, 1500, up), 0, 1), (crowd, 120, .22)), -19, 480)
    cue('win'+tag, layer(1800, (cut(live('win'), 0, 1700, up), 0, 1), (pour, 260, .3)), -19, 620)
    cue('bonus'+tag, layer(2300, (cut(live('bonus'), 0, 2300, up), 0, 1), (pour, 420, .24)), -19, 700)
    cue('enter'+tag, cut(live('enter'), 0, 1300, up), -19.4, 460)
    cue('jackpot'+tag, layer(4300, (cut(live('jackpot'), 0, 4300, up), 0, 1), (crowd, 500, .4), (pour, 1500, .5)),
        -18.8, 1100)
# Curtains and story moments.
for name, length, level, fade in [('lift', 620, -21, 260), ('wave', 1700, -20, 700), ('petals', 1300, -21, 420), ('tuktuk', 2300, -21, 600),
                                  ('trumpet', 850, -21.5, 200), ('lantern', 620, -22, 260), ('tank', 2300, -19.5, 700)]:
    cue(name, cut(live(name), 0, length), level, fade)
for name, source, start, length, level, fade in [
        ('bubble', 'bubble-b', 45, 300, -21, 120), ('bowl', 'bowl-b', 0, 760, -19.6, 260),
        ('spray', 'spray-a', 0, 620, -19.6, 200), ('rush', 'rush-b', 0, 820, -20, 380),
        ('wheel', 'wheel-a', 0, 1220, -20, 260), ('stop', 'tick-a', 97, 110, -19.6, 50),
        ('impact', 'impact-a', 0, 900, -19, 280)]:
    cue(name, cut(read(source), start, length), level, fade)

# The four story scores. Their strongest bar lands on the close-up or on the
# title: seconds of lead-in, first second used, one bar taken out, quiet lift.
for i, (lead, first, skip, lift) in enumerate([(1.2, 0, None, 2.6), (.67, 0, None, 1), (0, .1, None, 1), (.84, .45, (4.26, 1.905), 1.8)]):
    a = read('live-story'+str(i))[round(first*RATE):]
    if skip:
        at, n, x = round(skip[0]*RATE), round(skip[1]*RATE), round(.03*RATE)
        u = np.linspace(0, 1, x)[:, None]
        a = np.concatenate([a[:at], a[at:at+x]*(1-u)+a[at+n:at+n+x]*u, a[at+n+x:]])
    a = np.concatenate([np.zeros((round(lead*RATE), 2)), a])[:round(14.5*RATE)]
    # Bring a soft opening closer to the level of the finale.
    block = round(.2*RATE)
    e = np.sqrt(np.convolve((a**2).mean(1), np.ones(block)/block, 'same'))
    a = a*np.minimum(lift, np.maximum(1, .16/(e+1e-6)))[:, None]
    a *= 10**(-15.6/20)/rms(a)
    a = np.where(np.abs(a) > .6, np.sign(a)*(.6+.32*np.tanh((np.abs(a)-.6)/.32)), a)
    end = round(1.2*RATE)
    a[-end:] *= np.linspace(1, 0, end)[:, None]
    write(THEMES/f'story{i}.mp3', a, '160k')
    print(f'story{i} {len(a)/RATE:.2f} s, peak {np.abs(a).max():.2f}, rms {20*math.log10(rms(a)):.1f}')

# Loop on a bar line. Of the whole-bar lengths in each recording, these repeat
# the opening rhythm and harmony most closely. Blend across the join at equal
# power, so the downbeat of the continuing passage carries the first beat.
for name, tempo, bars in [('main', 124, 24), ('pick', 112, 18), ('free', 132, 24), ('hold', 126, 24)]:
    theme = read('theme-'+name)
    size, fade = round(bars*240/tempo*RATE), round(.35*RATE)
    loop = theme[:size].copy()
    u = np.linspace(0, math.pi/2, fade)[:, None]
    loop[:fade] = theme[:fade]*np.sin(u)+theme[size:size+fade]*np.cos(u)
    goal = 10**(-15.6/20)
    # Round off the sharpest plucks until every theme sits at the same level.
    for _ in range(12):
        loop *= goal/rms(loop)
        loop = np.where(np.abs(loop) > .6, np.sign(loop)*(.6+.32*np.tanh((np.abs(loop)-.6)/.32)), loop)
    write(THEMES/(name+'.mp3'), loop, '160k')
    print(f'{name} {size/RATE:.2f} s, peak {np.abs(loop).max():.2f}, rms {20*math.log10(rms(loop)):.1f}')
