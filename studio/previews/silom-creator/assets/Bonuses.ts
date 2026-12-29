import {Node,Sprite,Color} from 'cc'
import {Kit} from './Kit'
import {PRIZES,WHEEL,BUY_OPTIONS} from './Rules'
import {Stagecraft,who} from './Stagecraft'

const names = ['MINI','MINOR','MAJOR','GRAND']
const colors = ['green','blue','violet','red']
const gold = '#fff2a0', ice = '#8cffff', pale = '#ffffff'
const tierInk = ['#79ffd4',ice,'#ffbefd',gold]
const skins = ['red','blue','green']
const ink:Record<string,string>={red:'#ff4273',blue:'#55dfff',violet:'#e789ff',orange:'#ffca36',green:'#30ffc0'}
function tint(sprite:Node,col:string){
    sprite.getComponent(Sprite)!.color=new Color().fromHEX(col)
    return sprite
}
const pi = Math.PI
const clip = (v:number) => Math.max(0,Math.min(1,v))
const smooth = (t:number) => t*t*(3-2*t)
const out = (t:number) => 1-(1-t)**3
const add = (values:number[]) => values.reduce((c,v)=>c+Math.round(v*100),0)/100
const seq = <T>(n:number,fn:(i:number)=>T) => Array.from({length:n},(_,i)=>fn(i))

// The Cocos clock owns every movement and sound. Effects may be skipped at
// any point without changing the immutable spin or purchase selected by Rules.
class Sequence {
    t=0
    open=true
    jobs:Array<{start:number,duration:number,frame:(u:number)=>void}>=[]
    constructor(readonly k:Kit,readonly exit:()=>void){
        k.tick(dt=>{
            if(!this.open)return
            // Give contact light, the reaction and the readable hold separate
            // beats. Timing only affects this scene, never the committed result.
            this.t+=dt*(k.calm?1.7:.8)
            // Keep callbacks queued during this frame for the next tick.
            const jobs=this.jobs
            this.jobs=[]
            for(const job of jobs){
                if(!this.open)return
                const u=this.t-job.start
                if(u>=0)job.frame(job.duration?clip(u/job.duration):1)
                if(u<job.duration)this.jobs.push(job)
            }
        })
    }
    run(delay:number,duration:number,frame:(u:number)=>void){
        this.jobs.push({start:this.t+delay,duration,frame})
    }
    wait(delay:number,fn:()=>void){this.run(delay,0,fn)}
    finish(){
        if(!this.open)return
        this.open=false
        this.jobs=[]
        this.exit()
    }
    flash(x:number,y:number,skin:string,size=116){
        const k=this.k
        if(k.calm)return
        const ring=k.radiance(k.root,x,y,size,size,ink[skin],1)
        const light=k.radiance(k.root,x,y,size*1.5,size*1.4,ink[skin])
        const shine=k.radiance(k.root,x,y,size*.69,size*.69,gold,2)
        k.scale(shine,0)
        k.scale(ring,.38)
        k.alpha(light,80)
        this.run(0,.59,u=>{
            const spread=out(clip(u/.8))
            k.scale(ring,.38+spread*1.17)
            k.alpha(ring,245*(1-u*u))
            k.alpha(light,Math.min(130,50+460*u)*clip((1-u)*1.4)**2)
            k.scale(light,.65+spread*.54)
            k.pos(shine,x+size*.31*spread,y-size*.25*spread)
            shine.angle=82*u
            k.scale(shine,Math.sin(pi*out(u)))
            if(u===1){k.remove(ring);k.remove(shine);k.remove(light)}
        })
    }
    // A luminous bead follows a parabolic jet. On landing, the caller updates
    // the corresponding amount or counter exactly once.
    jet(x:number,y:number,X:number,Y:number,label:string,skin:string,arrive:()=>void,time=.54){
        const k=this.k, sparks=k.group(k.root,'Fountain')
        const trail=seq(k.calm?0:label?6:4,i=>{
            const width=(label?62:46)-i*6
            const pool=k.radiance(sparks,x,y,width,width,ink[skin])
            k.alpha(pool,0)
            if(i%3===0)k.img(pool,'star',0,0,width*.38,width*.38)
            return pool
        })
        const orb=k.group(sparks,'Water jet',x,y)
        k.scale(orb,.48)
        k.radiance(orb,0,0,112,112,ink[skin])
        if(label){
            k.img(orb,skin,0,0,116,58)
            k.label(orb,label,0,0,31,99,gold)
        }else k.img(orb,skin==='orange'?'coin':'bubble',0,0,52,52)
        const arc=Math.min(111,Math.abs(X-x)*.20+Math.abs(Y-y)*.10)
        const bend=Math.abs(Y-y)>270?(X>375?1:-1)*Math.min(65,X*.45,(750-X)*.45):0
        const point=(n:Node,q:number)=>k.pos(n,x+(X-x)*q+bend*Math.sin(pi*q),y+(Y-y)*q-arc*4*q*(1-q))
        this.run(0,time,u=>{
            point(orb,smooth(u))
            trail.forEach((p,j)=>{
                point(p,smooth(clip(u-(j+1)*.036)))
                k.alpha(p,(200-22*j)*Math.sin(pi*u))
            })
            k.scale(orb,.48+.64*Math.sin(pi*u))
            if(u===1){
                k.remove(sparks)
                if(label)this.flash(X,Y,skin,130)
                k.fx(X,Y,label?'star':skin==='orange'?'coin':'water',label?8:3)
                arrive()
            }
        })
    }
    enter(node:Node,delay=0,duration=.46){
        this.k.scale(node,.001)
        this.run(delay,duration,t=>this.k.scale(node,.001+.999*out(t)))
    }
    pulse(node:Node){
        this.run(0,.39,u=>this.k.scale(node,1+.09*Math.sin(pi*u)))
    }
}

// Full-body actors stand in for the waist-up rigs wherever nothing hides the
// lower half. A cue plays the host's own power, a cheer or a longer party.
const power=['pour','spray','fire'],waiting=['offer','idle','aim']
type Host={play:(motion:string)=>void}

