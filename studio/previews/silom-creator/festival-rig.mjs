// Build the one-shot Festival DragonBones armature from the game's local art.
// Run node artwork.mjs first. Atlas is sampled only at build time.
import {createRequire} from 'node:module'
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const res=fileURLToPath(new URL('./assets/resources/',import.meta.url))
const dst=join(res,'festival')
mkdirSync(dst,{recursive:true})

const regions=[
  ['splash',4,4,930,496],
  ['coin',4,508,112,112],['star',124,508,124,124],
  ['bubble',256,508,140,140],['flower',404,508,204,186],
  ['glow',616,508,144,144],['ring',768,508,170,170]
]
const atlas={name:'Festival',imagePath:'festival_tex.webp',width:944,height:700,
  SubTexture:regions.map(([name,x,y,width,height])=>({name,x,y,width,height}))}
const browser=await chromium.launch({channel:process.env.SILOM_BROWSER||'chrome',headless:true})
let sheet
try {
  const page=await browser.newPage()
  const encoded=await page.evaluate(async data=>{
    const c=document.createElement('canvas')
    c.width=data.width;c.height=data.height
    const pen=c.getContext('2d')
    pen.imageSmoothingQuality='high'
    for(const {name,x,y,width,height,url} of data.SubTexture){
      const image=new Image()
      image.src=url
      await image.decode()
      pen.drawImage(image,x,y,width,height)
      if(name==='splash'){
        // A crest on the button needs to feather away into the button,
        // whereas the full-screen art extends to the edge of the game.
        pen.save()
        pen.globalCompositeOperation='destination-in'
        const vert=pen.createLinearGradient(0,y,0,y+height)
        vert.addColorStop(0,'white')
        vert.addColorStop(.57,'white')
        vert.addColorStop(1,'#ffffff00')
        pen.fillStyle=vert
        pen.fillRect(x,y,width,height)
        const hor=pen.createLinearGradient(x,0,x+width,0)
        for(const [t,c] of [[0,'#ffffff00'],[.07,'white'],[.93,'white'],[1,'#ffffff00']])hor.addColorStop(t,c)
        pen.fillStyle=hor
        pen.fillRect(x,y,width,height)
        pen.restore()
      }
    }
    return c.toDataURL('image/webp',1)
  },{...atlas,SubTexture:atlas.SubTexture.map(t=>({...t,
    url:'data:image/webp;base64,'+readFileSync(join(res,'art',t.name+'.webp')).toString('base64')
  }))})
  sheet=Buffer.from(encoded.split(',')[1],'base64')
}finally{await browser.close()}

const skin={name:'default',slot:[]}
const rig={name:'Festival',type:'Armature',frameRate:60,
  aabb:{x:-375,y:-667,width:750,height:1334},
  bone:[{name:'root'}],slot:[],skin:[skin],animation:[]}
