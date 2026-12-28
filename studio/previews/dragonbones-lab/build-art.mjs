// Original Songkran blaster. Rebuild with Node and @napi-rs/canvas 1.2.1.
// Format: https://github.com/DragonBones/Tools/blob/master/doc/dragonbones_json_format_5.5.md
import { createCanvas, loadImage } from '@napi-rs/canvas'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const rad = degrees => degrees * Math.PI / 180
const round = x => Math.round(x * 10000) / 10000
const root = {name:'root', x:320, y:240}
const parts = []
const names = new Map()
function group(parent, label, x=0, y=0, angle=0, size=1, opacity=1) {
  const key = label.replaceAll(' ','_')
  const n = (names.get(key) || 0) + 1
  names.set(key,n)
  const name = n===1 ? key : key+'_'+n
  const part = {parent:parent || root, name, x, y, angle, size, opacity, commands:[], texture:name}
  parts.push(part)
  return part
}
function ink(p,command) {
  if (!p.local) p.commands.push(command)
  else p.parent.commands.push(ctx=>{
    ctx.save()
    ctx.translate(p.x,p.y)
    ctx.rotate(rad(p.angle))
    command(ctx)
    ctx.restore()
  })
}
const local = (parent,x,y,angle) => ({parent,x,y,angle,local:true})
const linear = (x1,y1,x2,y2,...stops) => ({args:[x1,y1,x2,y2],stops})
const radial = (x,y,r,...stops) => ({args:[x,y,0,x,y,r],stops})
function color(ctx,spec) {
  if (typeof spec==='string') return '#'+spec
  const {args,stops}=spec
  const paint=args.length===4?ctx.createLinearGradient(...args):ctx.createRadialGradient(...args)
  stops.forEach((hex,i)=>paint.addColorStop(i/(stops.length-1),'#'+hex))
  return paint
}
function paint(ctx,fill,line,width) {
  if (fill) {ctx.fillStyle=color(ctx,fill);ctx.fill()}
  if (line) {ctx.lineWidth=width;ctx.strokeStyle=color(ctx,line);ctx.stroke()}
}
function path(p,points,fill,line,width=1.5,closed=true) {
  ink(p,ctx=>{
    ctx.beginPath()
    ctx.moveTo(...points[0])
    for (const seg of points.slice(1)) {
      if(seg.length===6) ctx.bezierCurveTo(...seg)
      else ctx.lineTo(...seg)
    }
    if (closed) ctx.closePath()
    paint(ctx,fill,line,width)
  })
}
const stroke = (p,points,line,width) => path(p,points,null,line,width,false)
function primitive(p,x,y,w,h,r,fill,line,width) {
  ink(p,ctx=>{
    ctx.save()
    ctx.translate(x,y)
    ctx.beginPath()
    if(r===null) ctx.ellipse(0,0,w/2,h/2,0,0,Math.PI*2)
    else ctx.roundRect(-w/2,-h/2,w,h,r)
    paint(ctx,fill,line,width)
    ctx.restore()
  })
}
const rect = (p,x,y,w,h,r,fill,line,width=1.5) => primitive(p,x,y,w,h,r,fill,line,width)
const ellipse = (p,x,y,w,h,fill,line,width=1.5) => primitive(p,x,y,w,h,null,fill,line,width)

const amber = '82320c', indigo = '241354', snow = 'fffde7'
const gold = ['fff9ad','ffb723','fffed6','ffcb31','dc6710','993115','ffcf5c']
const blue = ['8affff','2eddff','009ef8','1850d2','1e1b82','536aff']
const pink = ['ffcaa1','ff627a','fa2356','dc0751','850d56','f83b85']
const jade = ['c4fff3','27ffce','00b9b7','0360a4','183684','21bcdb']
const purple = ['b08dff','753ae1','451e95','231453','6546c5']
const gloss = (palette,h) => linear(0,-h/2,0,h/2,...palette)
const gun = group(0,'Blaster',284,241,-17)

// Trigger and guard
const trigger = group(gun,'Trigger',-32,40)
path(trigger, [[-9,0],[5,0],[10,13,2,29,-14,32],[-9,22,-3,16,-9,0]],
  linear(-9,0,7,0,...pink),indigo,2)