export class Bonuses {
    private craft:Stagecraft
    private hosts=new WeakMap<Node,Host>()
    constructor(private k:Kit){this.craft=new Stagecraft(k)}
    private act(n:Node,motion:string){this.hosts.get(n)?.play(motion)}
    // The feet stay on one line. Every squash and hop works from there.
    private stand(s:Sequence,parent:Node,i:number,x:number,foot:number,size:number){
        const k=this.k,node=k.player(parent,i,x,foot-size*.03,size*.93,waiting[i])
        let rest=0,idle=4
        this.hosts.set(node,{play:motion=>{
            if(k.calm)return
            const party=motion==='Celebrate'||motion==='Jackpot'
            if(party){k.program(node,motion==='Jackpot'?[['star',1.3],['jump',1.12]]:[['dance',9]]);rest=s.t+2.6}
            else {
                if(rest)k.act(node,waiting[i])
                rest=0
                k.act(node,/Cast|Boost|Refill|Draw/.test(motion)?power[i]:motion==='Triumph'?'star':motion==='Cheer'?'wave':motion==='Catch'?'hop':'wow')
            }
            idle=s.t+5.5
            this.cheer(s,node,motion,i,x,foot,size)
        }})
        k.tick(()=>{
            if(!s.open||k.calm)return
            if(rest&&s.t>rest){rest=0;k.act(node,waiting[i])}
            // A quiet host greets the player now and then.
            if(!rest&&s.t>idle){idle=s.t+6.5;k.act(node,['wai','wave','wave'][i])}
        })
        return node
    }
    // What the host throws tells the moment: coins for a win, water for a shot,
    // petals from Mali. It flies up behind the host, never across a face.
    private cheer(s:Sequence,node:Node,motion:string,i:number,x:number,foot:number,size:number){
        const k=this.k,win=/Triumph|Celebrate|Jackpot/.test(motion)
        if(k.calm||!win&&!/Cast|Boost|Refill|Cheer/.test(motion))return
        const layer=k.group(node.parent!,'HostSplash')
        layer.setSiblingIndex(node.getSiblingIndex())
        const f=this.craft.fountain(layer,win?'coin':i===0?'flower':'drop',win?16:11,x,foot-size*.45,{vx:size*1.15,vy:size*2.3,life:1,spread:.25,size:size*.15,seed:s.t*10})
        // The host's own water: from the bowl, the trunk or the blaster itself.
        const shot=/Cast|Boost|Refill/.test(motion),front=k.group(node.parent!,'HostWater')
        // It flies behind everyone, so it never lands on a neighbour's face.
        front.setSiblingIndex(node.parent!.children.findIndex(n=>this.hosts.has(n)))
        const from=()=>i===0?k.spot(node,'propN',40,-50):i===1?k.spot(node,'trunk5',0,40):k.spot(node,'propN',225,-67)
        const jet=shot?this.craft.jet(front,from,x+size*1.02,foot-size*(i===1?.62:.3),size*(i===2?.08:.3),i===2?.03:.3,.34,size/500):()=>{}
        const ring=this.craft.ring(layer,x,foot-size*.45,size*.85,0,.55,ink[skins[i]])
        f.launch(0)
        s.run(0,1.3,u=>{f.draw(u*1.3);ring(u*1.3);jet(u*1.3);if(u===1){k.remove(layer);k.remove(front)}})
    }
    private sky(s:Sequence,i:number){
        const k=this.k,bg=k.group(k.root,'Festival sky')
        k.img(bg,'scene'+i,375,667,750,1334)
        k.rect(bg,375,667,750,1334,['#580927','#051663','#003946'][i],0,120)
        k.alpha(k.radiance(bg,375,260,620,560,'#ffd98a'),80)
        k.img(bg,'splash',375,1140,750,400)
        const sparks=seq(k.calm?4:10,j=>k.img(bg,j%4?'star':'flower',0,0,j%4?26:57,j%4?26:53))
        k.tick(()=>{
            if(!s.open||k.calm)return
            sparks.forEach((n,j)=>{
                const u=(s.t*(.09+j%3*.021)+j*.32)%1
                k.pos(n,(j*163)%742+15*Math.sin(j+u*6),1348-1320*u)
                k.alpha(n,210*Math.sin(pi*u))
                n.angle=s.t*(j%2?20:-20)
            })
        })
    }
    private title(parent:Node,title:string,x:number,y:number,size:number,w:number){
        const k=this.k
        k.label(parent,title,x,y+6,size,w,'#b23506','#130935',8)
        k.label(parent,title,x,y,size,w,gold,'#92230b',4)
    }
    shop(credit:number, confirm:(option:number)=>void, cancel:()=>void){
        const k=this.k,root=k.root
        let selection=-1,locked=false
        const s=new Sequence(k,cancel)
        this.sky(s,1)
        const line=k.group(root,'Offers'),check=k.group(root,'Review purchase')
        const stars:Node[]=[]
        // The three stand knee-deep in the gold bank.
        for(const i of [0,2,1]){
            const hero=this.stand(s,root,i,375+(i-1)*222,i===1?372:392,i===1?270:250)
            stars[i]=hero
            s.enter(hero,.075*i)
        }
        // Chang's water arches behind the title, never over it.
        this.title(root,'BUY BONUS',375,78,84,545)
        k.img(root,'goldBank',375,393,750,132)
        k.rect(root,375,458,750,11,'#7f3405',4)
        k.rect(root,375,454,750,6,'#ffda49',3)
        k.rect(root,375,451,750,2,'#fffab7')
        const glints=seq(5,j=>k.img(root,'star',64+j*156,399+21*Math.sin(j*.9),51,51))
        k.tick(()=>{
            if(!k.calm&&s.open)glints.forEach((n,i)=>k.scale(n,.13+.76*Math.max(0,Math.sin(s.t*3-i*1.68))))
        })
        // While the player decides, the three take turns showing off their power.
        let turn=0
        k.tick(()=>{
            if(k.calm||!s.open||s.t<1.4+turn*1.9)return
            this.act(stars[[1,0,2][turn%3]],turn%2?'Boost':'Cast')
            turn++
        })
        // Cards overlap the lower robe edge so the cast stands behind them.
        line.setSiblingIndex(root.children.length-1)
        check.setSiblingIndex(root.children.length-1)
        const back=()=>{
            if(!s.open||locked)return
            if(selection===-1){s.finish();return}
            line.active=true
            check.active=false
            selection=-1
            s.run(0,.2,t=>k.alpha(line,t*255))
        }
        k.button(root,'shopClose','X',684,75,86,79,back,'blue',39)
        const choices=['1 RANDOM POWER','ALL 3 POWERS']
        const choice=k.label(check,'',375,548,55,609,gold)
        const values=['BALANCE','BONUS COST','AFTER PURCHASE'].map((label,j)=>{
            const y=655+j*95
            k.img(check,j===2?'blue':'navy',375,y,622,88)
            k.label(check,label,238,y,29,283,j===2?gold:ice)
            return k.label(check,'',521,y,40,273)
        })
        k.button(check,'shopBack','BACK',203,982,245,99,back,'blue',38)
        k.button(check,'shopConfirm','CONFIRM',501,982,310,99,()=>{
            if(!s.open||locked||selection<0||BUY_OPTIONS[selection].cost>credit)return
            locked=true
            s.open=false
            confirm(selection)
        },'green',39)
        check.active=false
        const select=(i:number)=>{
            const cost=BUY_OPTIONS[i].cost
            if(locked||!s.open||selection>=0||cost>credit)return
            selection=i
            line.active=false
            check.active=true
            k.text(choice,choices[i])
            ;[credit,cost,credit-cost].forEach((v,j)=>k.text(values[j],(j===1?'- ':'')+k.fmt(v)))
            stars.forEach(n=>this.act(n,i?'Cheer':'Ready'))
            s.flash(375,430,i?'orange':'blue',184)
            k.sound('bubble')
            k.alpha(check,0);s.run(0,.21,t=>k.alpha(check,t*255))
        }
        for(const i of [0,1]){
            const x=199+352*i,skin=i?'red':'blue',cost=BUY_OPTIONS[i].cost
            const card=k.group(line,'shopOffer'+i,x,742,337,605)
            k.rect(card,0,0,337,605,'#703403',37)
            k.rect(card,0,-2,331,599,'#ffdb62',34)
            k.rect(card,0,-2,320,588,i?'#950c36':'#073697',29)
            k.rect(card,0,-128,306,318,i?'#b41d41':'#1254b0',24)
            k.img(card,'glow',0,-196,305,237)
            for(let j=0;j<3;j++){
                const medal=k.img(card,'medal'+j,(j-1)*92,-194,j===1&&!i?135:98,j===1&&!i?135:98)
                medal.angle=(1-j)*12
                s.enter(medal,.23+.06*j)
            }
            if(!i)k.label(card,'?',0,-193,86,114,gold,'#4b124e',7)
            this.title(card,i?'ALL 3':'1 RANDOM',0,-82,47,292)
            this.title(card,i?'POWERS':'POWER',0,-29,54,292)
            k.label(card,i?'3 BOARDS  /  5 SPINS':'1 STARTING COIN',0,49,29,290,pale)
            k.label(card,i?'3 COINS PER BOARD':'PER BOARD',0,86,29,290,ice)
            k.label(card,k.fmt(cost),0,151,57,296,gold,'#66241e',5)
            k.img(card,credit>=cost?skin:'navy',0,234,275,84)
            k.label(card,credit>=cost?'SELECT':'LOW CREDIT',0,232,36,245)
            k.hit(card,()=>select(i))
            s.enter(card,.11*i,.34)
        }
        ;['x2 / x3 / x4','1 - 3 BOARDS','5 RESPINS'].forEach((v,i)=>{
            const x=148+227*i
            k.img(root,skins[i],x,1107,222,74)
            k.label(root,v,x,1105,29,200)
        })
        k.img(root,'navy',375,1212,665,85)
        k.label(root,'DEMO CREDITS   '+k.fmt(credit),375,1210,36,619,gold)
        k.label(root,'You keep all collected gold',375,1284,27,680)
    }

