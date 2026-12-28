"""Remix the eight Silom Splash project sound effects into short Cocos cues.

Run with Python 3 and NumPy. Set FFMPEG_EXE to a local ffmpeg binary with
libmp3lame if ffmpeg isn't on PATH. The source clips are never overwritten.
Every sample in these effects comes from the existing Magnific SFX folder.
"""
from pathlib import Path
import math
import os
import shutil
import subprocess

import numpy as np

ROOT = Path(__file__).resolve().parent
SFX = ROOT.parent / 'silom' / 'audio' / 'sfx'
DEST = ROOT / 'coin-audio'
RATE = 44100
FF = os.environ.get('FFMPEG_EXE') or shutil.which('ffmpeg')
if not FF:
    candidate = Path('C:/Program Files/FormatFactory/ffmpeg.exe')
    if candidate.exists():
        FF = str(candidate)
if not FF:
    raise SystemExit('Set FFMPEG_EXE to a local ffmpeg with libmp3lame.')
DEST.mkdir(exist_ok=True)


def ff(*args, data=None):
    return subprocess.run([FF, '-loglevel', 'error', *map(str, args)],
                          input=data, stdout=subprocess.PIPE, check=True).stdout


def decode(path):
    raw = ff('-i', path, '-ar', RATE, '-ac', 2, '-f', 'f32le', '-')
    return np.frombuffer(raw, '<f4').reshape(-1, 2).astype(np.float64)


def peak(a):
    return np.max(np.abs(a))


def rms(a):
    return np.sqrt(np.mean(a*a))


def db(a):
    return 20*math.log10(max(a, 1e-10))


def frames(ms):
    return round(ms*RATE/1000)


def filter_band(a, low, high):
    """Soft spectral shelves with guard samples on both sides for tails."""
    guard = 2048
    padded = np.pad(a, guard)
    hz = np.fft.rfftfreq(len(padded), 1/RATE)
    gain = (1+(low/(hz+1e-8))**6)**-.5 * (1+(hz/high)**8)**-.5
    return np.fft.irfft(np.fft.rfft(padded)*gain, len(padded))[guard:-guard]


SOURCE = {name: decode(SFX / (name+'.mp3')).mean(axis=1)
          for name in ['coin', 'bowl', 'bubble', 'impact', 'rush', 'wheel', 'stop', 'spray']}


