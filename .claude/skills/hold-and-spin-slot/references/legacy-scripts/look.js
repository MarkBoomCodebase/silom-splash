// node look.js <build folder> <port> <WxH> <script.js>   Plays a build hidden, with its own clock (Windows, Edge). Pictures go to ./look
// script.js: module.exports = async ({ ev, snap }) => { await ev('G.demo([0,1,2])'); await ev('run(12)'); await snap('a'); }
// In the page: G = the game, run(seconds, stopWhen) moves the clock, touch(x, y) taps, info() = state. Use another port for each run at the same time.
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.mp3':'audio/mpeg','.webp':'image/webp','.wasm':'application/wasm'};
const [,,dir,port,size,script]=process.argv,dbg=+port+100,W=ms=>new Promise(r=>setTimeout(r,ms));
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(new URL(q.url,'http://x').pathname);fs.readFile(path.join(dir,u==='/'?'index.html':u),(e,d)=>{if(e)return r.writeHead(404).end();r.setHeader('content-type',T[path.extname(u)]||(u==='/'?'text/html':'application/octet-stream'));r.end(d)})}).listen(+port,'127.0.0.1');
(async()=>{const b=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--mute-audio','--no-first-run','--window-size='+size.replace('x',','),'--remote-debugging-port='+dbg,'--user-data-dir='+path.join(require('os').tmpdir(),'slot-look','s'+port),'http://127.0.0.1:'+port+'/'],{stdio:'ignore'});
 let t;for(let i=0;i<60&&!t;i++){await W(250);try{t=(await(await fetch(`http://127.0.0.1:${dbg}/json`)).json()).find(x=>x.type==='page')}catch{}}
 const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const P={},errs=[];
 ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id)P[d.id](d.result);if(d.method==='Runtime.exceptionThrown'||d.method==='Runtime.consoleAPICalled'&&d.params.type==='error')errs.push(JSON.stringify(d.params).slice(0,600))};
 const S=(method,params={})=>new Promise(r=>{P[++id]=r;ws.send(JSON.stringify({id,method,params}))}),ev=async e=>{const r=await S('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)errs.push(JSON.stringify(r.exceptionDetails).slice(0,500));return r.result?.value};
 await S('Runtime.enable');await S('Emulation.setFocusEmulationEnabled',{enabled:true});const [w,h]=size.split('x').map(Number);await S('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});await S('Page.reload');await W(500);
 for(let i=0;i<60&&!await ev('!!(window.slot&&(slot.game||slot.error))');i++)await W(400);
 const er=await ev('slot.error');if(er){console.log(er)}
 await ev(`(()=>{const g=slot.game;window.G=g;g.update=()=>{};window.run=async(s,ok)=>{const n=Math.round(s*30);for(let i=0;i<n;i++){g.step(1/30);if(ok&&ok())return true;if(i%60===59)await new Promise(r=>setTimeout(r))}return !ok};window.touch=(x,y)=>{const e=g.node.getComponent('cc.UITransform'),p=g.node.worldPosition;g.node.emit('touch-end',{getUILocation(){return{x:p.x+x-375,y:p.y+667-y}}})};window.info=()=>g.info_()})()`);
 const out=path.join(process.cwd(),'look');fs.mkdirSync(out,{recursive:true});
 const snap=async n=>{await W(120);const s=await S('Page.captureScreenshot',{format:'jpeg',quality:85});fs.writeFileSync(path.join(out,n+'.jpg'),Buffer.from(s.data,'base64'))};
 try{await require(path.resolve(script))({ev,snap,W})}catch(e){console.log('SCRIPT',e.stack)}
 console.log('errors',errs.length,errs.slice(0,3).join('\n'));await S('Browser.close');srv.close();setTimeout(()=>process.exit(),300)})();