    play(plan:any, practice:boolean, done:()=>void){
        const k=this.k,n=plan.index,s=new Sequence(k,done)
        this.sky(s,n)
        this.title(k.root,['PICK BONUS','FREE GAMES','HOLD & SPIN'][n],375,70,57,419)
        k.label(k.root,practice?'PRACTICE':'BONUS',85,68,25,143,ice)
        k.button(k.root,'bonusSkip','SHOW TOTAL',659,68,160,73,()=>s.finish(),'navy',23)
        // A festival float carries the host above the board.
        k.still(k.root,'float',375,412,440)
        const actor=this.stand(s,k.root,n,375,397,268)
        s.enter(actor)
        if(n===0)this.pick(s,plan,actor)
        if(n===1)this.wheel(s,plan,actor)
        if(n===2){
            const hosts:Node[]=[]
            hosts[n]=actor
            this.locks(s,plan,false,hosts)
        }
    }

    private pick(s:Sequence,plan:any,actor:Node){
        const k=this.k,root=k.root
        const seen=[0,0,0,0],picked=new Map<number,number>()
        const prizes=names.map((title,i)=>{
            const tile=k.group(root,title,114+i*174,493)
            const aura=k.radiance(tile,0,0,296,249,tierInk[i])
            aura.active=false
            k.img(tile,colors[i],0,0,176,132)
            k.label(tile,title,0,-32,29,152)
            k.label(tile,String(PRIZES[i]),0,5,42,150,gold)
            const pips=seq(3,j=>{
                k.rect(tile,(j-1)*33,42,22,22,'#280c42',11)
                const star=k.img(tile,'star',(j-1)*33,42,40,40)
                star.active=false
                return star
            })
            return {tile,pips,aura}
        })
        k.img(root,'navy',375,605,508,74)
        const hint=k.label(root,'MATCH 3 TO WIN',375,603,34,455,gold)
        const foot=k.label(root,'Choose a water bowl',375,1227,43,655)
        let cursor=0,busy=false
        this.act(actor,'Draw')
        s.wait(.28,()=>{this.act(actor,'Cast');k.sound('spray')})
        const bowls=seq(12,i=>{
            const x=122+169*(i%4),y=737+169*Math.floor(i/4)
            const node=k.group(root,'pick'+i,x,y,162,161)
            const glow=k.radiance(node,0,0,227,196,'#ffab45')
            k.alpha(glow,123)
            const well=tint(k.img(node,'ring',0,60,148,41),'#fff5af')
            k.alpha(well,151)
            const bowl=k.img(node,'bowl',0,0,155,150)
            const glint=k.img(bowl,'star',37,-23,45,45)
            k.hit(node,()=>choose(i))
            const delay=.16+Math.floor(i/4)*.125+.048*(i%4)
            s.enter(node,delay,.4)
            if(i%4===1)s.wait(delay+.22,()=>{k.sound('bubble');s.flash(x+82,y+49,'orange',136)})
            return {x,y,node,bowl,glint,glow,well,delay}
        })
        let complete=false
        k.tick(()=>{
            if(!s.open||complete||k.calm)return
            prizes.forEach(({aura},i)=>{if(aura.active)k.alpha(aura,181+65*Math.sin(s.t*3+i))})
            bowls.forEach(({bowl,glint,glow,well},i)=>{
                if(picked.has(i))return
                const wave=2.8*s.t-i*.65
                k.alpha(glow,117+53*Math.sin(wave))
                k.scale(well,1+.12*Math.cos(wave))
                k.pos(bowl,0,4*Math.sin(wave))
                k.scale(glint,Math.max(0,Math.sin(wave*.65))**7)
            })
        })
        const reveal=(i:number,p:number,muted=false)=>{
            const {node,bowl,glow,well}=bowls[i]
            bowl.active=false
            well.active=false
            tint(glow,tierInk[p]);k.alpha(glow,220)
            k.img(node,'coin',0,0,150,150)
            k.img(node,colors[p],0,-17,144,53)
            k.label(node,names[p],0,-18,28,130,tierInk[p])
            k.label(node,String(PRIZES[p]),0,30,39,130,pale,'#732203',4)
            if(muted)k.alpha(node,120)
            s.run(0,.16,u=>k.scale(node,.02+.98*out(u),1))
        }
        const choose=(i:number)=>{
            if(busy||!s.open||picked.has(i)||s.t<bowls[i].delay+.31)return
            busy=true
            const p=plan.reveals[cursor++],{node,x,y}=bowls[i]
            picked.set(i,p)
            const count=++seen[p],target=prizes[p]
            k.sound('bowl')
            this.act(actor,['','Catch','Draw','Boost'][count])
            s.run(0,.19,u=>k.scale(node,1-.98*u*u,1))
            s.wait(.19,()=>{
                reveal(i,p)
                s.flash(x,y,colors[p],170)
                k.fx(x,y,'flower',7)
                s.jet(x,y,114+p*174+(count-2)*33,535,'',colors[p],()=>{
                    target.pips[count-1].active=true
                    target.aura.active=count>=2
                    s.flash(114+p*174+(count-2)*33,535,colors[p],80)
                    s.pulse(target.tile)
                    k.sound(count===3?'win':'coin',count/3)
                    if(count<3){
                        busy=false
                        if(count===2)this.act(actor,'Cheer')
                        k.text(foot,seen.includes(2)?'Find the third match':'Pick another bowl')
                        return
                    }
                    complete=true
                    this.act(actor,p>=2?'Jackpot':'Triumph')
                    k.burst('Bloom',114+p*174,493)
                    k.text(hint,'THREE MATCHES!')
                    k.text(foot,names[p]+'  '+k.fmt(plan.total))
                    let n=0
                    bowls.forEach(({node,x,y},j)=>{
                        if(!picked.has(j))reveal(j,plan.reveals[cursor++],true)
                        else if(picked.get(j)!==p)k.alpha(node,110)
                        else s.wait(.13*n++,()=>{
                            s.pulse(node)
                            k.fx(x,y,'coin',10)
                            s.jet(x,y,375,1227,'','orange',()=>s.pulse(foot))
                        })
                    })
                    s.wait(1.8,()=>s.finish())
                },.45)
            })
        }
    }