class Cue:
    def __init__(self, ms):
        self.out = np.zeros((frames(ms), 2))

    def layer(self, name, at, src, duration, speed, gain, *, pan=0,
              low=130, high=6600, attack=1, fade=18, decay=0, reverse=False):
        # Pitch by resampling. Prefilter any accelerated passage to avoid aliasing.
        audio = SOURCE[name]
        if speed > 1:
            audio = filter_band(audio, 24, RATE*.41/speed)
        offset = frames(at)
        count = min(frames(duration), len(self.out)-offset)
        positions = frames(src)+np.arange(count)*speed
        if reverse:
            positions = positions[::-1]
        part = np.interp(positions, np.arange(len(audio)), audio, right=0)
        part = filter_band(part, low, high)
        t = np.arange(count)/RATE*1000
        part *= np.sin(np.clip(t/attack, 0, 1)*np.pi/2)**2
        part *= np.sin(np.clip((duration-t)/fade, 0, 1)*np.pi/2)**2
        part *= np.exp(-decay*t/duration)
        # Blend RMS and peak normalization to retain the snap of each latch.
        part *= gain/(.58*peak(part)+1.42*rms(part)+1e-10)
        self.out[offset:offset+count] += part[:,None]*[math.sqrt(1-pan), math.sqrt(1+pan)]

    def ping(self, at, rate, duration, gain, pan=0):
        # Magnific's tiny bowl strike has a very bright 4.3 kHz partial.
        # Stretch it into a softer round coin ring. A second, offset glint
        # keeps the attack short and gives the tail a metallic shimmer.
        self.layer('bowl', at, 0, duration, rate, gain, pan=pan,
                   attack=2.5, fade=duration*.31, decay=3.8, low=490, high=3020)
        self.layer('bowl', at+7, 68, duration*.75, rate*1.008, gain*.26, pan=-pan,
                   attack=3, fade=duration*.23, decay=3.2, low=550, high=3540)
        self.layer('coin', at+1, 23, min(80, duration*.52), .48, gain*.21,
                   attack=1, low=1200, high=5400, pan=-pan, decay=2.5)

    def pop(self, at, speed, gain, pan=0):
        self.layer('bubble', at, 125, 73/speed, speed, gain, pan=pan,
                   attack=2, high=2800, low=210, fade=11)

    def latch(self, at, speed, gain, pan=0):
        self.layer('stop', at, 23, 68/speed, speed, gain, pan=pan, low=350, high=4480)
        self.layer('wheel', at+4, 41, 36/speed, speed*.91, gain*.67,
                   attack=1.4, low=380, high=2900, fade=10, pan=pan)

    def save(self, name, level=-18.8, room=.08):
        dry=self.out
        mix=dry.copy()
        for delay, strength in [(18,1), (39,.72), (71,.46), (106,.25)]:
            for ch in range(2):
                n=frames(delay+ch*3)
                if len(dry)>n:
                    mix[n:,ch] += dry[:-n,1-ch]*room*strength
        t=np.arange(len(mix))/RATE*1000
        mix *= np.clip(t/1.4,0,1)[:,None]
        mix *= np.clip((t[-1]-t)/23,0,1)[:,None]
        target=10**(level/20)
        # Gentle soft knee for metal impulses. Leave headroom for simultaneous
        # effects and MP3 reconstruction, then verify the actual delivered clip.
        mix=np.tanh(mix*target/max(1e-8,rms(mix)))
        mix*=min(.69/peak(mix), target/rms(mix))
        out=DEST/(name+'.mp3')
        ff('-y','-f','f32le','-ar',RATE,'-ac',2,'-i','-', '-map_metadata',-1,
           '-codec:a','libmp3lame','-b:a','192k',out,data=mix.astype('<f4').tobytes())
        decoded=decode(out)
        assert len(decoded)>frames(65) and .12<peak(decoded)<.89, name
        assert abs(len(mix)-len(decoded)) <= frames(30), name
        assert db(rms(decoded))>-25, name
        print(f'{name:<10} {1000*len(decoded)/RATE:5.0f} ms   peak {db(peak(decoded)):5.1f} dBFS   rms {db(rms(decoded)):5.1f} dBFS')


# Five individually voiced reel contacts. The last has a brief return ping.
for i,r in enumerate([.203,.226,.253,.281,.319]):
    s=Cue(200 if i<4 else 285)
    pan=(i-2)*.105
    s.latch(0,.61+.045*i,.54,pan)
    s.pop(5,.84+.081*i,.66,pan)
    s.ping(10,r,160 if i<4 else 215,.50,pan)
    if i==4:
        s.ping(57,.458,184,.21,-.12)
    s.save('stop'+str(i+1),-19.6)

