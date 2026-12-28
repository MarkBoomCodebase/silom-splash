const {chromium}=require('playwright'),{spawn}=require('node:child_process'),{once}=require('node:events'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
async function qa(scenario,site='',width=390,height=844,hash=''){
 let server,b;
 const fatal=[];
 try{
 if(!site){
 server=spawn(process.execPath,['studio/previews/silom-creator/serve.mjs'],{windowsHide:true});server.stderr.pipe(process.stderr);
 site=(await once(server.stdout,'data'))[0].toString().match(/http:[^\s]+/)[0]}
 b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage({viewport:{width,height},isMobile:width<500,hasTouch:true});
 p.on('console',m=>{if((m.type()==='error'||m.type()==='warning')&&!m.text().includes('GPU stall')&&fatal.length<6){console.log(m.type(),m.text().slice(0,420));if(m.type()==='error')fatal.push(m.text())}});
 p.on('pageerror',e=>{if(fatal.length<4)console.log(e.stack.slice(0,750));fatal.push(e.message)});
 p.on('response',r=>{if(r.status()>=400)console.log('Failed',r.status(),r.url().slice(-100))});
 const wait=n=>p.waitForTimeout(n),snap=async n=>{const file=path.join(os.tmpdir(),'native-'+n+'.png');await p.screenshot({path:file});console.log('Image',n)};
 const state=()=>p.evaluate(()=>{const c=window.host, k=c?.kit;return [k?.root?.name,k?.locked,c?.game?.tally.count,k?.frames?.size,k?.cast?.actors?.size,k?.audio&&Object.keys(k.audio.tracks).length,!!k?.audio?.channels?.find(s=>s.playing)]});
 const see=async(name,timeout=15500)=>p.waitForFunction(n=>window.findNode?.(n)&&!window.host.kit.locked,name,{timeout});
 async function tap(name,delay=130){
  await see(name);await wait(delay);
  const [x,y]=await p.evaluate(name=>{const n=findNode(name),a=host.kit.parent.worldPosition,b=n.worldPosition,rect=document.getElementById('GameCanvas').getBoundingClientRect(),z=Math.min(rect.width/750,rect.height/1334);return [rect.x+rect.width/2+(b.x-a.x-375)*z,rect.y+rect.height/2+(-b.y+a.y-667)*z]},name);
  await p.touchscreen.tap(x,y);await wait(130)
 }
 try{
 await p.addInitScript(()=>{window.logAudio=[];const f=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer)window.logAudio.push([Number(this.buffer.duration.toFixed(3)),this.context.state,this.loop]);return f.apply(this,args)}});await p.goto(site+hash,{waitUntil:'domcontentloaded',timeout:70000});
 await p.waitForFunction(()=>typeof System!=='undefined',null,{timeout:16000});
 await p.evaluate(async()=>{window.engine=await System.import('cc')});await p.waitForFunction(()=>{const cc=window.engine;const c=cc.director.getScene()?.getChildByName('SilomSplash')?.getComponent('SilomSplash'); if(c?.kit){window.host=c;window.engine=cc;return true}return false},null,{timeout:17000});
 await p.evaluate(()=>{window.findNode=(name,n=host.kit.root)=>{if(!n?.activeInHierarchy)return;if(n.name===name)return n;for(const child of n.children){const result=findNode(name,child);if(result)return result}}});
 await p.waitForFunction(()=>window.host?.game&&window.host.kit.root?.name!=='Ready',null,{timeout:16000})
 console.log(await p.evaluate(()=>({version:engine.VERSION,webgl:!!document.getElementById('GameCanvas').getContext('webgl2'),dom:document.querySelectorAll('button,main,dialog').length,canvas:document.querySelectorAll('canvas').length})));
 await scenario({p,wait,snap,see,tap,state});if(fatal.length)throw Error("page errors")
 console.log('sound starts',await p.evaluate(()=>logAudio.slice(-11)));console.log('finish',await state(),'errors',fatal.length)
 if(fatal.length)process.exitCode=1;
 }catch(e){console.log(e.message?.slice(0,360),await state());await snap('fault'+width);process.exitCode=1}
 }finally{await b?.close();server?.kill()}}

qa(async({p,wait,snap,see,tap,state})=>{
 const dir='studio/briefs/native-audit/'+process.argv[2];fs.mkdirSync(dir,{recursive:true})
 await tap('Start',1150);await see('Spin');await wait(740)
 await p.evaluate(()=>{
   const g=host.game,k=host.kit
   const data=window.timing={frames:[],spins:[]}
   let last=performance.now(),row,seq=0
   let base=true
   engine.director.on(engine.Director.EVENT_AFTER_UPDATE,()=>{
      const t=performance.now(),r=g.reels
      const moving=k.root.name==='BaseGame'&&r.rolling
      if(moving&&g.tally.count.round!==seq){
         seq=g.tally.count.round
         row={seq,start:t,first:0,stop:[0,0,0,0,0],win:null,paid:0,complete:0,fx:[],audioFrom:logAudio.length}
         data.spins.push(row)
      }
      if(row){
        if(k.root.name==='BaseGame'&&(r.rolling||r.paid)){
           data.frames.push(+(t-last).toFixed(2))
           r.stop.forEach((s,i)=>{if(s&&!row.stop[i])row.stop[i]=Math.round(t-row.start)})
           if(r.paid&&!row.paid){row.paid=Math.round(t-row.start);row.win=r.paid.points}
           if(r.paid?.points&&r.pool.active&&!row.first&&r.pool.scale.x>.2)row.first=Math.round(t-row.start)
           for(const [name,when] of Object.entries(k.audio.last)){
             if(Math.abs(when-k.audio.time)<.002)row.fx.push([name,Math.round(t-row.start)])
           }
        }else{
           row.complete=Math.round(t-row.start);row.sounds=logAudio.length-row.audioFrom;row=null
        }
      }
      last=t
   })
 })
 let win=false
 for(let i=0;i<10;i++){
   await tap('Spin',200)
   await p.waitForFunction(i=>timing.spins[i]?.complete>0,i,{timeout:20000})
   if(await p.evaluate(()=>!host.game.reels.canOpen()||host.kit.root.name!=='BaseGame')){
    for(let j=0;j<165;j++){
     if(await p.evaluate(()=>host.kit.root.name==='BaseGame'&&host.game.reels.canOpen()))break
     for(const key of ['SkipStory','StartBonus','bonusSkip','SkipWin','Collect'])if(await p.evaluate(n=>!host.kit.locked&&!!findNode(n),key))await tap(key,40)
     await wait(160)
    }
   }
 }
 const stats=await p.evaluate(()=>timing)
 fs.writeFileSync(dir+'/cadence.json',JSON.stringify(stats))
 console.log('settled',stats.spins.length,'stops',stats.spins[0].stop,'frames',stats.frames.length)
},process.argv[3]||'')
