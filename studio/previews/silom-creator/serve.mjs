import {createServer} from 'node:http'
import {createReadStream, readdirSync, statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {extname, join} from 'node:path'
import {spawn} from 'node:child_process'

// Serve only the saved export on this computer. Never expose parent directories.
const root = fileURLToPath(new URL('./build/web-mobile', import.meta.url))
const files = new Map()
function list(dir, prefix) {
  for(const item of readdirSync(dir,{withFileTypes:true})) {
    const path = join(dir,item.name)
    const key = prefix + item.name
    if (item.isDirectory()) list(path, key+'/')
    else if (item.isFile()) files.set(key,path)
  }
}
list(root,'/')
if(!files.has('/index.html')) throw Error('Build Silom Splash first with node build.mjs')
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.wasm':'application/wasm','.png':'image/png','.txt':'text/plain; charset=utf-8','.mp3':'audio/mpeg','.ttf':'font/ttf'}
const host = '127.0.0.1'
const server = createServer((req,res)=>{
  const end = code => {res.writeHead(code); res.end()}
  if(req.headers.host !== host+':'+server.address().port) return end(403)
  if(!['GET','HEAD'].includes(req.method)) return end(405)
  let key
  try{ key=decodeURIComponent(req.url.split('?')[0]) }catch{ return end(400) }
  if(key==='/') key='/index.html'
  // A new build renames its files, so read the folder again for the page and for any unknown name.
  if(key==='/index.html'||!files.has(key)) { files.clear(); try{ list(root,'/') }catch{ return end(503) } }
  const path=files.get(key)
  if(!path) return end(404)
  const info=statSync(path,{throwIfNoEntry:false})
  if(!info?.isFile()) return end(404)
  res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store','Content-Length':info.size,'X-Content-Type-Options':'nosniff'})
  if(req.method==='HEAD') return res.end()
  createReadStream(path).on('error',()=>res.destroy()).pipe(res)
})
server.listen(Number(process.env.PORT)||0,host,()=>{
  const url='http://'+host+':'+server.address().port+'/'
  console.log('Silom Splash · Cocos Creator 3.8.8\n'+url+'\nPress Ctrl+C to close the local server.')
  if(process.platform==='win32' && process.argv.includes('--open')) {
    const open=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',"Start-Process -FilePath '"+url+"'"],{windowsHide:true,stdio:'ignore'})
    open.on('error',()=>console.log('Open the link above in your browser.'))
  }
})
