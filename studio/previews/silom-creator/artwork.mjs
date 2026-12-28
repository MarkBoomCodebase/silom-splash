// Rebuild the static artwork for the native Cocos scene, using local Chromium,
// Playwright and sharp. Rendering happens only at build time. No game page,
// CSS, executable JS or display text is required by a texture at runtime.
import { createRequire } from 'node:module'
import { readFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import {paint,names,scenery} from './paint.mjs'
const require = createRequire(import.meta.url)
const {chromium} = require('playwright')
const sharp = require('sharp')
const root = fileURLToPath(new URL('./assets/resources/art/', import.meta.url))
const bytes = path => readFileSync(new URL('../'+path, import.meta.url))
const read = name => bytes('silom/'+name).toString('utf8')
const font = bytes('dragonbones-lab/node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2')
const reels = bytes('dragonbones-lab/reels.svg').toString('utf8')
const source = (file, first, end)=>{
  const code=read(file)
  const a=code.indexOf(first), b=code.indexOf(end,a+first.length)
  assert(a>=0 && b>a, 'Check art source '+file)
  return code.slice(a,b)
}

const exported = new Set()
mkdirSync(root,{recursive:true})
async function save(name, raster, quality=94) {
  assert(!exported.has(name),'Duplicate art name '+name)
  // A painted master in paint/ replaces the vector recipe of the same name.
  raster=await paint(name,raster)
  const dst=join(root,name+'.webp')
  const buf=await raster.webp({quality,alphaQuality:100,effort:5,smartSubsample:true}).toBuffer()
  if(!existsSync(dst)||!readFileSync(dst).equals(buf))writeFileSync(dst,buf)
  exported.add(name)
}
const browser = await chromium.launch({channel:process.env.SILOM_BROWSER||'chrome',headless:true})
try {
  const page = await browser.newPage({viewport:{width:800,height:820},deviceScaleFactor:2})
  page.on('pageerror',e=>console.error(e.message))
  // Use the vector definitions and individual ornament recipes only, with
  // their original local font and palette. Never instantiate the game.
  const defs=source('play.html','<svg class="library"','<main id="stage"')
    .replace('%%SYMBOLS%%',reels.split('<defs>')[1].split('</defs>')[0])
    .replace('%%CAST%%',bytes('silom/heroes.png').toString('base64'))
  await page.setContent(`<!doctype html><style>
    @font-face{font-family:'Lilita One';src:url(data:font/woff2;base64,${font.toString('base64')})}
    ${read('game.css')}
    html,body,#stage{background:transparent;box-shadow:none;display:block;overflow:hidden;margin:0;padding:0;width:750px;height:820px}
    #offcut{position:absolute;inset:0 auto auto 0;isolation:isolate}
    #offcut>svg{display:block;width:100%;height:100%;stroke-linejoin:round;stroke-linecap:round}
    .coin .hero svg{transform-origin:50% 18%;transform:scale(1.15)}
    .coin .wild-tag{position:absolute;inset:auto 6% -2%;padding:1% 0;border-radius:40%;font-size:23px;line-height:1.1;color:#fff6a0;text-align:center;background:linear-gradient(#ff4e3b,#c2083a 45%,#87042a);text-shadow:0 2px #611349;border:2px solid #ffe796;font-weight:400}
    #offcut .coin{width:112px;margin:6px}
    #offcut .arch{inset:4px;box-shadow:0 0 0 3px #85460a;z-index:auto}
    #offcut .bowl{position:static;width:100%;height:100%}
  </style>${defs}<main id="stage"><div id="offcut"></div></main>`)
  await page.addScriptTag({content:`
    const PRIZES=[]
    ${read('art.js')}
    ${read('impact.js')}
    ${source('wins.js','function mintGold()','function titleTide(')}
    ${source('wins.js','function festivalWordmark(','function festivalPlaque(')}
    ${source('bonus.js','function waterscape()', 'host.hidden = true')}
    function wordmark(){
      ${source('welcome.js','const clamp=','function emblem(')}
      return title()
    }
    function featureArt(index){
      ${source('entry.js','const themes=', 'let index,time=')}
      const [top,bottom,,,,,dark]=themes[index]
      return art('words',defs()+headline('first',top,828,185,[438,486,612][index],dark)+headline('last',bottom,980,189,[636,636,488][index],dark))
    }
  `})
  await page.evaluate(()=>document.fonts.load('80px "Lilita One"'))
  const sprites=await page.evaluate(()=>{
    const html={}
    for(const k of ['duck','flower','ball','glasses','A','K','Q','J'])html[k]=icon(k)
    for(let i=0;i<3;i++){
      html['medal'+i]=icon(i)
      html['bowl'+i]=bowl(i)
      html['entry'+i]=featureArt(i).replace('0 0 750 1334','0 610 750 410')
    }
    html.logo=wordmark().replace('0 560 750 535','0 683 750 395')
    html.splash=waterscape().replace('0 0 750 416','0 16 750 400').replace('</svg>','<path d="M269 372Q358 419 458 365L433 421H300Z" fill="#1477df"/></svg>')
    html.bowl=waterscape().split('</defs>')[0].replace('0 0 750 416','0 0 120 116')+'</defs><use href="#sb-bowl"/></svg>'
    return html
  })
  async function render(name,w,h,html=sprites[name],style='',density=2){
    assert(html,'Missing art for '+name)
    await page.evaluate(({html,w,h,style})=>{
      const cut=document.getElementById('offcut')
      cut.style.cssText='width:'+w+'px;height:'+h+'px;'+style
      cut.innerHTML=html
    },{html,w,h,style})
    const png=await page.screenshot({clip:{x:0,y:0,width:w,height:h},omitBackground:true,animations:'disabled'})
    await save(name,sharp(png).resize(Math.round(w*density),Math.round(h*density)))
  }
  await save('city',sharp(bytes('dragonbones-lab/silom.png')).resize(900,1601,{fit:'cover'}),91)
  for(const name of ['duck','flower','ball','glasses','A','K','Q','J'])await render(name,136,124)
  const body = reels.split('</defs>')[1].split('</svg>')[0].replace(/<g stroke-linejoin="round">[\s\S]*?<\/g>/,'')
  await render('frame',710,402,`<svg viewBox="0 0 710 402">${body}</svg>`,'',1.5)
  const colorVars=[
    '--a:#ff4452;--b:#8e002d;--c:#ffab3d;--d:#ffe498',
    '--a:#00aafa;--b:#05349b;--c:#56eaff;--d:#b9faff',
    '--a:#11c663;--b:#006135;--c:#99f957;--d:#eeff96'
  ]
  for(let i=0;i<3;i++){
    await render('medal'+i,124,124)
    await render('pavilion'+i,240,460,'<span class="arch"></span>',colorVars[i],1.5)
    const stack=sprites['bowl'+i].replace('0 0 240 182','0 -8 240 190').replace(/data-level="[1-4]" visibility="hidden"/g,'visibility="visible"')
    await render('bowl'+i,240,182,stack,colorVars[i])
    await render('entry'+i,750,410,undefined,'',1.4)
  }
  await render('bowl',120,116)
  await render('logo',750,368,undefined,'',1.4)
  await render('splash',750,400,undefined,'',1.25)

  const painted=await page.evaluate(()=>{
    const pic=mintBank(false).pic
    const goldBank=pic.toDataURL()
    const coin=document.createElement('canvas')
    coin.width=coin.height=112
    goldCoin(coin.getContext('2d'),56,56,53)
    const canvas=document.createElement('canvas')
    canvas.width=1125;canvas.height=660
    const draw=festivalWordmark(canvas)
    const out={goldBank,coin:coin.toDataURL()}
    for(let i=0;i<4;i++){
      draw(i,1,true,0,0,0)
      out['win'+i]=canvas.toDataURL()
    }
    return out
  })
  for(const [name,uri] of Object.entries(painted)){
    let image=sharp(Buffer.from(uri.split(',')[1],'base64'))
    if(name==='win0')image=image.extract({left:142,top:145,width:840,height:248})
    else if(name.startsWith('win'))image=image.extract({left:0,top:32,width:1125,height:585})
    await save(name,image)
  }
  const buttons=read('play.html')
  for(const name of ['spin','auto','turbo','rules','menu']){
    const shape=buttons.split('id="'+name+'"')[1].match(/<svg.+?<\/svg>/)[0]
    const attribs=name==='spin'?'fill="none" stroke="#fffeb9" stroke-width="4.3"':'fill="none" stroke="currentColor" stroke-width="2.2"'
    const size=name==='spin'?152:56
    await render(name==='rules'?'help':name,size,size,shape.replace('<svg ',`<svg ${attribs} `))
  }

  // Reusable enamel controls. Keep their faces empty for native text.
  const palettes={
    blue:['#96ffff','#239fff','#126aea','#07368d','#0367dd','#41e9ff'],
    green:['#fffda3','#76f945','#1bd456','#008642','#00be5e','#67ff89'],
    red:['#ffd877','#ff5355','#f91142','#a00035','#db0030','#ff694e'],
    violet:['#f9d9ff','#f081ff','#ba30eb','#68029c','#932de8','#fa93ff'],
    orange:['#fffca4','#ffd02a','#ff8315','#c52c04','#fa6512','#fff74b'],
    navy:['#659eff','#2c68c6','#11408e','#06174a','#0e2869','#115abb']
  }
  const line=(id,values,axis='x2="0" y2="1"')=>`<linearGradient id="${id}" ${axis}>${values.map((value,i)=>`<stop offset="${i/(values.length-1)}" stop-color="${value}"/>`).join('')}</linearGradient>`
  const gradients = (colors)=>`<defs>
    ${line('bevel',['#fffde3','#fff281','#ffb91b','#cf6e03','#7f2701','#ff9a08','#ffdb28','#fffda5','#e8911c'])}
    ${line('enamel',colors)}
    ${line('hot',['#fffbd8','#fa8a06','#fff699','#e77003','#ffe455','#fffec9','#ffd52d'],'x1="0" y1=".05" x2=".91" y2=".87"')}
    ${line('light',['#ffffffbd','#ffffff43','#ffffff17'])}
    <radialGradient id="bulb" cx=".3" cy=".26" r=".7"><stop stop-color="white"/><stop offset=".36" stop-color="#fffeb0"/><stop offset=".78" stop-color="#ffca17"/><stop offset="1" stop-color="#d8710a"/></radialGradient>
    <radialGradient id="vignette"><stop offset=".68" stop-color="#20002a00"/><stop offset=".9" stop-color="#0e002533"/><stop offset="1" stop-color="#0f001f88"/></radialGradient>
  </defs>`
  const svg=(w,h,v)=>`<svg viewBox="0 0 ${w} ${h}">${v}</svg>`
  const twin=(w,shape)=>shape+`<g transform="translate(${w} 0) scale(-1 1)">${shape}</g>`
  for(const [key,colors] of Object.entries(palettes)){
    await render(key,320,88,svg(320,88,gradients(colors)+`
      <rect x="2" y="4" width="316" height="82" rx="37" fill="#8f3402" stroke="#421328" stroke-width="3"/>
      <rect x="2" y="2" width="316" height="80" rx="37" fill="url(#bevel)" stroke="#88370a" stroke-width="2"/>
      <rect x="5" y="5" width="310" height="74" rx="34" fill="none" stroke="url(#hot)" stroke-width="2.5"/>
      <rect x="9" y="9" width="302" height="66" rx="30" fill="url(#enamel)" stroke="#5a1420" stroke-width="3"/>
      <rect x="11" y="11" width="298" height="62" rx="28" fill="none" stroke="#fffde0" opacity=".42" stroke-width="2"/>
      <path d="M16 34Q21 11 52 12H267Q299 11 304 34Q230 44 160 41Q90 44 16 34" fill="url(#light)"/>
      <path d="M29 17Q44 9 84 13M99 13H144" stroke="#fffdfa" stroke-width="2" opacity=".94"/>
      <path d="M23 60Q30 70 49 71H274Q293 70 299 59" fill="none" stroke="#ffda8c" stroke-width="1.4" opacity=".75"/>
      ${twin(320,`<path fill="url(#hot)" stroke="#933c08" stroke-width="1" d="M8 25Q8 34 17 42Q8 51 8 59Q0 42 8 25Z"/>
      <circle cx="8" cy="42" r="4" fill="url(#bulb)" stroke="#8d3700" stroke-width=".8"/>`)}
      <path d="M42 4H94M127 4H241" stroke="#ffffef" opacity=".99" stroke-width="2.5"/>`))
  }
  function disc(colors){
    return gradients(colors)+`
      <circle cx="100" cy="101" r="97" fill="#9a3503" stroke="#471420" stroke-width="3"/>
      <circle cx="100" cy="98" r="96" fill="url(#bevel)" stroke="#812609" stroke-width="2"/>
      <circle cx="100" cy="98" r="92" fill="url(#hot)" stroke="#fff597" stroke-width="2"/>
      <circle cx="100" cy="98" r="87.5" fill="url(#bevel)" stroke="#a43b05" stroke-width="2"/>
      <circle cx="100" cy="98" r="83" fill="url(#enamel)" stroke="#46232b" stroke-width="3"/>
      <circle cx="100" cy="98" r="80" fill="url(#vignette)" stroke="#fffdc0" stroke-opacity=".55" stroke-width="2"/>
      <path d="M27 78C43 4 155 3 173 78Q103 101 27 78" fill="url(#light)"/>
      <path d="M31 68Q45 33 79 25M87 23L98 22" fill="none" stroke="#fff" stroke-width="3.5" opacity=".9"/>
      <path d="M45 152Q107 209 161 145" fill="none" stroke="#f3ff94" stroke-width="2" opacity=".8"/>
      <path d="M22 53Q53 0 113 6M133 9Q158 17 170 33" stroke="#fffed6" stroke-width="3" fill="none"/>
      <path d="M74 188Q105 195 126 188" stroke="#fffbc2" stroke-width="2.4" fill="none"/>`
  }
  for(const name of ['Blue','Green'])await render('round'+name,200,200,svg(200,200,disc(palettes[name.toLowerCase()])), '',1.5)

  const around=(n,draw)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${i*360/n})">${draw(i)}</g>`).join('')
  // Each sector is centred on a 30 degree ray. Numbers and the pointer
  // belong to Cocos so the complete wheel can animate under a fixed needle.
  const hues=['green','blue','red','violet']
  await render('wheel',680,680,svg(680,680,gradients(palettes.red)+`
    <defs>${hues.map(key=>line('w'+key,palettes[key])).join('')}</defs>
    <g transform="translate(340 340)">
      <circle r="337" fill="url(#bevel)" stroke="#732405" stroke-width="5"/>
      <circle r="331" fill="#893310" stroke="#ffffb0" stroke-width="3"/>
      <circle r="326" fill="url(#hot)" stroke="#c76604" stroke-width="3"/>
      <circle r="313" fill="#411742" stroke="#683903" stroke-width="3"/>
      ${around(12,i=>`<path d="M0 0 L-80.234 -299.436A310 310 0 0 1 80.234 -299.436Z" fill="url(#w${hues[i%4]})" stroke="#782816" stroke-width="5"/>`)}
      <circle r="311" fill="url(#vignette)" stroke="#ffe965" stroke-width="4"/>
      ${around(12,()=>`<path d="M0 0L-80.234 -299.436" stroke="url(#hot)" stroke-width="4"/>
        <path d="M-74 -284Q0 -318 74 -284L69 -264Q-8 -276 -61 -233Z" fill="url(#light)" opacity=".68"/>
        <path d="M-20 -118L0 -155 20 -118 0 -82Z" fill="#fffac951"/>
        <path d="M0 -272L7 -286 0 -298 -7 -286Z" fill="url(#bevel)" stroke="#8c2e11" stroke-width="2"/>`)}
      ${around(36,()=>`<circle cy="-323" r="9.2" fill="url(#bulb)" stroke="#803103" stroke-width="1.6"/><circle cx="-2" cy="-326" r="3.9" fill="white"/>`)}
      <circle cy="5" r="99" fill="#20042899"/>
      <g transform="translate(-95 -95) scale(.95)">${disc(palettes.red).split('</defs>')[1]}</g>
    </g>`),'',1.3)
  const effect=(stops,extra='')=>svg(200,200,`<defs><radialGradient id="gloss">${stops.map(([p,a])=>`<stop offset="${p}" stop-color="white" stop-opacity="${a}"/>`).join('')}</radialGradient></defs><circle cx="100" cy="100" r="100" fill="url(#gloss)"/>${extra}`)
  await render('glow',200,200,effect([[0,1],[.15,.82],[.35,.48],[.59,.17],[.86,.025],[1,0]]),'',1)
  await render('ring',200,200,effect([[0,0],[.54,0],[.7,.06],[.81,.25],[.875,.8],[.89,1],[.905,.95],[.928,.26],[1,0]]),'',2)
  await render('star',200,200,effect([[0,1],[.12,.98],[.3,.36],[.6,.07],[1,0]],`
    <g transform="translate(100 100)" fill="white">
      <path d="M-98 0Q-11 -5 -8 -10Q-4 -15 0 -100Q4 -15 8 -10Q11 -5 98 0Q14 6 10 10Q5 15 0 100Q-5 15 -10 10Q-14 6 -98 0"/>
      <path d="M-43 -43L0 -10L43 -43L10 0L43 43L0 10L-43 43L-10 0Z" opacity=".62"/>
    </g>`),'',.64)
  await render('bubble',200,200,svg(200,200,`
    <defs>
      <radialGradient id="film" cx=".5" cy=".47" r=".56"><stop stop-color="#ccafff33"/><stop offset=".52" stop-color="#6940fc44"/><stop offset=".8" stop-color="#955bffbd"/><stop offset=".92" stop-color="#fcaaff"/><stop offset="1" stop-color="#6c7eff"/></radialGradient>
      ${line('oil',['#fff','#6bf9ff','#ff94fc','#9773ff','#ffcdf2','#75fcff'])}
      ${line('glint',['#fffbff','#83f6ff44','#fff0'])}
    </defs>
    <circle cx="100" cy="100" r="95" fill="url(#film)" stroke="url(#oil)" stroke-width="5"/>
    <path d="M22 85Q26 14 103 13C193 13 148 59 122 56Q54 54 22 85" fill="url(#glint)" opacity=".93"/>
    <path fill="none" stroke="white" stroke-width="9" d="M28 56Q42 34 61 27M75 22Q80 20 83 20M145 174Q154 168 162 160"/>
    <circle cx="34" cy="73" r="6.3" fill="white"/><circle cx="41" cy="84" r="3" fill="#ceffff"/>
    <path d="M26 125Q62 199 154 162Q56 222 26 125" fill="#56f9ff"/>
  `),'',1.25)

  for(const name of names)if(!exported.has(name))await save(name,null,scenery.test(name)?88:90)
  console.log(exported.size+' individual Cocos textures saved to '+root)
} finally {
  await browser.close()
}
