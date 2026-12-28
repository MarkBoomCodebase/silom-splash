import {cpSync,readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const here=fileURLToPath(new URL('.',import.meta.url))
const project=join(tmpdir(),'SilomSplash-388/project')
const output=join(project,'build/web-mobile')
export function assemble(dir=output){
  const page=join(dir,'index.html')
  const html=readFileSync(page,'utf8')
  if(!html.includes('id="GameCanvas"')||!html.includes('System.import(')||/mountSilom|SILOM HUD|<main|<button|<dialog/i.test(html))throw Error('Rebuild with the native Cocos UI')
  const cfg=JSON.parse(readFileSync(join(dir,'src/settings.json'),'utf8'))
  if(cfg.CocosEngine!=='3.8.8'||cfg.engine.debug||cfg.launch.launchScene!=='db://assets/Silom.scene')throw Error('Unexpected Creator export')
  writeFileSync(page,html.replace('<html>','<html lang="en">').replace(/<title>.*?<\/title>/,'<title>Silom Splash · Songkran Festival</title>').replace('</head>',html.includes('rel="icon"')?'</head>':'<link rel="icon" href="data:,">\n</head>'))
  for(const license of ['LICENSE-LilitaOne.txt','LICENSE-DragonBones.txt'])cpSync(join(here,'../dragonbones-lab',license),join(dir,license))
  if(resolve(dir)===resolve(output)){
    // Copy only the Creator export. Do not package legacy web files or unrelated project files.
    cpSync(dir,join(here,'build/web-mobile'),{recursive:true})
    const assets=join(project,'assets')
    for(const key of readdirSync(assets,{recursive:true})){
      if(!key.endsWith('.meta'))continue
      const dst=join(here,'assets',key)
      if(!existsSync(dst)&&existsSync(dst.slice(0,-5)))cpSync(join(assets,key),dst)
    }
  }
  console.log('Native Silom Splash 3.8.8 ready in '+dir)
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url))assemble(process.argv[2]?resolve(process.argv[2]):output)