const skeleton={name:'Festival',frameRate:60,version:'5.5',compatibleVersion:'5.5',armature:[rig]}
const PI=Math.PI, sin=Math.sin, cos=Math.cos
const unit=n=>Math.min(1,Math.max(0,n))
const trim=n=>Math.round(n*10000)/10000
const ease=t=>1-(1-t)**3
const pulse=t=>sin(PI*t)**.63
const layout={glow:1,ring:1,splash:1,bubble:14,flower:6,coin:20,star:12}
const pieces=[]
for(const [kind,num] of Object.entries(layout)){
  const region=atlas.SubTexture.find(t=>t.name===kind)
  for(let i=0;i<num;i++){
    const name=kind+i
    pieces.push({name,kind,i,unit:region.width})
    rig.bone.push({name,parent:'root'})
    rig.slot.push({name,parent:name,displayIndex:0,color:{aM:0}})
    skin.slot.push({name,display:[{name:kind,path:kind,type:'image',pivot:{x:.5,y:.5}}]})
  }
}
// Every delayed particle gets a zero scale & alpha rest key at both ends.
// Distances and widths are measured in 750 x 1334 scene coordinates.
function clip(name,duration,paths){
  const seq={name,duration,playTimes:1,fadeInTime:0,bone:[],slot:[]}
  rig.animation.push(seq)
  for(const part of pieces){
    const {kind,i,unit:size}=part
    const recipe=paths[kind]?.(i)
    const [start=0,stop=duration-1,path]=recipe||[]
    const end=Math.min(duration-1,stop)
    const keys=new Set([0,duration-1])
    if(path){
      assert(start<end)
      for(let f=start;f<end;f+=kind==='coin'?2:3)keys.add(f)
      keys.add(end)
    }
    const frames=[...keys].sort((a,b)=>a-b)
    const track={name:part.name,translateFrame:[],scaleFrame:[],rotateFrame:[]}
    const colorFrame=[]
    for(let n=0;n<frames.length;n++){
      const f=frames[n]
      const t=unit((f-start)/(end-start))
      const [x,y,width,angle=0,alpha=1,ratio=1]=path?path(t):[0,0,0]
      const active=!!path&&t>0&&t<1
      const k={duration:(frames[n+1]??duration)-f,tweenEasing:0}
      const scale=active?width/size:0
      assert([x,y,scale,angle,alpha,ratio].every(Number.isFinite))
      track.translateFrame.push({...k,x:trim(x),y:trim(y)})
      track.scaleFrame.push({...k,x:trim(scale*ratio),y:trim(scale)})
      track.rotateFrame.push({...k,rotate:trim(angle)})
      colorFrame.push({...k,color:{aM:active?Math.round(unit(alpha)*100):0}})
    }
    seq.bone.push(track)
    seq.slot.push({name:part.name,colorFrame})
  }
}
const edge=i=>i%2?1:-1
const flash=(size,span)=>()=>[0,span,t=>[0,0,size*(.14+.86*ease(t)),0,.84*(1-t)**2]]
const ripple=(size,span)=>()=>[0,span,t=>[0,0,size*(.11+.89*ease(t)),0,.9*(1-t)]]
const glints=(count,radius,duration)=>i=>i<count&&[i%3*2,duration-i%2*4,t=>{
  const theta=2*PI*i/count-.33+.29*t
  const r=radius*(.09+.91*ease(t))
  return [r*cos(theta),r*sin(theta),radius*(.34+.09*(i%3))*pulse(t),110*t+30*i,pulse(t)]
}]
clip('Bloom',42,{
  glow:flash(148,23),ring:ripple(156,28),star:glints(6,67,38),
  coin:i=>i<3&&[i*2,41,t=>[(i-1)*57*ease(t),-4*t*(1-t)*(i===1?65:38)+18*t*t,
    32*pulse(t),edge(i)*58*t,1,.2+.8*Math.abs(cos(t*PI*1.8))]]
})
clip('Launch',39,{
  glow:flash(207,22),ring:ripple(250,34),star:glints(9,112,37),
  splash:()=>[0,27,t=>[0,44-50*ease(t),226*pulse(t),0,.86*(1-t)]],
  bubble:i=>i<9&&[2*(i%4),38,t=>[(i-4)*27*ease(t),10-(55+59*sin(PI*i/8))*4*t*(1-t)+15*t,
    (16+i%4*5)*pulse(t),edge(i)*43*t,1]]
})
// Ballistic arcs climb from opposite corners and curve back down outside the
// central title. Six top drops peel outward to leave faces unobstructed.
clip('Shower',96,{
  coin:i=>{
    const s=edge(i),j=i>>1,delay=(j*13+7*(i%2))%31
    return [delay,Math.min(95,delay+63+(i%4)*5),t=>{
      const x=j<3?s*(25+88*j+236*ease(t)):s*(350-(43+26*(j%4))*sin(t*PI))
      const y=j<3?-636+1240*t*t:556-(625+105*((3*j+i)%7))*4*t*(1-t)+133*t*t
      return [x,y,(46+9*(i%5))*pulse(t),s*(i*13+184*t),unit((1-t)*7),.16+.84*Math.abs(cos(PI*(2.3*t+.23*j)))]
    }]
  },
  flower:i=>[6+i*4,95,t=>[edge(i)*(281+59*sin(1.5*PI*t+2*i)),-589+1170*t+(i%3)*99,
    (52+i%3*17)*pulse(t),edge(i)*(17+212*t),.93,1-.34*sin(t*PI)**2]],
  star:i=>[4+5*i,34+5*i,t=>[edge(i)*(219+31*(i%5)),415-(i%6)*156-119*t,75*pulse(t),80*t,pulse(t)]]
})
clip('Wave',72,{
  splash:()=>[0,63,t=>[0,863-558*ease(t)-53*sin(PI*t),782+50*sin(PI*t),0,unit(6*t)*unit(4-4*t)]],
  bubble:i=>[i%5*4,58+i%7*2,t=>{
    const s=edge(i),phi=t*PI*.5
    return [s*((266+16*(i%5))*cos(phi)+35*sin(i+5*t)),523-(781+43*(i%6))*sin(phi),
      (34+18*(i%4))*pulse(t),s*71*t,pulse(t)]
  }],
  star:i=>[11+2*i,63+i%4*2,t=>[edge(i)*(318-120*t*t),471-(596+42*(i%5))*ease(t),
    (48+8*(i%3))*pulse(t),100*t,pulse(t)]]
})

function write(name,value){
  writeFileSync(join(dst,name),Buffer.isBuffer(value)?value:JSON.stringify(value))
}
write('festival_ske.json',skeleton)
write('festival_tex.json',atlas)
write('festival_tex.webp',sheet)
// Derive fixed project-local UUIDs so repeated builds preserve references.
for(const ext of ['_ske.json','_tex.json','_tex.webp']){
  const file='festival'+ext
  const template=readFileSync(join(res,'cast','mali'+ext+'.meta'),'utf8')
  const hex=createHash('sha256').update('silom/'+file).digest('hex').slice(0,32)
  const uuid=[hex.slice(0,8),hex.slice(8,12),'4'+hex.slice(13,16),'a'+hex.slice(17,20),hex.slice(20)].join('-')
  const meta=template.replaceAll(JSON.parse(template).uuid,uuid).replaceAll('mali_tex','festival_tex')
  writeFileSync(join(dst,file+'.meta'),meta)
}
console.log('Festival',rig.bone.length,'bones',rig.animation.map(a=>a.name+' '+a.duration+'f'),sheet.length,'atlas bytes')