    private wheel(s:Sequence,plan:any,actor:Node){
        const k=this.k
        const panel=k.group(k.root,'Wheel')
        const spin=k.group(panel,'wheelSpin',375,855,625,625)
        const disc=k.group(spin,'Wheel rotor')
        k.img(disc,'wheel',0,0,640,640)
        // Every number is part of its sector and turns with it.
        const faces=WHEEL.map((n,i)=>{
            const a=i*pi/6
            const face=k.label(disc,String(n),214*Math.sin(a),-214*Math.cos(a),n===20?68:60,110,n===20?'#fffbe0':pale,n===20?'#8a3a00':'#3a0626',5)
            face.angle=-i*30
            return face
        })
        const lamps=seq(12,i=>k.radiance(spin,298*Math.sin((i+.5)*pi/6),-298*Math.cos((i+.5)*pi/6),62,62,'#fff0b0'))
        const lockLight=k.radiance(spin,0,-214,200,230,'#ffd742')
        k.alpha(lockLight,0)
        k.img(spin,'hub',0,0,190,190)
        const hub=k.label(spin,'SPIN',0,0,56,140,gold,'#7a0620',5)
        k.img(panel,'red',375,487,513,80)
        const hint=k.label(panel,'SPIN FOR FREE GAMES',375,485,36,470)
        k.img(panel,'needle',375,560,72,92)
        const prompt=k.group(panel,'Prompt',375,1246)
        k.img(prompt,'navy',0,0,470,72)
        k.label(prompt,'TAP THE WHEEL TO SPIN',0,-1,32,420,gold)
        s.enter(spin,0,.79)
        s.wait(.34,()=>{if(!started){this.act(actor,'Cast');k.sound('rush')}})
        s.wait(.69,()=>{if(!started)s.flash(375,565,'orange',146)})
        let started=false,settled=false,last=-1
        k.tick(()=>{
            if(!s.open||settled)return
            if(k.calm)return
            const beat=Math.floor(s.t*(started?5:2.6))
            lamps.forEach((n,i)=>{
                k.alpha(n,(i+beat)%2?210:40)
            })
        })
        k.hit(spin,()=>{
            if(started||s.t<.25||!s.open)return
            started=true
            k.remove(prompt)
            k.sound('wheel')
            this.act(actor,'Cast')
            const distance=(k.calm?360:1440)-plan.sector*30
            s.run(0,2.78,u=>{
                const degrees=distance*out(u)
                disc.angle=-degrees
                const index=Math.round(degrees/30)
                if(last!==index){
                    last=index
                    // Each click follows an actual sector crossing as the wheel coasts.
                    if(u>.21&&!k.calm)k.sound('stop')
                    if(u>.59)s.flash(375,563,'orange',76)
                }
            })
            s.wait(2.05,()=>this.act(actor,'Draw'))
            s.wait(2.78,()=>{
                settled=true
                k.alpha(lockLight,170)
                this.act(actor,plan.turns.length>=15?'Triumph':'Boost')
                k.text(hint,plan.turns.length+' FREE GAMES!')
                k.text(hub,String(plan.turns.length))
                s.pulse(faces[plan.sector]);s.pulse(hub)
                k.sound('win')
                s.flash(375,645,'orange',174)
                k.fx(375,635,'water',26)
                k.burst('Launch',375,855)
                lamps.forEach(n=>k.alpha(n,200))
                s.wait(.68,()=>{this.act(actor,'Cast');k.sound('spray');k.fx(375,855,'water',26)})
                s.run(.91,.45,u=>k.scale(spin,1-.99*smooth(u)))
                s.wait(1.4,()=>{
                    k.remove(panel)
                    this.free(s,plan,actor)
                })
            })
        })
    }

