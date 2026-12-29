import {dragonBones,Node,resources,UITransform,Layers,isValid,JsonAsset,Texture2D} from 'cc'
import {Puppet,PoseRig,unpack} from './Puppet'
import {Actor,Joint} from './Actor'

const ATLAS=['cast/mali','cast/chang','cast/ton','silom/silom','festival/festival']
const PLAYERS=['mali','chang','ton']
const RIG=['Mali','Chang','Ton','Silom','Festival']
type Rig={skeleton:dragonBones.DragonBonesAsset,atlas:dragonBones.DragonBonesAtlasAsset}
type Doll={puppet:Puppet,arm:dragonBones.ArmatureDisplay,bones:dragonBones.Bone[],x:number,angle:number,speed:number,fresh:boolean}
export type Program=[string,number][]
type Player={actor:Actor,arm:dragonBones.ArmatureDisplay,bones:dragonBones.Bone[],slots:[string,dragonBones.Slot][],child:Node,
    x:number,angle:number,speed:number,fresh:boolean,program:Program,turn:number,wait:number}
export class SilomCast {
    private rigs:Rig[]=[]
    private actors=new Map<Node,{arm:dragonBones.ArmatureDisplay,remaining:number}>()
    private poses:Record<string,PoseRig>={}
    private skins=new Map<string,Rig>()
    private dolls=new Map<Node,Doll>()
    private born=0
    private troupe:Rig[]=[]
    private players=new Map<Node,Player>()
    private warmed=0

