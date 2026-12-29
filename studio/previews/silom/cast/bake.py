"""Motion Kit pass: hair chain, cloth, garlands, ears and jewellery. python bake.py then node build.mjs"""
import json,subprocess,sys
from pathlib import Path
import numpy as np
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parents[2]/'tools'/'motion-kit'))
import motion
# tip from pivot, natural frequency, damping, inertia, gravity, largest extra turn, wind
S={'Mali':{'HairA':((-110,330),1.7,.42,.75,.30,9,1.),'HairB':((-120,220),1.9,.36,.85,.25,15,1.3),'HairC':((-20,150),2.2,.32,.9,.2,20,1.6),
  'Sash':((-170,250),1.7,.35,.85,.3,17,1.5),'Garland':((110,260),2.3,.33,.55,.5,7,0),'GoldL':((-3,70),2.9,.22,.6,.6,16,0),'GoldR':((5,70),3.1,.22,.6,.6,13,0)},
 'Chang':{'Sash':((250,60),1.8,.34,.8,.1,17,1.6),'Garland':((30,310),2.1,.33,.6,.5,8,0),'EarL':((-240,20),2.2,.32,.8,.05,13,1.),'EarR':((230,20),2.4,.32,.8,.05,13,1.)},
 'Ton':{'Garland':((20,250),2.0,.30,.7,.55,11,0)}}
ENERGY={'Idle':.8,'Ready':.8,'Invite':.8,'Jackpot':1.1,'Triumph':1.1}
def load(arm,regions):
    root=arm['bone'][0];root['transform']={}
    for c in arm['animation']:
        c['slot']=[]
        c['bone']=[b for b in c['bone'] if b['name']!='Lids']
    rig=motion.Rig.load({'armature':[arm]})
    size={r['name']:np.array([r['width'],r['height']]) for r in regions}
    for s in arm['skin'][0]['slot']:
        n=s['name'];i=rig.bone(n);d=s['display'][0];uv=np.array([[0,0],[1,0],[1,1],[0,1]])
        v=rig.rest[i]+[d['transform']['x'],d['transform']['y']]+(uv-.5)*size[n]
        w=np.zeros((4,len(rig.names)));w[:,i]=1
        rig.slots[n]=motion.Slot(n,v,uv,np.array([[0,1,2],[0,2,3]]),w,d)
    return rig
baked={}
for line in subprocess.check_output(['node','build.mjs','--motion-source'],cwd=HERE,stderr=subprocess.DEVNULL).splitlines():
    raw=json.loads(line);name=raw['arm']['name'];rig=load(**raw);baked[name]={}
    for a in rig.arm['animation']:
        clip=motion.read(rig,a['name']);e=ENERGY.get(clip.name,1.);out={}
        for joint,(tip,hz,damp,inertia,grav,limit,wind) in S[name].items():
            if joint not in rig.names:continue
            i=rig.bone(joint);base=clip.P[:,i,motion.R].copy()
            clip.physics(joint,hz=hz,damp=damp,inertia=inertia*e,gravity=grav,limit=limit,tips={joint:rig.rest[i]+tip},settle=11,sigma=1.2,wind=wind*1.6 if clip.loop else wind*.5)
            r=clip.P[:,i,motion.R]
            if clip.loop:r[-1]=r[0]
            else:
                n=min(12,len(r));k=np.linspace(1,0,n);r[-n:]=base[-n:]+(r[-n:]-base[-n:])*k
            out[joint]=np.rint(r[:-1]*1000).astype(int).tolist()
        baked[name][clip.name]=out
        print(name,clip.name,{j:round(max(map(abs,v))/1000,1) for j,v in out.items()})
(HERE/'springs.json').write_text(json.dumps(baked,separators=(',',':')))
