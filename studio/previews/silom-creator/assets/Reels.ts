import {Node,Color,Sprite,Graphics} from 'cc'
import {Kit} from './Kit'
import {PAY,PRIZES,STAKE} from './Rules'

const names=['PICK BONUS','FREE GAMES','HOLD & SPIN']
const keys=Object.keys(PAY)
const clamp=(u:number)=>Math.min(1,Math.max(0,u))
const symbol=(s:string|number)=>typeof s==='string'?s:'medal'+s
const xpos=(c:number)=>103+136*c
const ypos=(r:number)=>667+124*r
const glint=['#ff5672','#43edff','#8fff60']
type Cell={node:Node,light:Node,pic:Node,tag:string,plume:Node,halo:Node}
type Transfer={orb:Node,spark:Node[],x:number,y:number,i:number,t:number}

export class Reels {
    private hosts:Node[]=[]
    private heaps:Node[]=[]
    private ripples:Node[]=[]
    private sparks:Node[]=[]
    private crowns:Node[]=[]
    private streaks:Node[]=[]
    private shimmer:Node
    private sun:Node
    private winHold=0
    private windowLights:Node[]=[]
    private lastRank=-1
    private impacts=[1,1,1]
    private sheen:Node
    private borders:Node
    private sweepTime=1
    private ticks=0
    private countAt=0
    private waysText=''
    private delivered=false
    private lights:Node[]=[]
    private strip:Cell[][]=[]
    private bars:Node[]=[]
    private cmd:Node
    private title:Node
    private readout:Node
    private value:Node
    private glints:Node[]=[]
    private arrows:Node
    private stop:number[]=[]
    private flying:Transfer[]=[]
    private elapsed=0
    private wheel=0
    private autoTime=0
    private nudge=0
    private rolling:any
    private paid:any
    private fast=false
    private lastStop=0
    private anim=0
    private ttl=0
    private tip=0
    private pool:Node
    private entry=false
    constructor(private k:Kit,private g:any){
        const p=k.root
        for(let i=0;i<3;i++){
            const x=135+240*i
            const panel=k.group(p,'Practice'+i,x,345,237,450)
            k.img(panel,'pavilion'+i,0,0,239,460)
            const glow=k.radiance(panel,0,-30,325,447,glint[i])
            const beams=k.radiance(panel,0,-24,340,405,'#fff0af',3)
            this.crowns.push(beams)
            this.lights.push(glow)
            this.hosts.push(k.actor(panel,i,0,-34,i===1?269:249))
            const tray=k.group(panel,'GoldStack',0,59)
            this.heaps.push(tray)
            for(let j=0;j<9;j++){
                const coin=k.img(tray,'coin',Math.cos(j*2.44)*Math.sqrt(j)*25,6+(j%3)*8,49,34)
                coin.angle=(j%3-1)*20
            }
            k.img(panel,'bowl'+i,0,136,243,184)
            const ripple=k.radiance(panel,0,68,273,155,'#ffd031')
            this.sparks.push(k.radiance(panel,-20,67,130,91,'#fffce1',2))
            this.streaks.push(k.radiance(panel,0,71,235,17,'#ffcf47'))
            this.ripples.push(ripple)
            const words=names[i].split(' ')
            k.label(panel,words[0],0,142,36,194,'#fffcd0','#370e30',4)
            k.label(panel,words.slice(1).join(' '),0,178,35,200,'#fff19a','#370e30',4)
            this.stack(i)
            k.hit(panel,()=>{if(this.canOpen())g.practice(i)})
        }
        for(let j=0;j<4;j++){
            const big=j<2,x=big?(j?560:190):(j===2?141:609),w=big?371:268
            const bar=k.img(p,['red','violet','blue','green'][j],x,big?36:101,w,big?73:63)
            k.label(bar,['GRAND','MAJOR','MINOR','MINI'][j],-w*.225,0,big?35:30,w*.47,'#fff598','#582238',3)
            k.label(bar,PRIZES[3-j].toLocaleString('en-US'),w*.23,0,big?43:35,w*.43,'#ffffff','#30102a',4)
        }
        k.img(p,'logo',375,111,204,100)
        k.img(p,'frame',375,791,724,410)
        const clip=k.mask(p,375,791,688,375)
        for(let c=0;c<5;c++){
            const cells:Cell[]=[]
            const reel=k.group(clip,'Reel'+c,xpos(c)-375,0,136,375)
            for(let j=0;j<4;j++){
                const node=k.group(reel,'Row'+j,0,(j-1)*124,136,124)
                const plume=k.radiance(node,0,-130,177,274,'#6efcff',4)
                plume.active=false
                const light=k.radiance(node,0,0,214,198,'#ffbf27')
                light.active=false
                const tag=symbol(g.grid[c][j%3])
                const pic=k.img(node,tag,0,0,129,118)
                const halo=k.radiance(node,0,0,146,144,'#fff286',1)
                halo.active=tag.startsWith('medal')
                k.alpha(halo,173)
                cells.push({node,light,pic,tag,plume,halo})
            }
            this.strip.push(cells)
            const streak=k.radiance(clip,xpos(c)-375,0,154,511,'#ffda76')
            streak.active=false
            this.windowLights.push(streak)
        }
        this.sheen=k.group(clip,'WaterGlint')
        for(const [x,w,a] of [[0,93,28],[8,41,46],[47,8,77],[-54,11,48]]){
            const beam=k.rect(this.sheen,x,0,w,490,'#fff9d1',0,a)
            beam.angle=-18
        }
        this.sheen.active=false
        this.borders=k.group(clip,'WinningWays')
        this.borders.addComponent(Graphics)
        this.borders.active=false
        this.pool=k.group(p,'Readout',375,791)
        this.pool.active=false
        this.sun=k.radiance(this.pool,0,0,674,434,'#ffbb49',3)
        k.alpha(this.sun,225)
        k.alpha(k.radiance(this.pool,0,0,562,198,'#ff9524'),208)
        this.shimmer=k.radiance(this.pool,0,47,358,37,'#ffe398',2)
        this.value=k.label(this.pool,'',0,0,101,638,'#fff380','#761500',10)
        k.button(p,'BuyBonus','BUY BONUS',103,1042,193,79,()=>{if(this.canOpen())g.shop()},'red',32)
        k.img(p,'navy',477,1042,535,78)
        this.readout=k.label(p,'243 WAYS  ·  9 CREDITS PER SPIN',477,1042,29,483,'#fff4ae','#071744',2)
        k.rect(p,375,1126,730,70,'#edb63c',21)
        k.rect(p,375,1126,725,65,'#0b144b',19)
        for(let i=0;i<3;i++){
            const meter=k.group(p,['Credit','Round','Win'][i],135+i*240,1126,233,69)
            if(i)k.rect(meter,-120,0,2,43,'#37629a')
            k.label(meter,['CREDIT','ROUND','WIN'][i],-70,0,23,87,'#ffdb76','#110e43',2)
            this.bars.push(k.label(meter,'0',44,0,29,140,'#ffffff','#15153a',2))
            if(i===1)k.hit(meter,()=>{if(this.canOpen())g.panel('rounds')})
        }
        const spin=k.img(p,'roundGreen',375,1249,171,171)
        spin.name='Spin'
        this.arrows=k.img(spin,'spin',0,0,141,141)
        this.title=k.label(spin,'SPIN',0,1,48,146,'#fffef1','#034b36',4)
        k.hit(spin,()=>this.tap())
        for(let i=0;i<4;i++){
            const key=['help','turbo','auto','menu'][i]
            const n=k.img(p,key==='turbo'&&g.turbo?'roundGreen':'roundBlue',[72,209,541,678][i],1250,132,132)
            n.name=key
            k.img(n,key,0,-15,48,48)
            const l=k.label(n,key.toUpperCase(),0,28,25,113,'#f2fdff','#112f6e',2)
            if(i===2)this.cmd=l
            k.hit(n,()=>{
                if(i===2&&g.running){g.cancelAuto();this.refresh();return}
                if(!this.canOpen())return
                k.sound('bubble')
                if(i===1){g.turbo=!g.turbo;k.swap(n,g.turbo?'roundGreen':'roundBlue');this.note(g.turbo?'TURBO ON':'TURBO OFF')}
                else g.panel(key)
            })
        }
        for(let i=0;i<10;i++)this.glints.push(k.img(p,'star',0,0,32,32))
        this.refresh()
        k.tick((dt,t)=>this.step(dt,t))
    }
    private stack(i:number){
        const n=this.g.gold[i],u=clamp(n/10)
        this.k.pos(this.heaps[i],0,85-52*u)
        this.heaps[i].children.forEach((coin,j)=>{coin.active=j<n||n>8})
    }
    private canOpen(){return !this.entry&&!this.rolling&&!this.paid&&!this.g.running&&!this.k.locked}
    private note(text:string){this.k.text(this.readout,text);this.tip=0}
    private refresh(){
        const {count}=this.g.tally, k=this.k
        k.text(this.bars[0],k.fmt(count.score));k.text(this.bars[1],String(count.round));k.text(this.bars[2],k.fmt(count.win))
        k.text(this.cmd,this.g.running?'STOP':'AUTO')
        k.text(this.title,this.g.running?'STOP':this.rolling?'SKIP':'SPIN')
    }
    tap(){
        if(this.k.locked||this.entry)return
        if(this.g.running){this.g.cancelAuto();this.refresh();return}
        if(this.rolling){this.fast=true;return}
        if(this.paid){this.anim=Math.max(this.anim,this.ttl*.77);return}
        this.go()
    }
    private go(){
        const k=this.k,g=this.g
        const outcome=g.begin()
        if(!outcome)return
        this.borders.active=false
        this.winHold=0;this.lastRank=-1
        this.ticks=0;this.delivered=false;this.sweepTime=1;this.sheen.active=false
        this.rolling=outcome;this.elapsed=0;this.fast=g.turbo;this.stop=[];this.lastStop=-1
        this.note(g.running?'AUTO   ·   '+g.autoLabel()+'   LEFT':'243 WAYS   ·   GOOD LUCK!')
        this.refresh()
        for(const col of this.strip)for(const cell of col){
            cell.light.active=false;cell.plume.active=false;cell.halo.active=false
            k.alpha(cell.light,255);k.scale(cell.pic,1);k.alpha(cell.pic,255)
        }
        this.hosts.forEach((host,i)=>{k.after(.065*i,()=>k.pose(host,'Ready'))})
        k.burst('Launch',375,1249);k.sound('spin')
    }
    private land(c:number){
        const k=this.k
        this.lastStop=c
        k.sound('stop'+(c+1))
        if(c===2&&!k.calm)this.sweepTime=0
        const lamp=this.windowLights[c]
        lamp.active=true;k.alpha(lamp,116)
        const mat=lamp.parent!
        if(!k.calm)k.pulse(mat,xpos(c)-375,181,151,37,'#fffeb9',.65,2,204)
        k.after(this.fast?.14:.35,()=>{lamp.active=false})
        const target=this.rolling.columns[c]
        for(let j=0;j<3;j++){
            const value=target[j]
            if(typeof value==='number'){
                this.lights[value].active=true
                const medal=this.strip[c][j]
                k.after(this.fast?.16:.33,()=>{medal.plume.active=false})
                k.pulse(medal.node,0,0,176,172,glint[value],1.37,1,229)
                k.pose(this.hosts[value],'Draw')
                const x=xpos(c),y=ypos(j)
                const orb=k.group(k.root,'ChasingMedal',x,y)
                k.radiance(orb,0,0,225,225,glint[value])
                k.img(orb,'medal'+value,0,0,106,106)
                k.radiance(orb,0,0,141,141,'#fff399',1)
                k.radiance(orb,-35,-34,75,75,'#fffbd7',2)
                const spark=Array.from({length:k.calm?0:14},(_,r)=>{
                    const flare=r%4===3
                    const n=k.radiance(k.root,x,y,flare?64:112,flare?62:80,flare?'#fff5af':glint[value],flare?2:0)
                    k.alpha(n,0)
                    return n
                })
                orb.setSiblingIndex(k.root.children.length-1)
                k.fx(x,y,'star',4)
                this.flying.push({orb,spark,x,y,i:value,t:-.12-j*.071})
            }
        }
    }
    private roll(dt:number){
        const k=this.k
        this.elapsed+=dt*(this.fast?(this.g.turbo?2.75:6.25):1)
        for(let c=0;c<5;c++){
            if(this.stop[c])continue
            const elapsed=Math.max(0,this.elapsed-.042*c)
            const length=1.294+.076*c,steps=14+c
            const t=clamp(elapsed/length)
            // Travel an integral number of rows. Decelerate only in the final fifth.
            const at=steps*(t<.8?t:.8+(t-.8)*(1-2.5*(t-.8)))/.9
            const whole=t===1?steps:Math.floor(Math.min(at,steps)), frac=t===1?0:at-whole
            const coast=elapsed-length
            const velocity=clamp(elapsed/.12)*clamp((.99-t)/.19)
            for(let j=0;j<4;j++){
                const item=this.strip[c][j],slot=j===3?-1:j
                const from=slot-whole
                const code=from>=0?this.g.grid[c][from]:from+steps<=2&&from+steps>=0?this.rolling.columns[c][from+steps]:keys[(1000+from+c*3)%keys.length]
                const tag=symbol(code)
                if(tag!==item.tag){k.swap(item.pic,tag);item.tag=tag}
                const isMedal=typeof code==='number'
                const wet=isMedal||velocity>.3&&j===((c*3+2)%4)
                item.plume.active=!k.calm&&wet&&elapsed>0
                item.halo.active=isMedal
                if(item.plume.active){
                    const shade=isMedal?glint[code]:'#56ccff'
                    const sp=item.plume.getComponent(Sprite)!
                    if(item.plume.name!==shade){sp.color=new Color().fromHEX(shade);item.plume.name=shade}
                    k.alpha(item.plume,isMedal?242:78*velocity)
                    k.scale(item.plume,1,isMedal?1:.67)
                    k.pos(item.plume,0,isMedal?-130:-88)
                }
                const ease=coast<0?0:Math.sin(clamp(coast/.13)*Math.PI)*5
                k.pos(item.node,0,(slot-1+frac)*124+ease)
                const speed=typeof code==='number'?0:velocity
                k.streak(item.pic,speed)
                k.scale(item.pic,1,1+(k.calm?0:.085*speed))
                item.light.active=typeof code==='number'&&elapsed>0
            }
            if(coast>=.13){this.stop[c]=1;this.land(c)}
        }
        // Separate the final latch from the payout chord, without an extra
        // pause after a medal has already flown to its host.
        if(this.lastStop===4&&!this.flying.length&&(this.fast||!this.rolling.points||this.elapsed>=2.11))this.payout()
    }
    private fly(dt:number){
        const k=this.k
        for(let j=this.flying.length-1;j>=0;j--){
            const f=this.flying[j],i=f.i
            f.t+=dt*(this.fast?1.72:1)
            const u=clamp(f.t/.76),tx=135+i*240
            const arch=(f.x>tx?1:-1)*Math.min(91,39+Math.abs(tx-f.x)*.2)
            const move=(n:Node,p:number)=>{
                const t=p*p*(3-2*p),arc=4*t*(1-t)
                k.pos(n,f.x+(tx-f.x)*t+arc*arch,f.y+(417-f.y)*t-arc*72)
            }
            move(f.orb,u)
            const lift=Math.sin(u*Math.PI)
            k.scale(f.orb,1-.57*u+.24*lift);f.orb.angle=k.calm?0:-15*lift
            f.spark.forEach((s,r)=>{
                const v=clamp(u-.022*(r+1))
                move(s,v)
                const size=1-r*.049
                k.scale(s,(r%4===3?1.09:1.16)*size)
                k.alpha(s,Math.min(1,6*v,8*(1-u))*size*(r%4===3?239:171))
                s.angle=r%4===3?u*65+r*19:Math.atan2(f.y-417,tx-f.x)*180/Math.PI
            })
            if(u<1)continue
            k.remove(f.orb);f.spark.forEach(n=>k.remove(n));this.flying.splice(j,1)
            this.g.gold[i]++;this.stack(i);this.impacts[i]=0;k.sound('coin')
            k.pose(this.hosts[i],this.g.gold[i]%3===0?'Cheer':'Catch')
            k.fx(tx,432,'coin',8);k.fx(tx,414,'star',9)
            k.pulse(k.root,tx,412,275,192,glint[i],1.08,1,207)
            k.pulse(k.root,tx,408,278,112,'#fff594',.97,2,227,12)
        }
    }
    private frameWins(indices:number[]){
        const g=this.borders.getComponent(Graphics)!
        g.clear()
        for(const j of indices){
            const x=xpos(j%5)-375,y=791-ypos(Math.floor(j/5))
            g.fillColor=new Color(255,153,9,49)
            g.roundRect(x-64,y-59,128,118,16);g.fill()
            for(const [width,shade] of [[9,'#b04b02'],[6,'#ffbc0c'],[2.5,'#fffadb']] as const){
                g.strokeColor=new Color().fromHEX(shade)
                g.lineWidth=width;g.roundRect(x-63,y-57,126,114,15);g.stroke()
            }
        }
        this.borders.active=true
    }
    private payout(){
        const k=this.k,out=this.rolling
        this.g.grid=out.columns;this.g.tally.land(out)
        this.paid=out;this.rolling=null;this.anim=0
        this.refresh()
        this.ttl=out.points?(this.fast?.94:out.points>=9?2.46:1.98):(this.fast?.13:.37)
        if(!out.points){this.note(out.plans.length?'BONUS UNLOCKED!':'243 WAYS  ·  9 CREDITS PER SPIN');return}
        const ways=out.wins.reduce((s:number,w:any)=>s+w.ways,0)
        this.waysText='   ·   '+ways+(ways===1?' WAY':' WAYS')
        this.countAt=0
        this.note('WIN   0.00'+this.waysText)
        this.pool.active=true
        this.lastRank=out.points>=9?1:0
        this.winHold=0
        k.scale(this.pool,.001);k.text(this.bars[2],'0.00')
        this.frameWins(out.featuredCells)
        k.alpha(this.borders,58)
        k.sound('cash')
        for(let j=0;j<15;j++){
            const c=j%5,r=Math.floor(j/5),cell=this.strip[c][r]
            if(!out.featuredCells.includes(j)){
                cell.halo.active=false
                cell.light.active=false
                k.alpha(cell.pic,86);continue
            }
            cell.light.active=true
            k.pulse(cell.node,0,0,203,199,'#ffd945',this.fast?.77:1.42,3,197,17)
            k.pulse(cell.node,-39,-42,121,91,'#fff69b',this.fast?.74:1.25,2,222,-18)
            k.after(.035+c*(this.fast?.016:.04),()=>{
                k.fx(xpos(c),ypos(r),'star',4)
                if(c===0||c===out.wins[0].length-1)k.burst('Bloom',xpos(c),ypos(r),590)
            })
        }
        const lead=out.featuredCells.some((j:number)=>out.columns[j%5][Math.floor(j/5)]===0)?0:this.g.tally.count.round%3
        this.hosts.forEach((host,i)=>k.after(i*.05,()=>k.pose(host,out.points>=90?'Jackpot':out.points>=45?'Triumph':out.points>=9?'Celebrate':i===lead?'Cheer':'Catch')))
        for(const x of [102,648])k.fx(x,899,'coin',out.points>=9?20:7)
    }
    private win(dt:number){
        const k=this.k,out=this.paid
        const u=clamp((this.anim+=dt)/this.ttl)
        if(out.points){
            const t=clamp((u-.076)/.367)
            this.sun.angle=k.calm?0:34*u
            k.pos(this.shimmer,-139+278*clamp((u-.18)/.58),50)
            k.alpha(this.shimmer,218*Math.sin(Math.PI*clamp((u-.17)/.58)))
            if(this.anim>=this.countAt||t>=1&&this.countAt!==Infinity){
                const v=k.fmt(out.points*(1-(1-t)**2))
                this.countAt=t>=1?Infinity:this.anim+.031
                k.text(this.value,'+'+v);k.text(this.bars[2],v)
                this.note('WIN   '+v+this.waysText)
            }
            const pulses=this.fast?2:out.points>=9?8:6
            if(t>=(this.ticks+1)/(pulses+1)&&this.ticks<pulses){
                this.ticks++
                k.sound('coin')
            }
            const q=clamp((u-.691)/.271),drop=q*q*(3-2*q)
            const lift=Math.sin(q*Math.PI)
            k.pos(this.pool,375+284*drop+38*lift,791+335*drop-54*lift)
            k.scale(this.pool,(1-(1-clamp(u*5))**3)*(1-.81*drop+.06*Math.sin(Math.PI*t)))
            k.alpha(this.pool,255*clamp((1-u)*10))
            k.alpha(this.borders,Math.min(255,58+u*2110))
            if(u>=.45&&!this.winHold){
                this.winHold=1
                for(const [x,r] of [[125,1],[625,-1]]){
                    k.pulse(k.root,x,787,212,173,'#ffc53c',.97,2,184,16*r)
                    k.fx(x,848,'coin',this.lastRank?11:4)
                }
                if(this.lastRank)k.sound('confirm')
            }
            if(drop>.91&&!this.delivered){
                this.delivered=true
                k.fx(654,1125,'star',7)
                k.pulse(k.root,652,1125,218,70,'#ffda71',.83,0,153)
                if(out.points>=9)k.sound('coin')
            }
            k.scale(this.bars[2],1+.12*Math.sin(Math.PI*clamp((u-.90)*10)))
            out.featuredCells.forEach((j:number)=>{
                const pulse=Math.sin(Math.PI*clamp((u-.035*(j%5))*1.4))
                const cell=this.strip[j%5][Math.floor(j/5)]
                k.scale(cell.pic,1+.092*pulse)
                k.alpha(cell.light,130+125*pulse)
            })
        }
        if(u>=1){
            this.pool.active=false;this.paid=null
            if(!out.points)for(const col of this.strip)for(const cell of col)k.alpha(cell.pic,255)
            this.autoTime=0;this.refresh()
            this.g.settled(out)
        }
    }
    summon(i:number,done:()=>void){
        const k=this.k
        this.entry=true
        k.pose(this.hosts[i],'Cast');this.note(names[i]+'   ·   UNLOCKED!')
        k.fx(135+i*240,402,'coin',30)
        const jet=k.blaster(k.root,375,787,476)
        const x=135+i*240
        k.pulse(k.root,x,411,418,313,glint[i],1.62,3,220,24)
        k.pulse(k.root,x,418,370,188,'#fff699',1.36,1,226)
        k.after(.58,()=>{
            k.sound('rush')
            k.burst('Wave',375,667);k.fx(375,680,'water',27)
            k.pulse(k.root,375,790,730,594,glint[i],1.32,3,235,-29)
            k.pulse(k.root,375,766,640,196,'#fff39c',1.21,2,224)
        })
        k.after(k.calm?.95:1.57,()=>{k.remove(jet);done()})
    }
    private step(dt:number,t:number){
        const k=this.k
        this.glints.forEach((n,j)=>{
            const u=(t*.396+j*.27)%1,i=j%3
            if(j<6)k.pos(n,135+240*i+Math.cos(7*u+j)*87,410+Math.sin(8*u)*33)
            else k.pos(n,j%2?22+u*701:725-u*701,j<8?593:987)
            n.angle=u*125;k.scale(n,Math.max(.001,Math.sin(Math.PI*u)**7)*(j<6?1.16:.85))
        })
        this.lights.forEach((n,i)=>{
            const s=k.calm?.42:.5+.5*Math.sin(t*1.85-i*.94)
            const gold=clamp(this.g.gold[i]/9)
            const charged=1-this.impacts[i]
            k.alpha(n,101+71*s+38*gold+93*charged)
            k.alpha(this.crowns[i],77+51*s+128*charged)
            if(!k.calm)this.crowns[i].angle=13*Math.sin(.5*t+i)
            k.alpha(this.streaks[i],55+62*gold+73*s+65*charged)
            const v=k.calm?.35:(t*.314+i*.34)%1
            k.pos(this.sparks[i],-82+164*v,86-31*Math.sin(Math.PI*v))
            k.alpha(this.sparks[i],(183+72*gold)*Math.sin(v*Math.PI)**1.4)
            k.alpha(this.ripples[i],46+47*gold+35*s+134*charged)
        })
        if(!this.paid&&!this.rolling&&this.borders.active&&!k.calm){
            k.alpha(this.borders,218+37*Math.sin(t*3))
        }
        if(this.sweepTime<1){
            const v=this.sweepTime=clamp(this.sweepTime+dt/(this.fast?.39:.94))
            this.sheen.active=v<1
            k.pos(this.sheen,-484+v*968,0)
            k.alpha(this.sheen,208*Math.sin(Math.PI*v))
        }
        for(let i=0;i<3;i++)if(this.impacts[i]<1){
            const u=this.impacts[i]=clamp(this.impacts[i]+dt/1.21)
            const ripple=this.ripples[i]
            k.scale(ripple,.86+.14*u+.27*Math.sin(u*Math.PI))
            k.scale(this.heaps[i],1+.115*Math.sin(u*Math.PI))
        }
        if(this.entry)return
        if(this.rolling){this.arrows.angle=(this.arrows.angle-dt*278)%360;this.fly(dt);this.roll(dt);return}
        this.arrows.angle=0
        if(this.paid){this.win(dt);return}
        if(this.g.running&&!k.locked&&(this.autoTime+=dt)>(this.g.turbo?.13:.42)){this.autoTime=0;this.go();return}
        if(!this.g.running&&(this.tip+=dt)>4){this.note(['TAP A HERO TO PRACTICE','3 BLUE MEDALS  ·  FREE GAMES','6 GREEN MEDALS  ·  HOLD & SPIN','RED WILD  ·  PICK BONUS','243 WAYS  ·  '+STAKE+' PER SPIN'][this.nudge++%5])}
    }
}
