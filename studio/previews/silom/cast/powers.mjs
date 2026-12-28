// Pose keys in the 60 Hz skeleton clock, independent of the browser frame rate.
// [frame, torso rise (px), side shift (px), head roll (deg), reach, aim]
// Reach is relative to each character's own weapon or prop.
export const powerGestures={
  Invite:{duration:84,glints:[26,58],blinks:[39],sprays:[],poses:[
    [10,-8,-8,-1,-.15,-.2],[26,22,9,4,.67,.4],
    [40,-8,10,-2,.21,-.3],[58,14,-10,-4,.51,.75],
    [72,3,0,1,0,-.2]]},
  Draw:{duration:60,glints:[21,39],blinks:[20],sprays:[],poses:[
    [10,7,6,1,.17,-.25],[22,-18,-14,-5,-.26,-.8],
    [30,-13,-5,-3,.12,-.4],[39,25,8,3,.84,.7],
    [48,8,1,0,.55,.28],[53,-1,-2,-1,.12,0]]},
  Cast:{duration:48,glints:[14],blinks:[],sprays:[14],poses:[
    [6,-10,-14,-3,-.16,-.65],[14,23,12,3,1,.88],
    [20,15,-5,1,.84,-.54],[27,5,6,-2,.55,.5],
    [37,-5,-3,1,.12,-.16]]},
  Boost:{duration:66,glints:[21,41],blinks:[9],sprays:[21],poses:[
    [9,-14,-9,-4,-.17,-.72],[21,40,8,3,1,.96],
    [30,31,9,5,.77,.36],[39,-7,-2,-2,.19,-.21],
    [49,11,-7,-2,.42,.42],[57,-2,2,1,-.02,-.1]]},
  Refill:{duration:72,glints:[20,44],blinks:[32],sprays:[20,44],poses:[
    [9,-8,-10,-3,-.18,-.26],[20,19,-9,-4,.81,.28],
    [28,5,0,2,.22,-.34],[34,-10,7,3,-.12,-.68],
    [44,25,9,4,1,.91],[52,10,3,1,.74,-.35],
    [62,-3,-2,-1,.05,.08]]},
  Jackpot:{duration:156,glints:[28,68,114,132],blinks:[12,88],sprays:[28,68,114],poses:[
    [12,-18,-9,-4,-.18,-.72],[28,43,2,4,.91,.74],
    [38,30,10,5,.55,.24],[51,-9,11,2,-.05,-.48],
    [68,34,-11,-5,.85,.81],[78,17,-12,-4,.61,.16],
    [90,-12,2,1,-.18,-.61],[99,-4,3,2,.33,-.21],
    [114,53,3,3,1,.92],[124,38,-4,0,.94,.53],
    [137,5,-8,-3,.51,.18],[145,-5,0,1,.06,-.13]]}
}

