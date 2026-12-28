// Each bonus gets a full-stage reveal. The outgoing surge folds the entire
// foreground at its midpoint, leaving the city and light behind the crest.
function createEntry(intro,{hero,portraits,reduce,audio}){
  const banner=intro.querySelector('.banner')
  const one=s=>intro.querySelector(s)
  const city=document.getElementById('city').cloneNode()
  city.removeAttribute('id')
  city.className='entry-city'
  intro.prepend(city)
  intro.classList.add('festival-entry')
  const themes=[
    ['PICK','BONUS','Match 3 prizes','#ff3c75','#8d0033','#ffb541','#3c0024'],
    ['FREE','GAMES','Spin the wheel','#00cfff','#004dbf','#72ffff','#001559'],
    ['HOLD &','SPIN','Lock the coins','#28f57b','#007047','#ebff51','#00332f']
  ]
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
  const clamp=v=>Math.max(0,Math.min(1,v))
  const gradient=(id,colors)=>`<linearGradient id="entry-${id}" x2=".08" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
  const stamp=(id,x,y,scale=1,angle=0)=>`<use href="#${id}" transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})"/>`
  const art=(name,content)=>`<svg class="entry-${name}" aria-hidden="true" viewBox="0 0 750 1334" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`
  const defs=()=>`<defs>
    ${gradient('gold',['#fffece','#fff380','#ffbe0a','#fb7400','#ffdf24','#fff784'])}
    ${gradient('rim',['#fffba4','#ff9f05','#fff18b','#cf5604','#ffe675','#ffda25'])}
    ${gradient('pearl',['#fff','#fffecc','#fff388','#ff9c12'])}
    ${gradient('green',['#f8ff71','#8cf116','#02ad48','#00624a'])}
    ${gradient('azure',['#dcffff','#50faff','#00aff7','#0058d5','#062792'])}
    ${gradient('silk',[themes[index][5],themes[index][3],themes[index][4],themes[index][6]])}
    <radialGradient id="entry-drop" cx=".24" cy=".18" r=".86"><stop stop-color="#fff"/><stop offset=".38" stop-color="#51faff"/><stop offset=".75" stop-color="#0d9efc"/><stop offset="1" stop-color="#0455bd"/></radialGradient>
    <g id="entry-bead" stroke="#eeffff" stroke-width="3">
      <path d="M0-28Q-26 0-13 14C1 29 22 13 15-2Z" fill="url(#entry-drop)"/>
      <path d="M-8 3Q-8-3 -4-9" stroke="#fff" stroke-width="4" fill="none"/>
    </g>
    <g id="entry-leaf">
      <path d="M0 0Q-48-52 0-136Q50-59 0 0Z" stroke="#006233" stroke-width="4" fill="url(#entry-green)"/>
      <path d="M0-112V-8M0-49L16-75M0-65L-14-85" stroke="#deff77" stroke-width="3" fill="none"/>
    </g>
  </defs>`
  function wreath(){
    // Tapered garlands start above Mali's hips and open towards the crown.
    return `<g>
      <path d="M52 324Q-67 625 264 758 M698 324Q817 625 486 758" stroke="url(#entry-rim)" stroke-width="17" fill="none"/>
      ${repeat(9,k=>stamp('entry-leaf',139-k*5,710-k*29,1.19-.052*k,-66+k*6))}
      ${repeat(9,k=>stamp('entry-leaf',611+k*5,710-k*29,1.19-.052*k,66-k*6))}
      ${repeat(9,k=>{
        const x=40+(k-2)**2*4.1,y=416+k*43,s=.53+.118*k
        return stamp('flower',x,y,s,k*67)+stamp('flower',750-x,y,s,-k*72)
      })}
      ${stamp('flower',96,664,1.72,17)+stamp('flower',654,664,1.72,-12)}
      ${stamp('flower',202,703,1.06,27)+stamp('flower',548,703,1.06,36)}
    </g>`
  }
  function surf(){
    return `<defs><g id="entry-breaker">
      <path d="M-28 627V304Q-11 276 27 318C-11 359 81 403 66 481C90 449 107 407 101 387C147 424 117 495 157 555Q205 634 318 685L383 756Q103 776-28 627Z"
        fill="url(#entry-azure)" stroke="white" stroke-width="8"/>
      <path fill="#0087ef" d="M-12 423Q34 529 108 569Q148 650 338 711Q56 673-12 543Z"/>
      <path fill="#2bdfff" d="M-17 488C6 568 91 614 204 654Q84 634 8 555ZM89 573Q144 633 293 666Q175 653 89 573Z"/>
      <path fill="#fff" d="M-10 305C19 296 40 319 22 348C10 386 61 394 55 488C40 389-30 411-8 336ZM77 518C89 486 117 462 104 390C123 446 123 486 77 518Z"/>
      <path d="M-10 570Q64 670 225 687M6 400Q28 426 35 475M80 551Q111 585 133 596" fill="none" stroke="#eaffff" stroke-width="8"/>
      <path d="M-25 574C62 580 69 696 168 717Q30 709-25 635Z" fill="url(#entry-azure)" stroke="#d6fffe" stroke-width="6"/>
      ${[[-1,251,1.16,-32],[58,227,.83,-34],[68,340,1.14,-12],[78,377,.46,-12],[136,469,.82,22],[177,526,.58,19],[257,630,.6,-31],[215,592,.44,-45]].map(([x,y,s,r])=>stamp('entry-bead',x,y,s,r)).join('')}
    </g></defs><use href="#entry-breaker"/><use href="#entry-breaker" transform="translate(750 0) scale(-1 1)"/>`
  }
  function lock(){
    return `<defs>
      <g id="entry-bracket">
        <path d="M-25 432Q17 564 259 672Q113 684-25 557Z" fill="url(#entry-rim)" stroke="#7e3000" stroke-width="5"/>
        <path d="M-1 528Q117 633 319 698Q151 728-1 613Z" fill="url(#entry-silk)" stroke="url(#entry-rim)" stroke-width="10"/>
        <path d="M-3 641Q82 647 212 711Q81 697-3 677Z" fill="url(#entry-rim)" stroke="#fff990" stroke-width="2"/>
        ${repeat(5,i=>stamp('entry-leaf',217-i*38,707-i*32,.77+i*.047,-52+i*8))}
      </g>
      <g id="entry-lock">
        <path d="M-40-12V-35A40 40 0 0 1 40-35V-12" stroke="#7d3102" stroke-width="26" fill="none"/>
        <path d="M-40-12V-35A40 40 0 0 1 40-35V-12" stroke="url(#entry-rim)" stroke-width="19" fill="none"/>
        <path d="M-45-46Q-32-86 5-80" stroke="#fffada" stroke-width="4" fill="none"/>
        <rect x="-60" y="-22" width="120" height="97" rx="15" fill="url(#entry-rim)" stroke="#833200" stroke-width="4"/>
        <rect x="-51" y="-15" width="102" height="79" rx="10" fill="url(#entry-gold)" stroke="#ffffad" stroke-width="3"/>
        <path d="M-8 30C-32 2 29-9 9 30L14 49H-13Z" fill="#612600" stroke="#fffeb7" stroke-width="3"/>
      </g>
    </defs>
    <use href="#entry-bracket"/><use href="#entry-bracket" transform="translate(750 0) scale(-1 1)"/>
    ${stamp('entry-lock',375,624,1.05)}`
  }
  function headline(id,text,y,size,width,ink){
    const pass=(stroke,girth,dy,fill=stroke)=>`<use href="#entry-${id}" stroke="${stroke}" stroke-width="${girth}" y="${dy}" fill="${fill}"/>`
    return `<g class="entry-line">
      <defs><text id="entry-${id}" x="375" y="${y}" font-size="${size}" textLength="${width}" lengthAdjust="spacingAndGlyphs" text-anchor="middle">${text}</text></defs>
      ${pass(ink,45,12)+pass('url(#entry-rim)',33,8)+pass(ink,24,6)+pass('#973102',13,9)+pass('#742205',8,0)+pass('#fffccb',3,-1,id==='first'?'url(#entry-gold)':'url(#entry-pearl)')}
    </g>`
  }
  let index,time=0,active=false,still=false,prompted=false,nextPose=3.2,turn=0
  let actor,ring,sun,lines,motif,prompt,ctx,subtitleNode
  function open(i,subtitle){
    index=i;time=turn=0;active=true;prompted=false;nextPose=3.2;still=!reduce.matches
    const [top,bottom,hint,bright,shade,rim,dark]=themes[i]
    intro.dataset.feature=i
    for(const [key,v] of Object.entries({bright,shade,rim,dark}))intro.style.setProperty('--entry-'+key,v)
    intro.setAttribute('aria-label','Start '+featureNames[i]+'. '+subtitle+'. '+hint+'.')
    banner.style.transform='';banner.style.opacity=''
    banner.innerHTML=`
      <div class="entry-rays"></div><div class="entry-ring"></div>
      <div class="entry-actor">${hero(i)}</div>
      ${art('motif',defs()+[wreath,surf,lock][i]())}
      ${art('words',headline('first',top,828,185,[438,486,612][i],dark)+headline('last',bottom,980,189,[636,636,488][i],dark))}
      <canvas class="entry-fx" aria-hidden="true" width="750" height="1334"></canvas>
      <div class="entry-subtitle"></div>
      <div class="entry-hint">${hint}</div>
      <div class="entry-start"><i></i>TAP TO START<i></i></div>`
    actor=one('.entry-actor')
    ring=one('.entry-ring')
    sun=one('.entry-rays')
    lines=[...intro.querySelectorAll('.entry-line')]
    motif=one('.entry-motif')
    prompt=one('.entry-start')
    subtitleNode=one('.entry-subtitle')
    subtitleNode.textContent=subtitle
    ctx=one('.entry-fx').getContext('2d')
    portraits.play(index,['Invite','Cast','Boost'][index])
    step(0)
  }
  function close(){
    active=false
    banner.replaceChildren()
    if(ctx)ctx.clearRect(0,0,750,1334)
    ctx=actor=ring=sun=lines=motif=prompt=subtitleNode=null
  }
  function fallingPetal(x,y,size,r){
    ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.scale(size,size)
    ctx.fillStyle='#ffefbb'
    ctx.beginPath();ctx.moveTo(0,0)
    ctx.bezierCurveTo(-25,-17,-7,-42,4,-30)
    ctx.bezierCurveTo(18,-29,17,-8,0,0)
    ctx.fill();ctx.fillStyle='#ff8d5d'
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-4,-17,3,-23);ctx.fill()
    ctx.restore()
  }
  function stream(time){
    for(let n=0;n<26;n++){
      const q=(time*(.34+n%4*.04)+n*.618)%1
      const y=900-777*q
      const offset=21+((n*47)%83)+15*Math.sin(q*8+n)-96*clamp((y-590)/96)
      const x=n%2?offset:750-offset
      const size=Math.sin(Math.PI*q)
      if(index===0)fallingPetal(x,1030-y,(.52+n%5*.14)*size,n+q*6)
      else if(index===2)goldCoin(ctx,x,y,Math.max(1,(13+n%6*5)*size),q*10+n,.42*Math.sin(n+q*6))
      else{
        ctx.save();ctx.fillStyle='#78ebff64';ctx.strokeStyle='#eaffff';ctx.lineWidth=2.8
        const r=size*(6+n%5*4)
        ctx.beginPath();ctx.arc(x,y,r,0,6.283);ctx.fill();ctx.stroke()
        ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x-r*.36,y-r*.45,r*.25,0,6.283);ctx.fill()
        ctx.restore()
      }
    }
    for(let k=0;k<24;k++){
      const power=Math.max(0,Math.sin(time*4.5+k*2.33))**8
      if(power<.025)continue
      const a=6.283*k/24
      goldGlint(ctx,375+330*Math.cos(a),479+323*Math.sin(a),power*17,power)
    }
    const v=(time+1.7)%3.4
    if(v<1.09){
      for(let i=0;i<2;i++){
        const p=clamp((v-i*.18)/.87)
        if(p>0&&p<1)goldGlint(ctx,95+559*p,724+155*i,22*Math.sin(Math.PI*p),.92)
      }
    }
  }
  function step(dt){
    if(!active)return
    time+=dt
    if(still&&reduce.matches)return
    still=reduce.matches
    const q=(delay,length)=>still?1:clamp((time-delay)/length)
    const u=q(0,.44),b=q(.048,.48),a=q(.35,.35)
    actor.style.opacity=String(clamp(u*4))
    actor.style.transform='translateY('+(47*(1-u)**3)+'%) scale('+(.59+.41*motionAt('ribbon',u))+')'
    ring.style.opacity=String(.68*u)
    ring.style.transform='scale('+(1-.49*(1-u)**2)+')'
    sun.style.transform='rotate('+(still?0:time*(index===1?-8:7))+'deg)'
    motif.style.transform='translateY('+(34*(1-b)**3+(still?0:.48*Math.sin(time*3)))+'%) scale('+(.48+.52*motionAt('board',b))+')'
    motif.style.opacity=String(clamp(b*3))
    lines.forEach((node,i)=>{
      const k=q(.14+.085*i,.35)
      node.style.opacity=String(clamp(k*3.2))
      node.style.transform='scale('+(.44+.56*motionAt('letter',k))+')'
    })
    subtitleNode.style.opacity=String(u)
    prompt.style.opacity=String(clamp(a*3.2))
    prompt.style.transform='translateY('+(64*(1-a)**3)+'%) scale('+(still?1:1+.032*Math.sin(time*4))+')'
    prompt.style.setProperty('--entry-tip',(still?0:.87*Math.sin(time*5))+'cqw')
    if(!prompted&&time>.37){prompted=true;audio.cue('page')}
    if(!still&&time>=nextPose){
      portraits.play(index,['Invite','Cheer','Refill'][(index+turn++)%3])
      nextPose=time+3.8
    }
    ctx.clearRect(0,0,750,1334)
    if(!still)stream(time)
  }
  return {open,step,close}
}