const guardPart=group(gun,'Guard')
const guard = [[-82,69],[-26,78],[-3,81,11,71,14,38]]
stroke(guardPart,guard,indigo,17)
stroke(guardPart,guard,linear(0,45,0,83,...gold),12)
stroke(guardPart,[[-62,69],[-24,76],[-3,79,7,68,10,50]],snow,2)

// Offset handle with ribbed insert
const grip = group(gun,'Grip',-92,45,25)
rect(grip,0,54,77,135,18,gloss(gold,135),amber,2)
rect(grip,-1,48,68,132,20,linear(-34,0,34,0,...purple),indigo,2)
rect(grip,0,64,47,89,15,linear(-23,0,24,0,'311457','170f40','371979'),'d88dff',1.2)
for (let y=36; y<102; y+=14) {
  rect(grip,0,y,38,9,4,gloss(purple,9))
  rect(grip,-7,y-3,14,1.5,1,'e6b6ffbc')
}
rect(grip,0,113,83,24,9,gloss(gold,24),amber,2)
rect(grip,0,109,68,3,2,snow)
rect(grip,-29,64,3,60,2,'fdd6ff88')

// Reservoir, condenser and screw collar
const collar=group(gun,'Collar')
rect(collar,-88,-52,114,34,9,gloss(purple,34),indigo,3)
rect(collar,-72,-55,81,19,4,gloss(gold,19),amber)
const reservoir = group(gun,'Water tank',-87,-100)
rect(reservoir,0,0,214,85,42,gloss(gold,85),amber,2)
rect(reservoir,0,0,205,76,38,gloss(blue,76),indigo,2)
path(reservoir,[[-99,-3],[-78,-27,-44,5,-12,-8],[22,-23,51,4,97,-7],
  [105,8,93,34,66,34],[-64,34],[-88,34,-101,14,-99,-3]],
  linear(0,-15,0,36,'6fffff','0acdf9','176eda','33299f','54bfff'))
stroke(reservoir,[[-97,-6],[-69,-27,-47,6,-12,-8],[22,-23,51,4,97,-7]],'cfffff',2.5)
stroke(reservoir,[[-90,-16],[-77,-37,-53,-31,7,-31]],'d1ffff',5)
rect(reservoir,-25,-22,96,7,4,'ffffffb0')
rect(reservoir,44,-22,24,7,4,'ffffff96')
const bubbles = []
for (const [x,y,s] of [[-71,6,6],[-50,16,4],[1,8,8],[19,13,3],[63,4,5]]) {
  const b = group(reservoir,'Bubble',x,y)
  ellipse(b,0,0,s*2,s*2,radial(0,s*.45,s*1.5,'77ffffa8','4ad1ff20'),'cffcffcc',1)
  ellipse(b,-s*.27,-s*.41,s*.66,s*.4,'ffffff')
  bubbles.push({b,y})
}
const bands = group(reservoir,'Tank bands')
for (const x of [-42,40]) {
  rect(bands,x,0,17,90,6,gloss(gold,90),amber)
  rect(bands,x-2,-19,3,36,2,'fffce8d0')
}
rect(bands,-105,0,24,50,10,gloss(pink,50),indigo,1.5)
rect(bands,-98,0,10,62,4,gloss(gold,62),amber,1.5)
for (const y of [-13,-5,3,11]) rect(bands,-111,y,13,3,1.5,'ffdd9a90')

// Pump and nozzle
const pump = group(gun,'Pump',86,48)
rect(pump,1,-4,134,26,8,gloss(gold,26),amber,2)
rect(pump,1,10,111,33,10,gloss(jade,33),indigo,2)
for (let i=-36;i<=36;i+=18) rect(pump,i,11,10,33,5,gloss(blue,33),indigo,1)
for (const x of [-51,53]) rect(pump,x,9,12,41,5,gloss(gold,41),amber)
const barrel=group(gun,'Barrel')
rect(barrel,105,-3,136,64,21,gloss(jade,64),indigo,2)
rect(barrel,100,-16,70,7,4,'edffedd9')
const nozzle = group(gun,'Nozzle',157,-3)
rect(nozzle,-20,0,38,83,13,gloss(purple,83),indigo,2)
for (const x of [-33,-19,-5]) rect(nozzle,x,0,8,79,4,gloss(gold,79),amber)
rect(nozzle,10,0,43,69,9,gloss(pink,69),indigo,2)
rect(nozzle,10,-17,25,5,2,'fff3e4')
rect(nozzle,30,0,21,87,9,gloss(gold,87),amber,2)
ellipse(nozzle,39,0,23,84,gloss(gold,84),amber,1.5)
ellipse(nozzle,39,0,17,65,gloss(purple,65),indigo)
ellipse(nozzle,40,0,12,42,gloss(blue,42),'7dffff')
ellipse(nozzle,41,0,8,29,'130e4c')