    private free(s:Sequence,plan:any,actor:Node){
        const k=this.k,root=k.root
        k.img(root,'blue',375,450,693,110)
        k.label(root,'FREE GAMES LEFT',202,425,24,275,ice)
        k.label(root,'TOTAL WIN',537,425,24,275,ice)
        const left=k.label(root,'',202,468,41,277)
        const total=k.label(root,'0.00',537,468,41,284,gold)
        const caption=k.img(root,'navy',375,1173,680,86)
        const msg=k.label(root,'',375,1172,32,623)
        const gainLabel=k.label(root,'',375,1263,54,617,gold,'#8c3504',6)
        let shown=0
        const next=(n:number)=>{
            if(n>=plan.turns.length){s.finish();return}
            const turn=plan.turns[n],rows=turn.rows
            k.text(msg,'CONNECT BUBBLES FROM REEL 2')
            k.text(left,(plan.turns.length-n)+' / '+plan.turns.length)
            k.text(gainLabel,'')
            this.act(actor,turn.stacked?'Cast':'Ready')
            k.sound('spin')
            const board=k.group(root,'High tide '+rows)
            const h=Math.min(142,552/rows),height=h*rows,base=rows===3?1070:1082
            const route:Array<{x:number,y:number,v:number,node:Node}>=[]
            const rise=turn.stacked?.53:0,stop=.52+rise
            // The metal edge keeps one thickness at every height, and the
            // window stops at its inner side so no symbol crosses it.
            const frame=k.framed(board,375,base-height/2,750,height+52)
            const window=k.mask(board,375,base-height/2,692,height)
            // Moving and landed symbols share one size per board.
            const size=Math.min(112,h*.86)
            const glyph=(parent:Node,key:string,y:number)=>k.img(parent,key,0,y,size*1.097,size)
            const sea=k.group(window,'Tide',0,height/2)
            // Keep coins and the elephant round as the water rises. Change
            // the visible window, never the aspect ratio of the artwork.
            if(turn.stacked){
                const change=(u:number)=>{
                    const first=rows>6?6/rows:1
                    const initial=Math.min(1,398/height)
                    const q=initial+(first-initial)*smooth(clip(u/(rows>6?.61:1)))+(1-first)*smooth(clip((u-.63)/.37))
                    k.pos(frame,375,base-height*q/2);k.reframe(frame,750,height*q+52)
                    k.pos(window,375,base-height*q/2);k.scale(window,1,q)
                    k.scale(sea,1,1/q)
                }
                change(0)
                s.run(.27,rise,change)
            }
            let paidWays=false
            for(let c=0;c<5;c++){
                const x=101+c*137
                const column=k.group(sea,'Reel '+(c+1),x-375,0)
                const wait=.086*c
                if(!c&&turn.stacked){
                    const large=k.group(column,'Tide keeper',0,-height/2)
                    tint(k.img(large,'glow',0,0,179,height),ice)
                    const medallion=k.img(large,'medal1',0,-50,126,126)
                    s.run(.17,.37,t=>k.pos(medallion,0,30-80*out(t)))
                    k.label(large,'HIGH TIDE',0,34,26,126,ice)
                    k.label(large,rows+' ROWS',0,72,32,126,gold)
                    seq(turn.drops,j=>k.img(large,'bubble',35*(j-(turn.drops-1)/2),118,35,35))
                    s.wait(.52,()=>{
                        k.sound('spray')
                        this.act(actor,'Boost')
                        k.fx(x,base-height/2,'water',12)
                        s.flash(x,base-height/2-50,'blue',162)
                    })
                    continue
                }
                // A passing strip fills the board all the way to the first
                // confirmed stop. These symbols cannot generate a payout.
                const icons=['duck','K','flower','Q','ball','A','glasses','J']
                const passing=k.group(column,'Passing symbols')
                const rolling=seq(rows,r=>{
                    return glyph(passing,icons[(r+3*c+n)%icons.length],(r+.5)*h)
                })
                k.pos(column,x-375,-height)
                turn.columns[c].forEach((v:any,r:number)=>{
                    const y=-(rows-r-.5)*h
                    const slot=k.group(column,'Cell '+r,0,y)
                    const hit=turn.hits[c][r],way=turn.waysCells.includes(r*5+c)
                    if(hit||way){
                        const aura=k.radiance(slot,0,0,186,h*1.61,hit?ink.violet:ink.orange)
                        aura.active=false
                        s.wait(stop+wait,()=>{aura.active=true})
                    }
                    if(typeof v==='number'){
                        const tier=PRIZES.indexOf(v)
                        k.img(slot,'bubble',0,0,size,size)
                        if(tier>=0)k.label(slot,names[tier],0,-size*.15,Math.min(23,size*.23),size,tierInk[tier])
                        k.label(slot,String(v),0,tier>=0?size*.13:0,Math.min(41,size*.36),size,gold)
                    }else{
                        rolling.push(glyph(slot,v,0))
                    }
                    if(hit||way){
                        const credit=hit?v:!paidWays?turn.waysGain:0
                        if(way)paidWays=true
                        route.push({x,y:y+base,v:credit,node:slot})
                    }
                    s.wait(stop+wait+.12,()=>{
                        if(hit||way)tint(k.img(slot,'ring',0,0,size*1.22,size*1.22),gold)
                        else if(typeof v==='number'||turn.gain>0)k.alpha(slot,112)
                    })
                })
                s.run(0,stop+wait,u=>{
                    const shift=smooth(u)
                    k.pos(column,x-375,height*(shift-1))
                    rolling.forEach(icon=>k.streak(icon,.87*Math.sin(pi*u)))
                    if(u===1)k.remove(passing)
                })
                s.wait(stop+wait-.04,()=>k.sound('stop'+(c+1)))
            }
            s.wait(.34,()=>k.text(left,plan.turns.length-n-1+' / '+plan.turns.length))
            s.wait(stop+.53,()=>{
                const {gain,waysGain}=turn
                const bubbles=(Math.round(gain*100)-Math.round(waysGain*100))/100
                const detail=[waysGain?'WAYS +'+k.fmt(waysGain):'',bubbles?'BUBBLES +'+k.fmt(bubbles):''].filter(Boolean)
                k.text(msg,detail.join('  /  ')||'NO CHAIN THIS TIME')
                if(!gain){s.wait(.42,()=>{k.remove(board);next(n+1)});return}
                this.act(actor,gain>=360?'Jackpot':gain>=90?'Celebrate':gain>=9?'Cheer':'Catch')
                k.sound(gain>=45?'rankup':'medal')
                k.text(gainLabel,'+'+k.fmt(gain))
                s.enter(gainLabel,0,.26)
                const span=Math.min(.82,(route.length-1)*.089)
                const end=add([shown,gain])
                route.forEach((piece,j)=>s.wait(span*j/Math.max(1,route.length-1),()=>{
                    s.pulse(piece.node)
                    s.jet(piece.x,piece.y,537,468,'','violet',()=>{
                        if(piece.v){
                            shown=add([shown,piece.v])
                            k.text(total,k.fmt(shown))
                            k.sound('coin',(j+1)/route.length)
                        }
                    })
                }))
                s.wait(span+.71,()=>{
                    shown=end
                    k.text(total,k.fmt(shown))
                    s.flash(537,468,'orange',140)
                    s.pulse(total)
                    if(gain>=45){
                        k.fx(157,1245,'coin',gain>=135?13:6)
                        k.fx(593,1245,'coin',gain>=135?13:6)
                        k.sound('pour')
                    }
                })
                s.wait(span+(gain>=45?1.43:1.15),()=>{k.remove(board);next(n+1)})
            })
        }
        next(0)
    }

