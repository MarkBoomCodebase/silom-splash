// DragonBones 5.5. Local joint offsets, delayed secondary motion and gravity.
// Renderers only evaluate the exported bone timelines; no DOM transforms needed.
import {powerGestures,performPower} from './powers.mjs'
const sin=Math.sin, cos=Math.cos, PI=Math.PI, tau=2*PI
const round=n=>Math.round(n*1000)/1000
const clamp=t=>Math.max(0,Math.min(1,t))
// Merge repeated interior samples only. The first and last identical samples
// stay at the same times so interpolated transforms outside a hold are exact.
function compact(keys){
  const shape=keys.map(({duration,...values})=>JSON.stringify(values))
  const result=[]
  for(let j=0;j<keys.length;j++){
    if(shape[j]===shape[j-1]&&shape[j]===shape[j+1])result.at(-1).duration+=keys[j].duration
    else result.push(keys[j])
  }
  return result
}
// Motion Kit solves these physical joints at full skeleton rate. Each value
// already includes its original animation. Keep all position, scale, opacity
// and timing tracks untouched, including the 0.8 atlas scale on Root.
export function applySprings(arm,bake){
  if(bake.fps!==arm.frameRate||bake.unit!==1000)throw Error('Unexpected Motion Kit format')
  for(const clip of arm.animation){
    const turns=bake.actors[arm.name]?.[clip.name]
    if(!turns)throw Error('Missing Motion Kit pass for '+arm.name+' '+clip.name)
    for(const [joint,values] of Object.entries(turns)){
      const track=clip.bone.find(b=>b.name===joint)
      if(!track||values.length!==clip.duration||!values.every(Number.isInteger)){
        throw Error('Rebake with python cast/bake.py for '+arm.name+' '+clip.name+' '+joint)
      }
      track.rotateFrame=compact(values.map(n=>({duration:1,tweenEasing:0,rotate:n/bake.unit})))
    }
  }
}
const peak=(t,c,w)=>{let v=(t-c)/w;return Math.abs(v)>1?0:(.5+.5*cos(v*PI))}
// [contact, half-width, height] in normalized clip time. Each silhouette
// has a wind-up, a separate hand/ear follow-through and a soft landing.
const accents={
  Ready:[[.23,.22,.24],[.53,.31,-.68],[.82,.12,.12]],
  Catch:[[.11,.11,-.42],[.35,.21,1],[.63,.155,-.25],[.81,.096,.09]],
  Cheer:[[.09,.09,-.38],[.28,.19,1],[.5,.12,-.29],[.68,.155,.53],[.87,.08,-.08]],
  Celebrate:[[.09,.09,-.45],[.24,.14,1],[.42,.105,-.28],[.58,.14,.81],[.74,.1,-.18],[.85,.075,.095]],
  Triumph:[[.075,.075,-.51],[.22,.15,.96],[.366,.087,-.18],[.51,.135,.77],[.65,.092,-.31],[.775,.12,1],[.905,.048,-.11]]
}
// Body travel is authored in one place, then widened here. Water, glints and
// eyelids keep their own scale so sprays still line up with the props.
const gain=name=>name==='Idle'?1.6:name==='Jackpot'?1.12:powerGestures[name]?1.22:1.3
const steady=n=>/^(Droplet|Stream|Gleam|Jewelry|Lid)/.test(n)
const widen=(n,name,k)=>{
  if(steady(n))return k
  const g=gain(name)
  for(const axis of ['x','y','r'])if(k[axis])k[axis]*=g
  return k
}
export function animate(i,arm) {
  for(const [name,duration] of [['Idle',[202,230,183][i]],['Ready',36],['Catch',54],['Cheer',66],['Celebrate',108],['Triumph',132],
    ...Object.entries(powerGestures).map(([name,g])=>[name,g.duration])]) {
    const gesture=powerGestures[name]
    const idle=name==='Idle',win=name==='Celebrate',grand=name==='Triumph',cheer=name==='Cheer',ready=name==='Ready'
    const rise=grand?51:win?37:cheer?29:ready?18:20
    const impact=grand?1.27:win?1.1:cheer?1:.88
    const clip={name,duration,playTimes:idle?0:1,fadeInTime:0,bone:[],slot:[]}
    arm.animation.push(clip)
    function channel(n,draw) {
      if(!arm.bone.some(b=>b.name===n))throw Error('Bad bone '+n)
      const record={name:n}, frames=[]
      for(let frame=0;frame<duration;frame+=2) {
        if(gesture){
          const tick=frame>=duration-2?duration:frame
          frames.push({duration:2,tweenEasing:0,...widen(n,name,draw(tick))})
          continue
        }
        const t=frame>=duration-2?1:frame/(duration-1)
        const phase=t*tau, w=idle?sin(phase):0
        // preparation, lift and damped recoil. The second beat lags the first.
        const lift=(delay=0)=>idle?0:accents[name].reduce((s,[at,width,h])=>s+h*peak(t,at+delay,width),0)
        const a=lift(),v=lift(.041),turn=idle?sin(phase*2+i)*.42:
          (grand?sin(phase*1.8):cheer?sin(phase):win?sin(phase*1.35):ready?-1:sin(phase+.38))*sin(PI*t)
        const props=widen(n,name,draw({t,w,phase,lift,a,v,turn}))
        frames.push({duration:Math.min(2,duration-frame),tweenEasing:0,...props})
      }
      const framesFor=f=>frames.map(k=>({duration:k.duration,tweenEasing:0,...f(k)}))
      if(frames.some(k=>k.x||k.y))record.translateFrame=framesFor(k=>({x:round(k.x||0),y:round(k.y||0)}))
      if(frames.some(k=>k.r))record.rotateFrame=framesFor(k=>({rotate:round(k.r||0)}))
      if(frames.some(k=>k.sx||k.sy))record.scaleFrame=framesFor(k=>({x:round(k.sx??1),y:round(k.sy??1)}))
      if(frames.some(k=>k.o!==undefined)){
        // Eyelids are distinct poses. Never cross-fade two sets of lashes.
        const colorFrame=framesFor(k=>({color:{aM:Math.round(100*clamp(k.o||0))}}))
        if(n.startsWith('Lid'))for(const k of colorFrame){delete k.tweenEasing;k.color.aM=k.color.aM>=48?100:0}
        clip.slot.push({name:n,colorFrame:compact(colorFrame)})
      }
      for(const key of ['translateFrame','scaleFrame','rotateFrame'])if(record[key])record[key]=compact(record[key])
      if(Object.keys(record).length>1)clip.bone.push(record)
    }
    if(gesture){
      performPower(i,gesture,channel)
      continue
    }
    const direction=[1,-1,1][i]
    channel('Torso',({a,w,turn})=>({y:-w*9-a*rise,x:direction*(w*4+a*5+turn*(grand?17:9)),r:direction*(w*1.05+a*1.25+turn*1.6)}))
    channel('Neck',({w,v,a,turn})=>({y:-4.1*w-5*v,r:direction*(-w*.63+2.6*(a-v)+turn*.52)}))
    channel('Head',({w,v,phase,lift,turn})=>({r:direction*(idle?2.2*sin(phase)+.87*sin(phase*2):-(ready?4.7:4.3*impact)*lift(.054)+turn*2.1),y:-2.6*w-6*v}))
    if(i<2)for(const [k,n] of ['LidL','LidR'].entries())channel(n,({t})=>{
      const at=idle?(i?.61:.28):grand?.09:win?.13:cheer?.10:.165
      const blink=ready?0:peak(t,at,idle?.035:grand?.043:win?.052:.082)+(grand?peak(t,.645,.038):0)
      return {o:clamp((blink-.12)*2.8)}
    })
    if(i===0) {
      for(const [k,n] of ['HairL','HairR'].entries())channel(n,({turn,lift,phase})=>({r:(idle?2.3*sin(phase-.5):0)-(k?1:-1)*4.8*impact*lift(.08)-2.3*turn}))
      for(const [k,n] of ['GoldL','GoldR'].entries())channel(n,({phase,lift})=>({r:idle?3.4*sin(phase*2+.4*k):(k?-1:1)*(lift(.076)*13-lift(.003)*5)}))
      channel('Hibiscus',({w,lift})=>({r:1.45*w+3.5*lift(.08)}))
      channel('Offering',({w,a,v,turn})=>({x:-2.8*w-v*4+turn*8,y:-7*w-a*(grand?43:win?33:cheer?30:23),r:w*1.25-3.2*v+2.7*turn}))
    }else if(i===1) {
      for(const [k,n] of ['EarL','EarR'].entries())channel(n,({phase,lift})=>({r:(k?1:-1)*(idle?4.8*sin(2*phase+.15*k):lift(.044)*12*impact)}))
      for(const [k,n] of ['ArmL','ArmR'].entries())channel(n,({phase,lift,turn})=>({r:(k?1:-1)*(idle?4*sin(phase*2+.5*k):17*impact*lift(k*.046))+5*turn,y:-18*impact*lift(.04*k)}))
      channel('Garland',({w,v})=>({r:w*2+3*v,y:w*3+4*v}))
      channel('Flower',({w,v})=>({r:4.4*w-6.3*v}))
      channel('Trunk',({w,phase,lift,turn})=>({r:idle?3.4*w+1.35*sin(phase*2):-11.6*impact*lift(.028)+turn*3}))
    }else{
      channel('BlasterHands',({w,a,v,phase,turn})=>({r:idle?2.1*sin(phase*2):-a*7.8*impact+turn*2,x:-3*w-v*15,y:-5*w-14*a+2*v}))
      channel('Necklace',({w,v})=>({r:2*w+2.5*v,y:-w*3-v*4}))
      channel('Glasses',({w,v})=>({r:.7*w+1.6*v,y:-2*w-4.4*v}))
    }
    for(const [j,n] of ['Gleam','Jewelry'].entries())channel(n,({t})=>{
      const p=peak(t,(idle?.21+.1*i:.31)+j*(idle?.42:.24),idle?.084:.18)+(grand?peak(t,.79+j*.055,.12):0)
      return {r:85*t,o:p,sx:.3+p,sy:.3+p}
    })
    if(i>0)channel('Stream',({t})=>{
      const p=idle||ready?0:grand?peak(t,.245,.116)+peak(t,.54,.115)+peak(t,.794,.112):
        peak(t,win||cheer?.31:.43,win?.16:.19)+(win||cheer?peak(t,.66,.12):0)
      return {o:clamp(p*2),sx:.05+p*.81,sy:.08+p,r:(1-p)*6}
    })
    for(let k=0;k<5;k++)channel('Droplet'+k,({t})=>{
      if(idle||ready)return {o:0}
      const base=grand?(t>.716?.716:t>.44?.44:.15):win||cheer?(t>.56?.56:.2):.27
      const u=clamp((t-base-k*(grand?.011:.018))/(grand?.22:win||cheer?.282:.45))
      const angle=(k-2)*.25+(i===0?0:i===1?.85:1.25),v=(i===0?218:130)*impact
      return {x:v*sin(angle)*u,y:-v*cos(angle)*u+u*u*(i===0?160:67),r:angle*57.3+u*58,
        o:clamp(u*10)*clamp((1-u)*3)}
    })
  }
}