// Ruby body
const shell = [[-143,-57],[18,-57],[63,-57,72,-41,108,-37],[115,-33,115,30,100,36],
  [60,46,27,54,-16,54],[-144,54],[-204,55,-202,-56,-143,-57]]
path(gun,shell,linear(0,-57,0,55,...gold),amber,2.5)
path(gun,[[-144,-50],[10,-50],[57,-50,77,-35,101,-30],[106,-26,108,25,92,30],
  [55,39,14,47,-25,47],[-143,47],[-191,46,-193,-50,-144,-50]],
  linear(0,-48,0,48,...pink),'ba1752',1.5)
stroke(gun,[[-166,-36],[-155,-47,-130,-44,-93,-44]],'fff2d4',4)
stroke(gun,[[-41,-44],[48,-46,67,-29,92,-27]],'fff2d4',3.5)
stroke(gun,[[-160,37],[-142,48,-93,42,-50,43]],'ffac83',2)
ellipse(gun,-165,-16,7,9,'fffde9cd')
for (let i=0;i<3;i++) {
  const g=local(gun,-148+10*i,-2,17)
  rect(g,0,0,6,38,3,gloss(purple,38),'f9a359',1.6)
}
path(gun,[[-40,-30],[31,-29,55,-22,91,-18],[91,-18,76,32,-36,34]],
  linear(0,-29,0,29,...gold),amber)
path(gun,[[-39,-23],[22,-22,49,-17,80,-14],[59,7,21,25,-34,26]],
  linear(0,-24,0,24,...blue),indigo)
stroke(gun,[[-6,9],[17,8,39,3,60,-8]],'3cfaff',3)
stroke(gun,[[-17,-16],[21,-15,35,-14,60,-10]],'fffcd5',3)
for (let i=0;i<3;i++) ellipse(gun,40+15*i,24-5*i,9,9,gloss(gold,9),amber,1)

// Plumeria badge
const badge = group(gun,'Plumeria',-69,-2)
ellipse(badge,0,0,121,121,gloss(gold,121),amber,2)
ellipse(badge,0,0,106,106,radial(-15,-16,74,'22fbd5','0387a4','281859'),amber,1.5)
ellipse(badge,0,0,96,96,null,'ffc230',2)
const flower = group(badge,'Petals')
for (let i=0;i<5;i++) {
  const petal = local(flower,0,0,i*72-13)
  path(petal,[[0,4],[-9,-5,-28,-29,-7,-42],[13,-53,27,-33,14,-19],[7,-12,1,-9,0,4]],
    linear(0,-42,0,1,'ffffff','ffffec','ffdf71','ff9518'),'a54d23',.85)
  path(petal,[[0,1],[-3,-20,24,-26,6,-41],[21,-37,20,-22,8,-14],[3,-10,2,-6,0,1]],
    linear(5,-41,2,-2,'fff6e8','ffc9aa','fff192'))
}
const jewel=group(badge,'Ruby')
ellipse(jewel,0,0,26,26,gloss(gold,26),amber,1)
ellipse(jewel,0,0,18,18,radial(-3,-3,13,'ffecee','ff3466','c10839','7f1337'),amber,.8)
ellipse(jewel,-3,-4,5,4,'ffffff')

// Water effects
const spring = group(nozzle,'Jet',41,0,0,1,0)
const water = linear(0,-26,0,21,'afffff','00d7ff','47f7ff','0495ef','144ecf')
path(spring,[[0,-4],[39,-13,53,-22,87,-19],[115,-16,109,-32,134,-29],
  [152,-26,133,-10,116,-7],[120,-3,169,-8,152,9],[145,17,118,6,103,9],
  [113,11,139,23,126,31],[112,40,113,20,81,16],[44,12,25,3,0,4]],
  water,'d3ffff',2)