    purchased(plan:any,done:()=>void){
        const k=this.k,s=new Sequence(k,done),leader=plan.powers.includes(1)?1:plan.powers[0]
        this.sky(s,leader)
        const splash=k.group(k.root,'powerContinue',375,667,750,1334)
        const actors:Node[]=[]
        const trio=plan.powers.length===3
        const jets=[[-338,.3],[338,.38]].map(([x,at])=>this.craft.geyser(splash,x,60,640,at,1.6))
        const glass=this.craft.lens(k.group(splash,'Glass',-375,-667),.5,150,640,14)
        const cast=k.still(splash,trio?'trio-mega':'pose-'+who[leader]+'-big',0,-318,720,560)
        s.enter(cast,0,.49)
        s.wait(.34,()=>k.jolt(cast,1.3))
        s.run(0,2.4,u=>{jets.forEach(draw=>draw(u*2.4));glass(u*2.4)})
        k.img(splash,skins[leader],0,10,628,106)
        k.label(splash,trio?'ALL THREE POWERS':'POWER REVEALED',0,8,52,577)
        const title=trio?'SPLASH TRIO':['MULTIPLIER','EXTRA BOARDS','5 RESPINS'][leader]
        this.title(splash,title,0,144,91,674)
        const count=plan.boards.length
        k.label(splash,count+' BOARD'+(count===1?'':'S')+'   /   '+plan.maxSpins+' RESPINS',0,291,47,650,gold)
        k.img(splash,'green',0,474,457,100)
        k.label(splash,'TAP TO CONTINUE',0,472,40,396)
        let playing=false
        k.sound('rush')
        const start=()=>{
            if(playing||!s.open||s.t<.42)return
            playing=true
            // Cancel the staggered entrances if the reveal was tapped early.
            s.jobs=[]
            k.remove(splash)
            const yy=[0,220,175,101][count],ww=[0,330,276,164][count]
            plan.powers.forEach((p:number)=>{
                const x=trio?136+p*239:375
                const foot=yy+ww*.54-24
                actors[p]=this.stand(s,k.root,p,x,foot,Math.min(foot-22,ww*1.12))
                s.enter(actors[p],.07*p,.46)
                const name=['x2 / x3 / x4',count+' BOARD'+(count===1?'':'S'),'5 RESPINS'][p]
                k.img(k.root,skins[p],x,yy+ww*.54,Math.max(228,ww),65)
                k.label(k.root,name,x,yy+ww*.54,29,204,gold)
            })
            this.locks(s,plan,true,actors)
        }
        s.wait(.69,()=>{
            if(!playing){
                k.sound('impact')
                k.fx(70,1010,'water',16);k.fx(680,1010,'water',16)
            }
        })
        k.hit(splash,start)
        s.wait(1.98,start)
    }

