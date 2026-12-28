// The welcome scene shares the game's clock and the three existing armatures.
function createWelcome(stage,options) {
  const {hero,onStart}=options
  const clamp=p=>Math.max(0,Math.min(1,p))
  const ease=p=>1-(1-clamp(p))**3
  const ns='http://www.w3.org/2000/svg'
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
  const gradient=(name,colors,x2=0)=>`<linearGradient id="ws-${name}" x2="${x2}" y2="1">${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}</linearGradient>`
  const use=(id,x,y,s=1,r=0)=>`<use href="#ws-${id}" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`

  // Draw the two curved lines as paths so the bevel and the counters stay
  // aligned on every phone, even when the UI font has yet to load.
  const glyphs={
    S:[90,'M84 11Q87 14 84 20L76 34Q74 37 69 34C58 27 38 23 35 30C31 39 60 36 78 50C100 67 87 101 45 101Q20 101 4 89Q0 86 4 81L13 65Q15 62 20 65C33 74 54 80 56 70C58 61 29 65 13 51C-8 32 8 0 46 0Q70 0 84 11Z'],
    I:[60,'M6 2H55Q59 2 59 6V21Q59 25 55 25H48V75H56Q60 75 60 79V95Q60 99 56 99H4Q0 99 0 95V79Q0 75 4 75H12V25H5Q1 25 1 21V6Q1 2 6 2Z'],
    L:[78,'M6 2H32Q37 2 37 7V70H74Q78 70 78 75V94Q78 99 73 99H6Q1 99 1 94V7Q1 2 6 2Z'],
    O:[98,'M49 0C79 0 98 17 98 50C98 82 79 101 49 101C18 101 0 83 0 50C0 18 18 0 49 0ZM49 27C39 27 35 35 35 50C35 66 39 74 49 74C59 74 63 66 63 50C63 35 59 27 49 27Z'],
    M:[116,'M4 7Q4 2 10 2H37L58 42L79 2H107Q112 2 112 7L116 94Q116 99 111 99H87Q82 99 82 94L81 49L65 79Q63 82 60 82H55Q52 82 50 79L35 49L34 94Q34 99 29 99H5Q0 99 0 94Z'],
    P:[90,'M6 2H49C76 2 90 14 90 39C90 62 74 76 49 76H36V94Q36 99 31 99H6Q1 99 1 94V7Q1 2 6 2ZM36 26V52H44C59 52 59 26 44 26Z'],
    A:[103,'M28 6Q29 2 34 2H70Q74 2 76 6L103 94Q104 99 99 99H71Q67 99 66 94L64 84H39L36 95Q35 99 30 99H5Q0 99 1 94ZM51 27L43 61H60Z'],
    H:[94,'M6 2H30Q35 2 35 7V35H59V7Q59 2 64 2H88Q93 2 93 7V94Q93 99 88 99H64Q59 99 59 94V64H35V94Q35 99 30 99H6Q1 99 1 94V7Q1 2 6 2Z']
  }
  function word(text,y,zoom,rise){
    const letters=Array.from(text,c=>glyphs[c])
    const length=letters.reduce((w,[v])=>w+v+7,-7)
    let dx=-length/2
    return letters.map(([w,d])=>{
      const center=dx+w/2, t=2*center/length
      dx+=w+7
      return `<path transform="translate(${375+zoom*center} ${y+rise*t*t}) rotate(${t*14}) skewX(-6) scale(${zoom}) translate(${-w/2} -50)" d="${d}"/>`
    }).join('')
  }
  function face(id,gold){
    const shade=gold?'#c04706':'#0755c8'
    const coat=(y,w,color,fill=color)=>`<use href="#ws-${id}" y="${y}" stroke="${color}" stroke-width="${w}" fill="${fill}"/>`
    return coat(11,45,'#052769')+coat(7,38,'url(#ws-trim)')+coat(5,29,'#063786')+
      coat(8,11,'#041c65')+coat(6,7,shade)+coat(0,6,gold?'#92330c':'#004195')+
      coat(-2,3,gold?'#fff6ab':'white')+coat(1,0,'none',`url(#ws-${gold?'sun':'sea'})`)
  }
  function title(){
    return `<svg class="ws-title" xmlns="${ns}" viewBox="0 560 750 535" role="img" aria-label="Silom Splash" stroke-linejoin="round" stroke-linecap="round">
      <defs>
        ${gradient('trim',['#fffdd3','#ffdd34','#fff8a4','#df6c00','#ffae08','#fff384','#ec7901'],.35)}
        ${gradient('sun',['#fffec4','#fffb66','#ffe52c','#ffbf02','#ff9200','#ffbd0a'])}
        ${gradient('sea',['white','white','#dbfeff','#58efff','#0fc5ff','#69f9ff'])}
        ${gradient('wave-ink',['#b9ffff','#50eaff','#08baff','#0454e4','#0b83fc','#7ffefa'],.3)}
        ${gradient('leaf-ink',['#ffff5a','#93ed43','#0aab53','#00603c'])}
        ${gradient('petal-ink',['#fffdee','#fff','#fff39b','#ffad02','#ff6913'])}
        <radialGradient id="ws-drop" cx=".35" cy=".24" r=".72">
          <stop stop-color="white"/><stop offset=".28" stop-color="#9afaff"/>
          <stop offset=".74" stop-color="#00adf9"/><stop offset="1" stop-color="#0057d5"/>
        </radialGradient>
        <g id="ws-bead" fill="url(#ws-drop)" stroke="#f3ffff" stroke-width="1.9">
          <path d="M-9 5C-10 -2 -4 -12 0 -19C4 -9 10 -3 9 5C7 16 -7 16 -9 5Z"/>
          <path d="M-5 1Q-4 -4 -1 -8" fill="none" stroke="white" stroke-width="3"/>
        </g>
        <g id="ws-wave">
          <path fill="url(#ws-wave-ink)" stroke="#ebffff" stroke-width="4"
            d="M-12 630C29 648 8 706 88 758C48 711 57 677 75 655C75 713 137 738 151 801Q195 897 335 958C173 1028 29 1008 -20 937Z"/>
          <path fill="#00bff9" d="M-4 724C37 770 106 774 132 871Q257 932 283 990L118 986Q1 873 -5 804Z"/>
          <path fill="white" d="M-9 620C37 641 14 680 75 739C21 706 35 682 10 665Q-6 650 -9 620ZM74 666Q70 690 88 715C65 696 66 702 70 728Q54 689 74 666ZM107 743Q142 768 145 812C122 759 75 763 74 713Z"/>
          <path d="M-14 753C13 765 48 782 71 828M108 781Q135 809 143 842M41 838Q108 943 183 945M36 975Q92 997 146 994" stroke="white" stroke-width="6" fill="none"/>
          <path fill="url(#ws-wave-ink)" stroke="#d7ffff" stroke-width="3"
            d="M-15 799Q27 809 28 867Q34 921 125 941Q4 944 -15 864ZM-8 894Q68 966 198 971Q72 992 -15 943Z"/>
          <path d="M-8 800Q19 821 16 841Q10 826 -8 822ZM-10 892Q42 945 92 952Q43 946 14 931Z" fill="#fff"/>
          ${use('bead',28,624,1.35,-19)}${use('bead',54,676,.61,-10)}${use('bead',86,640,.75,29)}
          ${use('bead',49,579,.56,21)}${use('bead',124,726,.83,35)}${use('bead',28,771,.85,3)}
          ${use('bead',29,971,1.4,-23)}${use('bead',76,1030,1,-51)}${use('bead',106,1043,.45,-19)}
        </g>
        <g id="ws-leaf"><path fill="url(#ws-leaf-ink)" stroke="#076352" stroke-width="2" d="M0 0Q-36 -12 -12 -69Q26 -42 0 0Z"/><path d="M-10 -60Q-13 -33 0 -7" stroke="#e1ff7d" stroke-width="2" fill="none"/></g>
        <g id="ws-petal">
          <path d="M0 1C-14 -8 -28 -32 -11 -46C4 -59 29 -43 18 -23Q13 -10 0 1Z" fill="url(#ws-petal-ink)" stroke="#ee8a1a" stroke-width="1.5"/>
          <path d="M-2 -3C-18 -19 -18 -38 -7 -43Q-16 -28 -2 -3" fill="#ffe1a5"/>
        </g>
        <g id="ws-bloom">
          ${use('leaf',0,1,1.16,-32)}${use('leaf',0,1,.92,41)}${use('leaf',0,1,.98,-129)}
          ${repeat(5,i=>use('petal',0,0,1,i*72))}
          <circle r="6" fill="#ffb500"/>
        </g>
        <g id="ws-top">${word('SILOM',822,1.045,31)}</g>
        <g id="ws-bottom">${word('SPLASH',956,1.07,36)}</g>
        <mask id="ws-letter-mask" maskUnits="userSpaceOnUse" x="0" y="720" width="750" height="380">
          <use href="#ws-top" fill="#fff"/><use href="#ws-bottom" fill="#fff"/>
        </mask>
        <linearGradient id="ws-reflection" x1="0" x2="1" y1="0" y2=".18">
          <stop stop-color="#fff" stop-opacity="0"/><stop offset=".31" stop-color="#fffce2" stop-opacity=".24"/>
          <stop offset=".45" stop-color="#fff" stop-opacity=".78"/><stop offset=".54" stop-color="#fff" stop-opacity=".16"/>
          <stop offset=".68" stop-color="#ffffcb" stop-opacity=".47"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path d="M-8 708Q18 775 102 761Q86 744 82 730Q120 761 184 769Q275 789 359 739Q350 714 360 700Q368 728 380 709Q392 683 409 695Q386 696 393 731Q424 773 574 769Q633 767 668 739Q668 754 648 769Q708 766 758 720L745 865Q558 974 372 972Q157 968 5 826Z" fill="url(#ws-wave-ink)" stroke="white" stroke-width="4"/>
      <path d="M59 763Q134 793 260 780Q149 808 59 763ZM678 768Q605 798 529 783Q624 788 678 768ZM364 744Q384 708 385 736Q394 754 364 744Z" fill="white"/>
      ${use('bead',369,687,.57,16)}${use('bead',385,664,.75,-19)}
      <g class="ws-crest">${use('wave',-43,0)}${use('bloom',84,863,.91,-12)}</g>
      <g class="ws-crest"><use href="#ws-wave" transform="translate(795 12) scale(-1 1)"/>${use('bloom',667,862,.89,20)}</g>
      <g class="ws-letters">${face('top',true)}${face('bottom',false)}
        <g mask="url(#ws-letter-mask)"><rect class="ws-reflection" x="-240" y="720" width="235" height="380" fill="url(#ws-reflection)"/></g>
      </g>
    </svg>`
  }

  function emblem(){
    return `<div class="ws-mark" aria-hidden="true">
      <svg xmlns="${ns}" viewBox="-105 -105 210 210" stroke-linejoin="round" stroke-linecap="round">
        <defs>
          ${gradient('mark-gold',['#fffcd0','#ffe842','#ed8300','#fff8b4','#ffac0d'],.42)}
          ${gradient('mark-blue',['#ccffff','#21edff','#018bf8','#0a45c8','#01caf1'])}
        </defs>
        <path d="M0 -97C-8 -69 -67 -26 -66 14A66 66 0 0 0 66 14C66 -26 8 -69 0 -97Z" fill="url(#ws-mark-blue)" stroke="url(#ws-mark-gold)" stroke-width="8"/>
        <path d="M-2 89Q-93 84 -97 4C-65 72 -16 45 -2 89ZM2 89Q93 84 97 4C65 72 16 45 2 89Z" fill="url(#ws-mark-gold)" stroke="#fff1a2" stroke-width="2"/>
        <path class="ws-initial" d="${glyphs.S[1]}" fill="#fffef2" stroke="#0053af" stroke-width="5" transform="translate(-40 -39) scale(.9)"/>
      </svg>
    </div>`
  }
  const arrow=`<svg viewBox="0 0 60 72" aria-hidden="true"><path d="M10 17L28 36L10 55M31 17L49 36L31 55" stroke="#fffca9" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`
  const layer=document.createElement('section')
  layer.id='welcome'
  layer.setAttribute('aria-label','Silom Splash')
  layer.hidden=true
  layer.innerHTML=`<div class="ws-dawn" aria-hidden="true"></div>
    <div class="ws-player ws-chang">${hero(1)}</div>
    <div class="ws-player ws-mali">${hero(0)}</div>
    <div class="ws-player ws-ton">${hero(2)}</div>
    ${title()}
    <canvas class="ws-confetti" aria-hidden="true" width="750" height="1334"></canvas>
    <button type="button" class="ws-start">${arrow}START${arrow}</button>
    ${emblem()}`
  const city=stage.querySelector('#city').cloneNode(false)
  city.removeAttribute('id')
  city.className='ws-city'
  layer.prepend(city)
  stage.append(layer)

  const get=q=>layer.querySelector(q)
  const board=get('.ws-confetti').getContext('2d')
  const start=get('.ws-start'), mark=get('.ws-mark')
  const initial=get('.ws-initial'),letters=get('.ws-letters')
  const players=Array.from(layer.querySelectorAll('.ws-player'))
  const crests=Array.from(layer.querySelectorAll('.ws-crest'))
  const reflection=get('.ws-reflection')
  let reflecting=false
  // One call per beat. Replaying Title or resuming after reduced motion
  // must never queue up a burst of old character gestures.
  const greeting=[[.30,1,'Cheer'],[.50,0,'Catch'],[.72,2,'Cheer']]
  const exchange=[[0,0,'Ready'],[.35,1,'Catch'],[.76,2,'Cheer'],[1.10,0,'Cheer']]
  function greet(before,now){
    const loop=now>=4.2
    const base=loop?4.2+Math.floor((now-4.2)/7.5)*7.5:0
    for(const [at,index,pose] of loop?exchange:greeting){
      if(before<base+at&&now>=base+at)options.play?.(index,pose)
    }
  }
  function star(x,y,r){
    board.save()
    board.translate(x,y)
    board.fillStyle='#ffffef'
    board.beginPath()
    for(let j=0;j<8;j++) {
      const a=j*Math.PI/4, size=j%2?r*.19:r
      board.lineTo(Math.cos(a)*size,Math.sin(a)*size*1.27)
    }
    board.closePath();board.fill();board.restore()
  }
  const fx=festivalLight(board,star)
  const glints=[[81,858],[301,794],[644,914],[155,996],[558,807],[299,130],[653,327],[497,1032],[185,1102],[584,1208]]
  function waterAndGold(t,still) {
    board.clearRect(0,0,750,1334)
    for(let j=0;j<12;j++) {
      const p=(j*.618+t*(.18+j%5*.024))%1
      const y=-70+1510*(.59*p+.41*p*p)
      const edge=clamp((y-730)/172)*clamp((1140-y)/85)
      const x=34+35*Math.sin(4.2*p+j*13)+Math.max(0,232-y)*.46-67*edge
      const cx=j%2?750-x:x
      const r=24+j%4*9
      const spin=t*(2.2+j%3*.53)+j*.93
      fx.glow(cx,y,r*1.62,3,.39)
      fx.medal(cx,y,r,spin)
      if(Math.cos(spin)>.87)star(cx-r*.38,y-r*.49,r*.29)
    }
    // Two short jets ejected from the crests. Gravity bends the droplets back
    // towards the water beside the festival lettering.
    for(let j=0;j<20;j++) {
      const p=(j*.618+t*.84)%1, left=j%2
      const x=34+p*(28+j%3*19)
      const y=745-(350+j%4*83)*p+605*p*p
      const r=(2+j%4*1.5)*Math.sin(p*Math.PI)
      if(r<.45)continue
      const cx=left?x:750-x
      board.fillStyle='#35cfffce';board.strokeStyle='#ecffff';board.lineWidth=1.6
      board.beginPath();board.arc(cx,y,r,0,Math.PI*2);board.fill();board.stroke()
      board.fillStyle='#fff';board.beginPath();board.arc(cx-r*.26,y-r*.35,r*.32,0,Math.PI*2);board.fill()
    }
    glints.forEach(([x,y],i)=>{
      const a=Math.max(0,Math.sin(t*2.93+2.47*i))**8
      if(a>.04){fx.glow(x,y,46,3,.61*a);star(x,y,18*a)}
    })
    // Keep the specular pass inside the letters and away from eyes.
    const pass=(t-.83)%3.75
    const moving=!still&&pass>=0&&pass<1.04
    if(moving||reflecting)reflection.setAttribute('x',moving?-240+pass*963:-240)
    reflecting=moving
    if(moving){
      const x=pass*963-125
      for(const [cx,y] of [[x+20,781],[x-15,921]]){
        if(cx<78||cx>675)continue
        const py=y+41*((cx-375)/320)**2
        const power=Math.sin(Math.PI*(cx-78)/597)
        fx.glow(cx,py,55,3,.46*power)
        star(cx,py,13*power)
      }
    }
    if(still)return
    // Two short fans of droplets rise from the logo when the water parts.
    const jet=t<3?t-.52:(t-4.2)%7.5-.72
    if(jet>0&&jet<1.09)for(const side of [-1,1]){
      for(let j=0;j<11;j++){
        const u=(jet-(j%4)*.055)/.84
        if(u<=0||u>=1)continue
        const x=375+side*(274+u*(28+(j*67)%151))
        const y=771-(311+25*(j%6))*u+416*u*u
        const r=(4+j%4*2.4)*Math.sin(Math.PI*u)
        board.beginPath();board.ellipse(x,y,.74*r,r,side*(u-.5),0,Math.PI*2)
        board.fillStyle=j%3?'#38e6ff':'#fff398';board.fill()
        board.strokeStyle='#fffef3';board.lineWidth=1.8;board.stroke()
      }
    }
  }

  let elapsed=0, exiting=false, exitTime=0, wasStill=false
  function draw(t,still) {
    const reveal=still?1:clamp((t-.31)/.33)
    if(reveal===1)mark.hidden=true
    else {
      mark.hidden=false
      mark.style.opacity=String(1-reveal)
      initial.setAttribute('transform',`rotate(${-135*(1-ease(t/.36))}) translate(-40 -39) scale(.9)`)
    }
    if(t<1.15||still) {
      players.forEach((node,i)=>{
        const p=still?1:ease((t-.28-.075*i)/.55)
        const arc=Math.sin(p*Math.PI)
        node.style.transform=p===1?'':`translate(${[0,-16,16][i]*(1-p)}%,${(1-p)*15-3*arc}%)`
      })
      const p=still?1:ease((t-.35)/.65)
      letters.setAttribute('transform',`translate(0 ${100*(1-p)-16*Math.sin(p*Math.PI)})`)
      start.style.opacity=String(still?1:ease((t-.5)/.5))
    }
    const split=still?0:1-ease((t-.31)/.55)
    crests.forEach((crest,i)=>{
      const drift=still?0:Math.sin(t*2.55+i*.85)
      crest.setAttribute('transform',`translate(${(i?-1:1)*(72*split+drift*4)} ${32*split-6*drift})`)
    })
    start.style.setProperty('--shine',(100-100*clamp((t%3.8-.87)/1.2))+'%')
    const invite=still?0:Math.sin(Math.PI*clamp(((t-.95)%3.75)/.87))**2
    start.style.setProperty('--inset',invite*.96+'cqw')
    waterAndGold(t,still)
  }
  function beginExit(){
    if(layer.hidden||exiting)return
    exiting=true
    start.disabled=true
  }
  function enter(event){
    if(event.key!=='Enter'||event.defaultPrevented||event.repeat||document.querySelector('dialog[open]'))return
    event.preventDefault()
    beginExit()
  }
  start.addEventListener('click',beginExit)
  function open(){
    elapsed=0;exiting=false;exitTime=0
    layer.hidden=false;layer.style.opacity=''
    start.style.transform=''
    start.disabled=false
    wasStill=!!options.reduced
    draw(0,wasStill)
    document.addEventListener('keydown',enter)
    if(!options.watching)start.focus({preventScroll:true})
  }
  function close(){
    document.removeEventListener('keydown',enter)
    if(!layer.hidden)for(let i=0;i<3;i++)options.play?.(i,'Idle')
    layer.hidden=true
    exiting=false
  }
  function step(dt){
    if(layer.hidden)return
    elapsed+=dt
    const still=!!options.reduced
    if(!still&&!wasStill&&!exiting)greet(elapsed-dt,elapsed)
    if(options.watching&&elapsed>=2.2)beginExit()
    if(!still||!wasStill)draw(still?0:elapsed,still)
    wasStill=still
    if(!exiting)return
    exitTime+=dt
    const p=still?1:clamp(exitTime/.24)
    layer.style.opacity=String(1-p*p)
    if(!still)start.style.transform='scale('+(1-.076*Math.sin(p*Math.PI))+')'
    if(p===1){close();onStart()}
  }
  return {open,step,close,get visible(){return !layer.hidden}}
}