path(spring,[[0,-1],[52,-13,84,-19,98,-13],[81,-11,60,-8,35,-2],
  [66,-4,108,-8,123,0],[82,-4,49,3,0,2]],'d5ffff')
stroke(spring,[[85,8],[101,11,112,14,120,25]],'70fcff',3)
stroke(spring,[[83,-15],[115,-13,120,-25,133,-26]],'fffefa',3)
const drops=[]
function droplet(parent,name,x,y,size,angle) {
  const d=group(parent,name,x,y,angle,size,0)
  d.texture='Drop'
  path(d,[[-14,0],[-6,-2,0,-9,6,-8],[17,-7,16,8,6,9],[0,9,-6,3,-14,0]],
    radial(3,-3,14,'adffff','12d3ff','087ae5','153ac4'),'acffff',1.3)
  ellipse(d,6,-3,7,3.3,'ffffff')
  stroke(d,[[3,6],[6,7,9,5,11,3]],'3deaff',1.2)
  return d
}
const drip= droplet(gun,'Drip',202,7,0.58,107)
for(const [i,[x,y,size]] of [
  [153,-46,.9],[128,-64,.46],[180,-17,.69],[157,40,.72],[119,54,.9],
  [174,23,.44],[89,-44,.6],[75,51,.49],[130,-41,.31],[140,77,.4]
].entries()){
  const d=droplet(0,'Splash '+i,0,0,size,0)
  drops.push({d,x,y,size})
}

function sparkle(parent,x,y,radius) {
  const r=24
  const s=group(parent,'Glint',x,y,0,1,0)
  s.texture='Glint'
  s.imageScale=radius/r
  ellipse(s,0,0,r*3,r*3,radial(0,0,r*1.5,'fffedcf2','ffcb4d70','ffc85d00'))
  path(s,[[0,-r],[r*.14,-r*.12],[r*.83,0],[r*.14,r*.12],[0,r],[-r*.14,r*.12],
    [-r*.83,0],[-r*.14,-r*.12]],'ffffef')
  return s
}
const stars = [[-136,-138,16],[-117,-38,15],[-23,36,14],[124,-33,12],[187,-42,18],
  [-58,115,10]].map(([x,y,r])=>sparkle(gun,x,y,r))
const flares = [[48,184,18],[133,73,15],[229,48,23],[349,119,17],[424,68,12],
  [540,239,22],[482,305,12],[357,346,24],[281,397,14],[111,375,20],[71,284,12]
].map(([x,y,r])=>sparkle(0,x,y,r))
const fountain=[]
for(let i=0;i<14;i++) {
  const theta=rad(i*360/14+7)
  const d=droplet(0,'Festival '+i,284,238,1,0)
  fountain.push({d,x:Math.cos(theta)*(i%2 ? 270 : 241),y:Math.sin(theta)*(i%2?197:214)})
}
const rays=group(0,'Sunburst',284,241,0,1,0)
for(let i=0;i<16;i++) {
  const ray=local(rays,0,0,i*22.5)
  path(ray,[[0,-23],[i%2 ? 36 : 15,-235],[-(i%2 ? 36 : 15),-235]],
    linear(0,-75,0,-235,'fff098b0','ffd35900'))
}
ellipse(rays,0,0,505,465,radial(0,0,232,'fff4a7ab','ffa02580','fff75e00'))
// Draw the rotating light behind the body.
parts.unshift(parts.pop())


// The body sits above the grip, collar and barrel. Slot order and bone hierarchy
// are independent, with each bone listed after its parent.
const order=parts.filter(p=>p!==gun)
order.splice(order.indexOf(nozzle)+1,0,gun)
const arm={
  name:'Silom',type:'Armature',frameRate:60,
  aabb:{x:-320,y:-240,width:640,height:480},
  defaultActions:[{gotoAndPlay:'Idle'}],
  bone:[{name:root.name}],slot:[],skin:[{name:'default',slot:[]}],animation:[]
}
const project={name:'Silom',version:'5.5',compatibleVersion:'5.5',frameRate:60,armature:[arm]}
for (const p of parts) {
  const dx=p.parent===root?320:0, dy=p.parent===root?240:0
  const transform={x:p.x-dx,y:p.y-dy,skX:p.angle,skY:p.angle,scX:p.size,scY:p.size}
  assert(arm.bone.some(b=>b.name===p.parent.name))
  arm.bone.push({name:p.name,parent:p.parent.name,transform})
}

