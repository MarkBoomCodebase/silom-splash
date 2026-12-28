import {_decorator,Camera,Canvas,Color,Component,Layers,Node,UITransform,view,ResolutionPolicy,input,Input,EventKeyboard,KeyCode} from 'cc'
import {Kit} from './Kit'
import {Game} from './Game'

const {ccclass}=_decorator
@ccclass('SilomSplash')
export class SilomSplash extends Component {
    private kit:Kit
    private game:Game
    async start(){
        view.setDesignResolutionSize(750,1334,ResolutionPolicy.SHOW_ALL)
        const root=new Node('Canvas')
        root.layer=Layers.Enum.UI_2D;this.node.addChild(root)
        root.addComponent(UITransform).setContentSize(750,1334)
        root.setPosition(375,667,0)
        const canvas=root.addComponent(Canvas)
        const lens=new Node('Camera')
        lens.layer=Layers.Enum.UI_2D;root.addChild(lens)
        const cam=lens.addComponent(Camera)
        cam.projection=Camera.ProjectionType.ORTHO
        cam.clearFlags=Camera.ClearFlag.SOLID_COLOR
        cam.clearColor=new Color(6,17,52,255)
        cam.near=1;cam.far=2000;cam.visibility=Layers.Enum.UI_2D
        canvas.cameraComponent=cam
        const k=this.kit=new Kit(root)
        try{
            await k.load(()=>{})
            if(!this.isValid)return
            this.game=new Game(k)
            this.game.boot()
            input.on(Input.EventType.KEY_DOWN,this.key,this)
        }catch(error){
            console.error('Silom Splash load',error)
            const p=k.group(root,'Retry')
            k.label(p,'Could not load the festival.\nReload to try again.',0,177,32,710)
            k.hit(k.rect(p,0,307,432,96,'#005fb7',40),()=>{if(typeof location!=='undefined')location.reload()})
            k.label(p,'RELOAD',0,307,38,386)
        }
    }
    private key(e:EventKeyboard){if(e.keyCode===KeyCode.SPACE)this.game?.space()}
    update(dt:number){if(this.game)this.kit.step(Math.max(0,Math.min(.05,dt)))}
    onDestroy(){input.off(Input.EventType.KEY_DOWN,this.key,this)}
}
