import {Node,Color,Sprite,Graphics,UITransform} from 'cc'
import {Kit} from './Kit'
import {PAY,PRIZES,STAKE} from './Rules'
import {Stagecraft,arc,back,smooth} from './Stagecraft'

const names=['PICK BONUS','FREE GAMES','HOLD & SPIN']
const keys=Object.keys(PAY)
const clamp=(u:number)=>Math.min(1,Math.max(0,u))
const symbol=(s:string|number)=>typeof s==='string'?s:'medal'+s
const xpos=(c:number)=>103+136*c
const ypos=(r:number)=>667+124*r
const skins=['red','blue','green']
const glint=['#ff5672','#43edff','#8fff60']
const WIDE=228,FULL=10,LEAD=.045
type Cell={node:Node,light:Node,pic:Node,tag:string,plume:Node,halo:Node}
type Coin={node:Node,x:number,y:number,at:number,home:boolean}
type Transfer={orb:Node,glow:Node,trail:Node[],x:number,y:number,i:number,t:number,up:boolean}

export class Reels {
    private hosts:Node[]=[]
    private panels:Node[]=[]
    private trays:{node:Node,heap:Node,fill:(u:number)=>void}[]=[]
    private glows:Node[]=[]
    private level=[0,0,0]
    private sun:Node
    private winHold=0
    private lastRank=-1
    private impacts=[1,1,1]
    private borders:Node
    private dim=0
    private pops:{n:Node,t:number,x:number}[]=[]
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
    private struck:boolean[]=[]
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
    private restless=0
    private turn=0
    private pool:Node
    private entry=false
    private craft:Stagecraft
    private purse:Node
    private show:((t:number)=>void)[]=[]
    private extras:Node[]=[]
    private coins:Coin[]=[]
    private opens=0
    private counts=1
    private falls=1
    private meterKick=1
    private splashes=0
    private punch=1
    constructor(private k:Kit,private g:any){
        const p=k.root
        this.craft=new Stagecraft(k)
        for(let i=0;i<3;i++){
            const x=135+240*i
            const panel=k.group(p,'Practice'+i,x,345,237,450)
            k.img(panel,'pavilion'+i,0,0,239,460)
            // One soft light stands behind the host. Nothing bright crosses a face.
            const glow=k.radiance(panel,0,-40,300,400,glint[i])
            this.lights.push(glow)
            this.panels.push(panel)
            this.hosts.push(k.actor(panel,i,0,-23,282))
            const node=k.group(panel,'GoldTray',0,122),tray=this.craft.tray(node,i,WIDE)
            const shine=k.radiance(node,0,-34,250,130,'#ffb52e')
            shine.setSiblingIndex(tray.heap.getSiblingIndex()+1)
            this.trays.push({node,heap:tray.heap,fill:tray.fill})
            this.glows.push(shine)
            // The name sits on its own plate, clear of the painted bowl.
            k.img(panel,skins[i],0,206,236,56)
            k.label(panel,names[i],0,205,29,204,'#ffffff',['#5a0620','#062a6e','#04401f'][i],3)
            this.level[i]=clamp(g.gold[i]/FULL)
            this.stack(i)
            k.hit(panel,()=>{if(this.canOpen())g.practice(i)})
        }
        // Ton's blaster swings behind Chang's pavilion, never across a face.
        this.panels[1].setSiblingIndex(this.panels[2].getSiblingIndex())
        for(let j=0;j<4;j++){
            const big=j<2,x=big?(j?560:190):(j===2?141:609),w=big?371:268
            const bar=k.img(p,['red','violet','blue','green'][j],x,big?36:101,w,big?73:63)
            k.label(bar,['GRAND','MAJOR','MINOR','MINI'][j],-w*.225,0,big?35:30,w*.47,'#fff598','#582238',3)
            k.label(bar,PRIZES[3-j].toLocaleString('en-US'),w*.23,0,big?43:35,w*.43,'#ffffff','#30102a',4)
        }
        k.img(p,'logo',375,111,204,100)
        k.img(p,'frame',375,791,750,446)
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
                this.fit(pic,tag)
                const halo=k.radiance(node,0,0,146,146,'#fff286',1)
                halo.active=tag.startsWith('medal')
                k.alpha(halo,173)
                cells.push({node,light,pic,tag,plume,halo})
            }
            this.strip.push(cells)
        }
        this.borders=k.group(clip,'WinningWays')
        this.borders.addComponent(Graphics)
        this.borders.active=false
        // Prize coins fly behind the readout, so none can cover a digit.
        this.purse=k.group(p,'PrizeCoins')
        this.pool=k.group(p,'Readout',375,791)
        this.pool.active=false
        this.sun=k.radiance(this.pool,0,0,560,380,'#ffbb49',3)
        k.alpha(this.sun,120)
        k.alpha(k.radiance(this.pool,0,0,520,180,'#ff9524'),150)
        this.value=k.label(this.pool,'',0,0,101,638,'#fff380','#761500',10)
        k.button(p,'BuyBonus','BUY BONUS',103,1042,193,79,()=>{if(this.canOpen())g.shop()},'red',32)
        k.img(p,'navy',477,1042,535,78)
        this.readout=k.label(p,'243 WAYS  ·  9 CREDITS PER SPIN',477,1042,29,448,'#fff4ae','#071744',2)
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
    // The three character medals are the largest symbols on the board.
    private fit(n:Node,tag:string){
        const round=tag.startsWith('medal')
        n.getComponent(UITransform)!.setContentSize(round?122:112,round?122:102)
    }
    // Put every symbol back in its cell and clear the previous celebration.
    private settle(){
        const k=this.k
        this.extras.forEach(n=>k.remove(n));this.extras=[];this.show=[];this.coins=[]
        // Coins still in the air when a win ends must not stay on the reels.
        this.purse.children.slice().forEach(n=>k.remove(n))
        for(const col of this.strip)for(const cell of col)k.scale(cell.pic,1)
    }
    // An empty bowl holds no gold. Ten medals fill it to the brim.
    private stack(i:number){
        const u=this.level[i]
        this.trays[i].fill(u)
        this.glows[i].active=u>0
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
        this.settle()
        // A new round counts its own medals.
        this.pops.forEach(p=>k.remove(p.n));this.pops=[]
        this.winHold=0;this.lastRank=-1
        this.ticks=0;this.delivered=false;this.dim=0
        this.rolling=outcome;this.elapsed=0;this.fast=g.turbo;this.stop=[];this.struck=[];this.lastStop=-1
        this.note(g.running?'AUTO   ·   '+g.autoLabel()+'   LEFT':'243 WAYS   ·   GOOD LUCK!')
        this.refresh()
        for(const col of this.strip)for(const cell of col){
            cell.light.active=false;cell.plume.active=false;cell.halo.active=false
            k.alpha(cell.light,255);k.scale(cell.pic,1);k.alpha(cell.pic,255)
        }
        this.hosts.forEach((host,i)=>{k.after(.065*i,()=>k.pose(host,'Ready'))})
        k.burst('Launch',375,1249);k.sound('spin');k.audio.reel(true)
    }
    // The symbols reach their rows here: latch, medal and light belong to this frame.
    private hit(c:number){
        const k=this.k
        // A tapped spin drops all five together, so one latch speaks for them.
        if(!this.fast||this.g.turbo||c===4)k.sound('stop'+(c+1))
        if(c===4)k.audio.reel(false)
        const target=this.rolling.columns[c]
        if(target.some((v:any)=>typeof v==='number'))k.sound('medal')
        for(let j=0;j<3;j++){
            const value=target[j]
            if(typeof value==='number'){
                this.lights[value].active=true
                const medal=this.strip[c][j]
                k.after(this.fast?.16:.33,()=>{medal.plume.active=false})
                k.pulse(medal.node,0,0,190,190,glint[value],.5,1,210)
                k.pose(this.hosts[value],'Draw')
            }
        }
    }
    private land(c:number){
        this.lastStop=c
        if(c===4)this.gather()
    }
    // Once the reels rest, the other symbols dim and every medal leaves its own
    // cell at full size, one after another.
    private gather(){
        const k=this.k,found:[number,number,number][]=[],gain=[0,0,0]
        this.rolling.columns.forEach((col:any[],c:number)=>col.forEach((v,j)=>{if(typeof v==='number'){found.push([c,j,v]);gain[v]++}}))
        if(!found.length)return
        const kinds=gain.filter(Boolean).length
        this.note(gain.map((n,i)=>n?(kinds>2?names[i].split(' ')[0]:names[i])+' +'+n:'').filter(Boolean).join('   ·   '))
        const gap=Math.min(.12,.5/found.length)
        found.forEach(([c,j,i],n)=>{
            const x=xpos(c),y=ypos(j)
            const trail=Array.from({length:k.calm?0:9},(_,r)=>{
                const p=r%3===2?k.img(k.root,'star',x,y,40,40):k.radiance(k.root,x,y,118-9*r,118-9*r,glint[i])
                k.alpha(p,0)
                return p
            })
            const orb=k.group(k.root,'ChasingMedal',x,y)
            const glow=k.radiance(orb,0,0,250,250,glint[i])
            k.img(orb,'medal'+i,0,0,122,122)
            orb.active=false
            this.flying.push({orb,glow,trail,x,y,i,t:-.1-n*gap,up:false})
        })
    }
    private shade(v:number){
        this.dim=v
        for(const col of this.strip)for(const cell of col)if(!cell.tag.startsWith('medal'))this.k.alpha(cell.pic,255-170*v)
    }
    private roll(dt:number){
        const k=this.k
        const rate=this.fast?(this.g.turbo?2.75:6.25):1
        this.elapsed+=dt*rate
        for(let c=0;c<5;c++){
            if(this.stop[c])continue
            const elapsed=Math.max(0,this.elapsed-.042*c)
            const length=1.294+.076*c,steps=14+c
            const t=clamp(elapsed/length)
            // Travel an integral number of rows. The reel gathers speed, keeps it
            // and stops dead on the latch, so the eye and the ear share one moment.
            const at=steps*(t<.12?t*t/.24:t-.06)/.94
            const whole=t===1?steps:Math.floor(Math.min(at,steps)), frac=t===1?0:at-whole
            const coast=elapsed-length
            const velocity=clamp(elapsed/.12)*clamp((1-t)/.05)
            for(let j=0;j<4;j++){
                const item=this.strip[c][j],slot=j===3?-1:j
                const from=slot-whole
                const code=from>=0?this.g.grid[c][from]:from+steps<=2&&from+steps>=0?this.rolling.columns[c][from+steps]:keys[(1000+from+c*3)%keys.length]
                const tag=symbol(code)
                if(tag!==item.tag){k.swap(item.pic,tag);item.tag=tag;this.fit(item.pic,tag)}
                const isMedal=typeof code==='number'
                const wet=isMedal||velocity>.3&&j===((c*3+2)%4)
                item.plume.active=!k.calm&&wet&&elapsed>0
                item.halo.active=isMedal
                if(item.plume.active){
                    const shade=isMedal?glint[code]:'#56ccff'
                    const sp=item.plume.getComponent(Sprite)!
                    if(item.plume.name!==shade){sp.color=new Color().fromHEX(shade);item.plume.name=shade}
                    k.alpha(item.plume,isMedal?120:78*velocity)
                    k.scale(item.plume,1,isMedal?1:.67)
                    k.pos(item.plume,0,isMedal?-130:-88)
                }
                const ease=coast<0||k.calm?0:Math.sin(clamp(coast/.17)*Math.PI)*13
                k.pos(item.node,0,(slot-1+frac)*124+ease)
                const speed=typeof code==='number'?0:velocity
                k.streak(item.pic,speed)
                k.scale(item.pic,1,1+(k.calm?0:.085*speed))
                item.light.active=typeof code==='number'&&elapsed>0
            }
            // Speakers answer a few hundredths late, so the call goes out ahead.
            if(coast>=-LEAD*rate&&!this.struck[c]){this.struck[c]=true;this.hit(c)}
            if(coast>=.17){this.stop[c]=1;this.land(c)}
        }
        // Separate the final latch from the payout chord, without an extra
        // pause after a medal has already flown to its host.
        if(this.lastStop===4&&!this.flying.length&&(this.fast||!this.rolling.points||this.elapsed>=2.11)){this.payout();return}
        if(this.lastStop===4&&this.flying.length)this.shade(Math.min(1,this.dim+dt*6))
    }
    private fly(dt:number){
        const k=this.k
        for(let j=this.flying.length-1;j>=0;j--){
            const f=this.flying[j],i=f.i
            f.t+=dt*(this.g.turbo?3:this.fast?1.9:1)
            if(f.t<0)continue
            // It swells toward the player, then shoots into its bowl.
            const tx=135+i*240,rise=smooth(f.t/.24),u=clamp((f.t-.24)/.44)
            const bend=(f.x>tx?1:-1)*Math.min(50,16+Math.abs(tx-f.x)*.12)
            const move=(n:Node,p:number)=>{
                const e=p*p*(2.2-1.2*p),a=arc(e)
                k.pos(n,f.x+(tx-f.x)*e+a*bend,f.y-12*rise+(450-f.y+12*rise)*e)
            }
            f.orb.active=true
            move(f.orb,u)
            k.scale(f.orb,(1+.3*rise)*(1-.6*u*u))
            f.orb.angle=k.calm?0:-10*Math.sin(Math.PI*u)
            k.alpha(f.glow,k.calm?90:200*rise)
            if(u>0&&!f.up){
                f.up=true
                k.sound('lift')
                if(!k.calm)k.pulse(k.root,f.x,f.y,230,230,glint[i],.45,1,230)
            }
            f.trail.forEach((s,r)=>{
                const v=clamp(u-.045*(r+1))
                move(s,v)
                k.alpha(s,(230-18*r)*Math.min(1,8*v,8*(1-u)))
                if(r%3===2)s.angle=u*260+r*40
            })
            if(u<1)continue
            k.remove(f.orb);f.trail.forEach(n=>k.remove(n));this.flying.splice(j,1)
            this.g.gold[i]++;this.impacts[i]=0;k.sound('coin')
            k.pose(this.hosts[i],this.g.gold[i]%3===0?'Cheer':'Catch')
            k.pulse(k.root,tx,450,220,130,glint[i],.5,0,220)
            k.fx(tx,470,'star',5)
            const old=this.pops.find(p=>p.x===tx)
            const n=old?Number(old.n.name)+1:1
            if(old){k.remove(old.n);this.pops.splice(this.pops.indexOf(old),1)}
            const pop=k.label(k.root,'+'+n,tx,430,64,150,'#fff6b0',['#8a0a30','#0a3f9a','#066a2c'][i],7)
            pop.name=String(n)
            this.pops.push({n:pop,t:0,x:tx})
        }
    }
    private frameWins(indices:number[]){
        const g=this.borders.getComponent(Graphics)!
        g.clear()
        for(const j of indices){
            const x=xpos(j%5)-375,y=791-ypos(Math.floor(j/5))
            for(const [width,shade] of [[7,'#a34400'],[4.5,'#ffc21a'],[1.8,'#fffbe0']] as const){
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
        this.opens=this.fast||k.calm?0:.6
        this.counts=this.fast?.36:out.points>=9?1.15:.75
        this.falls=this.fast?.3:.72
        this.ttl=out.points?(this.fast?1:out.points>=9?3.15:2.55):out.plans.length?(this.fast?.5:1.5):(this.fast?.13:.37)
        // The medals that opened a bonus light up in their own color.
        for(const plan of out.plans)out.columns.forEach((col:any[],c:number)=>col.forEach((v,r)=>{
            if(v===plan.index)k.pulse(this.strip[c][r].node,0,0,190,190,glint[v],1.1,1,230)
        }))
        if(out.plans.length){
            k.sound('bonus')
            if(!this.fast&&!k.calm)out.columns.forEach((col:any[],c:number)=>col.forEach((v,r)=>{if(out.plans.some((p:any)=>p.index===v))k.fx(xpos(c),ypos(r),'water',5)}))
        }
        if(!out.points){this.note(out.plans.length?'BONUS UNLOCKED!':'243 WAYS  ·  9 CREDITS PER SPIN');return}
        const ways=out.wins.reduce((s:number,w:any)=>s+w.ways,0)
        const best=out.wins.reduce((a:any,w:any)=>w.amount>a.amount?w:a)
        // Several symbols can win together. Name one only when it won alone.
        this.waysText='   ·   '+(out.wins.length>1?out.wins.length+' SYMBOLS':best.symbol.toUpperCase()+' x'+best.length)+'   ·   '+ways+(ways===1?' WAY':' WAYS')
        this.countAt=0
        this.note('WIN   0.00'+this.waysText)
        this.pool.active=true
        this.lastRank=out.points>=9?1:0
        this.winHold=0
        k.scale(this.pool,.001);k.text(this.bars[2],'0.00');k.text(this.value,'+0.00')
        this.frameWins(out.featuredCells)
        k.alpha(this.borders,0)
        // Lit reels ring upward, then the prize pours out of the board.
        const lit=[0,1,2,3,4].filter(c=>out.featuredCells.some((j:number)=>j%5===c))
        if(this.opens)lit.forEach((c,n)=>k.after(this.reach(c),()=>k.sound('combo'+(n+1))))
        else k.sound('combo'+lit.length)
        k.after(this.opens,()=>k.sound(out.points>=9?'pour':'cash'))
        for(let j=0;j<15;j++){
            const c=j%5,r=Math.floor(j/5),cell=this.strip[c][r]
            if(!out.featuredCells.includes(j)){
                cell.halo.active=false
                cell.light.active=false
                k.alpha(cell.pic,86);continue
            }
            cell.light.active=true
            k.alpha(cell.pic,255)
            k.after(this.reach(c),()=>{
                k.pulse(cell.node,0,0,166,166,'#ffe9a0',.45,0,170)
            })
        }
        const lead=out.featuredCells.some((j:number)=>out.columns[j%5][Math.floor(j/5)]===0)?0:this.g.tally.count.round%3
        this.hosts.forEach((host,i)=>k.after(i*.05,()=>k.pose(host,out.points>=90?'Jackpot':out.points>=45?'Triumph':out.points>=9?'Celebrate':i===lead?'Cheer':'Catch')))
        if(!k.calm)this.celebrate(out)
    }
    // Songkran joins some wins. A small one now and then leaps from its own
    // cells. A rich one draws water from all three bowls to the middle, then fountains,
    // the river spirit and wet glass follow with the size of the prize. All of
    // it stays under the readout and below the hosts' faces.
    private soak(out:any){
        const k=this.k,craft=this.craft,open=this.opens,layer=k.group(this.purse,'Splash')
        const play=(draw:(t:number)=>void)=>this.show.push(draw)
        if(out.points<9){
            if(this.splashes++%3)return
            out.featuredCells.slice(0,5).forEach((j:number)=>play(craft.crown(layer,xpos(j%5),ypos(Math.floor(j/5))+30,120,this.reach(j%5)+.12)))
            k.after(.2,()=>k.sound('bubble'))
            return
        }
        for(let i=0;i<3;i++){
            play(craft.jet(layer,135+240*i,586,375+(i-1)*70,775,34,.06+.07*i,.5))
            k.after(.06+.07*i,()=>k.pose(this.hosts[i],'Cast'))
        }
        play(craft.crown(layer,375,800,430,open-.04))
        k.after(.08,()=>k.sound('spray'))
        const sides=(gap:number,tall:number,at:number)=>{for(const x of [gap,750-gap])play(craft.geyser(layer,x,1008,tall,at,1.35))}
        sides(42,400,open+.1)
        if(out.points<45)return
        sides(150,330,open+.35)
        play(craft.gallop(layer,880,390,open+.45,1.5))
        k.after(open+.4,()=>k.sound('wave'))
        if(out.points<90)return
        play(craft.lens(layer,open+.15,590,960,14))
        k.after(open+.7,()=>k.sound('trumpet'))
    }
    private reach(c:number){return this.fast||this.k.calm?.03+c*.016:.05+c*.11}
    // The symbols stay still. Two sparks run around each lit frame while the
    // prize counts up over the board, then a few coins drop into the WIN meter.
    private celebrate(out:any){
        const k=this.k,craft=this.craft,rich=out.points>=9
        const add=(n:Node)=>{this.extras.push(n);return n}
        for(const j of out.featuredCells){
            const c=j%5,node=this.strip[c][Math.floor(j/5)].node
            for(const s of this.fast?[]:[0,.5]){
                const spark=add(k.radiance(node,0,0,44,44,'#fffbd0',2))
                this.show.push(t=>{
                    const u=t-this.reach(c)
                    spark.active=u>0
                    if(!spark.active)return
                    const a=(u*.62+s)%1*4,q=a%1,side=Math.floor(a)
                    k.pos(spark,[-63+126*q,63,63-126*q,-63][side],[-57,-57+114*q,57,57-114*q][side])
                    k.scale(spark,.8+.35*Math.sin(u*17));k.alpha(spark,255*clamp(u*6)*clamp((this.ttl-t-.3)*4))
                })
            }
        }
        const open=this.opens,done=open+.1+this.counts
        if(!this.fast)this.soak(out)
        this.show.push(craft.ring(this.purse,375,791,rich?330:260,open,.6,'#ffc53c'))
        if(rich){
            const gush=craft.fountain(this.purse,'coin',this.fast?6:out.points>=45?26:14,375,850,{vx:290,vy:780,life:1.3,spread:.5,size:48})
            gush.launch(done-.15)
            this.show.push(gush.draw)
        }
        const count=this.fast?3:rich?9:5,cells=out.featuredCells
        for(let i=0;i<count;i++){
            const j=cells[i%cells.length],node=k.img(this.purse,'coin',0,0,50,50)
            node.active=false
            this.coins.push({node,x:xpos(j%5),y:ypos(Math.floor(j/5)),at:this.ttl-this.falls-.12+i*(this.falls-.3)/count,home:false})
        }
    }
    private pour(t:number){
        const k=this.k
        for(const c of this.coins){
            const u=(t-c.at)/.42
            c.node.active=u>0&&u<1
            if(c.node.active){
                const v=smooth(u)
                k.pos(c.node,c.x+(654-c.x)*v+70*arc(v),c.y+(1125-c.y)*v-90*arc(v))
                k.scale(c.node,(1-.35*v)*(.2+.8*Math.abs(Math.cos(u*9))),1-.35*v)
            }else if(u>=1&&!c.home){c.home=true;this.meterKick=0;k.sound('coin',.35+.65*this.coins.indexOf(c)/this.coins.length)}
        }
    }
    private win(dt:number){
        const k=this.k,out=this.paid
        const u=clamp((this.anim+=dt)/this.ttl)
        if(out.points){
            const a=this.anim,t=clamp((a-this.opens-.1)/this.counts),shown=clamp((a-this.opens)/.24)
            for(const draw of this.show)draw(a)
            this.pour(a)
            this.meterKick+=dt/.16;this.punch+=dt/.13
            this.sun.angle=k.calm?0:34*u
            if(t>0&&this.anim>=this.countAt||t>=1&&this.countAt!==Infinity){
                const v=k.fmt(out.points*(1-(1-t)**2))
                this.countAt=t>=1?Infinity:this.anim+.031
                k.text(this.value,'+'+v);k.text(this.bars[2],v)
                this.note('WIN   '+v+this.waysText)
            }
            const pulses=this.fast?3:out.points>=9?13:9
            if(t>=(this.ticks+1)/(pulses+1)&&this.ticks<pulses){
                this.ticks++
                if(this.ticks%2)this.punch=0
                k.sound('coin',t)
            }
            const q=clamp((a-this.ttl+this.falls)/(this.falls*.86)),drop=q*q*(3-2*q)
            const lift=Math.sin(q*Math.PI)
            k.pos(this.pool,375+284*drop+38*lift,791+335*drop-54*lift)
            const kick=k.calm?0:.09*(1-clamp(this.punch))+.16*Math.sin(Math.PI*clamp((a-this.opens-.1-this.counts)/.3))
            k.scale(this.pool,Math.max(.001,shown>0?(k.calm?1:back(shown))*(1-.81*drop)*(1+kick):.001))
            k.alpha(this.pool,255*clamp((1-u)*10))
            k.alpha(this.borders,255*clamp((a-.05)*6))
            if(t>=1&&!this.winHold){
                this.winHold=1
                k.sound(out.points>=9?'win':'confirm')
            }
            if(drop>.91&&!this.delivered){
                this.delivered=true
                k.fx(654,1125,'star',5)
            }
            k.scale(this.bars[2],1+.2*Math.sin(Math.PI*clamp(this.meterKick)))
            out.featuredCells.forEach((j:number)=>{
                const cell=this.strip[j%5][Math.floor(j/5)],v=a-this.reach(j%5)
                const power=k.calm?0:clamp(v*9)*clamp((this.ttl-.34-a)*5)
                k.alpha(cell.light,k.calm?150:90+80*power*(.5+.5*Math.sin(v*5)))
            })
        }
        else if(!out.plans.length&&this.dim)this.shade(this.dim*(1-u))
        if(u>=1){
            this.pool.active=false;this.paid=null;this.settle()
            if(!out.points)for(const col of this.strip)for(const cell of col)k.alpha(cell.pic,255)
            this.autoTime=0;this.refresh()
            this.g.settled(out)
        }
    }
    // The bowl fills to the brim and the gold leaps up behind its host. The
    // curtain that follows belongs to Shows.transition.
    summon(i:number,done:()=>void){
        const k=this.k,tray=this.trays[i]
        this.entry=true
        this.note(names[i]+'   ·   UNLOCKED!')
        k.pose(this.hosts[i],k.calm?'Cast':'Boost')
        k.sound('coin')
        if(k.calm){k.after(.95,done);return}
        const night=k.veil(k.root,375,960,750,752,'#030624')
        const layer=k.group(this.panels[i],'BrimmingGold',0,0)
        layer.setSiblingIndex(this.hosts[i].getSiblingIndex())
        const gold=this.craft.fountain(layer,'coin',26,0,90,{vx:150,vy:900,g:1700,life:1.15,spread:.6,size:42})
        gold.launch(.5)
        const jets=[-88,88].map((x,j)=>this.craft.geyser(layer,x,130,330,.3+.08*j,1))
        k.after(.3,()=>k.sound('spray'))
        const from=this.level[i]
        k.after(.22,()=>k.sound('coin',.4));k.after(.45,()=>{k.sound('pour');k.pose(this.hosts[i],'Cast')})
        this.hosts.forEach((n,j)=>{if(j!==i)k.after(.3+.1*j,()=>k.pose(n,'Cheer'))})
        k.tick((_,t)=>{
            night.cover(.5*smooth(t/.6))
            this.level[i]=from+(1-from)*smooth(t/.5)
            this.stack(i)
            k.pos(tray.node,t<.6?3*Math.sin(t*46):0,122)
            k.scale(tray.node,1+.08*Math.sin(Math.PI*clamp((t-.4)/.4)))
            gold.draw(t);jets.forEach(draw=>draw(t))
        })
        k.after(1.3,done)
    }
    private step(dt:number,t:number){
        const k=this.k
        this.glints.forEach((n,j)=>{
            const u=(t*.396+j*.27)%1,i=j%3
            // Glints play on gold that is really in the bowl.
            if(j<6){n.active=this.level[i]>.15;k.pos(n,135+240*i+Math.cos(7*u+j)*62,455-70*this.level[i]*(j/6))}
            else k.pos(n,j%2?22+u*701:725-u*701,j<8?593:987)
            n.angle=u*125;k.scale(n,Math.max(.001,Math.sin(Math.PI*u)**7)*(j<6?1.16:.85))
        })
        this.lights.forEach((n,i)=>{
            const s=k.calm?.5:.5+.5*Math.sin(t*1.85-i*.94)
            k.alpha(n,62+24*s+60*(1-this.impacts[i]))
            // The gold settles toward the number of medals collected so far.
            const goal=clamp(this.g.gold[i]/FULL),v=this.level[i]
            if(!this.entry&&v!==goal){this.level[i]=Math.abs(goal-v)<.004?goal:v+(goal-v)*clamp(dt*5);this.stack(i)}
            k.alpha(this.glows[i],255*clamp(.9*v**1.5*(.8+.2*s)+.35*(1-this.impacts[i])))
            k.scale(this.glows[i],.55+.6*v)
        })
        if(!this.paid&&!this.rolling&&this.borders.active&&!k.calm){
            k.alpha(this.borders,218+37*Math.sin(t*3))
        }
        for(let j=this.pops.length-1;j>=0;j--){
            const p=this.pops[j],u=(p.t+=dt)/.85
            if(u>=1){k.remove(p.n);this.pops.splice(j,1);continue}
            k.pos(p.n,p.x,430-64*smooth(u*1.4));k.scale(p.n,back(u*3.6));k.alpha(p.n,255*clamp((1-u)*3.5))
        }
        for(let i=0;i<3;i++)if(this.impacts[i]<1){
            const u=this.impacts[i]=clamp(this.impacts[i]+dt/.7)
            const kick=Math.sin(Math.PI*clamp(u*2))
            k.scale(this.trays[i].node,1+.05*kick,1-.05*kick)
        }
        if(this.entry)return
        if(this.rolling){this.arrows.angle=(this.arrows.angle-dt*278)%360;this.fly(dt);this.roll(dt);return}
        this.arrows.angle=0
        if(this.paid){this.win(dt);return}
        if(this.g.running&&!k.locked&&(this.autoTime+=dt)>(this.g.turbo?.13:.42)){this.autoTime=0;this.go();return}
        // Between spins the hosts take turns playing to the crowd.
        if(!k.calm&&!k.locked&&(this.restless+=dt)>2.4){
            this.restless=0
            const beat=this.turn++
            k.pose(this.hosts[[0,1,2][beat%3]],['Invite','Cheer','Draw','Boost'][beat%4])
        }
        if(!this.g.running&&(this.tip+=dt)>4){this.note(['TAP A HERO TO PRACTICE','3 BLUE MEDALS  ·  FREE GAMES','6 GREEN MEDALS  ·  HOLD & SPIN','RED WILD  ·  PICK BONUS','243 WAYS  ·  '+STAKE+' PER SPIN'][this.nudge++%5])}
    }
}