// Translations and rotations are offsets from the rest pose, scales are ratios.
let clip
function timeline(name,duration,loop) {
  clip={name,duration,playTimes:loop?0:1,fadeInTime:0,bone:[],slot:[]}
  arm.animation.push(clip)
}
function keys(sources,values) {
  const last=clip.duration-1
  const frames=[...new Set([0,...sources.flatMap(s=>s.map(([f])=>Math.min(last,f)))])].sort((a,b)=>a-b)
  return frames.map((f,i)=>{
    const duration=(frames[i+1]??clip.duration)-f
    assert(duration>0 && Number.isInteger(duration))
    return {duration,tweenEasing:0,...values(f===last?clip.duration:f)}
  })
}
function track(p,{x,y,angle,sx,sy,alpha}) {
  const bone={name:p.name}
  if(x||y) bone.translateFrame=keys([x,y].filter(Boolean),t=>({
    x:x?round(sample(x,t)-p.x):0,y:y?round(sample(y,t)-p.y):0
  }))
  if(angle) bone.rotateFrame=keys([angle],t=>({rotate:round(sample(angle,t)-p.angle)}))
  if(sx||sy) bone.scaleFrame=keys([sx,sy].filter(Boolean),t=>({
    x:sx?round(sample(sx,t)/p.size):1,y:sy?round(sample(sy,t)/p.size):1
  }))
  if(Object.keys(bone).length>1) clip.bone.push(bone)
  if(alpha) clip.slot.push({name:p.name,colorFrame:keys([alpha],t=>({
    color:{aM:Math.round(100*sample(alpha,t))}
  }))})
}

