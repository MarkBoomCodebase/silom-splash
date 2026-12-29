// Fit the painted masters to the texture sizes used by the Cocos scenes.
// artwork.mjs calls this in place of the matching vector recipe.
import {createRequire} from 'node:module'
import {existsSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const sharp=createRequire(import.meta.url)('sharp')
const file=n=>fileURLToPath(new URL('./paint/'+n+'.webp',import.meta.url))
const clear={r:0,g:0,b:0,alpha:0}
const has=n=>existsSync(file(n))
async function contain(n,w,h,margin=0,position='centre'){
  const body=await sharp(file(n)).resize(w-2*margin,h-2*margin,{fit:'contain',position,background:clear}).png().toBuffer()
  return sharp(body).extend({top:margin,bottom:margin,left:margin,right:margin,background:clear})
}
const fill=(n,w,h)=>async()=>sharp(file(n)).resize(w,h,{fit:'fill'})
const within=(n,w,h)=>async()=>sharp(file(n)).resize(w,h,{fit:'inside'})

// Map the blue enamel to another jewel color. Warm metal pixels stay as painted.
const enamel={
  blue:null,
  green:[[0,58,38],[0,150,66],[62,226,84],[240,255,190]],
  red:[[92,0,30],[214,6,48],[255,82,78],[255,236,214]],
  violet:[[60,6,104],[150,34,222],[226,112,255],[255,236,255]],
  orange:[[150,40,0],[250,112,8],[255,190,40],[255,252,200]],
  navy:[[4,16,62],[14,48,128],[52,110,200],[214,236,255]]
}
function tone(name,skin,w,h){
  return async()=>{
    const {data,info}=await sharp(file(name)).resize(w,h,{fit:'fill'}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    const ramp=enamel[skin]
    if(ramp)for(let p=0;p<data.length;p+=4){
      const [r,g,b]=[data[p],data[p+1],data[p+2]]
      const cool=Math.max(0,Math.min(1,(b-r-4)/46))
      if(!cool)continue
      const light=Math.min(.999,(.16*r+.44*g+.4*b)/255)*3,j=Math.floor(light),u=light-j
      for(let c=0;c<3;c++){
        const v=ramp[j][c]+(ramp[j+1][c]-ramp[j][c])*u
        data[p+c]=Math.round(data[p+c]*(1-cool)+v*cool)
      }
    }
    return sharp(data,{raw:info})
  }
}
// Stretch a painted medal by the few pixels it is out of true, then trim it to
// an exact circle.
async function disc(n,size){
  const body=await sharp(await sharp(file(n)).trim({threshold:40}).png().toBuffer()).resize(size,size,{fit:'fill'}).ensureAlpha().png().toBuffer()
  const edge=Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size/2}" cy="${size/2}" r="${size/2-1}" fill="#fff"/></svg>`)
  return sharp(body).composite([{input:edge,blend:'dest-in'}])
}
const recipes=new Map()
const add=(name,make,master=name)=>{if(has(master))recipes.set(name,make)}
for(const n of ['duck','flower','glasses','A','K','Q','J'])add(n,()=>contain(n,272,248,3))
for(let i=0;i<3;i++){
  add('medal'+i,()=>disc('medal'+i,248))
  add('pavilion'+i,fill('pavilion'+i,360,690))
  add('bowl'+i,()=>contain('bowl'+i,480,364,0,'bottom'))
}
for(let i=0;i<4;i++)add('entry'+i,()=>contain('entry'+i,1050,574))
// The open bowls. Each front rim is also cut out alone, so gold can stand
// between the two. Numbers are in the 740 px wide master: height, side, front.
;[[411,145,180],[439,118,158],[367,108,150]].forEach(([tall,side,front],i)=>{
  add('tray'+i,()=>contain('empty'+i,640,400,0,'bottom'),'empty'+i)
  add('lip'+i,async()=>{
    const top=400-tall*640/740,at=v=>top+v*640/740
    const tip=i===2?`M296 ${at(front)}L320 ${at(front-12)}L344 ${at(front)}Z`:''
    const mask=Buffer.from(`<svg width="640" height="400"><path fill="#fff" d="M0 400V${at(side)}H22A298 ${(front-side)*640/740} 0 0 0 618 ${at(side)}H640V400Z${tip}"/></svg>`)
    return sharp(await (await contain('empty'+i,640,400,0,'bottom')).png().toBuffer()).composite([{input:mask,blend:'dest-in'}])
  },'empty'+i)
})
add('heap',fill('heap',560,238))
add('market',fill('market',1500,500))
add('roof',fill('roof',1500,500))
add('train',within('train',1300,440))
add('float',within('float',960,330))
// The tuk-tuk in two layers: riders stand between its roof and its side panel.
for(const [n,top,tall] of [['cartRoof',0,.49],['cartSide',.49,.51]])recipes.set(n,async()=>{
  const {width,height}=await sharp(file('cart')).metadata(),y=Math.round(height*top)
  return sharp(file('cart')).extract({left:0,top:y,width,height:Math.min(height-y,Math.round(height*tall))}).resize(1000)
})
add('tyre',()=>contain('tyre',260,260))
add('board',within('board',760,200))
add('floatie',within('floatie',600,420))
recipes.set('floatieLip',async()=>{
  const {width,height}=await sharp(file('floatie')).metadata(),y=Math.round(height*.45)
  return sharp(file('floatie')).extract({left:0,top:y,width,height:height-y}).resize(600)
})
add('tank',within('tank',600,640))
add('curl',()=>contain('curl',800,1030,0,'bottom'))
add('lantern',()=>contain('lantern',240,346))
add('leaf',()=>contain('leaf',720,720))
for(const n of ['hibiscus','marigold'])add(n,()=>contain(n,300,300,3))
add('ball',async()=>sharp(await (await disc('ball',242)).png().toBuffer()).extend({top:3,bottom:3,left:15,right:15,background:clear}))
add('bowl',()=>contain('bowl',240,232))
add('logo',()=>contain('logo',1050,515))
add('coin',()=>disc('coin',160))
// Real water that runs off both sides, so it never shows a cut end. Its foot
// dissolves into any scene.
add('splash',async()=>{
  const body=await sharp(file('splash')).resize(1200,470,{fit:'fill'}).modulate({brightness:1.16,saturation:1.25}).ensureAlpha().extend({top:130,background:clear}).png().toBuffer()
  const foot=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600"><defs><linearGradient id="f" x2="0" y2="1"><stop offset=".62" stop-color="#fff"/><stop offset=".99" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="1200" height="600" fill="url(#f)"/></svg>')
  return sharp(body).composite([{input:foot,blend:'dest-in'}])
})
// The same water for a panel narrower than the screen: its sides dissolve too.
recipes.set('pool',async()=>{
  const body=await sharp(file('splash')).resize(900,352,{fit:'fill'}).modulate({brightness:1.16,saturation:1.25}).ensureAlpha().png().toBuffer()
  const fade=(id,x2,y2,stops)=>`<linearGradient id="${id}" x2="${x2}" y2="${y2}">${stops.map(([o,a])=>`<stop offset="${o}" stop-color="#fff" stop-opacity="${a}"/>`).join('')}</linearGradient>`
  const mask=async(id,def)=>({input:Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="352"><defs>${def}</defs><rect width="900" height="352" fill="url(#${id})"/></svg>`),blend:'dest-in'})
  const sides=await sharp(body).composite([await mask('s',fade('s',1,0,[[0,0],[.2,1],[.8,1],[1,0]]))]).png().toBuffer()
  return sharp(sides).composite([await mask('f',fade('f',0,1,[[.5,1],[.98,0]]))])
})
add('sea',async()=>sharp(file('sea')).resize(750,1334,{fit:'fill'}))
add('goldBank',fill('goldBank',938,456))
add('win0',()=>contain('win0',840,248))
for(let i=1;i<4;i++)add('win'+i,()=>contain('win'+i,1125,585))
for(const skin of Object.keys(enamel))add(skin,tone('pill',skin,640,176),'pill')
for(const skin of ['red','blue','green'])add('round'+skin[0].toUpperCase()+skin.slice(1),tone('round',skin,320,320),'round')
// The painting's dark window is uneven. Keep its metal edge over a flat night blue.
add('frame',async()=>{
  const w=1200,h=680,box=(x,y,r)=>`<rect x="${x}" y="${y}" width="${w-2*x}" height="${h-2*y}" rx="${r}"/>`
  const hole=Buffer.from(`<svg width="${w}" height="${h}">${box(44,42,24)}</svg>`)
  const rim=await sharp(await sharp(file('frame')).resize(w,h,{fit:'fill'}).ensureAlpha().png().toBuffer()).composite([{input:hole,blend:'dest-out'}]).png().toBuffer()
  const back=Buffer.from(`<svg width="${w}" height="${h}"><g fill="#0a1a52">${box(30,28,26)}</g></svg>`)
  return sharp({create:{width:w,height:h,channels:4,background:clear}}).composite([{input:back},{input:rim}])
})
add('city',async()=>sharp(file('city')).resize(900,1601,{fit:'cover',position:'top'}))
const extras=existsSync(fileURLToPath(new URL('./paint/',import.meta.url)))?
  readdirSync(fileURLToPath(new URL('./paint/',import.meta.url))).filter(n=>n.endsWith('.webp')).map(n=>n.slice(0,-5)):[]
for(const n of extras){
  if(n.startsWith('scene'))add(n,async()=>sharp(file(n)).resize(750,1334,{fit:'cover',position:'top'}))
}
add('spirit',()=>contain('spirit',1120,800,6))
add('foam',within('foam',640,480))
add('jet',()=>contain('jet',300,900,0,'bottom'))
// One bright water drop. Its tail points up, so a scene can turn it along its path.
recipes.set('drop',()=>sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><defs>
  <linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f1ffff"/><stop offset=".45" stop-color="#4ad9ff"/><stop offset="1" stop-color="#0a6fdd"/></linearGradient></defs>
  <path d="M64 6C74 38 100 58 100 86A36 36 0 0 1 28 86C28 58 54 38 64 6Z" fill="url(#a)" stroke="#0a5fc4" stroke-width="2.5"/>
  <path d="M47 78C46 66 56 54 61 43" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".9"/>
  <circle cx="78" cy="99" r="6" fill="#d9fbff" opacity=".8"/></svg>`)))
add('ribbon',within('ribbon',900,300))

// The Free Games wheel is drawn, so every sector and bulb is exactly even.
// Two calm colors alternate. The two gold sectors hold the top prize of 20.
const metal=`<linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff3a6"/><stop offset=".3" stop-color="#ffc62e"/><stop offset=".62" stop-color="#e08a0c"/><stop offset="1" stop-color="#ffd95a"/></linearGradient>`
const turn=(n,draw)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${i*360/n})">${draw(i)}</g>`).join('')
const radial=(id,stops)=>`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="286">${stops.map(([o,c])=>`<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`
recipes.set('wheel',()=>sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="880" height="880" viewBox="-330 -330 660 660"><defs>${metal}
  ${radial('r',[[.2,'#8d0a34'],[.62,'#d3163f'],[1,'#ff4a5c']])}${radial('b',[[.2,'#062a86'],[.62,'#0f55cf'],[1,'#2f95ff']])}${radial('g',[[.2,'#b35a00'],[.62,'#f39a0b'],[1,'#ffd548']])}
  <radialGradient id="l"><stop stop-color="#fff"/><stop offset=".55" stop-color="#fff3b8"/><stop offset="1" stop-color="#ffc03a"/></radialGradient></defs>
  <circle r="326" fill="#6d2b02"/><circle r="322" fill="url(#m)"/><circle r="313" fill="#b05a06"/><circle r="310" fill="url(#m)"/>
  <circle r="287" fill="#6d2b02"/>
  ${turn(12,i=>`<path d="M0 0L-72.99 -272.4A282 282 0 0 1 72.99 -272.4Z" fill="url(#${'rbrbgrbrbgrb'[i]})"/>`)}
  ${turn(12,()=>`<path d="M0 0L-72.99 -272.4" stroke="#7a3602" stroke-width="7"/><path d="M0 0L-72.99 -272.4" stroke="#ffd458" stroke-width="3.4"/>`)}
  <circle r="282" fill="none" stroke="#ffe28a" stroke-width="3"/>
  ${turn(24,()=>`<circle cy="-298" r="9" fill="#8a4303"/><circle cy="-298" r="7.2" fill="url(#l)"/>`)}
</svg>`)))
recipes.set('hub',()=>sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="280" height="280" viewBox="-100 -100 200 200"><defs>${metal}
  <radialGradient id="c" cy=".32"><stop stop-color="#ff6b78"/><stop offset=".5" stop-color="#e01a43"/><stop offset="1" stop-color="#8f0830"/></radialGradient></defs>
  <circle r="98" fill="#5a1d00" opacity=".55"/><circle r="93" fill="url(#m)"/><circle r="80" fill="#8a4303"/><circle r="77" fill="url(#c)"/>
  <path d="M-58 -30A66 66 0 0 1 58 -30Q0 -52 -58 -30Z" fill="#fff" opacity=".28"/></svg>`)))
recipes.set('needle',()=>sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="184" viewBox="0 0 72 92"><defs>${metal}
  <linearGradient id="c" x2="0" y2="1"><stop stop-color="#ff7480"/><stop offset=".5" stop-color="#e8183f"/><stop offset="1" stop-color="#8f0830"/></linearGradient></defs>
  <path d="M36 90L8 42A31 31 0 1 1 64 42Z" fill="url(#m)" stroke="#6d2b02" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M36 72L16 38A22.500 22.500 0 1 1 56 38Z" fill="url(#c)" stroke="#8a4303" stroke-width="2"/>
  <path d="M22 24Q34 8 50 22Q36 17 22 24Z" fill="#fff" opacity=".6"/></svg>`)))

export const scenery=/^(city|sea|scene\d)$/
export const names=[...recipes.keys()]
export async function paint(name,raster){
  const make=recipes.get(name)
  return make?make():raster
}