    // Both games use row-major coordinates. A respin advances all unfinished
    // boards in parallel, then applies each board's own refill and multiplier.
    private locks(s:Sequence,plan:any,paid:boolean,actors:Node[]){
        const k=this.k,root=k.root
        const data:any[]=paid?plan.boards:[plan]
        const count=data.length,solo=count===1,max=paid?plan.maxSpins:3
        const lead=paid?(plan.powers.includes(1)?1:plan.powers[0]):2
        const act=(p:number,m:string)=>this.act(actors[p]||actors[lead],m)
        const source=(p:number)=>paid&&plan.powers.length===3?136+239*p:375
        const originY=paid?[0,318,247,148][count]:357
        const w=solo?137:110,h=[0,136,97,81][count]
        const dim=Math.min(w,h)*.98
        let round=0,busy=true,auto=false,ever=false,ending=false
        k.alpha(k.radiance(root,177,1181,430,190,'#ffb531'),90)
        k.img(root,'navy',177,1181,309,122)
        const sum=k.label(root,'0.00',177,1201,44,254,gold)
        k.label(root,'TOTAL WIN',177,1154,26,242,ice)
        const hint=k.label(root,solo?'GOLD RUSH':'CHARGING THE BOARDS',375,1080,32,639,gold)
        const readyLight=k.radiance(root,456,1180,371,230,ink.green)
        k.alpha(readyLight,0)
        const go=k.button(root,'respin','RESPIN',456,1180,221,111,()=>spin(),'green',44)
        k.tick(()=>{
            if(!s.open||k.calm)return
            k.alpha(readyLight,busy||ending?0:161+74*Math.sin(s.t*4))
        })
        const autoButton=k.button(root,'bonusAuto','AUTO',658,1180,145,106,()=>{
            if(!s.open||ending)return
            auto=!auto
            k.text(autoText,auto?'STOP':'AUTO')
            if(auto&&!busy)spin()
        },'blue',34)
        const autoText=autoButton.getChildByName('Label')!
        if(paid)k.button(root,'bonusSkip','SHOW TOTAL',375,1284,302,67,()=>s.finish(),'navy',28)
        else k.label(root,'A full board adds GRAND',375,1282,31,672)
        const boards=data.map((result,i)=>{
            const y=solo?813:count===2?535+i*337:370+i*273
            const skin=paid?['blue','violet','green'][i]:'green'
            const line=k.group(root,'Board '+(i+1),375,y)
            const areaH=h*3+24
            const sx=solo?0:-277,sy=solo?-293:0
            k.alpha(k.radiance(line,0,0,1000,areaH*1.4,ink[skin]),90)
            k.rect(line,0,0,712,areaH,'#733507',24)
            k.rect(line,0,-1,706,areaH-6,'#ffe579',22)
            k.rect(line,0,0,696,areaH-15,['#09175b','#391064','#073d42'][paid?i:2],18)
            if(solo)k.img(line,skin,0,sy,680,125)
            else{
                k.rect(line,sx,0,138,areaH-27,'#ffca61',17)
                k.rect(line,sx,0,132,areaH-34,'#09173c',14)
                k.alpha(k.radiance(line,sx,0,176,areaH,ink[skin]),112)
                k.img(line,skin,sx,-88,135,56)
                k.label(line,'BOARD '+(i+1),sx,-89,23,113,ice)
            }
            const left=k.label(line,String(max),sx+(solo?-230:0),sy+(solo?0:-39),solo?74:53,100,gold)
            const status=k.label(line,'RESPINS',sx+(solo?-76:0),sy+(solo?-18:-1),solo?31:22,solo?177:122)
            const meter=k.label(line,'0.00',sx+(solo?164:0),sy+(solo?12:54),solo?44:28,solo?232:127,gold)
            const locks=k.label(line,'0 / 15',sx+(solo?164:0),sy+(solo?-27:87),solo?25:23,125,ice)
            const lamps=seq(max,j=>{
                const x=sx+(solo?-76:0)+(j-(max-1)/2)*(solo?29:22),yy=sy+(solo?21:23)
                k.rect(line,x,yy,18,18,'#150c4e',9)
                const lamp=k.img(line,'bubble',x,yy,22,22)
                k.img(lamp,'star',0,0,21,21)
                return lamp
            })
            const slots=seq(15,j=>{
                const x=(j%5-2)*w+(solo?0:66),yy=(Math.floor(j/5)-1)*h
                const cell=k.group(line,'Lock '+j,x,yy)
                k.rect(cell,0,0,w-3,h-3,['#08113b','#200932','#022532'][paid?i:2],10)
                const well=k.radiance(cell,0,h*.11,w*1.12,h*1.12,ink[skin])
                k.alpha(well,73)
                const mist=k.img(cell,'bubble',0,0,h*.71,h*.71)
                k.alpha(mist,71)
                return {cell,mist,x:x+375,y:y+yy,coin:null as Node,value:null as Node}
            })
            k.alpha(line,0)
            return {result,line,left,status,locks,lamps,meter,slots,i,y,values:Array(15).fill(0),remaining:max,
                bank:0,tx:sx+375+(solo?-230:0),ty:y+sy+(solo?0:-39),done:false}
        })
        type Board=typeof boards[number]
        // Keep the value unobstructed as highlights travel around locked rims.
        // The remaining gold stays lit once the arrival flare has faded.
        const lights=new Map<Node,{pool:Node,rim:Node,glint:Node,at:number,phase:number}>()
        if(!k.calm)k.tick(()=>{
            if(!s.open)return
            for(const light of lights.values()){
                const fade=clip(1-(s.t-light.at)/1.2)**2
                const wave=s.t*1.5+light.phase
                k.alpha(light.pool,128+32*Math.sin(wave)+91*fade)
                k.scale(light.pool,1+.22*fade)
                k.alpha(light.rim,189+27*Math.cos(wave)+38*fade)
                k.pos(light.glint,.43*dim*Math.cos(wave),.43*dim*Math.sin(wave))
                k.scale(light.glint,Math.max(0,Math.cos(wave*1.7))**3+.75*fade)
            }
        })
        const counter=(b:Board,n:number,spent=false)=>{
            b.remaining=n
            k.text(b.left,String(n))
            b.lamps.forEach((lamp,j)=>lamp.active=j<n)
            k.text(b.status,n===0?(spent?'LAST SPIN':'COMPLETE'):n===1?'LAST SPIN':'RESPINS')
        }
        const update=(b:Board)=>{
            b.bank=add([...b.values,b.done?b.result.grand:0])
            k.text(b.meter,k.fmt(b.bank))
            k.text(b.locks,b.values.filter(Boolean).length+' / 15')
            k.text(sum,k.fmt(add(boards.map(v=>v.bank))))
        }
        const land=(b:Board,j:number,value:number)=>{
            const slot=b.slots[j]
            const old=b.values[j]
            if(!slot.coin){
                const jp=paid?b.result.jackpots[j]:names[PRIZES.indexOf(value)]
                slot.mist.active=false
                slot.coin=k.group(slot.cell,'Gold')
                const coinW=dim
                const pool=k.radiance(slot.coin,0,0,dim*1.86,dim*1.86,'#ffbb28')
                const rim=k.radiance(slot.coin,0,0,dim*1.31,dim*1.31,gold,1)
                k.alpha(pool,181)
                k.img(slot.coin,'coin',0,0,coinW,dim)
                const glint=k.radiance(slot.coin,dim*.31,-dim*.31,dim*.42,dim*.42,gold,2)
                lights.set(slot.coin,{pool,rim,glint,at:s.t,phase:j*3.7+b.i})
                if(jp){
                    k.img(slot.coin,colors[names.indexOf(jp)],0,-dim*.155,coinW*.94,dim*.31)
                    k.label(slot.coin,jp,0,-dim*.155,Math.min(24,dim*.2),coinW*.9,gold,'#54072e',2)
                }
                slot.value=k.label(slot.coin,'',0,jp?dim*.114:0,Math.min(44,dim*.37),coinW*.84,pale,'#863308',3)
                s.enter(slot.coin,0,.29)
            }else{
                lights.get(slot.coin)!.at=s.t
                s.pulse(slot.coin)
            }
            b.values[j]=value
            k.text(slot.value,String(value))
            if(old){
                const added=k.label(root,'+'+k.fmt(value-old),slot.x,slot.y,solo?39:28,solo?142:109,gold,'#8d0734',3)
                s.run(0,.68,u=>{
                    k.pos(added,slot.x,slot.y-dim*(.32+.5*out(u)))
                    k.alpha(added,255*clip((1-u)*3))
                    if(u===1)k.remove(added)
                })
            }else s.flash(slot.x,slot.y,'orange',dim*1.39)
            k.fx(slot.x,slot.y,'star',4)
            k.sound('coin')
            update(b)
        }
        const finish=()=>{
            ending=true
            k.alpha(autoButton,104)
            k.text(hint,boards.some(b=>b.result.grand)?'FULL BOARD  /  GRAND!':'COLLECTING GOLD')
            act(lead,boards.some(b=>b.result.grand)?'Jackpot':'Celebrate')
            const occupied=boards.flatMap(b=>b.slots.filter(v=>v.coin))
            occupied.forEach((slot,j)=>s.wait(1.04*j/occupied.length,()=>{
                k.alpha(slot.coin,150)
                s.jet(slot.x,slot.y,177,1207,'','orange',()=>{if(j%2===0)k.sound('coin',j/occupied.length)},.49)
            }))
            s.wait(1.63,()=>{
                k.text(sum,k.fmt(plan.total))
                s.flash(177,1200,'orange',180)
                k.sound('win')
                s.pulse(sum)
                k.fx(177,1200,'coin',15)
            })
            s.wait(2.31,()=>s.finish())
        }
        const ready=()=>{
            if(!boards.some(b=>b.result.rounds[round])){finish();return}
            busy=false
            k.alpha(go,255)
            if(auto)s.wait(.32,()=>{if(auto)spin()})
            if(paid&&!ever)s.wait(6,()=>{if(!ever)spin()})
        }
        const afterStop=()=>{
            let shots=0,fills=0,end=.16
            // A compact red volley precedes the green refill. This keeps
            // labels apart and leaves the actual balance aligned with impact.
            const totalShots=boards.reduce((n,b)=>n+(b.result.rounds[round]?.mults?.length||0),0)
            const gap=Math.min(.157,1.34/Math.max(1,totalShots))
            if(totalShots){act(0,'Boost');k.sound('rush');k.text(hint,'MULTIPLIER SPLASH')}
            for(const b of boards){
                const turn=b.result.rounds[round]
                if(!turn)continue
                for(const m of turn.mults||[]){
                    const first=shots===0,at=.12+shots++*gap
                    end=Math.max(end,at+1.16)
                    s.wait(at,()=>{
                        const slot=b.slots[m.cell]
                        if(first)s.flash(source(0),originY,'red',158)
                        s.jet(source(0),originY,slot.x,slot.y,m.after===m.before*m.factor?'x'+m.factor:'MAX','red',()=>{
                            land(b,m.cell,m.after)
                            if(first){k.burst('Bloom',slot.x,slot.y);act(0,'Cheer')}
                        })
                    })
                }
                if(turn.left>0&&(turn.retry||turn.fresh.some(Boolean))){
                    const first=fills===0,p=actors[2]?2:lead
                    const at=(totalShots?.37+totalShots*gap:.12)+fills++*.16
                    end=Math.max(end,at+1.09)
                    s.wait(at,()=>{
                        if(first){
                            act(p,'Refill')
                            k.sound('spray')
                            s.flash(source(p),originY,'green',162)
                        }
                        s.jet(source(p),originY,b.tx,b.ty,'RESET','green',()=>{
                            counter(b,turn.left)
                            s.pulse(b.left)
                            k.sound('bubble')
                            b.lamps.forEach((lamp,j)=>s.wait(j*.044,()=>s.pulse(lamp)))
                            k.text(hint,turn.retry?'FRESH START!  3 EXTRA RESPINS':'RESPINS RESET TO '+turn.left)
                        })
                    })
                }else counter(b,turn.left)
            }
            s.wait(end,()=>{
                for(const b of boards){
                    if(b.done||b.remaining)continue
                    b.done=true
                    update(b)
                    if(b.result.grand){
                        act(lead,'Jackpot')
                        k.sound('jackpot')
                        k.burst('Launch',375,b.y)
                        k.fx(375,b.y,'coin',28)
                        k.text(b.status,'GRAND!')
                    }
                }
                round++
                ready()
            })
        }
        function spin(){
            if(!s.open||busy||ending)return
            ever=true
            busy=true
            k.alpha(go,141)
            const last=boards.some(b=>b.remaining===1)
            act(lead,last?'Ready':'Draw')
            k.text(hint,last?'LAST RESPIN':'NEW COINS RESET THE COUNTER')
            k.sound(last?'rush':'spin')
            const seconds=last?.83:.52
            let reacted=false
            for(const b of boards){
                const turn=b.result.rounds[round]
                if(!turn)continue
                counter(b,b.remaining-1,true)
                b.slots.forEach(({mist,cell},j)=>{
                    if(b.values[j])return
                    const duration=seconds+.10*(j%5)
                    const ghost=k.group(cell,'Passing coin')
                    const coin=k.img(ghost,'coin',0,0,dim*.66,dim*.66)
                    k.alpha(ghost,0)
                    s.run(0,duration,t=>{
                        const local=clip((t-.048*(j%3))/.87),phase=(local*2)%1
                        const intensity=Math.sin(pi*phase)
                        k.alpha(mist,71+115*Math.sin(pi*t))
                        k.alpha(ghost,k.calm?0:119*intensity)
                        k.pos(ghost,0,h*.61*(phase-.5))
                        k.streak(coin,intensity)
                        if(t===1)k.remove(ghost)
                    })
                    const v=turn.fresh[j]
                    if(v)s.wait(duration,()=>{
                        if(!reacted){act(lead,'Catch');reacted=true}
                        land(b,j,v)
                    })
                })
            }
            seq(5,c=>s.wait(seconds+.10*c-.03,()=>k.sound('stop'+(c+1))))
            s.wait(seconds+.54,afterStop)
        }
        k.alpha(go,138)
        let seedEnd=0
        boards.forEach((b,i)=>{
            const at=.30+i*.46
            s.wait(at,()=>{
                if(i===0){act(lead,'Cast');k.sound('spray')}
                s.flash(source(lead),originY,'blue',152)
                s.jet(source(lead),originY,375,b.y,'','blue',()=>{
                    k.alpha(b.line,255)
                    s.enter(b.line,0,.44)
                    k.sound('stop'+(1+i*2))
                    s.flash(375,b.y,'blue',176)
                },.45)
            })
            let n=0
            b.result.initial.forEach((v:number,j:number)=>{
                if(!v)return
                const delay=.9+at+n++*.20
                seedEnd=Math.max(seedEnd,delay+.87)
                const slot=b.slots[j]
                s.wait(delay,()=>s.jet(source(lead),originY,slot.x,slot.y,'','orange',()=>land(b,j,v)))
            })
            if(b.result.rounds.length===0){
                b.done=true
                counter(b,0)
            }
        })
        s.wait(Math.max(1.27,seedEnd),()=>{act(lead,'Catch');k.text(hint,'LOCK THE GOLD');ready()})
    }
}