// Animation tracks use 60 frames/second. Each clip fully resets transient effects.
const still = v => [[0,v]]
const scale = points => ({sx: points,sy: points})
const unchanged = {alpha:still(0)}
const shifted = (points,offset) => points.map(([t,v])=>[t+offset,v])
const shine = [[0,.02],[5,.43],[9,1],[13,.68],[24,.01]]
function flash(target,delay,maxScale) {
  const t=shifted(shine,delay)
  track(target,{alpha:shifted([[0,0],[7,1],[15,.84],[24,0]],delay),
    ...scale(t.map(([f,v])=>[f,v*maxScale])),angle:[[delay,-15],[delay+24,51]]})
}
function sample(points,frame) {
  if (frame<=points[0][0]) return points[0][1]
  for (let i=1;i<points.length;i++) {
    const [f0,v0]=points[i-1], [f1,v1]=points[i]
    if (frame<=f1) return v0+(v1-v0)*(frame-f0)/(f1-f0)
  }
  return points.at(-1)[1]
}
function animate(name,frames,pose) {
  const idle=name==='Idle', win=name==='Celebrate'
  timeline(name,frames,idle)
  track(gun,pose)
  const fire = win ? 17 : 7
  const at = points => shifted(points,fire)
  track(trigger,{angle:idle?still(0):at([[0,0],[5,23],[27,11],[37,0]])})
  track(pump,{x:idle?still(86):at([[-6,86],[1,59],[5,74],[13,90],[24,86]])})
  const nozzleX=idle?still(157):at([[0,157],[3,149],[8,160],[14,157]])
  track(nozzle,{x:nozzleX})
  track(flower,{angle:win?[[0,0],[14,-13],[32,110],[61,222],[85,293],[106,356],[120,360]]:still(0)})
  for (const [i,{b,y}] of bubbles.entries()) {
    const tide = Array.from({length:13},(_,j)=>[j*frames/12,y+Math.sin((j+i)*Math.PI/6)*(5+i)])
    track(b,{y:tide})
  }
  stars.forEach((s,i)=>flash(s, Math.round(i*(frames-24)/(stars.length-1)),win?1.3:1))
  track(drip,idle?{
    alpha:[[0,0],[32,0],[61,.9],[84,1],[97,0],[144,0]],
    y:[[0,7],[40,7],[78,15],[86,27],[99,67]],x:[[0,202],[78,202],[99,185]],
    ...scale([[0,.02],[37,.02],[60,.5],[78,.65],[96,.4]])
  }:unchanged)
  track(spring,idle?unchanged:{
    alpha:at([[0,0],[3,1],[22,1],[28,.81],[33,0]]),
    sx:at([[0,.01],[4,.38],[9,1.04],[13,.90],[18,1],[23,.85],[26,.55],[31,.04]]),
    sy:at([[0,.03],[8,.96],[12,.77],[18,1.06],[25,.64],[32,.03]])
  })
  drops.forEach(({d,x,y,size},i)=>{
    const start=fire+3+(i*7)%17
    const speed= Math.round(23+x/12)
    const keys = Array.from({length:9},(_,k)=>[start+Math.round(speed*k/8),k/8])
    // The stream follows the nozzle. Droplets move independently under gravity after launch.
    const a=rad(sample(pose.angle,start))
    const tip=sample(nozzleX,start)+41
    const px=sample(pose.x,start)+tip*Math.cos(a)+3*Math.sin(a)
    const py=sample(pose.y,start)+tip*Math.sin(a)-3*Math.cos(a)
    const dx=Math.min(630-px,x*Math.cos(a)-y*Math.sin(a))
    const dy=x*Math.sin(a)+y*Math.cos(a)
    track(d,idle?unchanged:{
      x:keys.map(([f,t])=>[f,px+dx*t]),
      y:keys.map(([f,t])=>[f,py+dy*t+109*t*(t-1)]),
      angle:keys.map(([f,t])=>[f,Math.atan2(dy+109*(2*t-1),dx)*180/Math.PI]),
      alpha:shifted([[0,0],[3,1],[speed-7,1],[speed,0]],start),
      ...scale(shifted([[0,.06],[9,size*.8],[speed-10,size],[speed,size*.32]],start))
    })
  })
  track(rays,win?{alpha:[[0,0],[12,.25],[21,.95],[56,.7],[90,.6],[111,0]],
    angle:[[0,-12],[111,42]],...scale([[0,.2],[28,.89],[44,.8],[80,1],[111,.9]])}:unchanged)
  flares.forEach((s,i)=>win?flash(s,15+(i*23)%79,1.22):track(s,unchanged))
  fountain.forEach(({d,x,y},i)=>{
    const start=17+i%4*8
    const keys = Array.from({length:9},(_,k)=>[start+k*7,k/8])
    track(d,win?{
      x:keys.map(([f,t])=>[f,284+x*(.31+.65*t)]),
      y:keys.map(([f,t])=>[f,238+y*(.31+.65*t)-180*t*(1-t)]),
      angle:keys.map(([f,t])=>[f,Math.atan2(.65*y+180*(2*t-1),x*.65)*180/Math.PI]),
      alpha:shifted([[0,0],[9,1],[43,1],[56,0]],start),
      ...scale(shifted([[0,.15],[14,.55],[36,i%2?.58:.9],[56,.25]],start))
    }:unchanged)
  })
}
animate('Idle',144,{
  x:still(284),
  y:[[0,241],[18,236],[36,234],[54,236],[72,241],[90,246],[108,248],[126,246],[144,241]],
  angle:[[0,-17],[18,-17.5],[36,-18],[54,-18.5],[72,-18],[90,-17.5],[108,-17],[126,-16.5],[144,-17]]
})
animate('Spray',72,{
  x:[[0,284],[6,289],[11,262],[17,267],[26,276],[36,272],[49,287],[62,282],[72,284]],
  y:[[0,241],[6,243],[11,247],[21,244],[38,246],[54,237],[72,241]],
  angle:[[0,-17],[6,-13],[11,-22],[19,-19],[29,-21],[42,-15],[57,-18],[72,-17]]
})
animate('Celebrate',120,{
  x:[[0,284],[14,286],[21,261],[35,268],[55,285],[72,287],[88,280],[106,285],[120,284]],
  y:[[0,241],[13,254],[22,231],[31,217],[39,220],[58,247],[67,251],[78,227],[87,223],[103,244],[120,241]],
  angle:[[0,-17],[13,-8],[22,-22],[34,-19],[47,-12],[62,-10],[79,-24],[94,-18],[105,-14],[120,-17]]
})