const clamp=x=>Math.max(0,Math.min(x,1))
const peak=(f,beat,w)=>Math.abs(f-beat)<w?.5+.5*Math.cos(Math.PI*(f-beat)/w):0
function sample(keys,f){
  if(f<=0||f>=keys.at(-1)[0])return {rise:0,side:0,roll:0,reach:0,aim:0}
  const i=keys.findIndex(k=>k[0]>=f)
  const a=keys[i-1],b=keys[i],t=(f-a[0])/(b[0]-a[0])
  const u=t*t*(3-2*t)
  const mix=k=>a[k]+u*(b[k]-a[k])
  return {rise:mix(1),side:mix(2),roll:mix(3),reach:mix(4),aim:mix(5)}
}
export function performPower(i,g,channel){
  const {duration,poses,glints,blinks,sprays}=g
  const keys=[[0,0,0,0,0,0],...poses,[duration-5,0,0,0,0,0]]
  const frames=Array.from({length:duration+1},(_,f)=>sample(keys,f))
  const at=f=>frames[Math.max(0,f)]
  const strength=(f,times,width)=>times.reduce((n,b)=>Math.max(n,peak(f,b,width)),0)
  // Mali and Ton lean in from opposite sides of the stage. Chang stays
  // centered to give the two wide ears room to follow the trunk.
  const d=[1,.42,-1][i], angle=[1,.78,-1][i]
  channel('Torso',f=>{
    const {rise,side}=at(f)
    return {x:side*d,y:-rise,r:-side*d*.118}
  })
  channel('Neck',f=>({r:-angle*.25*at(f-1).roll,y:-.095*at(f-2).rise}))
  channel('Head',f=>{
    const {roll,rise}=at(f-3)
    return {x:angle*roll*.4,y:-rise*.115,r:angle*roll*1.23}
  })
  // A single wink for Mali's invitation. Other blinks close both eyes.
  if(i!==2)for(const n of ['LidL','LidR'])channel(n,f=>({
    o:i===0&&n==='LidR'&&g===powerGestures.Invite?0:strength(f,blinks,5)
  }))
  if(i===0){
    for(const [k,s] of [['L',-1],['R',1]]){
      channel('Hair'+k,f=>({r:-.86*at(f-5).roll-s*.115*at(f-4).rise}))
      channel('Gold'+k,f=>({r:s*(11*at(f-5).aim-5*at(f).aim)-at(f-4).roll}))
    }
    channel('Hibiscus',f=>({r:3.2*at(f-4).reach-1.4*at(f).aim}))
    channel('Offering',f=>{
      const {reach,aim}=at(f)
      return {x:6*aim-2*reach,y:-36*Math.max(0,reach),r:-2.2*aim}
    })
  }else if(i===1){
    for(const [k,s] of [['L',-1],['R',1]]){
      channel('Ear'+k,f=>({r:s*(6*at(f-3).reach+2*at(f-4).aim)+.55*at(f-3).roll}))
      channel('Arm'+k,f=>{
        const {reach,aim}=at(f-(s<0?0:2))
        return {x:-s*4*reach,y:-18*reach,r:s*17*reach+6*aim}
      })
    }
    channel('Garland',f=>({r:-2.8*at(f-5).aim,y:.11*at(f-4).rise}))
    channel('Flower',f=>({r:-5*at(f-5).reach}))
    channel('Trunk',f=>({r:-11.7*at(f).aim-2*at(f-2).reach}))
  }else{
    channel('BlasterHands',f=>{
      const {reach,aim}=at(f)
      return {x:7*aim-15*reach,y:-16*Math.max(0,reach),r:-6.4*Math.max(-.25,aim)-1.2*reach}
    })
    channel('Necklace',f=>({r:2.6*at(f-4).aim,y:-.115*at(f-4).rise}))
    channel('Glasses',f=>({r:.42*at(f-4).roll,y:-4.2*at(f-5).reach}))
  }
  for(const [j,n] of ['Gleam','Jewelry'].entries())channel(n,f=>{
    const p=strength(f-j*4,glints,9)
    return {r:115*p,sx:.28+p,sy:.28+p,o:p}
  })
  if(i>0)channel('Stream',f=>{
    const p=strength(f-4,sprays,8)
    return {o:clamp(1.8*p),sx:.063+.73*p,sy:.08+p,r:4*(1-p)}
  })
  for(let k=0;k<5;k++)channel('Droplet'+k,f=>{
    const delay=sprays.filter(b=>f>=b+k).at(-1)
    if(delay==null)return {o:0}
    const u=clamp((f-delay-k)/(18+k%3))
    if(u>=1)return {o:0}
    const arc=(k-2)*.265+[0,.96,1.19][i],d=[218,123,101][i]
    return {x:d*Math.sin(arc)*u,y:-d*Math.cos(arc)*u+(i===0?150:61)*u*u,
      r:arc*57+u*42,o:clamp(u*9)*clamp((1-u)*3)}
  })
}