    async load(){
        this.poses=await new Promise<Record<string,PoseRig>>((yes,no)=>resources.load('Poses',JsonAsset,(err,asset)=>err?no(err):yes(asset.json as Record<string,PoseRig>)))
        await Promise.all([...ATLAS,...PLAYERS.map(n=>'actors/'+n)].map(async(path,i)=>{
            const skeleton=await new Promise<dragonBones.DragonBonesAsset>((yes,no)=>resources.load(path+'_ske',dragonBones.DragonBonesAsset,(err,asset)=>err?no(err):yes(asset)))
            const atlas=await new Promise<dragonBones.DragonBonesAtlasAsset>((yes,no)=>resources.load(path+'_tex',dragonBones.DragonBonesAtlasAsset,(err,asset)=>err?no(err):yes(asset)))
            if(!atlas.texture)throw Error('Missing atlas '+path)
            if(i<ATLAS.length)this.rigs[i]={skeleton,atlas}
            else this.troupe[i-ATLAS.length]={skeleton,atlas}
        }))
    }
    add(parent:Node,i:number,width:number,motion:string){
        const child=new Node(RIG[i]+'Rig')
        child.layer=Layers.Enum.UI_2D
        parent.addChild(child)
        const size=i===4?750:640
        child.addComponent(UITransform).setContentSize(size,i===4?1334:i===3?480:800)
        child.setScale(width/size,width/size,1)
        const arm=child.addComponent(dragonBones.ArmatureDisplay)
        arm.dragonAsset=this.rigs[i].skeleton
        arm.dragonAtlasAsset=this.rigs[i].atlas
        arm.armatureName=RIG[i]
        if(!arm.armature())throw Error('Invalid DragonBones rig '+RIG[i])
        // Cocos renders the slots. Each pose advances only once, on the scene clock.
        arm.armature().clock=null
        this.actors.set(parent,{arm,remaining:0})
        this.play(parent,motion)
    }
    // A painted pose uses its own picture as the atlas of a skinned mesh.
    private skin(key:string,texture:Texture2D):Rig{
        let made=this.skins.get(key)
        if(made)return made
        const rig=this.poses[key],{points,triangles,weights}=unpack(rig),name='Pose-'+key
        const mesh={type:'mesh',name:key,path:key,width:rig.w,height:rig.h,vertices:points,triangles,
            uvs:points.map((v,i)=>v/(i%2?rig.h:rig.w)),
            weights:weights.reduce((all:number[],w)=>{
                all.push(w.length/2)
                for(let i=0;i<w.length;i+=2)all.push(w[i],w[i+1]/255)
                return all
            },[]),
            slotPose:[1,0,0,1,0,0],bonePose:rig.bones.reduce((all:number[],b,i)=>{all.push(i,1,0,0,1,b[2],b[3]);return all},[])}
        const skeleton=new dragonBones.DragonBonesAsset(),atlas=new dragonBones.DragonBonesAtlasAsset()
        skeleton.dragonBonesJson=JSON.stringify({name,version:'5.5',compatibleVersion:'5.5',frameRate:60,armature:[{name,type:'Armature',frameRate:60,
            bone:rig.bones.map(([bone,parent,x,y])=>({name:bone,...(parent<0?{}:{parent:rig.bones[parent][0]}),
                transform:{x:x-(parent<0?0:rig.bones[parent][2]),y:y-(parent<0?0:rig.bones[parent][3])}})),
            slot:[{name:'Paint',parent:rig.bones[0][0]}],
            skin:[{name:'default',slot:[{name:'Paint',display:[mesh]}]}],animation:[]}]})
        atlas.atlasJson=JSON.stringify({name,imagePath:key,width:rig.w,height:rig.h,SubTexture:[{name:key,x:0,y:0,width:rig.w,height:rig.h}]})
        atlas.texture=texture
        made={skeleton,atlas}
        this.skins.set(key,made)
        return made
    }
    // Adds the living version of a picture. Returns false when it has no rig.
    puppet(parent:Node,key:string,texture:Texture2D,width:number){
        const rig=this.poses[key]
        if(!rig)return false
        const child=new Node('PoseRig'),size=width/rig.w
        child.layer=Layers.Enum.UI_2D
        parent.addChild(child)
        child.addComponent(UITransform).setContentSize(rig.w,rig.h)
        child.setScale(size,size,1)
        child.setPosition(-width/2,rig.h*size/2,0)
        const arm=child.addComponent(dragonBones.ArmatureDisplay),{skeleton,atlas}=this.skin(key,texture)
        arm.dragonAsset=skeleton
        arm.dragonAtlasAsset=atlas
        arm.armatureName='Pose-'+key
        const armature=arm.armature()
        if(!armature)throw Error('Invalid pose rig '+key)
        armature.clock=null
        const doll={puppet:new Puppet(rig,key,++this.born),arm,bones:rig.bones.map(b=>armature.getBone(b[0])),x:0,angle:0,speed:0,fresh:true}
        this.dolls.set(parent,doll)
        this.move(parent,doll,1/60)
        return true
    }
    // Opens one unused skin, so that a scene never stops to build it.
    warm(parent:Node,texture:(key:string)=>Texture2D){
        const key=Object.keys(this.poses).find(name=>!this.skins.has(name))
        if(!key&&this.warmed>=PLAYERS.length)return false
        const node=new Node('Warm')
        parent.addChild(node)
        if(key)this.puppet(node,key,texture(key),1)
        else this.player(node,this.warmed++,1)
        this.dolls.delete(node);this.players.delete(node)
        node.removeFromParent();node.destroy()
        return true
    }
    // A whole character, painted in separate parts. Its feet stand at (x, y).
    player(node:Node,who:number,height:number,x=0,y=0,still=false){
        const child=new Node('ActorRig'),{skeleton,atlas}=this.troupe[who]
        child.layer=Layers.Enum.UI_2D
        node.addChild(child)
        child.addComponent(UITransform)
        const joints=JSON.parse(skeleton.dragonBonesJson).armature[0].bone as Joint[]
        const actor=new Actor(joints,who,++this.born),size=height/actor.height
        child.setScale(size,size,1);child.setPosition(x,-y,0)
        const arm=child.addComponent(dragonBones.ArmatureDisplay)
        arm.dragonAsset=skeleton
        arm.dragonAtlasAsset=atlas
        arm.armatureName='Actor-'+PLAYERS[who]
        const armature=arm.armature()
        if(!armature)throw Error('Invalid actor '+PLAYERS[who])
        armature.clock=null
        this.players.set(node,{actor,arm,child,bones:joints.map(j=>armature.getBone(j.name)),slots:armature.getSlots().map(s=>[s.name,s]),
            x:0,angle:0,speed:0,fresh:true,program:[],turn:0,wait:still?-1:0})
        this.settle(node)
    }
    isPlayer(node:Node){return this.players.has(node)}
    // Reduced motion shows the act's readable moment as a picture.
    private settle(node:Node){
        const p=this.players.get(node)!
        for(let i=0;i<(p.wait<0?50:1);i++)p.actor.step(1/60)
        this.show(p,1/60)
    }
    act(node:Node,name:string){
        const p=this.players.get(node)
        if(!p)return
        p.program=[]
        if(p.wait<0&&Actor.brief(name))return
        p.actor.act(name)
        if(p.wait<0)this.settle(node)
    }
    // A list of acts that takes turns until another act is asked for.
    program(node:Node,list:Program){
        const p=this.players.get(node)
        if(!p)return
        if(p.wait<0){this.act(node,(list.find(([n])=>!Actor.brief(n))||['idle'])[0]);return}
        p.program=list;p.turn=0;p.wait=list[0][1];p.actor.act(list[0][0])
    }
    ring(node:Node){
        const p=this.players.get(node)
        if(p){p.actor.ring=true;this.settle(node)}
    }
    prop(node:Node,near:number,far=false){
        const p=this.players.get(node)
        if(!p)return
        p.actor.prop=near;p.actor.propF=far
        this.settle(node)
    }
    // Where a hand, bowl, muzzle or trunk is now, in the space of the node's
    // parent, with y pointing down like every other position in a scene.
    spot(node:Node,bone:string,x=0,y=0){
        const p=this.players.get(node)!,s=p.actor.spot(bone,x,y),z=p.child.scale.x,a=node.angle*Math.PI/180
        const X=(s.x*z+p.child.position.x)*node.scale.x,Y=(-s.y*z+p.child.position.y)*node.scale.y
        return {x:node.position.x+X*Math.cos(a)-Y*Math.sin(a),y:-(node.position.y+X*Math.sin(a)+Y*Math.cos(a))}
    }
    private show(p:Player,dt:number){
        const o=p.actor.out
        p.bones.forEach((bone,i)=>{
            const t=bone.offset,j=i*5
            t.rotation=-o[j];t.scaleX=o[j+1];t.scaleY=o[j+2];t.x=o[j+3];t.y=-o[j+4]
            bone.invalidUpdate()
        })
        for(const [name,slot] of p.slots){
            const n=p.actor.show[name]
            if(n!==undefined&&slot.displayIndex!==n)slot.displayIndex=n
        }
        p.arm.armature().advanceTime(dt)
        p.arm.markForUpdateRenderData()
    }
    private perform(node:Node,p:Player,dt:number){
        if(p.wait<0)return
        if(p.program.length&&(p.wait-=dt)<=0){
            const next=p.program[p.turn=(p.turn+1)%p.program.length]
            p.wait=next[1];p.actor.act(next[0])
        }
        const {x}=node.position,angle=node.angle*Math.PI/180
        let push=0,turn=0
        if(!p.fresh&&dt>.001){
            const speed=(x-p.x)/dt
            push=(speed-p.speed)*8;p.speed+=(speed-p.speed)*Math.min(1,dt*8)
            turn=Math.max(-6,Math.min(6,(angle-p.angle)/dt))
        }else p.speed=0
        p.x=x;p.angle=angle;p.fresh=false
        p.actor.step(dt,push,turn)
        this.show(p,dt)
    }
    jolt(node:Node,power:number){this.dolls.get(node)?.puppet.hit(power);this.players.get(node)?.actor.hit(power)}
    // Hair, cloth and ears answer to the way the scene moves the picture.
    private move(node:Node,doll:Doll,dt:number){
        const {x}=node.position,angle=node.angle*Math.PI/180
        let push=0,turn=0
        if(!doll.fresh&&dt>.001){
            const speed=(x-doll.x)/dt
            push=(speed-doll.speed)*8
            doll.speed+=(speed-doll.speed)*Math.min(1,dt*8)
            turn=Math.max(-6,Math.min(6,(angle-doll.angle)/dt))
        }else doll.speed=0
        doll.x=x;doll.angle=angle;doll.fresh=false
        doll.puppet.step(dt,push,turn)
        const o=doll.puppet.out
        doll.bones.forEach((bone,i)=>{
            const t=bone.offset,j=i*5
            // Cocos reads offsets with the vertical axis pointing up.
            t.rotation=-o[j];t.scaleX=o[j+1];t.scaleY=o[j+2];t.x=o[j+3];t.y=-o[j+4]
            bone.invalidUpdate()
        })
        doll.arm.armature().advanceTime(dt)
        doll.arm.markForUpdateRenderData()
    }
    play(node:Node,motion:string){
        const state=this.actors.get(node)
        if(!state||!isValid(node,true))return
        const arm=state.arm.armature()
        const track=arm.animation
        if(!track.hasAnimation(motion))throw Error('Missing motion '+motion)
        const loops=motion==='Idle'?0:1
        const next=track.lastAnimationState?track.fadeIn(motion,.09,loops):state.arm.playAnimation(motion,loops)
        arm.advanceTime(0)
        state.remaining=loops&&track.hasAnimation('Idle')?Math.max(.12,next.totalTime-.05):0
    }
    step(dt:number){
        for(const [node,p] of this.players){
            if(!isValid(node,true)||!isValid(p.arm,true)){this.players.delete(node);continue}
            if(node.activeInHierarchy)this.perform(node,p,dt)
            else p.fresh=true
        }
        for(const [node,doll] of this.dolls){
            if(!isValid(node,true)||!isValid(doll.arm,true)){this.dolls.delete(node);continue}
            if(node.activeInHierarchy)this.move(node,doll,dt)
            else doll.fresh=true
        }
        for(const [node,state] of this.actors){
            if(!isValid(node,true)||!isValid(state.arm,true)){this.actors.delete(node);continue}
            if(!node.activeInHierarchy)continue
            const a=state.arm.armature()
            if(a.clock)a.clock=null
            a.advanceTime(dt)
            state.arm.markForUpdateRenderData()
            if(state.remaining>0&&(state.remaining-=dt)<=0)this.play(node,'Idle')
        }
    }
}
