import {AudioClip,AudioSource,Node,resources,sys,JsonAsset,assetManager} from 'cc'

// master-cues.py levels the stereo cues and tunes them to the music. Keep the mechanical
// ticks quiet and centered, leaving room for the last latch and payout.
const level:Record<string,number>={
    bubble:.35,bowl:.52,spray:.41,rush:.39,wheel:.37,spin:.48,
    stop:.212,stop1:.4,stop2:.406,stop3:.415,stop4:.424,stop5:.46,
    coin:.44,reel:.3,combo1:.44,combo2:.46,combo3:.48,combo4:.5,combo5:.54,lift:.36,medal:.34,pour:.5,win:.56,rankup:.54,bonus:.58,jackpot:.62,confirm:.5,impact:.5,enter:.52,cash:.53,cheer:.5,
    wave:.46,petals:.4,tuktuk:.4,trumpet:.4,lantern:.36,tank:.58
}
const duck:Record<string,number>={
    spin:.22,combo5:.5,spray:.23,rush:.23,wheel:.46,confirm:.32,
    enter:.54,impact:.39,cash:.54,cheer:.76,
    pour:.8,win:1,rankup:.6,bonus:1.6,jackpot:3,tank:.8
}
const cooldown:Record<string,number>={
    bubble:.078,coin:.078,stop:.068,bowl:.1,wheel:.36,impact:.24,cheer:.45,cash:.31,
    lift:.09,medal:.09,pour:.5,win:.6,rankup:.3,bonus:1,jackpot:1.5,
    wave:.5,petals:.5,trumpet:.6,lantern:.12
}
export class Sound {
    private tracks:Record<string,AudioClip>={}
    private channels:AudioSource[]=[]
    private last:Record<string,number>={}
    private time=0
    private active=-1
    private track='main'
    private opened=false
    private sidechain=0
    private density=0
    private rung=0
    private rattle=false
    music=this.pref('music')
    sfx=this.pref('sfx')
    private pref(kind:string){try{return sys.localStorage.getItem('silom.audio.'+kind)!=='off'}catch{return true}}
    constructor(host:Node){
        for(let i=0;i<4;i++){
            const n=new Node('FestivalAudio'+i);host.addChild(n)
            const voice=n.addComponent(AudioSource)
            voice.playOnAwake=false
            this.channels.push(voice)
        }
    }
    load(){
        for(const bank of ['Effects','Themes'])resources.load(bank,JsonAsset,(e,data)=>{
            if(e){console.warn('Audio unavailable',bank);return}
            for(const [name,bytes] of Object.entries(data.json)){
                assetManager.loadRemote<AudioClip>('data:audio/mpeg;base64,'+bytes,{ext:'.mp3'},(err,clip)=>{
                    if(err){console.warn('Could not load',name);return}
                    this.tracks[name]=clip
                    if(name===this.track)this.loop(name)
                })
            }
        })
    }
    unlock(){if(!this.opened){this.opened=true;this.loop(this.track)}}
    toggle(key:'sfx'|'music'){
        this[key]=!this[key]
        try{sys.localStorage.setItem('silom.audio.'+key,this[key]?'on':'off')}catch{}
        if(key==='music')this.loop(this.track)
        this.play('bubble')
    }
    loop(key:string){
        this.track=key
        if(!this.music){this.active=-1;return}
        const clip=this.tracks[key]
        if(!this.opened||!clip||this.channels[this.active]?.clip===clip)return
        this.active=this.active===0?1:0
        const player=this.channels[this.active]
        player.stop();player.clip=clip;player.volume=0;player.loop=true;player.play()
    }
    // The rattle under a spin. It ends with the last latch, however the spin was cut short.
    reel(on:boolean){
        const p=this.channels[3],clip=this.tracks.reel
        this.rattle=on&&this.sfx
        if(!this.rattle||!clip)return
        p.stop();p.clip=clip;p.volume=level.reel;p.play()
    }
    // The slot bells climb a scale. A counter passes its progress from 0 to 1. Loose
    // coins climb by themselves and start again after a short pause.
    private coin(progress?:number){
        const n=this.rung=this.time-(this.last.coin??-10)<.7?this.rung+1:0
        const at=progress===undefined?(n<10?n:7+n%3):Math.min(9,Math.floor(progress*7.99)+[0,1,2][n%3])
        return 'coin'+(at+1)
    }
    play(key:string,progress?:number){
        if(!this.sfx||this.time-(this.last[key]??-10)<(cooldown[key]??.048))return
        const name=key==='coin'?this.coin(progress):key
        // The Hold & Spin music sits a semitone higher than the others.
        const clip=/^(hold|story[23])$/.test(this.track)&&this.tracks[name+'h']||this.tracks[name]
        if(!clip)return
        this.last[key]=this.time
        // Several boards can land at once. Soften simultaneous hits without
        // consuming game RNG or changing the timing of any visible drop.
        const latch=key.startsWith('stop')&&key!=='stop'
        const volume=(level[key]??.4)/Math.sqrt(1+this.density*(latch?.41:.79))
        this.density+=(key==='bubble'||key==='stop')?.4:1
        this.channels[2].playOneShot(clip,volume)
        this.sidechain=Math.max(this.sidechain,duck[key]??0)
    }
    step(dt:number){
        this.time+=dt;this.sidechain-=dt
        this.density*=Math.exp(-dt/.084)
        const reel=this.channels[3]
        if(!this.rattle&&reel.playing){
            reel.volume=Math.max(0,reel.volume-dt*5)
            if(!reel.volume)reel.stop()
        }
        for(let i=0;i<2;i++){
            const p=this.channels[i],v=this.active===i?(this.sidechain>0?.118:.207):0
            const rate=!v?8:v<p.volume?21:5.6
            if(Math.abs(p.volume-v)>.001)p.volume+= (v-p.volume)*(1-Math.exp(-dt*rate))
            else if(!v&&p.playing){p.stop();p.volume=0}
        }
    }
}