s=Cue(135)
s.latch(0,.79,.7)
s.ping(4,.286,116,.35)
s.save('stop',-20)
s=Cue(163)
s.pop(0,1.29,.78)
s.layer('bubble',43,60,63,1.56,.38,pan=.12)
s.ping(8,.34,109,.14)
s.save('bubble',-20)
s=Cue(355)
s.latch(0,.65,.32)
s.ping(0,.292,202,.81,-.12)
s.ping(57,.438,264,.56,.21)
s.layer('coin',56,29,165,.46,.13,low=1600,high=5900,decay=2.8)
s.save('coin',-19.4,.11)
s=Cue(421)
s.pop(0,.78,.65)
s.ping(28,.248,260,.72,-.12)
s.layer('spray',28,8,131,1.14,.18,pan=.12,decay=2)
s.ping(111,.33,251,.39,.16)
s.save('bowl')
s=Cue(422)
s.layer('spray',0,0,236,.79,.66,high=5700)
s.layer('rush',6,14,286,.54,.29,attack=18,high=4650)
s.pop(51,1.09,.37,-.21)
s.pop(141,1.64,.33,.17)
s.ping(165,.37,211,.23)
s.save('spray',-19.8)
s=Cue(442)
s.layer('rush',0,3,280,.48,.39,reverse=True,attack=89,high=4480,fade=100)
s.layer('spray',66,0,170,.83,.29,reverse=True,attack=44,fade=64,pan=.14)
s.pop(180,1.25,.46,-.1)
s.ping(191,.29,215,.45,.1)
s.save('rush',-20)
s=Cue(551)
s.pop(0,.98,.55)
s.latch(9,.75,.31)
s.layer('wheel',18,0,283,1.23,.24,high=3370,fade=95)
s.layer('rush',49,2,317,.43,.27,reverse=True,attack=135,high=3790,fade=89)
s.ping(21,.238,232,.40,-.16)
s.layer('bubble',137,52,337,1.24,.31,pan=.19)
s.save('spin',-20)
s=Cue(890)
s.layer('wheel',1,0,866,.93,.66,high=3800,low=280)
s.layer('rush',0,8,498,.42,.22,high=4100)
for i,at in enumerate([5,127,275,468,755]):
    s.pop(at,1.39-.095*i,.31,(i%2-.5)*.5)
    s.ping(at,.271+.013*i,130,.26)
s.save('wheel',-20.4)
s=Cue(534)
s.latch(0,.8,.34)
s.pop(5,.94,.58,-.15)
s.ping(7,.237,287,.53,-.16)
s.ping(100,.355,346,.7,.14)
s.pop(97,1.54,.46,.13)
s.save('confirm',-19.5,.14)
s=Cue(804)
s.layer('rush',0,4,357,.44,.41,high=4120,reverse=True,attack=155,fade=114)
s.layer('impact',183,0,320,1.91,.56,low=61,high=1340)
s.pop(60,.9,.26,-.16)
s.pop(143,1.25,.31,.12)
s.layer('spray',183,0,325,.62,.41,high=5500)
s.ping(204,.22,411,.69,-.2)
s.ping(255,.331,454,.49,.18)
s.ping(317,.44,380,.22,-.26)
s.save('enter',-18.5,.15)
s=Cue(690)
s.layer('impact',0,0,326,1.86,.92,low=59,high=1100)
s.layer('spray',3,0,232,.84,.31)
s.ping(8,.209,420,.77,.13)
s.ping(47,.317,484,.56,-.27)
s.ping(131,.419,391,.34,.26)
s.layer('coin',36,3,381,.51,.19,high=5940,fade=200)
s.save('impact',-18.9,.15)
s=Cue(855)
s.layer('coin',0,0,685,.51,.27,attack=20,fade=332,high=5470)
for i,(at,speed) in enumerate([(0,.256),(54,.314),(103,.381),(147,.256),(212,.37),(336,.416),(484,.313)]):
    pan=.27 if i%2 else -.27
    s.latch(at,.64+.043*i,.31-i*.03,pan)
    s.ping(at+8,speed,276,.77-i*.072,pan)
s.save('cash',-19.1,.14)
s=Cue(1030)
s.layer('impact',0,0,355,1.74,.81,low=62,high=1450)
s.layer('spray',0,0,395,.54,.35,high=4600)
s.layer('coin',84,4,775,.57,.19,fade=350,high=6020)
s.layer('bubble',141,0,370,1.35,.29,pan=-.3)
for i,(at,speed) in enumerate([(10,.225),(61,.282),(127,.339),(196,.451),(317,.338),(435,.449),(596,.56)]):
    s.ping(at,speed,376,.67-i*.07,(-1)**i*.27)
s.save('cheer',-18.9,.18)
