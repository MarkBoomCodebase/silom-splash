import {dragonBones,Node,resources,UITransform,Layers,isValid} from 'cc'

const ATLAS=['cast/mali','cast/chang','cast/ton','silom/silom','festival/festival']
const RIG=['Mali','Chang','Ton','Silom','Festival']
type Rig={skeleton:dragonBones.DragonBonesAsset,atlas:dragonBones.DragonBonesAtlasAsset}
export class SilomCast {
    private rigs:Rig[]=[]
    private actors=new Map<Node,{arm:dragonBones.ArmatureDisplay,remaining:number}>()

    async load(){
        await Promise.all(ATLAS.map(async(path,i)=>{
            const skeleton=await new Promise<dragonBones.DragonBonesAsset>((yes,no)=>resources.load(path+'_ske',dragonBones.DragonBonesAsset,(err,asset)=>err?no(err):yes(asset)))
            const atlas=await new Promise<dragonBones.DragonBonesAtlasAsset>((yes,no)=>resources.load(path+'_tex',dragonBones.DragonBonesAtlasAsset,(err,asset)=>err?no(err):yes(asset)))
            if(!atlas.texture)throw Error('Missing atlas '+path)
            this.rigs[i]={skeleton,atlas}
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
