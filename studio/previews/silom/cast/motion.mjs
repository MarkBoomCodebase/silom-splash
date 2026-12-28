// Pose-to-pose acting for the layered cast. Angles are degrees on the painting,
// positive turns clockwise. y lifts the body. Motion Kit adds hair, cloth,
// ears and jewellery afterwards (bake.py).
const PI=Math.PI,round=n=>Math.round(n*1000)/1000
const zero={}
const poses={
 Mali:{
  dip:{y:-20,q:-.035,lean:4,hip:-2,head:5,uL:-8,fL:12,uR:9,fR:16},
  up:{y:52,q:.03,lean:-4,hip:3,head:-6,uL:19,fL:24,uR:-9,fR:-18,hR:-16},
  scoop:{y:-16,q:-.025,x:14,lean:9,hip:-4,head:7,uL:15,fL:6,uR:17,fR:46,hR:26},
  toss:{y:34,q:.03,x:-16,lean:-10,hip:5,head:-9,uL:6,fL:-10,uR:-13,fR:-24,hR:-44},
  left:{y:12,x:-22,lean:-8,hip:6,head:7,uL:21,fL:16,uR:-10,fR:-14,hR:-10},
  right:{y:12,x:22,lean:8,hip:-6,head:-7,uL:-8,fL:-7,uR:13,fR:22,hR:12},
  offer:{y:14,x:-10,lean:-6,hip:4,head:-8,uL:21,fL:30,uR:8,fR:14},
  wave:{y:8,lean:3,hip:-2,head:-6,uL:4,fL:4,uR:-6,fR:-30,hR:-18},
  wave2:{y:8,lean:1,hip:-1,head:-3,uL:4,fL:2,uR:4,fR:20,hR:16},
  bow:{y:-26,q:-.02,lean:8,hip:-3,head:12,uL:16,fL:18,uR:15,fR:34,hR:8}},
 Chang:{
  dip:{y:-22,q:-.05,lean:-2,head:4,aL:-14,aR:14,ear:-10,tA:7,tB:10,tC:12},
  up:{y:56,q:.045,lean:2,head:-5,aL:20,aR:-20,hL:14,hR:-14,ear:16,tA:-12,tB:-14,tC:-16},
  scoop:{y:-14,q:-.03,lean:5,head:9,aL:-10,aR:16,ear:-12,tA:16,tB:26,tC:30},
  toss:{y:30,q:.04,lean:-6,head:-9,aL:16,aR:-14,hL:10,hR:-10,ear:18,tA:-18,tB:-22,tC:-30},
  left:{y:14,x:-24,lean:-8,head:8,aL:20,aR:12,hL:16,ear:8,tA:8,tB:-10,tC:-18},
  right:{y:14,x:24,lean:8,head:-8,aL:-14,aR:-20,hR:-16,ear:8,tA:-10,tB:12,tC:20},
  offer:{y:12,lean:-3,head:-6,aL:14,aR:-14,hL:18,hR:-18,ear:12,tA:-8,tB:10,tC:22},
  wave:{y:8,lean:3,head:5,aL:4,aR:-20,hR:-26,ear:6,tA:3,tB:-8,tC:-12},
  wave2:{y:8,lean:1,head:2,aL:4,aR:-8,hR:22,ear:-4,tA:-3,tB:8,tC:14},
  bow:{y:-24,q:-.03,lean:3,head:14,aL:-16,aR:16,ear:-14,tA:10,tB:20,tC:20}},
 Ton:{
  dip:{y:-20,q:-.045,lean:3,head:5,uL:-9,fL:-8,uR:10,fR:14},
  up:{y:48,q:.035,lean:-3,head:6,uL:12,fL:-8,uR:-15,fR:4,hR:-8},
  scoop:{y:-14,q:-.03,x:-14,lean:-7,head:6,uL:-11,fL:-10,uR:10,fR:22},
  toss:{y:20,q:.02,x:14,lean:5,head:7,uL:10,fL:5,uR:-10,fR:-4,hR:-12},
  left:{y:12,x:-24,lean:-8,head:8,uL:12,fL:-8,uR:-14,fR:-6,hR:-14},
  right:{y:12,x:24,lean:8,head:-8,uL:-9,fL:-4,uR:12,fR:22,hR:14},
  offer:{y:12,lean:4,head:-4,uL:12,fL:8,uR:-13,fR:0,hR:-14},
  wave:{y:8,lean:-3,head:4,uL:4,fL:-8,uR:-12,fR:-10,hR:-20},
  wave2:{y:8,lean:-1,head:2,uL:2,fL:-6,uR:-4,fR:18,hR:18},
  bow:{y:-26,q:-.04,lean:-2,head:13,uL:-8,fL:-8,uR:9,fR:20}}
}
// [frame, pose, amount]. The last beat always returns to rest.
const clips={
 Ready:[46,[8,'dip',.8],[22,'up',.55],[34,'offer',.35]],
 Invite:[108,[10,'dip',.6],[24,'wave',1],[38,'wave2',1],[52,'wave',1],[66,'wave2',.9],[84,'offer',1]],
 Catch:[62,[9,'dip',1],[22,'up',.85],[34,'dip',.5],[46,'offer',.6]],
 Cheer:[84,[9,'dip',1],[21,'up',1],[33,'dip',.6],[45,'up',.8],[57,'dip',.35],[68,'offer',.5]],
 Draw:[76,[14,'scoop',1],[20,'scoop',1.05],[30,'toss',1],[42,'toss',.8],[58,'offer',.4]],
 Cast:[64,[12,'scoop',.9],[21,'toss',1.05],[29,'toss',.85],[36,'toss',1],[50,'offer',.3]],
 Boost:[88,[10,'dip',1.1],[24,'up',1.1],[36,'scoop',.8],[48,'toss',1],[60,'toss',.75],[74,'offer',.4]],
 Refill:[96,[12,'scoop',1],[24,'toss',1],[38,'scoop',1],[50,'toss',1.05],[64,'offer',1],[80,'offer',.6]],
 Celebrate:[132,[10,'dip',1],[24,'up',1.05],[38,'left',1],[54,'right',1],[70,'left',1],[86,'right',.9],[102,'up',.7],[116,'dip',.35]],
 Triumph:[156,[10,'dip',1.1],[25,'up',1.15],[40,'left',1.05],[54,'right',1.05],[68,'scoop',1],[80,'toss',1.05],[94,'toss',.8],[110,'dip',.7],[124,'up',1],[140,'offer',.7]],
 Jackpot:[210,[12,'dip',1.2],[28,'up',1.2],[42,'dip',.7],[56,'up',1.1],[72,'left',1.1],[86,'right',1.1],[100,'left',1.1],[114,'right',1.1],[130,'scoop',1.1],[143,'toss',1.1],[158,'toss',.85],[174,'up',1],[192,'offer',.8]]
}
const idle={Mali:246,Chang:264,Ton:228}
const smooth=t=>t*t*(3-2*t)
// Settle past the pose a little, then ease back while it is held.
const spring=t=>{const u=smooth(Math.min(1,t/.72));return t<.72?u*1.07:1.07-.07*smooth((t-.72)/.28)}
function track(name,keys,duration){
 const list=[[0,zero,0],...keys.map(([f,p,a])=>[f,poses[name][p],a]),[duration,zero,0]]
 const fields=[...new Set(list.flatMap(k=>Object.keys(k[1])))]
 return (field,frame)=>{
  if(!fields.includes(field))return 0
  const f=Math.max(0,Math.min(duration,frame))
  let i=list.findIndex(k=>k[0]>=f);if(i<1)return 0
  const [f0,a,m]=list[i-1],[f1,b,n]=list[i],t=(f-f0)/(f1-f0)
  const from=(a[field]||0)*m,to=(b[field]||0)*n
  return from+(to-from)*(i===list.length-1?smooth(t):spring(t))
 }
}
function compact(keys){
 const s=keys.map(({duration,...v})=>JSON.stringify(v)),r=[]
 keys.forEach((k,j)=>{if(s[j]===s[j-1]&&s[j]===s[j+1])r.at(-1).duration+=k.duration;else r.push(k)})
 return r
}
// The game and check.mjs rely on this order.
const ORDER=['Idle','Ready','Catch','Cheer','Celebrate','Triumph','Invite','Draw','Cast','Boost','Refill','Jackpot']
export function animate(name,arm){
 for(const clip of ORDER){const def=clips[clip]
  const loop=!def,D=loop?idle[name]:def[0],v=loop?null:track(name,def.slice(1),D)
  const out={name:clip,duration:D,playTimes:loop?0:1,fadeInTime:0,bone:[],slot:[]}
  arm.animation.push(out)
  const w=(f,k=1,p=0)=>Math.sin(2*PI*k*f/D+p)
  // Idle is a small dance: weight shifts, breathing and a gesture per side.
  const get=(field,f)=>{
   if(!loop)return v(field,f)
   const c={
    y:5*w(f,4,-PI/2)+5,x:9*w(f,2),q:.010*w(f,4),lean:2.6*w(f,2,.3),hip:-2.6*w(f,2),head:4.2*w(f,2,-.6)+1.2*w(f,1),
    uL:5*w(f,2,-.4),fL:8*w(f,2,-.9),hL:7*w(f,4,-.8),uR:4.5*w(f,2,.6),fR:11*w(f,4,.3),hR:9*w(f,4,-.6),
    aL:7*w(f,4,-.4),aR:7*w(f,4,.8),ear:7*w(f,4,-.7),tA:4*w(f,2,-.5),tB:8*w(f,2,-1.2),tC:12*w(f,2,-1.9)}
   return c[field]||0
  }
  const channel=(n,draw)=>{
   if(!arm.bone.some(b=>b.name===n))return
   if(arm.bone.some(b=>b.name===n+'1')){const share=f=>({r:draw(f).r/7});for(let i=1;i<7;i++)channel(n+i,share);draw=(d=>f=>({r:d(f).r/7}))(draw)}
   const frames=[]
   for(let f=0;f<D;f+=2)frames.push({duration:Math.min(2,D-f),tweenEasing:0,...draw(f>=D-2?D:f)})
   const make=g=>compact(frames.map(k=>({duration:k.duration,tweenEasing:0,...g(k)})))
   const r={name:n}
   if(frames.some(k=>k.x||k.y))r.translateFrame=make(k=>({x:round(k.x||0),y:round(k.y||0)}))
   if(frames.some(k=>k.r))r.rotateFrame=make(k=>({rotate:round(k.r||0)}))
   if(frames.some(k=>k.sx))r.scaleFrame=make(k=>({x:round(k.sx||1),y:round(k.sy||1)}))
   if(Object.keys(r).length>1)out.bone.push(r)
  }
  channel('Hips',f=>({x:get('x',f),y:-get('y',f),r:get('lean',f)*.3+get('hip',f)*.55,sx:1-get('q',f)*.7,sy:1+get('q',f)}))
  channel('Torso',f=>({r:get('lean',f-1)*.8-get('hip',f)*.35}))
  channel('Neck',f=>({r:get('head',f-2)*.3,y:-.05*get('y',f-2)}))
  channel('Head',f=>({r:get('head',f-3)*.95-.35*get('lean',f-3),y:-.07*get('y',f-4)}))
  // Elbows and wrists trail the shoulder by a few frames.
  channel('UpperL',f=>({r:get('uL',f)}));channel('ForeL',f=>({r:get('fL',f-3)}))
  channel('UpperR',f=>({r:get('uR',f)}));channel('ForeR',f=>({r:get('fR',f-3)}))
  if(name==='Mali'){
   // Keep the bowl of gold level while the arm moves underneath it.
   channel('HandL',f=>({r:get('hL',f)*.5-.86*(get('uL',f)+get('fL',f-3)+get('lean',f)*1.1)}))
   channel('HandR',f=>({r:get('hR',f-5)}))
  }else if(name==='Chang'){
   channel('ArmL',f=>({r:get('aL',f)}));channel('ArmR',f=>({r:get('aR',f)}))
   channel('HandL',f=>({r:get('hL',f-4)+.4*(get('aL',f-5)-get('aL',f))}))
   channel('HandR',f=>({r:get('hR',f-4)+.4*(get('aR',f-5)-get('aR',f))}))
   channel('EarL',f=>({r:get('ear',f-3)}));channel('EarR',f=>({r:-get('ear',f-4)}))
   channel('TrunkA',f=>({r:get('tA',f-1)}));channel('TrunkB',f=>({r:get('tB',f-4)}));channel('TrunkC',f=>({r:get('tC',f-7)}))
  }else channel('HandR',f=>({r:get('hR',f-5)}))
  // These joints only follow. Motion Kit solves their rotation.
  for(const n of ['HairA','HairB','HairC','Sash','Garland','GoldL','GoldR'])channel(n,f=>({r:.001*Math.sin(PI*f/D)+1e-3}))
  // Whole-lid swaps never show two sets of lashes.
  const shut=name==='Ton'
   ?(loop?[[150,196]]:{Ready:[[4,30]],Catch:[[6,34]],Cast:[[4,20]],Draw:[[6,28]],Refill:[[4,22],[32,46]]}[clip]||[])
   :(loop?[[70,77],[176,183],[188,194]]:{Cheer:[[18,34],[42,56]],Celebrate:[[20,34],[70,100]],Triumph:[[22,40],[118,142]],Jackpot:[[24,44],[70,116],[170,196]],Catch:[[20,30]]}[clip]||[[D>>1,(D>>1)+7]])
  const color=[];let at=0,on=0
  for(const [a,b] of shut){color.push({duration:a-at,color:{aM:0}},{duration:b-a,color:{aM:100}});at=b}
  color.push({duration:D-at,color:{aM:0}})
  if(arm.slot.some(s=>s.name==='Lids'))out.slot.push({name:'Lids',colorFrame:color})
 }
}
export function applySprings(arm,bake){
 for(const clip of arm.animation)for(const [joint,values] of Object.entries(bake[arm.name]?.[clip.name]||{})){
  const t=clip.bone.find(b=>b.name===joint)
  if(!t||values.length!==clip.duration)throw Error('Rebake '+arm.name+' '+clip.name+' '+joint)
  const chain=clip.bone.filter(b=>b.name===joint||b.name.startsWith(joint)&&/^[1-6]$/.test(b.name.slice(joint.length)))
  for(const b of chain)b.rotateFrame=compact(values.filter((_,f)=>f%2===0).map((n,j)=>({duration:Math.min(2,values.length-2*j),tweenEasing:0,rotate:round(n/1000/chain.length)})))
 }
}