// Draw only the individual parts. All motion lives in the DragonBones armature.
const density=2, extent=1080, center=extent/2, gutter=2
const scratch=createCanvas(extent,extent)
const brush=scratch.getContext('2d')
const images = new Map()
for (const p of parts) {
  if (images.has(p.texture)) continue
  brush.clearRect(0,0,extent,extent)
  brush.save()
  brush.translate(center,center)
  // A soft backlight can use one sample per design pixel instead of two.
  const rasterScale=p===rays?1:density
  brush.scale(rasterScale,rasterScale)
  brush.lineJoin='round'
  brush.lineCap='round'
  for(const draw of p.commands) draw(brush)
  brush.restore()
  const {data}=brush.getImageData(0,0,extent,extent)
  let x0=extent,y0=extent,x1=0,y1=0
  for(let i=3;i<data.length;i+=4) {
    if(!data[i]) continue
    const x=(i>>2)%extent, y=Math.floor(i/(extent*4))
    x0=Math.min(x,x0);x1=Math.max(x,x1)
    y0=Math.min(y,y0);y1=Math.max(y,y1)
  }
  assert(x1>x0 && y1>y0 && x0>1 && y0>1 && x1<extent-2 && y1<extent-2,p.name)
  const width=x1-x0+5,height=y1-y0+5
  const pixels=brush.getImageData(x0-2,y0-2,width,height)
  images.set(p.texture,{name:p.texture,pixels,width,height,rasterScale,
    offsetX:x0-2+width/2-center,offsetY:y0-2+height/2-center})
}

// Keep transparent borders and gutters between sprites for bilinear sampling.
const width=1024
const sorted=[...images.values()].sort((a,b)=>b.height-a.height)
const rows=[]
let totalHeight=0
for (const item of sorted) {
  let row=rows.find(r=>r.end+item.width+gutter<=width)
  if(!row) {
    row={end:gutter,y:totalHeight+gutter}
    rows.push(row)
    totalHeight+=item.height+gutter*2
  }
  item.x=row.end
  item.y=row.y
  row.end+=item.width+gutter
  assert(row.end<=width)
}
const height=Math.ceil(totalHeight/4)*4
assert(height<=2048)
const sheet=createCanvas(width,height)
const ctx=sheet.getContext('2d')
const atlas={name:'Silom',imagePath:'silom_tex.webp',width,height,SubTexture:[]}
for (const {name,pixels,x,y,width,height} of sorted) {
  ctx.putImageData(pixels,x,y)
  atlas.SubTexture.push({name,x,y,width,height})
}
for (const p of order) {
  const {offsetX,offsetY,rasterScale}=images.get(p.texture)
  const sc=(p.imageScale || 1)/rasterScale
  const transform={x:offsetX*sc,y:offsetY*sc,scX:sc,scY:sc}
  const display={name:p.texture,path:p.texture,type:'image',pivot:{x:.5,y:.5},transform}
  arm.skin[0].slot.push({name:p.name,display:[display]})
  arm.slot.push({name:p.name,parent:p.name,displayIndex:0,color:{aM:Math.round(p.opacity*100)}})
}
for (const a of arm.animation) {
  for (const t of [...a.bone,...a.slot]) {
    assert(parts.some(p=>p.name===t.name))
    for (const list of Object.values(t).filter(Array.isArray)) {
      assert.equal(list.reduce((n,k)=>n+k.duration,0),a.duration)
    }
  }
}
const webp=sheet.toBuffer('image/webp',100)
assert(webp.includes(Buffer.from('VP8L')),'Lossless WebP required')
const decoded=await loadImage(webp)
assert.equal(decoded.width,width)
assert.equal(decoded.height,height)
const write=(file,data)=>writeFileSync(new URL(file,import.meta.url),data)
write('silom_tex.webp',webp)
write('silom_tex.json',JSON.stringify(atlas))
write('silom_ske.json',JSON.stringify(project))
console.log('Silom:',arm.bone.length,'bones,',arm.slot.length,'slots,',images.size,'sprites,',
  width+'x'+height,webp.length,'bytes VP8L')

