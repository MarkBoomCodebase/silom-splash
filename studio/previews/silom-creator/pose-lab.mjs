// Draws every rigged pose with the game's own acting. Usage:
//   node pose-lab.mjs <folder> [pose ...]     contact sheets, 6 moments each
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes, createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
const here = fileURLToPath(new URL('.', import.meta.url))
const { chromium } = createRequire(join(here, '../../../package.json'))('playwright')
const [folder = '.', ...only] = process.argv.slice(2)
mkdirSync(folder, { recursive: true })
const poses = JSON.parse(readFileSync(join(here, 'assets/resources/Poses.json')))
const code = stripTypeScriptTypes(readFileSync(join(here, 'assets/Puppet.ts'), 'utf8')).replace(/^export /gm, '')
const names = Object.keys(poses).filter(n => !only.length || only.includes(n))
const art = Object.fromEntries(names.map(n => [n, 'data:image/webp;base64,' + readFileSync(join(here, `assets/resources/art/${n}.webp`)).toString('base64')]))
const page = `<!doctype html><body style="margin:0;background:#3b3560"><script>
${code}
const poses=${JSON.stringify(Object.fromEntries(names.map(n => [n, poses[n]])))}, art=${JSON.stringify(art)}
const cv=document.createElement('canvas'), gl=cv.getContext('webgl',{premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:true})
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o}
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec4 a;varying vec2 v;uniform vec2 s;void main(){v=a.zw;gl_Position=vec4(a.x/s.x*2.-1.,1.-a.y/s.y*2.,0,1);}'))
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'precision highp float;varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}'));gl.linkProgram(pr);gl.useProgram(pr)
function skin(rig,m,o){const n=rig.bones.length,M=[];for(let i=0;i<n;i++){const [k,p,x,y]=rig.bones[i],c=Math.cos(o[i*5]),s=Math.sin(o[i*5]),sx=o[i*5+1],sy=o[i*5+2]
 const px=p<0?0:rig.bones[p][2],py=p<0?0:rig.bones[p][3],L=[c*sx,s*sx,-s*sy,c*sy,x-px+o[i*5+3],y-py+o[i*5+4]],P=p<0?[1,0,0,1,0,0]:M[p]
 M.push([P[0]*L[0]+P[2]*L[1],P[1]*L[0]+P[3]*L[1],P[0]*L[2]+P[2]*L[3],P[1]*L[2]+P[3]*L[3],P[0]*L[4]+P[2]*L[5]+P[4],P[1]*L[4]+P[3]*L[5]+P[5]])}
 const pad=60,out=new Float32Array(m.weights.length*4);m.weights.forEach((w,i)=>{const x=m.points[2*i],y=m.points[2*i+1];let X=0,Y=0;for(let j=0;j<w.length;j+=2){const b=w[j],q=M[b],lx=x-rig.bones[b][2],ly=y-rig.bones[b][3],v=w[j+1]/255;X+=v*(q[0]*lx+q[2]*ly+q[4]);Y+=v*(q[1]*lx+q[3]*ly+q[5])}out.set([X+pad,Y+pad,x/rig.w,y/rig.h],i*4)});return out}
window.sheet=async(name,times,scale,kick)=>{const rig=poses[name],m=unpack(rig),im=new Image();im.src=art[name];await im.decode();const W=rig.w+120,H=rig.h+120;cv.width=W;cv.height=H;gl.viewport(0,0,W,H)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)
 for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v)
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform2f(gl.getUniformLocation(pr,'s'),W,H)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.enableVertexAttribArray(0);gl.bindAttribLocation(pr,0,'a');gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.triangles),gl.STATIC_DRAW)
 const c=document.createElement('canvas'),cols=Math.min(times.length,Math.ceil(times.length/(times.length>4?2:1)));c.width=cols*W*scale;c.height=Math.ceil(times.length/cols)*H*scale;const g=c.getContext('2d');g.fillStyle='#3b3560';g.fillRect(0,0,c.width,c.height)
 const p=new Puppet(rig,name,1);let t=0;times.forEach((at,q)=>{while(t<at){if(kick&&Math.floor(t)!==Math.floor(t+1/60))p.hit(1);p.step(1/60);t+=1/60}gl.bufferData(gl.ARRAY_BUFFER,skin(rig,m,p.out),gl.DYNAMIC_DRAW);gl.clearColor(.231,.208,.376,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,m.triangles.length,gl.UNSIGNED_SHORT,0);g.drawImage(cv,(q%cols)*W*scale,Math.floor(q/cols)*H*scale,W*scale,H*scale)})
 return c.toDataURL('image/jpeg',.9)}
</script>`
const browser = await chromium.launch({ channel: process.env.SILOM_BROWSER || 'chrome', args: ['--enable-unsafe-swiftshader'] })
const tab = await browser.newPage()
tab.on('pageerror', e => console.log(String(e)))
await tab.setContent(page)
const times = (process.env.TIMES || '.5,.9,1.3,1.7').split(',').map(Number)
for (const n of names) {
  const url = await tab.evaluate(([n, t, s, k]) => window.sheet(n, t, s, k), [n, times, +(process.env.SCALE || .55), process.env.KICK])
  writeFileSync(join(folder, n + '.jpg'), Buffer.from(url.split(',')[1], 'base64'))
}
await browser.close()
