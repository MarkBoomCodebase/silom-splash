import {AudioClip,AudioSource,Node,resources,sys,JsonAsset,assetManager} from 'cc'

// The stereo cues are normalized in remix-coins.py. Keep the mechanical
// ticks quiet and centered, leaving room for the last latch and payout.
const level:Record<string,number>={
    bubble:.35,bowl:.52,spray:.41,rush:.39,wheel:.37,spin:.48,
    stop:.212,stop1:.4,stop2:.406,stop3:.415,stop4:.424,stop5:.46,
    coin:.45,confirm:.5,impact:.5,enter:.52,cash:.53,cheer:.56
}
const duck:Record<string,number>={
    spin:.22,spray:.23,rush:.23,wheel:.46,confirm:.32,
    enter:.54,impact:.39,cash:.54,cheer:.76
}
const cooldown:Record<string,number>={
    bubble:.078,coin:.078,stop:.068,bowl:.1,wheel:.36,impact:.24,cheer:.45,cash:.31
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
    music=this.pref('music')
    sfx=this.pref('sfx')
    private pref(kind:string){try{return sys.localStorage.getItem('silom.audio.'+kind)!=='off'}catch{return true}}
    constructor(host:Node){
        for(let i=0;i<3;i++){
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
    play(key:string){
        if(!this.sfx||!this.tracks[key]||this.time-(this.last[key]??-10)<(cooldown[key]??.048))return
        this.last[key]=this.time
        // Several boards can land at once. Soften simultaneous hits without
        // consuming game RNG or changing the timing of any visible drop.
        const latch=key.startsWith('stop')&&key!=='stop'
        const volume=(level[key]??.4)/Math.sqrt(1+this.density*(latch?.41:.79))
        this.density+=(key==='bubble'||key==='stop')?.4:1
        this.channels[2].playOneShot(this.tracks[key],volume)
        this.sidechain=Math.max(this.sidechain,duck[key]??0)
    }
    step(dt:number){
        this.time+=dt;this.sidechain-=dt
        this.density*=Math.exp(-dt/.084)
        for(let i=0;i<2;i++){
            const p=this.channels[i],v=this.active===i?(this.sidechain>0?.118:.207):0
            const rate=!v?8:v<p.volume?21:5.6
            if(Math.abs(p.volume-v)>.001)p.volume+= (v-p.volume)*(1-Math.exp(-dt*rate))
            else if(!v&&p.playing){p.stop();p.volume=0}
        }
    }
}
