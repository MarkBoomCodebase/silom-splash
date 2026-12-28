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
 await p.addInitScript(()=>{window.logAudio=[];const f=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer)window.logAudio.push([Math.round(performance.now()),window.host?.kit.root.name,Number(this.buffer.duration.toFixed(3)),this.context.state,this.loop]);return f.apply(this,args)}});await p.goto(site+hash,{waitUntil:'domcontentloaded',timeout:70000});
 await p.waitForFunction(()=>typeof System!=='undefined',null,{timeout:16000});
 await p.evaluate(async()=>{window.engine=await System.import('cc')});await p.waitForFunction(()=>{const cc=window.engine;const c=cc.director.getScene()?.getChildByName('SilomSplash')?.getComponent('SilomSplash'); if(c?.kit){window.host=c;window.engine=cc;return true}return false},null,{timeout:17000});
 await p.evaluate(()=>{window.findNode=(name,n=host.kit.root)=>{if(!n?.activeInHierarchy)return;if(n.name===name)return n;for(const child of n.children){const result=findNode(name,child);if(result)return result}}});
 await p.waitForFunction(()=>window.host?.game&&window.host.kit.root?.name!=='Ready',null,{timeout:16000})
 console.log(await p.evaluate(()=>({version:engine.VERSION,webgl:!!document.getElementById('GameCanvas').getContext('webgl2'),dom:document.querySelectorAll('button,main,dialog').length,canvas:document.querySelectorAll('canvas').length})));
 await p.evaluate(()=>{
   window.snapshot={version:engine.VERSION,times:[],sounds:[],slow:[],gaps:[],press:[],curtains:[]}
   let crossing=null
   let scene='',last=0
   const observed={}
   engine.director.on(engine.Director.EVENT_AFTER_UPDATE,()=>{
      const t=Math.round(performance.now()),k=host.kit
      if(k.locked&&!crossing)crossing=[t,k.root.name]
      if(!k.locked&&crossing){snapshot.curtains.push([...crossing,k.root.name,t-crossing[0]]);crossing=null}
      if(scene!==k.root.name){scene=k.root.name;snapshot.times.push([t,scene])}
      if(t-last>=60&&last)snapshot.slow.push([t,scene,t-last])
      if(last)snapshot.gaps.push(t-last)
      last=t
      for(const [n,v] of Object.entries(k.audio.last))if(observed[n]!==v){
        observed[n]=v;snapshot.sounds.push([t,scene,n])
      }
   })
 })
 const dest='studio/briefs/native-audit/'+process.argv[2]
 fs.mkdirSync(dest,{recursive:true})
 const label=async n=>{await p.screenshot({path:dest+'/'+n+'.png'})}
 try{await scenario({p,wait,see,tap:async(n,d)=>{await tap(n,d);await p.evaluate(n=>snapshot.press.push([Math.round(performance.now())-130,n]),n)},snap:label,state})}finally{
   const data=await p.evaluate(()=>({...snapshot,clips:Object.keys(host.kit.audio.tracks).length,audioStarts:logAudio,account:host.game.tally.count,lights:host.kit.glowMaterials?.length,materials:!!host.kit.motion}))
   fs.writeFileSync(dest+'/scenes.json',JSON.stringify({...data,fatal}))
   console.log('scenes seen',data.times.length,'sfx',data.sounds.length,'buffers',data.audioStarts.length,'errors',fatal.length)
 }
 console.log('sound starts',await p.evaluate(()=>logAudio.slice(-11)));console.log('finish',await state(),'errors',fatal.length)
 if(fatal.length)process.exitCode=1;
 }catch(e){console.log(e.message?.slice(0,360),await state());await snap('fault'+width);process.exitCode=1}
 }finally{await b?.close();server?.kill()}}

qa(async({p,wait,snap,see,tap,state})=>{
 const click=async(key,label,delay=440)=>{await tap(key,290);await wait(delay);if(label)await snap(label)}
 await wait(1380);await snap('title')
 await tap('Start');await see('Spin');await wait(570);await snap('idle')
 await tap('Spin',440);await wait(780);await snap('roll');await wait(670);await snap('stop')
 await wait(520);await snap('result')
 // A naturally triggered bonus can follow the test spin.
 for(let i=0;i<125;i++){
   if(await p.evaluate(()=>host.kit.root.name==='BaseGame'&&!host.kit.locked&&host.game.reels.canOpen()))break
   for(const key of ['SkipStory','StartBonus','bonusSkip','SkipWin','Collect']){
     if(await p.evaluate(n=>!host.kit.locked&&!!findNode(n),key))await tap(key,0)
   }
   await wait(320)
 }
 await click('help','help');await click('Help1','guide0')
 for(const i of [1,2,3])await click('Guide'+i,'guide'+i)
 await click('Help2','pays'); await tap('GotIt');await click('Round','rounds');await tap('Close');await click('auto','auto');await tap('Close')
 await click('menu','menu');await click('MenuReset','reset');await tap('Cancel')
 await click('Menugallery','gallery')
 for(let i of [0,1,2,3]){
   await tap('Preview'+i,410);await see('Award')
   await wait([1290,1970,2940,4010][i]);await snap('tier'+i)
   await see('Preview0',20000)
 }
 await tap('Close')
 for(const i of [0,1,2]){
   await tap('Practice'+i,460);await wait(1830);await snap('portal'+i);await see('Story'+i)
   await wait(1430);await snap('story'+i)
   await see('StartBonus');await wait(810);await snap('intro'+i)
   await tap('StartBonus');await see('bonusSkip')
   await wait(i===2?3590:1420);await snap('bonus'+i)
   await tap(['pick0','wheelSpin','respin'][i],320);await wait(i===1?5570:989);await snap('action'+i)
   if(i===0){await click('pick1','nextpick',970);await click('pick2','third',1080)}
   else await wait(2070)
   if(await p.evaluate(()=>!!findNode('bonusSkip')))await tap('bonusSkip')
   await see('Collect');await wait(520);await snap('payout'+i);await tap('Collect');await see('Spin')
 }
 for(const i of [0,1]){
   await click('BuyBonus','shop',1100);await click('shopOffer'+i,'confirm'+i,680)
   await tap('shopConfirm');await see('Story3');await wait(1185);await snap('buyStory'+i)
   await see('Purchased');await wait(7600);await snap('board'+i);await tap('respin')
   await wait(625);await snap('rollBoard'+i);await wait(1080);await snap('actionBoard'+i);await wait(1480)
   if(await p.evaluate(()=>!!findNode('bonusSkip')))await tap('bonusSkip')
   await see('Collect');await wait(960);await snap('collect'+i);await tap('Collect');await see('Spin')
 }
 await tap('menu',490);await click('Menuhistory','history');await tap('FilterBUY');await click('Round3','detail')
 await click('Breakdown','breakdown');await tap('Close')
 await wait(790)
},process.argv[3]||'').catch(e=>{console.error(e.message);process.exitCode=1})
