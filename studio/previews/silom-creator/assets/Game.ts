import {Kit} from './Kit'
import {Reels} from './Reels'
import {Shows} from './Shows'
import {Panels} from './Panels'
import {Bonuses} from './Bonuses'
import {Story} from './Story'
import {createTally,planBonus,spinWays,exampleSpin,creditSum,STAKE} from './Rules'
const baseGrid=()=>[['duck','A','glasses'],['K','flower',2],['ball','J','duck'],['flower','glasses','Q'],['Q','ball','A']]
const session=()=>({rounds:0,hits:0,spent:0,won:0,features:[0,0,0],awards:[0,0,0]})
const modes=['PICK BONUS','FREE GAMES','HOLD & SPIN','GOLD RUSH']
const music=['pick','free','hold']
const tier=(v:number)=>v>=360?3:v>=180?2:v>=90?1:0
export class Game {
    readonly tally=createTally()
    grid=baseGrid()
    gold=[0,0,0]
    turbo=false
    running=false
    summary=session()
    private left=0
    private finishing=false
    private inSpin=false
    private reels:Reels
    private show:Shows
    private bonuses:Bonuses
    private panels:Panels
    private story:Story
    private watching=false
    private restarting=false
    private afterCurtain?:()=>void
    constructor(readonly k:Kit){
        this.show=new Shows(k);this.bonuses=new Bonuses(k);this.panels=new Panels(k,this);this.story=new Story(k)
    }
    boot(){
        const ref=typeof location==='undefined'?'':location.hash
        if(ref==='#watch'){
            this.watching=true;this.autoStart(10,false)
            return
        }
        const entry=ref.startsWith('#review-')?ref.slice(8):''
        if(!entry){this.title();return}
        const award=['nice','big','mega','super'].indexOf(entry),bonus=['pick','free','hold'].indexOf(entry)
        if(award>=0)this.preview(award)
        else if(bonus>=0)this.practice(bonus)
        else if(entry==='buy')this.shop()
        else if(['menu','help','auto'].includes(entry))this.panel(entry)
        else{this.home();if(entry==='spin')this.reels.tap()}
    }
    private change(index:number,next:()=>void){
        const k=this.k
        if(k.locked)return
        k.locked=true
        const overlay=k.group(k.overlay,'Crossing')
        this.show.transition(overlay,index,next,()=>{
            k.remove(overlay);k.locked=false
            // A second earned feature may already be queued behind an award.
            const resume=this.afterCurtain
            this.afterCurtain=undefined
            if(resume)resume()
        })
    }
    title(){
        this.k.scene('Title')
        this.show.title(()=>{this.k.sound('enter');this.change(3,()=>this.home())})
    }
    home(){
        this.k.audio.loop('main')
        this.k.scene('BaseGame')
        this.reels=new Reels(this.k,this)
        if(this.watching)this.k.button(this.k.root,'ExitWatch','PLAY',101,1042,191,79,()=>this.reset(),'orange',35)
    }
    space(){if(this.k.root?.name==='BaseGame'){this.k.audio.unlock();this.reels.tap()}}
    reset(){
        this.running=this.finishing=this.inSpin=this.turbo=this.watching=this.restarting=false
        this.left=0;this.summary=session();this.tally.reset();this.gold=[0,0,0];this.grid=baseGrid()
        this.home()
    }
    panel(name:string){this.panels.show(name)}
    autoLabel(){return isFinite(this.left)?String(this.left):'UNLIMITED'}
    autoStart(count:number,turbo:boolean){
        this.summary=session()
        this.left=count;this.turbo=turbo;this.running=true;this.finishing=false
        this.home()
    }
    cancelAuto(){
        if(this.watching){this.reset();return}
        this.left=0;this.running=false
        if(this.inSpin)this.finishing=true
        else if(this.summary.rounds)this.panel('summary')
        else this.home()
    }
    begin(){
        if(this.inSpin)return
        if(!this.tally.start()){
            this.running=false;this.left=0;this.panel('reset')
            return
        }
        this.inSpin=true
        if(this.running)this.left--
        return this.watching?exampleSpin(this.summary.rounds):spinWays()
    }
    settled(out:any){
        const next=()=>{
            if(this.tally.next)this.trigger(this.tally.next,false)
            else this.complete(this.k.root.name!=='BaseGame')
        }
        if(out.points>=45)this.award(out.points,'',next)
        else next()
    }
    private complete(restore:boolean){
        this.inSpin=false
        if(this.running||this.finishing){
            const row:any=this.tally.recent[0],sum=this.summary
            sum.rounds++;sum.spent+=STAKE;sum.won=creditSum([sum.won,row.total])
            if(row.total>0)sum.hits++
            row.bonuses.forEach((p:any)=>{sum.features[p.index]++;sum.awards[p.index]=creditSum([sum.awards[p.index],p.total])})
            if(this.left<=0||this.tally.count.score<STAKE){
                this.finishing=this.running=false
                if(this.watching){this.reset();return}
                this.k.audio.loop('main')
                this.panel('summary');return
            }
        }
        if(restore)this.home()
    }
    preview(i:number){this.award([15,120,300,650][i],'',()=>this.panel('gallery'))}
    private award(value:number,subtitle:string,done:()=>void,boards?:number[]){
        const k=this.k
        k.scene('Award')
        k.sound('cheer')
        this.show.award(value,tier(value),subtitle,()=>{
            if(subtitle)k.sound('cash')
            this.change(3,done)
        },boards)
    }
    practice(index:number){this.trigger(planBonus(index),true)}
    private trigger(plan:any,practice:boolean){
        const i=plan.index,k=this.k
        const start=()=>{
            k.audio.loop(music[i])
            this.change(i,()=>{
                k.scene('Story'+i)
                this.story.open(i,()=>this.change(i,()=>{
                    k.scene('Intro'+i)
                    this.show.intro(i,practice,()=>this.change(i,()=>this.play(plan,practice)))
                }))
            })
        }
        if(k.root.name==='BaseGame')this.reels.summon(i,start)
        else if(k.locked)this.afterCurtain=start
        else start()
    }
    private play(plan:any,practice:boolean){
        const i=plan.index,k=this.k
        k.scene('Bonus'+i)
        this.bonuses.play(plan,practice,()=>this.award(plan.total,(practice?'PRACTICE  /  ':'')+modes[i],()=>{
            if(practice){this.home();return}
            if(!this.tally.finish(plan))return
            this.gold[i]=0
            if(this.tally.next)this.trigger(this.tally.next,false)
            else this.complete(true)
        }))
    }
    shop(){
        const k=this.k
        k.scene('Shop')
        this.bonuses.shop(this.tally.count.score,(option:number)=>{
            const sale=this.tally.purchase(option)
            if(!sale)return
            k.sound('confirm')
            k.audio.loop(music[sale.powers.length===1?sale.powers[0]:2])
            this.change(3,()=>{
                k.scene('Story3')
                this.story.open(3,()=>this.change(3,()=>{
                    k.scene('Purchased')
                    this.bonuses.purchased(sale,()=>this.award(sale.total,modes[3],()=>{
                        if(this.tally.collectPurchase(sale))this.home()
                    },sale.boards.map(b=>b.total)))
                }),sale.powers)
            })
        },()=>this.home())
    }
}
