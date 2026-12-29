// Cut-out sprite rig compiler. The original transparent painting stays intact.
// All attachment masks and joint locations use the sheet's native pixel grid.
import {createCanvas, loadImage, Path2D} from '../../dragonbones-lab/node_modules/@napi-rs/canvas/index.js'
import {fileURLToPath} from 'node:url'
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {characters} from './parts.mjs'
import {animate,applySprings} from './motion.mjs'
// The authoring command asks for the original, unbaked clips, even if there
// is an older bake on disk. Normal builds never launch or require Python.
const source=process.argv.includes('--motion-source')
const springs=source?null:JSON.parse(readFileSync(new URL('./springs.json',import.meta.url),'utf8'))
const sheet=await loadImage(fileURLToPath(new URL('../heroes.png',import.meta.url)))
const out=new URL('../../silom-creator/assets/resources/cast/',import.meta.url)
mkdirSync(out,{recursive:true})
const density=.8, pad=4
const write=(n,b)=>{for(const dir of [new URL('./',import.meta.url),out])writeFileSync(new URL(n,dir),b)}
for(const [i,name] of ['Mali','Chang','Ton'].entries()){
 const origin=[318,990,1644][i]
 const blank=createCanvas(850,1024), b=blank.getContext('2d')
 const bones=new Map([['Root',{x:origin,y:397,name:'Root'}]])
 const arm={name,type:'Armature',frameRate:60,aabb:{x:-320,y:-400,width:640,height:800},
  defaultActions:[{gotoAndPlay:'Idle'}],bone:[{name:'Root',transform:{scX:density,scY:density}}],
  slot:[],skin:[{name:'default',slot:[]}],animation:[]}
 const project={name,version:'5.5',compatibleVersion:'5.5',frameRate:60,armature:[arm]}
 const images=[]
 const bone=(n,p,x,y)=>{
   const parent=bones.get(p)
   assert(parent&&!bones.has(n),n)
   bones.set(n,{name:n,x,y})
   arm.bone.push({name:n,parent:p,transform:{x:x-parent.x,y:y-parent.y}})
 }
 const part=(n,p,x,y,mask,extra,opacity=1)=>{
   bone(n,p,x,y)
   const cx=425-origin,cy=112
   b.clearRect(0,0,850,1024)
   b.save();b.translate(cx,cy);b.lineJoin='round';b.lineCap='round'
   if(mask) {
     b.save()
     b.clip(new Path2D(['M0 -1H636V800H0Z','M638 -1H1349V475L1299 554V800H638Z','M1350 -1H1983V800H1303V551L1350 482Z'][i]))
     b.clip(new Path2D(mask));b.drawImage(sheet,0,0);b.restore()
   }
   const path=(d,fill,stroke,w=1)=>{
     const q=new Path2D(d)
     if(fill){b.fillStyle=fill;b.fill(q)}
     if(stroke){b.strokeStyle=stroke;b.lineWidth=w;b.stroke(q)}
   }
   const color=(g,c)=>{c.forEach((s,j)=>g.addColorStop(j/(c.length-1),s));return g}
   const radial=(x,y,r,...s)=>color(b.createRadialGradient(x,y,0,x,y,r),s)
   const grad=(x,y,u,v,...s)=>color(b.createLinearGradient(x,y,u,v),s)
   const trim=d=>{
     b.save();b.globalCompositeOperation='destination-out';path(d,'black','black',1.4);b.restore()
   }
   if(mask)b.globalCompositeOperation='destination-over'
   if(extra)extra({b,path,grad,radial,x,y,trim})
   b.restore()
   const data=b.getImageData(0,0,850,1024).data
   let l=850,t=1024,r=0,d=0
   for(let k=3;k<data.length;k+=4)if(data[k]){
     const u=(k>>2)%850, v=(k/3400)|0
     if(u<l)l=u;if(u>r)r=u;if(v<t)t=v;if(v>d)d=v
   }
   assert(l<r&&t<d&&l>=3&&t>=3&&r<847&&d<1021,name+' '+n+' bounds '+[l,t,r,d])
   l-=2;t-=2
   const width=r-l+3,height=d-t+3
   images.push({name:n,pixels:b.getImageData(l,t,width,height),width,height})
   arm.slot.push({name:n,parent:n,displayIndex:0,color:{aM:Math.round(opacity*100)}})
   arm.skin[0].slot.push({name:n,display:[{name:n,path:n,type:'image',pivot:{x:.5,y:.5},transform:{x:l+width/2-cx-x,y:t+height/2-cy-y}}]})
 }
 characters[i]({bone,part})
 animate(i,arm)
 if(source){
   const regions=images.map(({name,width,height})=>({name,width,height}))
   process.stdout.write(JSON.stringify({arm,regions})+'\n')
   continue
 }
 applySprings(arm,springs)
 const width=1536,rows=[]
 let height=0
 for(const im of images.sort((a,b)=>b.height-a.height)){
   let row=rows.find(r=>r.end+pad+im.width<=width)
   if(!row){row={y:height+pad,end:pad};rows.push(row);height+=im.height+2*pad}
   im.x=row.end;im.y=row.y;row.end+=im.width+2*pad
 }
 height=Math.ceil(height/4)*4
 assert(height<=2048)
 const page=createCanvas(width,height),c=page.getContext('2d')
 const prefix=name.toLowerCase(),imagePath=prefix+'_tex.webp'
 const atlas={name,imagePath,width,height,SubTexture:[]}
 for(const {x,y,pixels,name,width,height} of images){
   c.putImageData(pixels,x,y);atlas.SubTexture.push({name,width,height,x,y})
 }
 const data=page.toBuffer('image/webp',100)
 assert(data.includes(Buffer.from('VP8L')))
 write(imagePath,data);write(prefix+'_tex.json',JSON.stringify(atlas));write(prefix+'_ske.json',JSON.stringify(project))
 console.log(name,arm.bone.length,'bones',arm.slot.length,'slots',width,height,data.length,'bytes')
}
