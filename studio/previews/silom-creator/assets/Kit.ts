import {Color,Node,Sprite,SpriteFrame,Texture2D,resources,Layers,Label,TTFFont,Graphics,UITransform,UIOpacity,isValid,EventTouch,Mask,EffectAsset,Material} from 'cc'
import {SilomCast,Program} from './SilomCast'
import {Sound} from './Sound'
const color=(hex:string)=>new Color().fromHEX(hex)
type Particle={node:Node,kind:string,x:number,y:number,vx:number,vy:number,g:number,life:number,t:number,rot:number}
const amounts=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})

// What a full-body character does while it waits in a scene, by scene name.
const own=['wai','spray','wave'],ready=['offer','idle','aim']
const programs:Record<string,(who:number)=>Program>={
    act:who=>[[ready[who],99]],
    run:()=>[['run',99]],close:()=>[['close',99]],super:who=>[[who===1?'surf':'jump',99]],
    nice:who=>[['wave',1.5],[ready[who],1.6],[own[who],1.3],['dance',2.4]],
    big:who=>[['star',1.5],['dance',2.4],[own[who],1.3],['jump',2.24]],
    dance:()=>[['dance',2.4],['star',1.5],['jump',2.24]],
    story:()=>[['parade',99]],
    mega:who=>[['star',1.5],['jump',2.24],['dance',2.4],[own[who],1.3]],
    trio:who=>[['jump',2.24],['parade',3],['star',1.5],[own[who],1.3]],
}
export class Kit {
    root:Node
    overlay:Node
    locked=false
    calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
    audio:Sound
    cast=new SilomCast()
    private frames=new Map<string,SpriteFrame>()
    private border:SpriteFrame|null=null
    private flightPairs=new Map<SpriteFrame,SpriteFrame>()
    private motion:Material
    private swayMaterial:Material
    private glowMaterials:Material[]=[]
    private glowSource:SpriteFrame
    private revealDelay=0
    private fading:Array<{n:Node,age:number,life:number,size:number,strength:number,turn:number}>=[]
    private font:TTFFont
    private callbacks:Array<{time:number,fn:(dt:number,age:number)=>void}>=[]
    private timers:Array<{time:number,fn:()=>void}>=[]
    private pool:Node[]=[]
    private particles:Particle[]=[]
    private layer:Node
    private parent:Node
    private seed=384
    private warming=!this.calm
    private warmth=-.6
    private rand(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296}

