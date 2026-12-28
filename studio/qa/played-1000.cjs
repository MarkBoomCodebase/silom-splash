// Play the public Cocos web demo through touch controls only. The observer never
// changes the RNG, payouts, frame timing, rounds, or game state.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const site=process.argv[2], out=path.resolve('studio/briefs/native-audit',process.argv[3]||'before')
fs.mkdirSync(out,{recursive:true})
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function batch(id){
 const dest=path.join(out,'batch-'+id+'.json')
 if(fs.existsSync(dest)&&JSON.parse(fs.readFileSync(dest)).rows?.length===100)return
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const errors=[]
 const start=Date.now()
 let p
 try{
 p=await browser.newPage({viewport:{width:270,height:480},isMobile:true,hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message.slice(0,180)))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url().split('/').pop()+' '+r.status())})
 const res=await p.goto(site,{timeout:100000})
 assert.equal(res.status(),200)
 await p.evaluate(async()=>{window.engine=await System.import('cc')})
 await p.waitForFunction(()=>engine.director.getScene()?.getChildByName('SilomSplash')?.getComponent('SilomSplash')?.kit?.root?.name==='Title',null,{timeout:100000})
 await p.evaluate(()=>{
 const host=engine.director.getScene().getChildByName('SilomSplash').getComponent('SilomSplash')
 const k=host.kit,g=host.game
 const audit=window.audit={rows:[],events:[],sounds:[],skips:[],errors:[],clips:0,version:engine.VERSION,flight:!!k.motion}
 const lastCue={}
 function find(name,node=k.root){
   if(!node?.activeInHierarchy)return
   if(node.name===name)return node
   for(const n of node.children){const match=find(name,n);if(match)return match}
 }
 window.ui=name=>{
   if(k.locked)return
   const node=find(name);if(!node)return
   const base=k.parent.worldPosition,d=node.worldPosition,r=document.getElementById('GameCanvas').getBoundingClientRect()
   const scale=Math.min(r.width/750,r.height/1334)
   return [r.x+r.width/2+(d.x-base.x-375)*scale,r.y+r.height/2-(d.y-base.y+667)*scale]
 }
 let name='',entered=0,frames=0,round=0
 const read=()=>{
  const now=performance.now(),count=g.tally.count
  if(name!==k.root.name){name=k.root.name;entered=now;audit.events.push([count.round,name,Math.round(now)])}
  if(count.round!==round){round=count.round;audit.events.push([round,'Spin',Math.round(now)])}
  for(const cue in k.audio.last)if(lastCue[cue]!==k.audio.last[cue]){
   lastCue[cue]=k.audio.last[cue]
   audit.sounds.push([count.round,name,cue,Math.round(now)])
  }
  frames++
  if(g.summary.rounds>audit.rows.length){
   const row=g.tally.recent[0]
   if(!row||row.round!==audit.rows.length+1){audit.errors.push('Missing round '+g.summary.rounds);return}
   audit.rows.push({...JSON.parse(JSON.stringify(row)),endMs:Math.round(now),frames})
   frames=0
  }
  audit.clips=Math.max(audit.clips,Object.keys(k.audio.tracks).length)
 }
 engine.director.on(engine.Director.EVENT_AFTER_UPDATE,read)
 window.stepInfo=()=>({name,age:performance.now()-entered,id:entered,round:g.tally.count.round,n:audit.rows.length,ready:!k.locked,collect:!!find('Collect'),auto:find('bonusAuto')?.getChildByName('Label')?.getComponent(engine.Label)?.string,summary:g.summary,turbo:g.turbo,frames:engine.director.getTotalFrames()})
 })
 const tap=async name=>{
  const xy=await p.evaluate(n=>window.ui(n),name)
  if(!xy)return false
  await p.touchscreen.tap(xy[0],xy[1])
  return true
 }
 async function press(key,ms=300){
  await p.waitForFunction(n=>!!window.ui(n),key,{timeout:36000})
  await delay(ms)
  assert(await tap(key),'Button '+key)
 }
 await press('Start',1050);await press('turbo',390);await press('auto',230);await press('Auto100',440)
 let last='',picked=0,acted=0,progress=-1,lastMoved=Date.now(),state,frame=-1,prev=0
 while(true){
   await delay(270)
   state=await p.evaluate(()=>stepInfo())
   const {name,ready,n,id:scene}=state
   if(frame!==state.frames){lastMoved=Date.now();frame=state.frames}
   if(Date.now()-lastMoved>65000||Date.now()-start>1600000)throw Error('Run stalled '+JSON.stringify(state))
   if(last!==scene){picked=0;acted=0;last=scene;prev=Date.now()}
   if(progress!==n||Date.now()-prev>6000){
     progress=n;prev=Date.now()
     fs.writeFileSync(dest+'.progress',JSON.stringify({id,n,scene:name,age:Math.round(state.age),seconds:Math.round((Date.now()-start)/1000),turbo:state.turbo,errors:errors.length}))
     if(n%25===0)console.log('Set',id,n,name)
   }
   if(n===100&&name==='Panelsummary')break
   if(!ready||state.age<790)continue
   if(name.startsWith('Intro')&&state.age>1150)await tap('StartBonus')
   if(name==='Bonus0'&&state.age-acted>1080&&picked<12){
     const i=await p.evaluate(()=>{for(let j=0;j<12;j++){let node;const host=engine.director.getScene().getChildByName('SilomSplash').getComponent('SilomSplash');const scan=n=>{if(n.name==='pick'+j)node=n;else if(!node)n.children.forEach(scan)};scan(host.kit.root);if(node?.getChildByName('bowl')?.active)return j}return -1})
     if(i>=0&&await tap('pick'+i)){acted=state.age;picked=i}
   }
   if(name==='Bonus1'&&state.age>1150&&!acted){if(await tap('wheelSpin'))acted=state.age}
   if(name==='Bonus2'&&state.auto==='AUTO'&&state.age-acted>1600){if(await tap('bonusAuto'))acted=state.age}
   if(name==='Award'&&state.collect){await delay(420);await tap('Collect')}
   if(name.startsWith('Bonus')&&state.age>140000){
     await p.evaluate(()=>audit.skips.push(stepInfo().round))
     await tap('bonusSkip')
   }
 }
 const result=await p.evaluate(()=>audit)
 await delay(1360)
 await p.screenshot({path:dest.replace('.json','.png')})
 const full={id,site,seconds:(Date.now()-start)/1000,summary:state.summary,...result,errors:errors.concat(result.errors)}
 fs.writeFileSync(dest,JSON.stringify(full))
 let cents=1000000
 for(const [i,r] of result.rows.entries()){
  cents+=Math.round(100*r.total)-900
  assert.equal(r.round,i+1);assert.equal(Math.round(r.total*100),Math.round(100*r.base)+Math.round(100*r.bonus));assert.equal(Math.round(100*r.balance),cents)
 }
 assert.equal(result.rows.length,100);assert.equal(state.summary.rounds,100);assert.equal(full.errors.length,0)
 console.log('Completed',id,state.summary.rounds,full.seconds)
 }catch(e){
 console.log('Failure',id,e.message.slice(0,400));process.exitCode=1
 if(p){await p.screenshot({path:dest+'.failure.png'}).catch(()=>{});fs.writeFileSync(dest+'.failure',JSON.stringify({errors,reason:e.message,observations:await p.evaluate(()=>window.audit).catch(()=>{})}))}
 }finally{await browser.close()}
}
const queue=Array.from({length:10},(_,j)=>j+1)
async function worker(i){await delay(i*1400);while(queue.length)await batch(queue.shift())}
Promise.all(Array.from({length:5},(_,i)=>worker(i))).catch(e=>{console.error(e);process.exitCode=1})
