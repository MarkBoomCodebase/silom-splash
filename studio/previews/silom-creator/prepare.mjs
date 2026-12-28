import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const path = n => fileURLToPath(new URL(n,import.meta.url))
const text = name => readFileSync(path(name),'utf8').replaceAll('\r\n','\n')
const check = process.argv.includes('--check')
function emit(file,content) {
  // Leave unchanged files alone so Creator does not reimport them on every build.
  if(existsSync(file)&&readFileSync(file,'utf8').replaceAll('\r\n','\n')===content)return
  if(check)throw Error('Missing or stale generated asset: '+file+'. Run npm run sync.')
  writeFileSync(file,content)
}
const shared=['Odds','Rules','BuyRules','demo'].map(file=>text('../silom/'+file+'.mjs')
  .replace(/^import .+$/gm,'').replace(/^export \{.+$/gm,'').trim()).join('\n\n')
emit(path('./assets/Rules.ts'),'// @ts-nocheck\n// Generated from the shared, tested MJS rules by prepare.mjs.\n'+shared+'\nexport { STAKE, INITIAL_CREDITS, PRIZES, PAY, WHEEL, BUY_OPTIONS, cents, creditSum, spinWays, evaluateWays, planBonus, planPurchase, exampleSpin, createTally }\n')
// Package short effects separately from the themes into Creator resources.
for(const [name,dir] of [['Effects','coin-audio'],['Themes','../silom/audio/bgm']]){
  const clips={}
  for(const f of readdirSync(path(dir)).filter(s=>s.endsWith('.mp3')).sort()){
    clips[f.slice(0,-4)]=readFileSync(join(path(dir),f)).toString('base64')
  }
  emit(path('assets/resources/'+name+'.json'),JSON.stringify(clips))
}
// Stable IDs keep freshly imported art connected across builds on different computers.
const meta=JSON.parse(text('assets/resources/cast/ton_tex.webp.meta'))
const art=path('assets/resources/art')
if (existsSync(art)) for(const n of readdirSync(art).filter(s=>s.endsWith('.webp'))){
  const f=join(art,n+'.meta')
  if(existsSync(f))continue
  const uuid=createHash('sha256').update('SilomSplash/art/'+n).digest('hex').slice(0,32).replace(/^(.{8})(.{4})(.{4})(.{4})(.*)$/,'$1-$2-$3-$4-$5')
  const o=JSON.parse(JSON.stringify(meta).replaceAll(meta.uuid,uuid))
  const tex=o.subMetas['6c48a']
  tex.displayName=n.slice(0,-5)
  tex.userData.wrapModeS=tex.userData.wrapModeT='clamp-to-edge'
  emit(f,JSON.stringify(o,null,2))
}