    constructor(canvas:Node){
        this.parent=this.group(canvas,'Stage',-375,-667,750,1334)
        this.audio=new Sound(canvas)
    }
    async load(progress:(s:string)=>void){
        const sky=this.rect(this.parent,375,667,750,1334,'#061744')
        const header=this.label(sky,'SILOM SPLASH',0,-42,60,660,'#ffe58a','#391541',6)
        const meter=this.label(sky,'LOADING',0,54,28,620,'#c3faff')
        const line=this.rect(sky,0,16,440,9,'#59edff',4)
        const report=(msg:string,p:number)=>{this.scale(line,Math.max(.03,p),1);this.text(meter,msg);progress(msg)}
        await Promise.all([
            this.cast.load(),
            new Promise<void>(yes=>resources.load('Sunlight',EffectAsset,(err,effectAsset)=>{
                if(!err){
                    for(let i=0;i<5;i++){
                        const m=new Material()
                        m.initialize({effectAsset,defines:{LIGHT_RING:i===1,LIGHT_STAR:i===2,LIGHT_RAYS:i===3,LIGHT_PLUME:i===4}})
                        this.glowMaterials.push(m)
                    }
                }
                yes()
            })),
            new Promise<void>(yes=>resources.load('Flight',EffectAsset,(err,effectAsset)=>{
                if(!err){
                    this.motion=new Material()
                    this.motion.initialize({effectAsset})
                }
                yes()
            })),
            new Promise<void>(yes=>resources.load('Sway',EffectAsset,(err,effectAsset)=>{
                if(!err){
                    this.swayMaterial=new Material()
                    this.swayMaterial.initialize({effectAsset})
                }
                yes()
            })),
            new Promise<void>((yes,no)=>resources.load('Lilita',TTFFont,(err,font)=>{if(err)return no(err);this.font=font;header.getComponent(Label)!.font=font;meter.getComponent(Label)!.font=font;yes()})),
            new Promise<void>((yes,no)=>resources.loadDir('art',Texture2D,(n,total)=>report('LOADING  '+Math.min(99,Math.floor(100*n/Math.max(total,1)))+'%',n/Math.max(1,total)),(e,list)=>{
                if(e)return no(e)
                list.forEach(t=>{
                    const entry=resources.getAssetInfo(t.uuid) as {path?:string}
                    const key=entry?.path?.split('/')[1]||t.name||t.image?.name
                    const f=new SpriteFrame();f.texture=t;this.frames.set(key,f)
                    // Sway bends a painted pose by its own coordinates.
                    if(/^(pose|trio|spirit)/.test(key))f.packable=false
                    // A moving symbol samples outside its centre. Keep it off
                    // the dynamic atlas; still sprites keep ordinary batching.
                    if(key==='glow'){
                        this.glowSource=new SpriteFrame()
                        this.glowSource.texture=t
                        this.glowSource.packable=false
                    }
                    if(['duck','flower','ball','glasses','A','K','Q','J','coin'].includes(key)){
                        const flight=new SpriteFrame()
                        flight.texture=t;flight.packable=false
                        this.flightPairs.set(f,flight);this.flightPairs.set(flight,f)
                    }
                })
                if(!this.frames.has('city'))return no(Error('Missing art '+Array.from(this.frames.keys()).join(',')))
                yes()
            }))
        ])
        this.audio.load()
        this.remove(sky)
        // Letterbox art for tall phones and wide desktop windows. Effects stay in the playfield.
        const back=this.group(this.parent.parent!,'SilomBackdrop')
        back.setSiblingIndex(0)
        this.img(back,'city',0,0,2800,2870)
        this.rect(back,0,0,5500,3500,'#041034',0,210)
        this.parent.getComponent(UITransform)!.setAnchorPoint(0,1)
        this.parent.addComponent(Mask).type=Mask.Type.GRAPHICS_RECT
        this.img(this.parent,'city',375,667,750,1334)
        this.layer=this.group(this.parent,'Particles')
        this.overlay=this.group(this.parent,'Curtain')
        this.scene('Ready')
    }
    scene(name:string){
        if(this.root)this.remove(this.root)
        this.root=this.group(this.parent,name,0,0,750,1334)
        this.root.setSiblingIndex(1)
        this.callbacks=[];this.timers=[]
        this.fading=this.fading.filter(f=>isValid(f.n,true)&&f.n.isChildOf(this.overlay))
        this.revealDelay=this.locked?(this.calm?.07:.19):0
        for(const p of this.particles){p.node.active=false;this.pool.push(p.node)}
        this.particles=[]
    }
    group(parent:Node,name:string,x=0,y=0,w=1,h=1){
        const node=new Node(name)
        node.layer=Layers.Enum.UI_2D
        parent.addChild(node)
        node.addComponent(UITransform).setContentSize(w,h)
        this.pos(node,x,y)
        return node
    }
    remove(n:Node){if(n&&isValid(n,true)){n.active=false;n.removeFromParent();n.destroy()}}
    pos(n:Node,x:number,y:number){n.setPosition(x,-y,0);return n}
    scale(n:Node,x:number,y=x){n.setScale(x,y,1);return n}
    alpha(n:Node,v:number){(n.getComponent(UIOpacity)||n.addComponent(UIOpacity)).opacity=Math.round(Math.max(0,Math.min(255,v)));return n}
    rect(parent:Node,x:number,y:number,w:number,h:number,hex:string,radius=0,alpha=255){
        const n=this.group(parent,'Panel',x,y,w,h),g=n.addComponent(Graphics),c=color(hex)
        c.a=alpha;g.fillColor=c
        if(radius)g.roundRect(-w/2,-h/2,w,h,Math.min(radius,w/2,h/2))
        else g.rect(-w/2,-h/2,w,h)
        g.fill()
        return n
    }
    // Cocos keeps vector fills opaque under UIOpacity, so a veil repaints its ink.
    veil(parent:Node,x:number,y:number,w:number,h:number,hex:string){
        const n=this.group(parent,'Veil',x,y,w,h),g=n.addComponent(Graphics)
        return {node:n,cover:(v:number)=>{
            const c=color(hex)
            c.a=Math.round(255*Math.max(0,Math.min(1,v)))
            g.clear();g.fillColor=c;g.rect(-w/2,-h/2,w,h);g.fill()
        }}
    }
    mask(parent:Node,x:number,y:number,w:number,h:number){
        const n=this.group(parent,'Clip',x,y,w,h)
        n.addComponent(Mask).type=Mask.Type.GRAPHICS_RECT
        return n
    }
    img(parent:Node,key:string,x:number,y:number,w:number,h:number){
        const n=this.group(parent,key,x,y,w,h)
        const spr=n.addComponent(Sprite)
        spr.sizeMode=Sprite.SizeMode.CUSTOM; spr.trim=false
        this.swap(n,key)
        n.getComponent(UITransform)!.setContentSize(w,h)
        return n
    }
    // The gold frame at any size. Its corners are never stretched.
    framed(parent:Node,x:number,y:number,w:number,h:number){
        if(!this.border){
            const f=this.border=new SpriteFrame()
            f.texture=this.frames.get('frame')!.texture
            f.insetLeft=f.insetRight=210
            f.insetTop=f.insetBottom=190
        }
        const n=this.img(parent,'frame',x,y,w,h),spr=n.getComponent(Sprite)!
        spr.spriteFrame=this.border;spr.type=Sprite.Type.SLICED
        this.scale(n,.625)
        this.reframe(n,w,h)
        return n
    }
    reframe(n:Node,w:number,h:number){n.getComponent(UITransform)!.setContentSize(w*1.6,h*1.6)}
    // A painted pose keeps its own proportions inside a width and a height limit.
    // Characters come alive on their own bones; reduced motion keeps the painting.
    still(parent:Node,key:string,x:number,y:number,width:number,tall=1200,sway=true){
        const [kind,name,scene]=key.split('-')
        if(kind==='pose'){
            const size=Math.min(width,tall),n=this.group(parent,key,x,y,size,size)
            this.cast.player(n,['mali','chang','ton'].indexOf(name),size*.91,0,size*.47,this.calm)
            this.cast.program(n,programs[scene]!(['mali','chang','ton'].indexOf(name)))
            return n
        }
        if(kind==='trio')return this.friends(parent,name,x,y,Math.min(width,tall/.75))
        const frame=this.frames.get(key)
        if(!frame)throw Error('Unknown sprite '+key)
        const {width:w,height:h}=frame.originalSize
        const fit=Math.min(width/w,tall/h)
        if(sway&&!this.calm){
            const n=this.group(parent,key,x,y,w*fit,h*fit)
            if(this.cast.puppet(n,key,frame.texture as Texture2D,w*fit))return n
            this.remove(n)
        }
        const n=this.img(parent,key,x,y,w*fit,h*fit)
        if(sway&&!this.calm&&!frame.packable&&this.swayMaterial)n.getComponent(Sprite)!.customMaterial=this.swayMaterial
        return n
    }
    // One jointed character with its feet at (x, foot).
    player(parent:Node,who:number,x:number,foot:number,height:number,act='idle'){
        const n=this.group(parent,['Mali','Chang','Ton'][who],x,foot,height*.6,height)
        this.cast.player(n,who,height,0,0,this.calm)
        this.act(n,act)
        return n
    }
    // All three together. In `super` they celebrate inside the golden bowl.
    private friends(parent:Node,name:string,x:number,y:number,w:number){
        const n=this.group(parent,'trio-'+name,x,y,w,w*.75),bowl=name==='super'
        if(bowl)this.img(n,'tray2',0,w*.2,w*.98,w*.6125)
        for(const who of [0,2,1]){
            const tall=w*(who===1?.6:.68)
            const a=this.player(n,who,(who===1?.02:who-1)*w*(bowl?.27:.31),w*(bowl?.4:who===1?.36:.33),tall)
            // Shoulder to shoulder, Ton waves with open hands.
            if(who===2)this.cast.prop(a,-1)
            if(who===0&&name==='story')this.cast.prop(a,0,true)
            const list=programs[bowl?'trio':name](who)
            // Each friend starts at another point, so the group never moves as one.
            this.cast.program(a,name==='story'?list:[...list.slice(who),...list.slice(0,who)])
        }
        if(bowl)this.img(n,'lip2',0,w*.2,w*.98,w*.6125)
        return n
    }
    // Every jointed character in a picture: itself, or the friends inside it.
    players(n:Node):Node[]{return this.cast.isPlayer(n)?[n]:n.children.filter(c=>this.cast.isPlayer(c))}
    act(n:Node,name:string){this.players(n).forEach(p=>this.cast.act(p,name))}
    program(n:Node,list:Program){this.players(n).forEach(p=>this.cast.program(p,list))}
    // Chang wears a swim ring in place of legs. Its far side is behind him, its
    // near side in front. Call the result again after moving the node by hand.
    swimRing(node:Node,size:number){
        const w=size*.62,parent=node.parent!
        this.cast.ring(node)
        const back=this.still(parent,'floatie',0,0,w,1200,false),front=this.still(parent,'floatieLip',0,0,w,1200,false)
        back.setSiblingIndex(node.getSiblingIndex())
        front.setSiblingIndex(node.getSiblingIndex()+1)
        const tall=back.getComponent(UITransform)!.height,low=front.getComponent(UITransform)!.height
        const follow=()=>{
            const p=this.spot(node,'hip',0,-10),z=node.scale.x,a=node.active,r=node.angle*Math.PI/180
            for(const [n,dy] of [[back,0],[front,(tall-low)/2*z]] as [Node,number][]){
                n.active=a;n.angle=node.angle
                this.pos(n,p.x+dy*Math.sin(r),p.y+dy*Math.cos(r));this.scale(n,z)
            }
        }
        follow();this.tick(follow)
        return follow
    }
    spot(n:Node,bone:string,x=0,y=0){return this.cast.spot(n,bone,x,y)}
    // Full 0..1 UVs stay independent of dynamic atlas packing. Each light
    // type shares one additive pass and is positioned in its owner's layer.
    radiance(parent:Node,x:number,y:number,width:number,height:number,hex:string,shape=0){
        const n=this.img(parent,shape===1?'ring':shape===2?'star':'glow',x,y,width,height)
        n.name=['Radiance','Ripple','Flare','Sunbeams','Plume'][shape]
        const sprite=n.getComponent(Sprite)!
        if(this.glowMaterials[shape]){
            sprite.spriteFrame=this.glowSource
            sprite.customMaterial=this.glowMaterials[shape]
        }
        sprite.color=color(hex)
        return n
    }
    pulse(parent:Node,x:number,y:number,w:number,h:number,hex:string,life:number,shape=0,strength=190,turn=0){
        const n=this.radiance(parent,x,y,w,h,hex,shape)
        this.alpha(n,0)
        this.fading.push({n,age:0,life,size:shape===1?.82:.42,strength,turn})
        return n
    }
    // A shared material preserves the stock mask / sprite batching path. Red
    // carries velocity, leaving alpha available for parent opacity fades.
    streak(n:Node,amount:number){
        if(!this.motion||this.calm)return
        const sprite=n.getComponent(Sprite)!
        const original=sprite.spriteFrame!
        const pair=this.flightPairs.get(original)
        const visible=amount>.03&&!!pair
        if(pair&&original.packable===visible)sprite.spriteFrame=pair
        if(!visible&&!sprite.customMaterial)return
        const m=visible?this.motion:null
        if(sprite.customMaterial!==m)sprite.customMaterial=m
        const v=visible?Math.round(255*(1-Math.min(amount,1))):255
        if(sprite.color.r!==v)sprite.color=new Color(v,255,255,sprite.color.a)
    }
    swap(n:Node,key:string){
        const frame=this.frames.get(key)
        if(!frame)throw Error('Unknown sprite '+key)
        n.getComponent(Sprite)!.spriteFrame=frame
    }
    label(parent:Node,text:string,x:number,y:number,size:number,width:number,hex='#ffffff',outline='#300e49',stroke=3){
        const h=Math.ceil((size*1.25+stroke*2)*String(text).split('\n').length+4)
        const n=this.group(parent,'Label',x,y,width,h)
        const l=n.addComponent(Label)
        l.overflow=Label.Overflow.SHRINK
        l.enableWrapText=false
        if(this.font){l.useSystemFont=false;l.font=this.font}
        else l.isBold=true
        l.lineHeight=Math.ceil(size*1.15);l.fontSize=size
        l.horizontalAlign=Label.HorizontalAlign.CENTER;l.verticalAlign=Label.VerticalAlign.CENTER
        l.color=color(hex)
        if(stroke&&outline){l.enableOutline=true;l.outlineColor=color(outline);l.outlineWidth=stroke}
        l.string=String(text)
        n.getComponent(UITransform)!.setContentSize(width,h)
        return n
    }
    text(n:Node,s:string){const l=n.getComponent(Label)!;if(l.string!==s)l.string=s;return n}
    fmt(n:number){return amounts.format(n)}
    hit(n:Node,fn:()=>void){
        n.on(Node.EventType.TOUCH_END,(ev:EventTouch)=>{
            ev.propagationStopped=true
            if(this.locked||!isValid(n,true)||!n.activeInHierarchy)return
            this.audio.unlock()
            fn()
        })
        return n
    }
    button(parent:Node,name:string,text:string,x:number,y:number,w:number,h:number,fn:()=>void,skin='blue',size=30){
        const n=this.img(parent,skin,x,y,w,h)
        n.name=name
        if(text)this.label(n,text,0,-1,size,w*.89,'#fffbd4','#311037',Math.max(2,size*.084))
        this.hit(n,()=>{this.sound('bubble');fn()})
        return n
    }
    actor(parent:Node,i:number,x:number,y:number,w:number,motion='Idle'){
        const n=this.group(parent,['Mali','Chang','Ton'][i],x,y,w,w*1.25)
        this.cast.add(n,i,w,motion)
        return n
    }
    // A shot, a landing or a cheer runs through a painted character once.
    jolt(n:Node,power=1){this.cast.jolt(n,power);this.players(n).forEach(p=>p!==n&&this.cast.jolt(p,power))}
    pose(n:Node,motion:string){this.cast.play(n,motion)}
    blaster(parent:Node,x:number,y:number,w:number){
        const n=this.group(parent,'WaterBlaster',x,y,w,w*.75)
        this.cast.add(n,3,w,'Spray');this.sound('spray');return n
    }
    burst(name:string,x:number,y:number,w=750){
        if(this.calm){
            return this.pulse(this.root,x,y,Math.min(w,360),156,'#ffe985',.94,0,78)
        }
        const n=this.group(this.root,'FX'+name,x,y)
        if(name==='Bloom'||name==='Launch'){
            const d=w*.34
            this.pulse(n,0,0,d,d,'#ffae26',.96,0,177)
            this.pulse(n,0,0,d,d,'#fff8bc',.93,1,195)
        }
        this.cast.add(n,4,w,name)
        this.after(name==='Shower'?1.62:name==='Wave'?1.32:1.03,()=>this.remove(n))
        return n
    }
    sound(name:string,progress?:number){this.audio.play(name,progress)}
    after(seconds:number,fn:()=>void){this.timers.push({time:seconds,fn})}
    tick(fn:(dt:number,age:number)=>void){this.callbacks.push({time:0,fn})}
    fx(x:number,y:number,kind:'coin'|'water'|'star'|'flower',count:number){
        const key=kind==='water'?'drop':kind
        if(this.calm)count=Math.ceil(count*.2)
        for(let i=0;i<count&&this.particles.length<128;i++){
            let n=this.pool.pop()
            if(!n)n=this.img(this.layer,key,x,y,40,40)
            else {this.swap(n,key);this.pos(n,x,y);n.active=true}
            this.alpha(n,254);this.scale(n,.34);n.angle=0
            const angle=this.rand()*6.283,s=98+this.rand()*295,g=kind==='star'?186:792
            this.particles.push({node:n,kind,x,y,vx:Math.cos(angle)*s,vy:Math.sin(angle)*s-g*.29,g,life:(kind==='coin'?.79:kind==='star'?.65:.64)+this.rand()*.64,t:0,rot:this.rand()*560-280})
        }
    }
    step(dt:number){
        this.audio.step(dt)
        // The title page is a quiet place to prepare the painted cast.
        if(this.warming&&this.root?.name==='Title'&&(this.warmth+=dt)>.1){
            this.warmth=0
            this.warming=this.cast.warm(this.root,key=>this.frames.get(key)!.texture as Texture2D)
        }
        // The incoming actor's first cue should be visible after the curtain.
        // The crossing itself uses Cocos tweens independent of this clock.
        const frame=dt
        if(this.revealDelay>0){
            this.revealDelay-=frame
            dt=Math.max(0,-this.revealDelay)
        }
        const current=this.root
        const pending=this.timers
        this.timers=[]
        for(const t of pending){if((t.time-=dt)<=0)t.fn();else this.timers.push(t);if(current!==this.root)break}
        const count=this.callbacks.length
        for(let i=0;i<count&&current===this.root;i++){
            const cb=this.callbacks[i];cb.fn(dt,cb.time+=dt)
        }
        this.cast.step(dt)
        for(let i=this.fading.length-1;i>=0;i--){
            const f=this.fading[i],v=(f.age+=frame)/f.life
            if(!isValid(f.n,true)||v>=1){
                this.remove(f.n);this.fading.splice(i,1)
                continue
            }
            const ease=1-(1-v)**3
            if(!this.calm){
                this.scale(f.n,1-f.size+f.size*ease)
                f.n.angle=f.turn*v
            }
            this.alpha(f.n,f.strength*Math.min(1,v/.16)*(1-Math.max(0,(v-.19)/.81))**1.35)
        }
        for(let i=this.particles.length-1;i>=0;i--){
            const p=this.particles[i],u=(p.t+=dt)/p.life
            if(u>=1){p.node.active=false;this.pool.push(p.node);this.particles.splice(i,1);continue}
            p.x+=dt*p.vx;p.y+=dt*(p.vy+.5*p.g*dt);p.vy+=dt*p.g
            const s=(p.kind==='coin'?1.25:p.kind==='star'?.69:.78)*Math.sin(Math.PI*(u*.84+.16))**.5
            this.pos(p.node,p.x,p.y);this.alpha(p.node,Math.min(255,800*(1-u)))
            this.scale(p.node,s*(p.kind==='coin'?.14+.86*Math.abs(Math.cos((11+Math.abs(p.rot)*.018)*u)):1),s);p.node.angle=p.kind==='water'?Math.atan2(p.vx,p.vy)*180/Math.PI:p.rot*u
        }
    }
}
