import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const read = file => readFileSync(new URL(file, import.meta.url))
const src = name => read(name).toString('utf8')
const b64 = name => read(name).toString('base64')
const font = b64('node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2')
const core = src('node_modules/@cocos/dragonbones-js/out/dragonBones.js')
const expected = 'fc38d08d2cbb51b8f56cc10bf6cad9d2d00fb145575ac58753e551d69ddb88ce'
if (createHash('sha256').update(core).digest('hex') !== expected) throw Error('Unexpected runtime. Check against Cocos Creator 3.8.8 before repacking.')
// Inline an ES module so file:/// opens offline without starting a server.
const script = [
  core,
  src('rig.mjs').replace("import * as DB from '@cocos/dragonbones-js'", 'const DB = dragonBones'),
  'const source="data:image/webp;base64,' + b64('silom_tex.webp') + '"',
  'const skeleton=' + src('silom_ske.json'),
  'const atlas=' + src('silom_tex.json'),
  src('player.mjs')
].join('\n;\n')
const data = {CITY:b64('silom.png'), REELS:b64('reels.svg'), HEAVY:font,
  SCRIPT:script, NOTICES:src('LICENSE-DragonBones.txt')+'\n'+src('LICENSE-LilitaOne.txt')}
const html = src('shell.html').replace(/%%([A-Z]+)%%/g, (_,name) => data[name])
if (html.includes('%%') || html.includes('undefined</script>')) throw Error('Unbound template slot')
writeFileSync(new URL('index.html',import.meta.url),html)
console.log('Wrote index.html, '+Buffer.byteLength(html)+' bytes')
