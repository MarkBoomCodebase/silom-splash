// Layered cast. Coordinates are pixels of the aligned 1024 x 1536 paintings in
// layers/. The first cast, cut from heroes.png, stays in classic/ for reference.
import {createCanvas,loadImage,Path2D} from '../../dragonbones-lab/node_modules/@napi-rs/canvas/index.js'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {animate,applySprings} from './motion.mjs'
const here=n=>fileURLToPath(new URL(n,import.meta.url))
const source=process.argv.includes('--motion-source')
const only=process.argv.find(a=>['mali','chang','ton'].includes(a)) // rebuild one character
const W=1024,H=1536,S=.64
const dot=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`
const EARL='M396 592L412 604L424 612L446 625L450 690H360V612Z',EARR='M632 532L646 532L690 560V630H606L612 598L622 566Z'
const ALL='M0 0H1024V1536H0Z'
// name, parent, pivot x/y, layer, include masks, options
const cast={
 Mali:{centre:[520,640],parts:[
  ['Hips','Root',600,1500],
  ['Torso','Hips',610,1130],
  ['Neck','Torso',545,690],
  ['Head','Neck',545,650],
  ['HairA','Head',430,430,'hair',['M0 0H1024V960H0Z']],
  ['HairB','HairA',330,790,'hair',['M0 640H620V1110H0Z'],{under:1,slack:26,flex:[[430,430],[215,1000],190,300]}],
  ['HairC','HairB',215,1000,'hair',['M0 880H520V1300H0Z'],{under:1,slack:26,flex:[[330,790],[190,1150],150,260]}],
  ['Sash','Hips',345,1190,'bare',['M0 1080H290L372 1140L352 1262L300 1330V1536H0Z']],
  ['Blouse','Torso',610,1130,'bare',['M0 0H1024V1100H0Z']],
  ['Skirt','Hips',600,1130,'bare',['M455 1000L520 1030L640 1040L665 1015L700 1015L730 1040L800 1030V1536H318L318 1240L345 1180L345 1120Z']],
  ['UpperL','Torso',412,800,'armL',['M300 600H520V980L372 1090L250 1010V850Z',dot(352,1000,52)]],
  ['ForeL','UpperL',352,1000,'armL',['M150 880L300 835L392 900L400 1090H120Z',dot(352,1000,52)],{slack:20,upper:46,core:44,flex:[[412,800],[215,935],100,105],under:1}],
  ['HandL','ForeL',212,912,'armL',['M0 540H300V880L262 930L160 985L0 960Z'],{slack:9,flex:[[236,985],[192,840],46,85],under:1}],
  ['SleeveL','Torso',420,760,'bare',['M326 868Q345 846 372 850Q440 862 474 905L484 934L520 900L520 700L400 660L300 760Z']],
  ['Garland','Torso',560,690,'garland',[ALL]],
  ['Face','Head',545,650,'head',[ALL],{minus:[EARL,EARR],fade:[660,695]}],
  ['Lids','Head',500,490,'blink',['M385 478Q430 440 488 478Q505 545 440 556Q384 562 372 520Z','M528 470Q560 405 618 428Q632 470 610 508Q560 530 528 505Z'],{feather:7}],
  ['GoldL','Head',402,602,'head',[EARL]],
  ['GoldR','Head',636,540,'head',[EARR]],
  ['UpperR','Torso',705,690,'armR',['M600 600L735 520L850 640L720 820H600Z',dot(790,575,56)]],
  ['ForeR','UpperR',790,575,'armR',['M735 520L790 300L960 310V470L850 640Z',dot(790,575,56)],{flex:[[705,690],[872,345],110,130],under:1}],
  ['HandR','ForeR',872,332,'armR',['M740 100H1024V352L930 385L815 370Z'],{slack:9,flex:[[862,400],[884,262],46,80],under:1}],
  ['SleeveR','Torso',700,700,'bare',['M736 580Q746 640 776 684Q792 706 812 714L770 800L560 780L560 640L700 580Z']],
 ]},
 Chang:{centre:[512,650],parts:[
  ['Hips','Root',540,1500],
  ['Torso','Hips',540,1230],
  ['Neck','Torso',560,770],
  ['Head','Neck',560,700],
  ['EarL','Head',330,600,'earL',[ALL]],
  ['EarR','Head',690,560,'earR',[ALL]],
  ['Sash','Torso',748,1255,'bare',['M728 1205L900 1200L1024 1240V1390H935L890 1325L850 1355L800 1345L742 1290Z']],
  ['Shirt','Torso',540,1230,'bare',[ALL],{minus:['M765 1220L900 1200L1024 1240V1390H935L890 1325L850 1355L800 1345Z']}],
  ['ArmL','Torso',330,865,'armL',[ALL],{minus:['M0 640H110V900H0Z']}],
  ['HandL','ArmL',146,828,'armL',['M0 640H150L185 765L128 900L0 900Z'],{slack:9,flex:[[230,836],[70,820],40,78],under:1}],
  ['ArmR','Torso',660,835,'armR',[ALL],{minus:['M905 560H1024V780H905Z']}],
  ['HandR','ArmR',872,708,'armR',['M848 560H1024V780L890 775L812 690Z'],{slack:9,flex:[[800,742],[940,676],40,78],under:1}],
  ['SleeveL','Torso',340,870,'bare',['M213 776Q262 815 268 890Q268 970 222 1014L300 1030L440 1000L460 800L340 740Z']],
  ['SleeveR','Torso',760,840,'bare',['M803 720Q792 775 812 840Q832 905 864 927L850 950L700 980L560 930L560 700Z']],
  ['Garland','Torso',560,740,'garland',[ALL]],
  ['Face','Head',560,700,'head',[ALL]],
  ['Lids','Head',500,500,'blink',['M330 490Q400 445 470 490Q496 545 474 572Q410 590 350 572Q318 540 330 490Z','M590 440Q640 415 676 445Q690 500 660 528Q620 545 598 510Z'],{feather:7}],
  ['TrunkA','Head',585,560,'trunk',['M480 380H690V700H440V420Z',dot(690,605,62)],{shift:[45,0]}],
  ['TrunkB','TrunkA',690,605,'trunk',['M690 440H900V690H690Z',dot(690,605,62)],{flex:[[585,560],[788,440],120,130],shift:[45,0],under:1}],
  ['TrunkC','TrunkB',788,440,'trunk',['M690 200H900V440H700Z',dot(788,440,42)],{flex:[[690,605],[812,290],100,100],shift:[45,0],under:1}],
  ['Spout','TrunkC',812,290],
 ]},
 Ton:{centre:[512,640],parts:[
  ['Hips','Root',560,1500],
  ['Torso','Hips',560,1230],
  ['Neck','Torso',560,740],
  ['Head','Neck',575,690],
  ['Shirt','Torso',560,1230,'bare',[ALL]],
  ['UpperR','Torso',735,840,'armR',['M840 700L600 700V960H1000L985 860Z',dot(905,762,80)]],
  ['ForeR','UpperR',905,762,'armR',['M820 480H1024V860H985L835 700Z',dot(905,762,80)],{flex:[[735,840],[905,560],170,190],under:1}],
  ['HandR','ForeR',905,540,'armR',['M780 360H1024V560L940 580L850 580L780 540Z'],{slack:9,flex:[[915,620],[895,470],46,110],under:1}],
  ['SleeveR','Torso',790,820,'bare',['M828 690Q812 740 826 810Q845 890 895 942L880 975L720 970L620 860L680 700Z']],
  ['Garland','Torso',565,720,'garland',[ALL]],
  ['Face','Head',575,690,'head',[ALL],{fade:[730,790]}],
  ['Lids','Head',560,490,'blink',['M395 480Q450 440 520 480Q530 545 460 552Q400 550 395 480Z','M575 455Q640 425 690 465Q700 520 640 530Q580 530 575 455Z'],{feather:9}],
  ['UpperL','Torso',250,770,'armL',['M90 520H400V900H30V690Z',dot(118,742,78)]],
  ['ForeL','UpperL',118,742,'armL',['M0 60H560V520L240 690L70 880H0Z',dot(118,742,78)],{slack:24,upper:52,core:92,flex:[[250,770],[190,560],160,170],under:1}],
  ['SleeveL','Torso',300,760,'bare',['M203 640Q232 690 226 760Q216 850 165 880L128 902L250 940L440 860L400 640L230 610Z']],
  ['Stream','ForeL',462,190],
 ]}
}
const layers={}
async function layer(n,who){
 const key=n+'-'+who
 if(!layers[key]){
  const f=here('./layers/'+key+'.webp')
  if(!existsSync(f))throw Error('Missing layer '+f)
  layers[key]=await loadImage(f)
 }
 return layers[key]
}
const springs=source||!existsSync(here('./springs.json'))?null:JSON.parse(readFileSync(here('./springs.json'),'utf8'))
const out=new URL('../../silom-creator/assets/resources/cast/',import.meta.url)
const write=(n,b)=>{for(const dir of [new URL('./',import.meta.url),out])writeFileSync(new URL(n,dir),b)}
const DENSITY=.75 // texture pixels per painted pixel; the largest award actor stays sharp
// A bend is shared by seven thin slices, so skin curves instead of breaking.
const BEND=7
// Distance along a limb's centre line, and away from its upper half, per pixel.
const measured=new Map()
function measure(line,w,h,end=1){
 if(measured.has(line))return measured.get(line)
 const along=new Float32Array(w*h),off=new Float32Array(w*h)
 for(let k=0;k<along.length;k++){
  const X=k%w-60,Y=(k/w|0)-40;let best=1e9,near=1e9,s=0
  for(let i=1;i<line.length;i++){
   const [ax,ay]=line[i-1].q,[bx,by]=line[i].q,dx=bx-ax,dy=by-ay
   const t=Math.max(0,Math.min(1,((X-ax)*dx+(Y-ay)*dy)/(dx*dx+dy*dy))),q=(X-ax-t*dx)**2+(Y-ay-t*dy)**2
   if(q<best){best=q;s=line[i-1].s+t*(line[i].s-line[i-1].s)}
   if(i<=end&&q<near)near=q
  }
  along[k]=s;off[k]=Math.sqrt(near)
 }
 measured.set(line,[along,off]);return [along,off]
}
function bends(parts){
 const list=[]
 for(const part of parts){
  const [n,p,x,y,l,masks,o={}]=part
  if(!o.flex){list.push(part);continue}
  const [from,to,span,radius]=o.flex,unit=(a,b)=>{const d=[b[0]-a[0],b[1]-a[1]],k=Math.hypot(...d);return [d[0]/k,d[1]/k]}
  const e=[x,y],u=unit(from,e),v=unit(e,to),a=[x-u[0]*span/2,y-u[1]*span/2],b=[x+v[0]*span/2,y+v[1]*span/2]
  const point=t=>[0,1].map(i=>(1-t)**2*a[i]+2*t*(1-t)*e[i]+t*t*b[i])
  // Pixels belong to the nearest point of the limb's centre line. The inside
  // of a folded elbow therefore divides at the crease, whatever its angle.
  const line=[],push=q=>line.push({q,s:line.length?line.at(-1).s+Math.hypot(q[0]-line.at(-1).q[0],q[1]-line.at(-1).q[1]):0})
  for(let i=8;i>0;i--)push([a[0]-u[0]*i*60,a[1]-u[1]*i*60])
  const first=line.length;for(let i=0;i<=18;i++)push(point(i/18))
  const last=line.length-1;for(let i=1;i<=8;i++)push([b[0]+v[0]*i*60,b[1]+v[1]*i*60])
  const s0=line[first].s,s1=line[last].s,slack=o.slack??15,cut=(from,to)=>({line,end:first,from:from-slack,to:to+slack}),step=t=>s0+(s1-s0)*t
  const upper=list.find(q=>q[0]===p);upper[6]={...upper[6],planes:[...(upper[6]?.planes||[]),{...cut(-1e4,s0),to:s0+(o.upper??slack),core:{half:o.core||0}}]}
  let parent=p
  for(let i=1;i<BEND;i++){
   const [px,py]=point((i-1)/(BEND-1))
   list.push([n+i,parent,px,py,l,[dot(x,y,radius)],{shift:o.shift,under:1,planes:[cut(step((i-1)/(BEND-1)),step(i/(BEND-1)))]}]);parent=n+i
  }
  list.push([n,parent,...b,l,masks,{...o,planes:[cut(s1,1e4)]}])
 }
 return list
}
for(const [name,{centre,parts:source_}] of Object.entries(cast)){
 if(only&&name.toLowerCase()!==only)continue
 const parts=bends(source_)
 const who=name.toLowerCase(),pivots={Root:centre},images=[]
 const arm={name,type:'Armature',frameRate:60,aabb:{x:-320,y:-400,width:640,height:800},defaultActions:[{gotoAndPlay:'Idle'}],
  bone:[{name:'Root',transform:{scX:S,scY:S}}],slot:[],skin:[{name:'default',slot:[]}],animation:[]}
 for(const [n,p,x,y,l,masks,o={}] of parts){
  pivots[n]=[x,y]
  arm.bone.push({name:n,parent:p,transform:{x:x-pivots[p][0],y:y-pivots[p][1]}})
  if(!l)continue
  const im=await layer(l,who)
  const [sx,sy]=o.shift||[0,0]
  const c=createCanvas(W+120,H+80),b=c.getContext('2d')
  b.translate(60,40)
  const m=createCanvas(W+120,H+80),q=m.getContext('2d');q.translate(60,40)
  q.fillStyle='#fff'
  if(o.feather)q.filter=`blur(${o.feather}px)`
  for(const d of masks)q.fill(new Path2D(d))
  q.filter='none'
  if(o.minus){q.globalCompositeOperation='destination-out';for(const d of o.minus)q.fill(new Path2D(d))}
  if(o.fade){
   q.globalCompositeOperation='destination-out'
   const g=q.createLinearGradient(0,o.fade[0],0,o.fade[1]);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000')
   q.fillStyle=g;q.fillRect(-60,o.fade[0],W+120,H)
  }
  b.drawImage(im,sx,sy);b.globalCompositeOperation='destination-in';b.setTransform(1,0,0,1,0,0);b.drawImage(m,0,0)
  const d=b.getImageData(0,0,c.width,c.height).data
  if(o.planes){
   const px=b.getImageData(0,0,c.width,c.height)
   for(const {line,end,from,to,core} of o.planes){
    const [along,off]=measure(line,c.width,c.height,end)
    for(let k=0;k<along.length;k++)if(d[k*4+3]){
     const s=along[k],inside=core?Math.max(0,Math.min(1,core.half-off[k]+.5)):0
     d[k*4+3]=px.data[k*4+3]=Math.round(d[k*4+3]*Math.max(inside,Math.min(1,s-from+.5,to-s+.5)))
    }
   }
   b.putImageData(px,0,0)
  }
  if(o.planes){ // a joint piece is one island; drop stray slivers
   const w=c.width,mark=new Int32Array(w*c.height),size=[0];let id=0
   for(let k=0;k<mark.length;k++){if(mark[k]||d[k*4+3]<=20)continue
    const stack=[k];mark[k]=++id;size[id]=0
    while(stack.length){const q=stack.pop();size[id]++;for(const e of [q-1,q+1,q-w,q+w])if(e>=0&&e<mark.length&&!mark[e]&&d[e*4+3]>20){mark[e]=id;stack.push(e)}}}
   const best=size.indexOf(Math.max(...size)),keep=n==='HairA'||n==='HairB'||n==='HairC'?1:0
   {const px=b.getImageData(0,0,w,c.height);for(let k=0;k<mark.length;k++)if(keep?size[mark[k]]<900:mark[k]!==best){px.data[k*4+3]=0;d[k*4+3]=0}b.putImageData(px,0,0)}
  }
  let L=1e4,T=1e4,R=0,B=0
  for(let k=3;k<d.length;k+=4)if(d[k]>4){const u=(k>>2)%c.width,v=(k>>2)/c.width|0;if(u<L)L=u;if(u>R)R=u;if(v<T)T=v;if(v>B)B=v}
  if(R<=L)throw Error(name+' '+n+' empty')
  L=Math.max(0,L-2);T=Math.max(0,T-2);const w=R-L+3,h=B-T+3
  const small=createCanvas(Math.ceil(w*DENSITY),Math.ceil(h*DENSITY)),z=small.getContext('2d')
  z.imageSmoothingQuality='high';z.drawImage(c,L,T,w,h,0,0,w*DENSITY,h*DENSITY)
  images.push({name:n,w:small.width,h:small.height,full:[w,h],pixels:z.getImageData(0,0,small.width,small.height)})
  const slot={name:n,parent:n,displayIndex:0}
  if(n==='Lids')slot.color={aM:0}
  const at=o.under?arm.slot.findIndex(s=>s.name===p):-1
  at<0?arm.slot.push(slot):arm.slot.splice(at,0,slot)
  arm.skin[0].slot.push({name:n,display:[{name:n,path:n,type:'image',pivot:{x:.5,y:.5},transform:{x:L-60+w/2-x,y:T-40+h/2-y,scX:1/DENSITY,scY:1/DENSITY}}]})
 }
 animate(name,arm)
 if(source){process.stdout.write(JSON.stringify({arm,regions:images.map(i=>({name:i.name,width:i.full[0],height:i.full[1]}))})+'\n');continue}
 if(springs)applySprings(arm,springs)
 // Shelf pack.
 const width=1536,rows=[];let height=0
 for(const im of images.sort((a,b)=>b.h-a.h)){
  let row=rows.find(r=>r.end+im.w+8<=width&&r.h>=im.h)
  if(!row){row={y:height,end:0,h:im.h+8};rows.push(row);height+=im.h+8}
  im.x=row.end+4;im.y=row.y+4;row.end+=im.w+8
 }
 height=Math.ceil(height/4)*4
 if(height>2048)throw Error(name+' atlas is too tall: '+height)
 const page=createCanvas(width,height),c=page.getContext('2d')
 const atlas={name,imagePath:who+'_tex.webp',width,height,SubTexture:images.map(({name,w,h,x,y})=>({name,width:w,height:h,x,y}))}
 for(const im of images)c.putImageData(im.pixels,im.x,im.y)
 write(`${who}_tex.webp`,page.toBuffer('image/webp',94))
 write(`${who}_tex.json`,JSON.stringify(atlas))
 write(`${who}_ske.json`,JSON.stringify({name,version:'5.5',compatibleVersion:'5.5',frameRate:60,armature:[arm]}))
 console.log(name,arm.bone.length,'bones',arm.slot.length,'slots',width+'x'+height,arm.slot.map(s=>s.name).join(' '))
}
