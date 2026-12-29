import {readFileSync,writeFileSync} from 'node:fs'
import {createCanvas,loadImage} from '../../dragonbones-lab/node_modules/@napi-rs/canvas/index.js'
import {silomRig} from '../../dragonbones-lab/rig.mjs'
import {strict as assert} from 'node:assert'
const r=name=>readFileSync(new URL(name,import.meta.url))
const clips={Idle:0,Ready:18,Catch:21,Cheer:19,Celebrate:27,Triumph:103,
  Invite:26,Draw:22,Cast:14,Boost:21,Refill:44,Jackpot:114}
const out=createCanvas(948,3960),c=out.getContext('2d')
const canvas=createCanvas(640,800)
c.fillStyle='#23547b';c.fillRect(0,0,out.width,out.height)
for(const [i,name] of ['mali','chang','ton'].entries()){
 const image=await loadImage(r(name+'_tex.webp'))
 const skeleton=JSON.parse(r(name+'_ske.json')), atlas=JSON.parse(r(name+'_tex.json'))
 const rig=silomRig(skeleton,atlas,image)
 assert.deepEqual(skeleton.armature[0].animation.map(a=>a.name),Object.keys(clips))
 for(const [j,motion] of Object.keys(clips).entries()){
  rig.play(motion)
  const states=[]
  const snap=clips[motion]
  for(let f=0;f<=Math.round(rig.length*60);f++){
   if(f===snap){
     rig.render(canvas)
     c.drawImage(canvas,i*316+26,330*j,264,330)
   }
   const p=rig.arm.getBone('Head').globalTransformMatrix
   for(const joint of rig.arm.getBones()){
     const m=joint.globalTransformMatrix
     assert(Number.isFinite(m.a+m.b+m.c+m.d+m.tx+m.ty),motion+' '+joint.name)
   }
   if(j>=6)for(const s of rig.arm.getSlots()){
     if(!['Face','TrunkA'].includes(s.name))continue
     const {width,height}=s._textureData.region,m=s.globalTransformMatrix
     for(const u of [-s._pivotX,width-s._pivotX])for(const v of [-s._pivotY,height-s._pivotY]){
       const x=m.tx+m.a*u+m.c*v,y=m.ty+m.b*u+m.d*v
       // The largest award actor (560 wide) still keeps this inside the 750 stage.
       assert(Math.abs(x)<420&&y>-480&&y<400,[name,x|0,y|0].join(' ')+' '+motion+' '+s.name+' outside portrait')
     }
   }
   states.push(p.tx)
   rig.advance(1/60)
  }
  assert(Math.max(...states)-Math.min(...states)>1)
  console.log(name,motion,rig.length.toFixed(2),'seconds')
 }
}
if(process.argv[2])writeFileSync(process.argv[2],out.toBuffer('image/png'))
