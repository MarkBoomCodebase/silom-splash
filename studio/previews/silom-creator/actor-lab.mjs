// Draws the jointed actors with the game's own acting:
//   node actor-lab.mjs <folder> [mali|chang|ton] [act ...]   one strip per act
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes, createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
const here = fileURLToPath(new URL('.', import.meta.url))
const { chromium } = createRequire(join(here, '../../../package.json'))('playwright')
const [folder = '.', ...want] = process.argv.slice(2)
mkdirSync(folder, { recursive: true })
const all = ['mali', 'chang', 'ton'], names = all.filter(n => !want.some(w => all.includes(w)) || want.includes(n)), pick = want.filter(w => !all.includes(w))
const read = (n, x) => readFileSync(join(here, `assets/resources/actors/${n}_${x}`))
const data = Object.fromEntries(names.map(n => [n, { ske: JSON.parse(read(n, 'ske.json')), tex: JSON.parse(read(n, 'tex.json')), art: 'data:image/webp;base64,' + read(n, 'tex.webp').toString('base64') }]))
const code = stripTypeScriptTypes(readFileSync(join(here, 'assets/Actor.ts'), 'utf8')).replace(/^export /gm, '')
const page = `<!doctype html><body><script>
${code}
const data=${JSON.stringify(data)}, all=${JSON.stringify(all)}
const cv=document.createElement('canvas');cv.width=760;cv.height=1000
const gl=cv.getContext('webgl',{premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:true})
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o}
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec4 a;varying vec2 v;void main(){v=a.zw;gl_Position=vec4(a.x/380.-1.,1.-a.y/500.,0,1);}'))
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'precision highp float;varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}'));gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);gl.useProgram(pr)
gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
const mul=(P,L)=>[P[0]*L[0]+P[2]*L[1],P[1]*L[0]+P[3]*L[1],P[0]*L[2]+P[2]*L[3],P[1]*L[2]+P[3]*L[3],P[0]*L[4]+P[2]*L[5]+P[4],P[1]*L[4]+P[3]*L[5]+P[5]]
async function open(n){const d=data[n];if(d.gl)return d;const im=new Image();im.src=d.art;await im.decode();d.gl=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,d.gl);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)
 for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v)
 d.arm=d.ske.armature[0];d.reg=Object.fromEntries(d.tex.SubTexture.map(s=>[s.name,s]));return d}
function draw(d,a,ox,oy,S){const B=d.arm.bone,id={},M=[],R=[];B.forEach((b,i)=>{id[b.name]=i;const p=b.parent===undefined?-1:id[b.parent],x=b.transform?.x||0,y=b.transform?.y||0,o=a.out,k=i*5,c=Math.cos(o[k]),s=Math.sin(o[k])
  const L=[c*o[k+1],s*o[k+1],-s*o[k+2],c*o[k+2],x+o[k+3],y+o[k+4]];M.push(mul(p<0?[S,0,0,S,ox,oy]:M[p],L));R.push(p<0?[0,0]:[R[p][0]+x,R[p][1]+y])})
 gl.bindTexture(gl.TEXTURE_2D,d.gl);const TW=d.tex.width,TH=d.tex.height
 d.arm.slot.forEach((s,q)=>{const n=a.show[s.name]??s.displayIndex??0;if(n<0)return;const w=d.arm.skin[0].slot[q].display[n];if(!w)return;const r=d.reg[w.path],v=[],b=M[id[s.parent]]
  let tri;if(w.type==='mesh'){tri=w.triangles;let k=0;for(let i=0;i<w.vertices.length/2;i++){const x=w.vertices[2*i],y=w.vertices[2*i+1];let X=0,Y=0,c=w.weights[k++];while(c--){const j=w.weights[k++],f=w.weights[k++],m=M[j],lx=x-R[j][0],ly=y-R[j][1];X+=f*(m[0]*lx+m[2]*ly+m[4]);Y+=f*(m[1]*lx+m[3]*ly+m[5])}v.push(X,Y,(r.x+w.uvs[2*i]*r.width)/TW,(r.y+w.uvs[2*i+1]*r.height)/TH)}}
  else{tri=[0,1,2,1,3,2];const T=w.transform;for(const [u,y] of [[0,0],[1,0],[0,1],[1,1]]){const lx=T.x+(u-.5)*r.width*T.scX,ly=T.y+(y-.5)*r.height*T.scY;v.push(b[0]*lx+b[2]*ly+b[4],b[1]*lx+b[3]*ly+b[5],(r.x+u*r.width)/TW,(r.y+y*r.height)/TH)}}
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(tri),gl.DYNAMIC_DRAW);gl.drawElements(gl.TRIANGLES,tri.length,gl.UNSIGNED_SHORT,0)})}
window.strip=async(n,act,cols,K=.32)=>{const d=await open(n),a=new Actor(d.arm.bone,all.indexOf(n),1),shot=shots[act],len=shot?shot.time*1.05:{run:.5,surf:2,idle:2.4,close:1,vault:.6,jump:1.12}[act]||1.4
 gl.viewport(0,0,760,1000);if(shot){a.act(act==='fire'?'aim':act==='pour'?'offer':'idle')}else a.act(act);if(n==='mali'&&act==='parade')a.propF=true;if(n==='chang'&&/close|float/.test(act))a.ring=true
 const from=shot?.5:act==='close'||act==='vault'?0:1.12;for(let t=0;t<from;t+=1/60)a.step(1/60);if(shot)a.act(act)
 const c=document.createElement('canvas');c.width=cols*760*K;c.height=1000*K;const g=c.getContext('2d');let t=0
 for(let q=0;q<cols;q++){const at=len*(q+1)/cols;while(t<at){a.step(1/60);t+=1/60}gl.clearColor(.29,.26,.45,1);gl.clear(gl.COLOR_BUFFER_BIT);draw(d,a,360,930,.88);g.drawImage(cv,q*760*K,0,760*K,1000*K)}
 g.fillStyle='#fff';g.font='18px sans-serif';g.fillText(n+' '+act,6,20);return c.toDataURL('image/png')}
window.list=()=>[...Object.keys(acts),...Object.keys(shots)]
</script>`
const browser = await chromium.launch({ channel: process.env.SILOM_BROWSER || 'chrome', args: ['--enable-unsafe-swiftshader'] })
const tab = await browser.newPage()
tab.on('pageerror', e => console.log(String(e)))
await tab.setContent(page)
const sharp = createRequire(join(here, '../../../package.json'))('sharp')
// COLS=4 SCALE=.6 draws fewer, larger frames for checking joints.
const cols = +(process.env.COLS || 8), scale = +(process.env.SCALE || .32)
const only = { offer: 'mali', pour: 'mali', aim: 'ton', fire: 'ton', spray: 'chang', float: 'chang', vault: 'ton' }
for (const n of names) {
  const list = (pick.length ? pick : await tab.evaluate(() => list())).filter(a => pick.length || !only[a] || only[a] === n), rows = []
  for (const a of list) rows.push(Buffer.from((await tab.evaluate(([n, a, c, k]) => strip(n, a, c, k), [n, a, cols, scale])).split(',')[1], 'base64'))
  const w = Math.floor(cols * 760 * scale)
  await sharp({ create: { width: w, height: 1000 * scale * rows.length, channels: 3, background: '#000' } }).composite(rows.map((input, i) => ({ input, left: 0, top: i * 1000 * scale }))).jpeg({ quality: 88 }).toFile(join(folder, 'actor-' + n + '.jpg'))
}
await browser.close()
