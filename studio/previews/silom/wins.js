// A gold medallion rotated about its own vertical axis. Orthographic
// projection of a cylinder keeps both faces, the reeded edge and the
// travelling highlights aligned. All presenters share this one turntable.
function mintGold(){
  const sheet=document.createElement('canvas')
  const size=112, steps=32, radius=49, depth=6.5
  sheet.width=size*8;sheet.height=size*(steps/8)
  const b=sheet.getContext('2d')
  const gradient=(x1,y1,x2,y2,colors)=>{
    const g=b.createLinearGradient(x1,y1,x2,y2)
    colors.forEach((color,k)=>g.addColorStop(k/(colors.length-1),color))
    return g
  }
  function circle(r,metal,outline,weight){
    b.beginPath();b.arc(0,0,r,0,2*Math.PI)
    b.fillStyle=metal;b.fill()
    b.strokeStyle=outline;b.lineWidth=weight;b.stroke()
  }
  function stamp(y,paint){
    b.save();b.translate(0,y)
    b.beginPath();b.moveTo(0,-27)
    b.bezierCurveTo(-4,-17,-19,-7,-19,5)
    b.bezierCurveTo(-19,30,19,30,19,5)
    b.bezierCurveTo(19,-7,4,-17,0,-27)
    b.closePath();b.fillStyle=paint;b.fill();b.restore()
  }
  for(let k=0;k<steps;k++){
    const angle=k*Math.PI/steps,cos=Math.cos(angle),sin=Math.sin(angle)
    const direction=cos>=0?1:-1
    const width=radius*Math.abs(cos),half=depth*sin,shift=direction*half
    b.save();b.translate((k%8+.5)*size,(Math.floor(k/8)+.5)*size)
    // Top and bottom edges are tangent to the two projected ellipses.
    b.beginPath()
    b.ellipse(-half,0,width,radius,0,-Math.PI/2,Math.PI/2,true)
    b.ellipse(half,0,width,radius,0,Math.PI/2,-Math.PI/2,true)
    b.closePath()
    b.fillStyle=gradient(0,-49,0,49,['#873605','#ffaf11','#fff9b6','#ffad12','#ac4505','#ffac11','#b94802','#702000'])
    b.fill();b.strokeStyle='#863103';b.lineWidth=2.4;b.stroke()
    if(half>.4){
      for(let j=1;j<27;j++){
        const a=j*Math.PI/27, y=-radius*Math.cos(a)
        const x=-direction*width*Math.sin(a)
        b.fillStyle='#7221008c';b.fillRect(x-half,y,half*2,1.3)
        b.fillStyle='#ffed9399';b.fillRect(x-half,y-1.1,half*2,1.1)
      }
    }
    if(width>1){
      b.translate(shift,0);b.scale(Math.abs(cos),1)
      const shine=sin*direction
      const rim=gradient(-8,-48,21,42,['#fff8bf','#ffbd14','#fff28a','#ea7501','#fff5a2','#ffc30a','#c45200'])
      circle(48.5,rim,'#fff4a2',2.2)
      circle(39.5,'#ffcf1b','#b75205',3.3)
      const face=gradient(-26+shine*35,-26,25+shine*35,30,['#f37e04','#ffd818','#ffed75','#ffc105','#eb7001'])
      circle(35.5,face,'#fff69f',1.7)
      stamp(2.9,'#aa4000');stamp(-1.9,'#fff9c5')
      stamp(0,gradient(-13,-18,8,25,['#ffe852','#ffb503','#fff687','#ffa109']))
      b.beginPath();b.arc(0,4,12,2.08,3.14)
      b.strokeStyle='#fffdea';b.lineWidth=3.8;b.stroke()
      b.beginPath();b.arc(0,0,45,3.29+shine*.96,4.49+shine*.96)
      b.strokeStyle='#fffbe4';b.lineWidth=4.4;b.stroke()
      // A narrow moving reflection grazes the die as it turns.
      b.beginPath();b.arc(0,0,47,0,Math.PI*2);b.clip()
      const x=shine*69-19
      b.fillStyle=gradient(x-19,-6,x+19,7,['#fffddd00','#ffffdf92','#fffddd00'])
      b.fillRect(-50,-50,100,100)
    }
    b.restore()
  }
  return {sheet,size,steps,radius}
}
function goldCoin(ctx,x,y,radius,turnRadians=0,tiltRadians=0){
  if(!(radius>0))return
  const {sheet,size,steps,radius:unit}=goldCoin.atlas??=mintGold()
  const k=Math.round(turnRadians*steps/Math.PI)&(steps-1), w=size*radius/unit
  ctx.save();ctx.translate(x,y);ctx.rotate(tiltRadians)
  ctx.drawImage(sheet,k%8*size,Math.floor(k/8)*size,size,size,-w/2,-w/2,w,w)
  ctx.restore()
}

// The front bank is painted once per size, in depth order. Stacked coins
// are cylinders lying on their sides; loose coins lean against those stacks.
// The same upper contour is used to aim the bouncing and glinting coins.
function mintBank(compact){
  const h=compact?175:365
  const pic=document.createElement('canvas')
  pic.width=750;pic.height=h
  const b=pic.getContext('2d')
  const size=compact?.69:1
  const contour=x=>{
    const side=Math.min(1,Math.abs(x-375)/375)
    const swell=side**2*(3-2*side)
    return h-(compact?50+77*swell:116+172*swell)+(11*Math.sin(x*.044)+7*Math.cos(x*.086))*size
  }
  let seed=7205
  const pick=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  // Underpaint keeps narrow gaps between stacks gold even at phone scale.
  const g=b.createLinearGradient(0,0,0,h)
  for(const [t,c] of [[0,'#ffdc51'],[.47,'#ff9904'],[1,'#ab3d03']])g.addColorStop(t,c)
  b.fillStyle=g
  b.beginPath();b.moveTo(0,h)
  for(let x=0;x<=760;x+=5)b.lineTo(x,contour(x)+23*size)
  b.lineTo(750,h);b.fill()
  const facets=[]
  function tower(x,y,r,n){
    const lean=(pick()-.5)*.15
    for(let i=n-1;i>=0;i--){
      const thick=i===0?1.26:1.39
      goldCoin(b,x+lean*i*7+pick()*2,y+i*r*.32,r,thick+pick()*.07,Math.PI/2+lean)
    }
    facets.push([x-r*.22,y-r*.41])
  }
  // Rear money rolls and staggered shapes provide thickness under the rim.
  for(let layer=0;layer<2;layer++){
    for(let x=-20+layer*22;x<783;x+=51*size){
      const r=(29+pick()*9)*size
      const y=contour(x)+(layer*45+14+pick()*15)*size
      tower(x,y,r,layer?7:6)
    }
  }
  for(let level=0;level<(compact?4:6);level++){
    for(let x=-16*size;x<786;x+=(33+pick()*16)*size){
      const r=(25+pick()*13)*size
      const y=contour(x)+size*(24+level*43+(pick()-.5)*23)
      if(y-r>=h)continue
      if(level===0 && pick()<.3)continue
      if(level===1&&pick()<.38){
        tower(x,y-r*.3,r*.89,4)
      }else{
        const direction=pick()>.5?1:-1
        const tilt=(.24+pick()*.68)*direction
        const turn=.04+pick()*.95
        goldCoin(b,x,y,r,turn,tilt)
        if(level<3)facets.push([x-r*.38,y-r*.69])
      }
    }
  }
  // Two foreground stacks frame the bank without crossing the skip control.
  for(const x of [30,106,635,718]){
    const r=(34+pick()*6)*size
    tower(x,h-85*size,r,9)
    goldCoin(b,x+(x<375?21:-24)*size,h-18*size,39*size,.48,x<375?.24:-.36)
  }
  return {pic,h,contour,facets}
}

function goldBank(compact){
  const banks=goldBank.cache??=[], i=compact?1:0
  return banks[i]??=mintBank(compact)
}

function goldGlint(dust,x,y,r,alpha){
  if(!(r>0&&alpha>0))return
  dust.save()
  dust.translate(x,y);dust.globalAlpha=Math.min(1,alpha)
  dust.beginPath()
  for(let i=0;i<8;i++){
    const a=Math.PI*i/4,size=i%2?.21*r:r
    dust.lineTo(size*Math.cos(a),size*Math.sin(a)*1.25)
  }
  dust.closePath();dust.fillStyle='#fffde2';dust.fill()
  dust.restore()
}

function goldFloor(dust,fx,age,rank,stop=-1,floor=1334){
  const clamp=x=>Math.max(0,Math.min(1,x))
  const {pic,h,contour,facets}=goldBank(!rank)
  const base=rank?22*(1-clamp((age-.86)/.38)**.7)+
    12*(1-clamp((age-1.7)/.36)**.7):0
  const rise=(1-clamp(age/.50))**2
  const pulse=Math.sin(clamp(stop/.32)*Math.PI)
  const top=floor-h+base+(h-base)*rise-11*pulse
  // Anchor the lower rim while the bank springs upwards on impact.
  const stretch=Math.max(1,(floor-top)/h)
  for(let k=0;k<7;k++){
    const x=25+116*k
    fx.glow(x,top+stretch*contour(x)+16,rank?121:63,3,.31+.32*pulse)
  }
  dust.drawImage(pic,0,top,750,h*stretch)
  const sweep=((age*.72)%1)*1160-200
  for(let k=0;k<facets.length;k+=2){
    const x=facets[k][0],y=top+stretch*facets[k][1]
    if(y>floor)continue
    const moving=clamp(1-Math.abs(x-sweep+.26*(floor-y))/115)
    const spark=Math.max(0,Math.cos(age*6.1+4.11*k))**16
    const glint=Math.max(spark,moving,k%6===0?.61*pulse:0)
    if(glint<.18)continue
    fx.glow(x,y,rank?59:38,3,.56*glint)
    goldGlint(dust,x,y,(rank?17:12)*glint,glint)
  }
  // Little rebounds progressively seed the front edge of the growing heap.
  const count=[11,17,20,27][rank]
  for(let k=0;k<count;k++){
    const u=(age*(1.13+k%5*.083)+k*.618)%1
    const side=k%2?1:-1
    const x=375+side*(55+((k*79)%207)+u*89)
    const bounce=u<.75?4*(u/.75)*(1-u/.75):.22*4*((u-.75)/.25)*(1-(u-.75)/.25)
    const y=top+stretch*contour(x)+27-bounce*(rank?125:69)*(.5+k%6*.1)
    const r=(rank?17:12)+k%5*2
    if(y>floor+r)continue
    goldCoin(dust,x,y,r*clamp(Math.min(u,1-u)*8),u*8+k,side*(.74-u))
  }
}

// One short, mirrored sweep for all three win presenters. The shallow canvas
// sits behind the title only. It never shares the layer used by the amount.
function titleTide(heading, anchor=.5, compact=false) {
  let strip, pen, level
  const stop=()=>{
    strip?.remove()
    strip=pen=level=null
  }
  const mount=rank=>{
    if(!strip) {
      strip=document.createElement('canvas')
      strip.width=750;strip.height=196
      strip.setAttribute('aria-hidden','true')
      strip.style.cssText='position:absolute;left:0;width:100%;height:auto;pointer-events:none;transform:translateY(-70%)'
      if(compact)strip.style.clipPath='inset(0 0 16% 0)'
      heading.before(strip)
      pen=strip.getContext('2d')
    }
    // Measure once at each change of type size. Percentages follow resizes.
    const y=heading.offsetTop+heading.offsetHeight*anchor
    strip.style.top=(100*y/Math.max(1,heading.parentNode.clientHeight))+'%'
    level=rank
  }
  function gleam(x,y,size,alpha) {
    pen.save()
    pen.translate(x,y)
    pen.scale(size,size)
    pen.globalAlpha=alpha
    pen.fillStyle='#fffeda'
    pen.beginPath()
    pen.moveTo(-1.4,0);pen.lineTo(-.16,-.12);pen.lineTo(0,-1)
    pen.lineTo(.16,-.12);pen.lineTo(1.4,0);pen.lineTo(.16,.12)
    pen.lineTo(0,1);pen.lineTo(-.16,.12)
    pen.fill()
    pen.restore()
  }
  function paint(rank,t) {
    if(rank<2||t>=1) { if(strip)stop(); return }
    if(rank!==level)mount(rank)
    if(!pen)return
    const superWin=rank===3
    const power=superWin?1.17:1
    const head=Math.min(1,t/.6), tail=Math.max(0,(t-.23)/.68)
    const hit=Math.max(0,(t-.56)/.44)
    const fade=Math.min(1,t*10,(1-t)*4)
    pen.clearRect(0,0,750,196)
    for(const dir of [-1,1]) {
      pen.save()
      pen.translate(375,137)
      pen.scale(dir,1)
      pen.lineCap=pen.lineJoin='round'
      // Deep cyan ribbon, white foam and a narrower gold reflection at SUPER.
      for(let lane=0;lane<=(superWin?1:0)&&tail<head;lane++) {
        let x,y
        pen.beginPath()
        for(let i=0;i<=18;i++) {
          const u=tail+(head-tail)*i/18
          x=399*(1-u)
          y=18-74*u+(lane?40:-50)*Math.sin(2*Math.PI*u)*(1-u)
          pen.lineTo(x,y)
        }
        for(const [width,color,a] of lane ? [[15,'#ffad36',.45],[5,'#fff8af',1]] :
            [[40,'#1cbaff',.19],[21,'#0089f3',.92],[14,'#2cecff',.97],[5,'#f7ffff',1]]) {
          pen.lineWidth=width*power;pen.strokeStyle=color;pen.globalAlpha=a*fade;pen.stroke()
        }
        if(head<1)gleam(x,y,19*power,fade)
      }
      // Drops separate from the leading edge and fall back in a short arc.
      for(let k=0;k<(superWin?12:8);k++) {
        const p=(t-.036*k)/.54
        if(p<=0||p>=1)continue
        const x=391-(196+14*k)*p
        const y=24-4*(69+(k*23)%57)*p*(1-p)
        const r=(4+k%5)*power
        pen.globalAlpha=fade*Math.sin(p*Math.PI)
        pen.fillStyle='#30ddff';pen.strokeStyle='#eaffff';pen.lineWidth=2.1
        pen.beginPath();pen.arc(x,y,r,0,Math.PI*2);pen.fill();pen.stroke()
        pen.fillStyle='white';pen.beginPath();pen.arc(x-1,y-r*.36,r*.36,0,Math.PI*2);pen.fill()
      }
      if(hit>0) {
        const pulse=Math.sin(Math.PI*hit)
        const reach=305*(1-(1-hit)**2)
        pen.globalAlpha=pulse*.86
        pen.beginPath();pen.moveTo(0,-59)
        pen.quadraticCurveTo(reach*.6,-104,reach,-65)
        pen.strokeStyle=superWin?'#fff6a0':'#9fffff';pen.lineWidth=4*pulse;pen.stroke()
        gleam(reach,-65,22*pulse,fade)
        if(dir===1)gleam(0,-61,41*pulse*power,fade)
      }
      pen.restore()
    }
  }
  return {paint,stop}
}

// Original cut lettering for the Silom wordmarks. Paths are in 100-unit
// cap height. Drawing the depth of every glyph before its face keeps the
// gold rim continuous when two neighbouring letters bounce past each other.
function festivalWordmark(canvas) {
  const glyphs={
    A:[89,'M0 100L25 0H64L89 100H58L54 81H34L30 100ZM39 60H50L44 26Z'],
    B:[78,'M0 0H43Q75 0 75 25Q75 41 61 46Q78 50 78 70Q78 100 44 100H0ZM29 20V39H37Q46 39 46 29Q46 20 37 20ZM29 59V80H38Q48 80 48 69Q48 59 38 59Z'],
    C:[78,'M78 11L66 35Q59 25 47 25Q31 25 31 50Q31 75 47 75Q59 75 67 64L78 89Q65 101 43 101Q0 101 0 50Q0 -1 44 -1Q66 -1 78 11Z'],
    E:[69,'M0 0H69L65 23H29V38H60V60H29V77H68V100H0Z'],
    G:[85,'M83 12L69 34Q60 24 47 24Q31 24 31 50Q31 78 47 78Q53 78 56 76V63H44V43H85V90Q72 101 44 101Q0 101 0 50Q0 -1 46 -1Q70 -1 83 12Z'],
    I:[42,'M0 0H42V19L36 21V79L42 81V100H0V81L6 79V21L0 19Z'],
    M:[109,'M0 100L5 0H39L55 47L70 0H104L109 100H80L78 46L64 90H46L31 46L29 100Z'],
    N:[85,'M0 0H29L58 51L56 0H85V100H56L27 49L29 100H0Z'],
    P:[78,'M0 0H40Q78 0 78 35Q78 69 40 69H30V100H0ZM30 22V47H37Q48 47 48 34Q48 22 37 22Z'],
    R:[83,'M0 0H41Q77 0 77 32Q77 52 61 59L83 100H49L33 65H30V100H0ZM30 22V45H37Q47 45 47 33Q47 22 37 22Z'],
    S:[75,'M73 10L61 31Q54 22 39 22Q30 22 30 28C30 40 75 32 75 68Q75 101 36 101Q10 101 0 90L12 67Q21 78 36 78Q46 78 46 71C46 59 1 66 1 31Q1 -1 39 -1Q61 -1 73 10Z'],
    U:[84,'M0 0H30V61Q30 76 42 76Q54 76 54 61V0H84V62Q84 101 42 101Q0 101 0 62Z'],
    W:[119,'M0 0H31L37 57L49 9H70L82 57L88 0H119L102 100H71L59 58L48 100H17Z']
  }
  const palettes=[
    ['#e8ffff','#8cfbff','#27e1ff','#00a9ef','#0183dc','#57f4ff','#0970de'],
    ['#fbffdd','#e3ff71','#85fe4d','#1ae352','#00a953','#87ff61','#00b859'],
    ['#fffdff','#ffd7ff','#ff9fff','#f968ff','#c519dd','#ff7aff','#bd1be6'],
    ['#fffcaf','#ffbc31','#ff742d','#ff6133','#de183e','#ff5450','#e30535'],
    ['#ffffed','#fffbb2','#ffe341','#ffcf27','#ff9300','#ffec43','#ffb606']
  ]
  const enamel=['#004079','#064022','#520055','#791223','#a73b00']
  const c=canvas.getContext('2d')
  const clamp=n=>Math.max(0,Math.min(1,n))
  const mask=new Map()
  for(const [name,[w,d]] of Object.entries(glyphs))mask.set(name,{w,path:new Path2D(d)})
  const ramp=(hues)=>{
    const g=c.createLinearGradient(0,-2,0,102)
    hues.forEach((h,i)=>g.addColorStop([0,.17,.4,.48,.506,.84,1][i],h))
    return g
  }
  const skin=palettes.map(ramp)
  const gold=ramp(['#ffffa8','#ffc41b','#fffac1','#fff69c','#d06000','#ffcb23','#fff8ae'])
  // Cache the bevel and face independently. Animated frames then need
  // two sprite draws per glyph, with a path clip only as light passes.
  function stamp(path,w,color){
    const sprite=document.createElement('canvas')
    sprite.width=(w+30)*2;sprite.height=284
    const pen=sprite.getContext('2d')
    pen.scale(2,2);pen.translate(15,16);pen.lineJoin='round'
    const edge=(size,tint,dy=0)=>{
      pen.lineWidth=size;pen.strokeStyle=tint
      if(dy)pen.translate(0,dy)
      pen.stroke(path)
      if(dy)pen.translate(0,-dy)
    }
    if(color===undefined){
      edge(26,'#420832',10)
      edge(23,'#98320c',8)
      edge(22,'#fa9211',6)
      edge(24,'#440930',1)
      edge(19,gold)
      edge(12,'#a43700')
    }else{
      edge(9,enamel[color],2)
      edge(7,enamel[color])
      edge(2.8,'#fffbb5')
      pen.fillStyle=skin[color];pen.fill(path,'evenodd')
      pen.clip(path,'evenodd')
      edge(5,'#53062a59',-1.6)
      edge(3.2,'#fffff0c7',1.75)
      pen.beginPath();pen.moveTo(0,4);pen.lineTo(w*.68,0);pen.lineTo(w*.18,95)
      pen.lineTo(0,100);pen.closePath();pen.fillStyle='#fff8c532';pen.fill()
    }
    return sprite
  }
  let letters=[],last=-1
  // Sweep two opposing crests through the title as one tier gives way
  // to the next. Their tails clear before the next word finishes landing.
  function wave(u,rank){
    const a=Math.sin(Math.PI*u),x=820*u-38
    c.save();c.globalAlpha=a;c.lineCap='round'
    for(const side of [-1,1]){
      c.save();c.translate(375,211);c.scale(side,side)
      c.beginPath();c.moveTo(-560,-46)
      c.bezierCurveTo(x-760,-130,x-470,146,x-375,0)
      for(const [width,color] of [[46,'#004993'],[40,'#00a5fc'],[30,'#2befff'],[6,'#f5ffff']]){
        c.lineWidth=width;c.strokeStyle=color;c.stroke()
      }
      for(let j=0;j<8;j++){
        const dx=x-380-j*13,dy=47*Math.sin(j*.72+u*6)
        c.beginPath();c.ellipse(dx,dy,9-j*.77,14-j,Math.PI/4,0,Math.PI*2)
        c.fillStyle=rank===3?'#ffba26':'#24daff';c.fill()
        c.strokeStyle='#fffbd4';c.lineWidth=2;c.stroke()
      }
      goldGlint(c,x-375,0,32*a,a)
      c.restore()
    }
    c.restore()
  }
  function row(word,rank,width,height,y,arch,delay){
    const atlas=[...word].map(k=>k===' '?{w:30}:mask.get(k))
    const units=atlas.reduce((s,p)=>s+p.w+10,-10)
    let x=-units/2
    for(let i=0;i<atlas.length;i++){
      const {w,path}=atlas[i],center=x+w/2,offset=2*center/units
      x+=w+10
      if(!path)continue
      const glyph=atlas[i]
      glyph.back??=stamp(path,w)
      glyph.faces??=[]
      glyph.faces[rank]??=stamp(path,w,rank)
      letters.push({x:375+center*width/units,y:y+arch*offset**2,w,path,
        back:glyph.back,face:glyph.faces[rank],
        tilt:offset*.135,delay:delay+i*.016,width:width/units,height:height/100})
    }
  }
  function layout(rank){
    last=rank
    letters=[]
    if(!rank){
      row('NICE WIN',0,493,80,165,20,0)
    }else{
      row(['','BIG','MEGA','SUPER MEGA'][rank],rank,[0,345,460,647][rank],[0,125,119,95][rank],
        rank===3?156:118,rank===3?31:22,0)
      row('WIN',4,rank===3?398:373,rank===3?137:131,rank===3?286:259,16,.092)
    }
  }
  function draw(rank,t,still,before,settle,exit){
    if(rank!==last)layout(rank)
    c.setTransform(1.5,0,0,1.5,0,0)
    c.clearRect(0,0,750,440)
    c.lineJoin='round'
    const waveTime=before>0?before*.5:.5+t/.31
    if(!still&&waveTime<1&&(before>0||rank>=2))wave(waveTime,before?rank+1:rank)
    const sweep=still?-1:clamp((t-.21)/.50)
    const flash=sweep*1000-126
    for(const g of letters){
      const u=still?1:clamp((t-g.delay)/.31)
      const inAir=Math.sin(Math.PI*u)
      const land=(1-u)**3
      const localExit=clamp(exit*(1.15+g.delay))
      const rise=still?0:Math.max(0,Math.sin((t-g.delay)*8))*Math.min(1,Math.max(0,t-.32))*3
      const drop=localExit**2
      const s=(.22+.78*motionAt('letter',u)+.065*inAir)*(1-.12*before+.058*settle-.28*drop)
      g.cx=g.x+(375-g.x)*(.19*land+.073*before+.23*drop)
      g.cy=g.y+land*94-16*inAir-rise+drop*124+before*10
      g.a=g.tilt*(1+3*land)+.062*Math.sin(2*Math.PI*u)
      g.scale=s
      g.opacity=clamp(u*6)*clamp(1.5-localExit)
    }
    for(let pass=0;pass<2;pass++)for(const g of letters){
      if(!g.opacity)continue
      const {w,path}=g
      c.save()
      c.globalAlpha=g.opacity
      c.translate(g.cx,g.cy);c.rotate(g.a)
      c.scale(g.scale*g.width,g.scale*g.height)
      c.transform(1,0,-.055,1,-w*.5+2.75,-50)
      c.drawImage(pass?g.face:g.back,-15,-16,w+30,142)
      if(pass){
        const d=(flash-g.cx)/g.width+w/2
        if(d>-80&&d<w+88){
          c.clip(path,'evenodd')
          c.transform(1,0,-.37,1,d,-4)
          c.fillStyle='#fffff882';c.fillRect(0,0,19,110)
          c.fillStyle='#fffff8b0';c.fillRect(24,0,4,110)
        }
      }
      c.restore()
    }
    if(still)return
    for(let i=0;i<letters.length;i++){
      const g=letters[i],v=clamp(1-Math.abs(flash-g.cx)/90)
      if(v>0)goldGlint(c,g.cx-g.w*g.width*.27,g.cy-g.height*46,(i%2?18:25)*v,v)
    }
  }
  return draw
}

// An enamel shell with a ridged lip. All four tiers use the same drop-shaped
// end stones, so the actor's water jets have a stable place to land.
function festivalPlaque(){
  return `<svg class="win-plaque" viewBox="-375 -111 750 222" aria-hidden="true">
    <defs>
      <linearGradient id="wsMetal" x2="0" y2="1">
        <stop stop-color="#fffa9f"/><stop offset=".14" stop-color="#ffad1c"/><stop offset=".35" stop-color="#fff380"/>
        <stop offset=".48" stop-color="#fffddb"/><stop offset=".53" stop-color="#c85c00"/>
        <stop offset=".78" stop-color="#ffb005"/><stop offset=".95" stop-color="#fff57c"/><stop offset="1" stop-color="#c26300"/>
      </linearGradient>
      <linearGradient id="wsEnamel" x2="0" y2="1">
        <stop stop-color="var(--hot)"/><stop offset=".28" stop-color="var(--mid)"/>
        <stop offset=".56" stop-color="var(--deep)"/><stop offset=".94" stop-color="var(--mid)"/><stop offset="1" stop-color="var(--hot)"/>
      </linearGradient>
      <radialGradient id="wsPearl" cx=".33" cy=".2" r=".79">
        <stop stop-color="white"/><stop offset=".14" stop-color="var(--hot)"/>
        <stop offset=".63" stop-color="var(--mid)"/><stop offset=".88" stop-color="var(--deep)"/><stop offset="1" stop-color="var(--hot)"/>
      </radialGradient>
      <path id="wsShell" d="M0 -85Q126 -85 241 -69Q292 -64 315 -17L337 0L311 24Q289 65 239 66Q87 71 0 89Q-87 71 -239 66Q-289 65 -311 24L-337 0L-315 -17Q-292 -64 -241 -69Q-126 -85 0 -85Z"/>
      <g id="wsTip" stroke-linejoin="round">
        <path d="M-20 52Q14 44 53 -20Q22 -10 17 -32Q-3 -66 -56 -76Q-16 -38 -20 52" fill="url(#wsMetal)" stroke="#793001" stroke-width="4"/>
        <path d="M-24 -33Q-12 -49 0 -52Q12 -49 24 -33L36 0L24 33Q12 49 0 52Q-12 49 -24 33L-36 0Z" fill="#982f02" stroke="url(#wsMetal)" stroke-width="6"/>
        <path d="M0 -40Q52 18 0 38Q-52 18 0 -40" fill="url(#wsPearl)" stroke="#ffeb7d" stroke-width="4"/>
        <ellipse cx="-9" cy="-9" rx="5" ry="11" transform="rotate(20)" fill="#fffadc"/>
      </g>
    </defs>
    <g stroke-linejoin="round">
      <use href="#wsShell" stroke="#540930" stroke-width="28" y="6"/>
      <use href="#wsShell" stroke="#c55503" stroke-width="24" y="5"/>
      <use href="#wsShell" stroke="url(#wsMetal)" stroke-width="23"/>
      <use href="#wsShell" fill="url(#wsEnamel)" stroke="#752202" stroke-width="6"/>
      <path d="M-230 -60Q0 -94 230 -60Q264 -57 288 -32Q0 -66 -288 -32Q-264 -57 -230 -60Z" fill="#fff9d43d"/>
      <path d="M-243 56Q-79 59 0 80Q79 59 243 56" fill="none" stroke="var(--hot)" stroke-width="3"/>
      <use href="#wsTip" transform="translate(303 0)"/><use href="#wsTip" transform="translate(-303 0) scale(-1 1)"/>
    </g>
  </svg>`
}
function festivalSpray(){
  return [-1,1].map(side=>`<svg class="win-spray" data-side="${side}" viewBox="-16 -16 242 254" aria-hidden="true">
    <defs>
      <linearGradient id="wsSea${side}" x2=".5" y2="1"><stop stop-color="#fff"/><stop offset=".14" stop-color="#9affff"/><stop offset=".43" stop-color="#08ceff"/><stop offset=".81" stop-color="#0867db"/><stop offset="1" stop-color="#34067d"/></linearGradient>
    </defs>
    <g stroke-linejoin="round" stroke-linecap="round">
      <path d="M205 183Q56 189 20 103Q53 128 67 106Q78 88 46 62Q19 39 22 19Q47 35 67 37Q93 38 112 84Q103 51 151 14Q131 78 189 108Z" fill="url(#wsSea${side})" stroke="#0059b9" stroke-width="10"/>
      <path d="M203 169Q76 184 20 103Q53 128 67 106Q78 88 46 62Q19 39 22 19Q47 35 67 37Q93 38 112 84Q103 51 151 14Q131 78 189 108" fill="none" stroke="#ecffff" stroke-width="6"/>
      <path d="M116 112Q94 60 65 54M45 126Q69 135 84 128M96 116Q77 78 61 67" stroke="#fff" stroke-width="5" fill="none"/>
      <path d="M4 164Q42 161 56 142Q71 196 188 172Q138 215 55 199Q85 190 4 164" fill="url(#wsMetal)" stroke="#a44100" stroke-width="4"/>
      <g fill="url(#wsSea${side})" stroke="#fff" stroke-width="3">
        <ellipse cx="104" cy="17" rx="10" ry="18" transform="rotate(-24 104 17)"/>
        <ellipse cx="12" cy="78" rx="8" ry="15" transform="rotate(-48 12 78)"/>
        <circle cx="52" cy="8" r="6"/>
      </g>
      <use href="#flower" transform="translate(121 166) scale(.84) rotate(-12)"/>
    </g>
  </svg>`).join('')
}

// Presentation only. Score a single committed amount. Every cue, including
// the guest entrances, is evaluated on the same time axis as the counter.
function createWinShow(stage,{hero,portraits,reduce,sound}) {
  const plate=document.createElement('section')
  plate.id='winShow';plate.hidden=true;plate.tabIndex=-1
  plate.setAttribute('role','status')
  plate.innerHTML=`<div class="win-halo"></div><div class="win-light"></div>
    <div class="win-friends"></div>
    <canvas class="win-dust" width="750" height="1334" aria-hidden="true"></canvas>
    <div class="win-heading">
      <span>NICE</span> <strong>WIN</strong>
      ${festivalSpray()}
      <canvas width="1125" height="660" class="win-letters" aria-hidden="true"></canvas>
    </div>
    <div class="win-bank">${festivalPlaque()}<div class="win-award">0</div></div>
    <button type="button" class="win-skip">TAP TO SKIP</button>`
  stage.append(plate)
  const one=s=>plate.querySelector(s), dust=one('.win-dust').getContext('2d')
  const heading=one('.win-heading'), title=one('.win-heading span'), value=one('.win-award')
  const cast=one('.win-friends'), rays=one('.win-light'), button=one('button')
  const clamp=x=>Math.max(0,Math.min(1,x))
  const fx=festivalLight(dust,()=>{})
  const tide=titleTide(heading,.40)
  const type=festivalWordmark(one('.win-letters'))
  const bank=one('.win-bank')
  const fronds=[...heading.querySelectorAll('.win-spray')]
  const display=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
  const TAU=Math.PI*2
  const labels=['NICE','BIG','MEGA','SUPER MEGA']
  const arrivals=[0,0,.86,1.70]
  const castAt=[[],[0],[1],[1,0,2]]
  const intros=[['Cheer','Draw','Cheer'],['Boost'],['Cast'],['Jackpot','Triumph','Refill']]
  const stagger=[[.1,0,.2],[0],[0],[0,.064,.124]]
  const tierOf=n=>n>=36000?3:n>=18000?2:n>=9000?1:0
  let job
  function hide(){
    tide.stop()
    if(job)for(const i of job.used)portraits.play(i,'Idle')
    plate.hidden=true;cast.innerHTML='';job=null;plate.onclick=null
    dust.clearRect(0,0,750,1334)
    plate.style.opacity=''
  }
  function tier(rank) {
    if(job.rank===rank)return
    job.rank=rank
    job.rankAt=arrivals[rank]
    job.cued=0
    plate.dataset.tier=rank
    if(job.skipAt===null)sound?.('tier',rank)
    title.textContent=labels[rank]
    // Keep Chang's live armature mounted when the two side performers enter.
    if(rank===3 && cast.childElementCount===1 && cast.firstElementChild.dataset.actor==='1'){
      cast.insertAdjacentHTML('beforeend',castAt[rank].slice(1).map(person).join(''))
    }else cast.innerHTML=castAt[rank].map(person).join('')
    function person(i){return '<span class="win-person" data-actor="'+i+'">'+hero(i)+'</span>'}
  }
  function performers(rank,t,still) {
    // NICE is contained inside the reel bezel. The three visible bowl hosts
    // answer in a short wave while their rigs stay in their original holders.
    const ids=rank?castAt[rank]:[0,1,2]
    for(const [k,id] of ids.entries()){
      const local=t-stagger[rank][k]
      if(!still && local>=0 && !(job.cued & (1<<k))){
        job.cued|=1<<k
        job.used.add(id)
        portraits.play(id,intros[rank][k])
      }
      if(!rank)continue
      const actor=cast.children[k]
      const u=still?1:clamp(local/(k?.32:.29))
      const rest=(1-u)**3
      actor.style.translate=(k?(k===1?-1:1)*65*rest:0)+'% '+(rank===3&&!k?0:11*rest)+'%'
      actor.style.opacity=rank===3&&!k?'1':String(clamp(4*u))
    }
  }
  function play(sum,onDone) {
    hide()
    const total=cents(sum),final=tierOf(total)
    const strength=clamp(Math.log2(Math.max(1,sum/[45,90,180,360][final]))/3)
    const duration=[1.03,1.24,1.91,3.34][final]+strength*.46
    job={total,final,strength,onDone,rank:-1,age:0,duration,used:new Set(),skipAt:null,stillAt:null,impact:false,coinAt:0,lastAmount:0}
    plate.hidden=false
    plate.setAttribute('aria-label',labels[final]+' win, '+display.format(sum)+' credits')
    plate.classList.toggle('compact',!final)
    plate.onclick=()=>{
      if(!job||job.skipAt!==null)return
      job.skipAt=job.age
      tide.stop()
    }
    // Size for the final amount once so the counter never resizes on a digit.
    const length=display.format(sum).length
    value.style.fontSize=length>7?(length>9?'9.4cqw':'11.2cqw'):''
    button.focus({preventScroll:true})
    step(0)
  }
  function amountAt({age,final,total,duration}){
    if(age>=duration)return total
    // Stop one hundredth short before each promotion. The first frame at
    // the threshold changes actor, light, heading and bank colour together.
    const start=age>=arrivals[3]?3:age>=arrivals[2]?2:1
    const band=Math.min(start,final)
    const lo=band===3?36000:band===2?18000:0
    const hi=band===final?total:band===2?36000:18000
    const a=band<2?.105:arrivals[band], b=band===final?duration:arrivals[band+1]
    const p=clamp((age-a)/(b-a))
    const eased=band===final?1-(1-p)**1.8:p*(1.25-.25*p)
    return Math.min(hi,lo+Math.floor((hi-lo)*eased))
  }
  const star=(x,y,r,alpha)=>goldGlint(dust,x,y,r,alpha)
  // A stream starts at the moving DragonBones socket, arcs around the
  // actor's silhouette and strikes the jewel at the side of the counter.
  // Neither the stream nor its spray can cover digits on the layer above.
  const aqua=[[23,'#036aa1',.82],[15,'#11cdff',.95],[6,'#e4ffff',1]]
  const honey=[[19,'#ae4800',.72],[13,'#ffac16',.99],[5,'#ffffb4',1]]
  function jet(id,side,at,flight,gold,rank){
    const u=at/flight
    if(u<0||u>1.45)return
    const start=portraits.socket?.(id,id===0?'Offering':'Stream')
    if(!start)return
    const x0=start.x,y0=start.y-5, tx=375+side*310, ty=rank===3?1012:960
    const rim=375+side*342
    const head=clamp(u),tail=clamp((u-.26)/.80)
    const opacity=clamp(u*8)*clamp((1.12-u)*5)
    dust.save()
    if(opacity>0 && tail<head){
      dust.lineCap='round';dust.lineJoin='round'
      let x,y
      dust.beginPath()
      for(let j=0;j<=15;j++){
        const p=tail+(head-tail)*j/15,q=1-p
        x=q*q*q*x0+3*q*q*p*Math.max(15,Math.min(735,x0+side*130))+3*q*p*p*rim+p*p*p*tx
        y=q*q*q*y0+3*q*q*p*(y0-(id===0?158:102))+3*q*p*p*(ty-380)+p*p*p*ty
        dust.lineTo(x,y)
      }
      for(const [width,color,a] of gold?honey:aqua){
        dust.lineWidth=width;dust.strokeStyle=color;dust.globalAlpha=a*opacity;dust.stroke()
      }
      fx.glow(x,y,55,gold?3:1,opacity)
      if(gold)goldCoin(dust,x,y,23,u*10,side*.48)
      else star(x,y,19,opacity)
    }
    if(u>1){
      const p=clamp((u-1)/.45)
      fx.glow(tx,ty,107,gold?3:1,.87*(1-p))
      for(let k=0;k<10;k++){
        const a=k*2.4
        star(tx+Math.cos(a)*86*p,ty+Math.sin(a)*120*p+60*p*p,12*(1-p),1-p)
      }
    }
    dust.restore()
  }
  function fountain(rank,t){
    if(rank===1){
      for(const side of [-1,1])jet(0,side,t-.48,.43,true,rank)
    }else if(rank===2){
      jet(1,1,t-.32,.44,false,rank)
    }else if(rank===3){
      jet(1,1,t-.51,.43,false,rank)
      jet(0,-1,t-.57,.43,true,rank)
      jet(2,1,t-1.29,.39,false,rank)
      jet(0,-1,t-1.21,.43,true,rank)
    }
  }
  function burst(x,y,time,size,color){
    const u=clamp(time/.64)
    if(!u||u===1)return
    const fade=clamp((1-u)*2)
    dust.save()
    dust.lineCap='round'
    for(let i=0;i<19;i++){
      const a=i*TAU/19,len=size*(.65+.35*Math.sin(i*7)**2)
      const dx=len*Math.cos(a),dy=len*Math.sin(a)
      const r=1-(1-u)**2.5,t=clamp((u-.16)/.84)
      const from=1-(1-t)**2
      dust.globalAlpha=.8*fade
      dust.beginPath();dust.moveTo(x+from*dx,y+from*dy+55*t*t);dust.lineTo(x+r*dx,y+r*dy+55*u*u)
      dust.strokeStyle=i%2?color:'#fffdd1';dust.lineWidth=i%3?2.8:4.7;dust.stroke()
      if(i%3===0)star(x+r*dx,y+r*dy+55*u*u,7*fade,fade)
    }
    dust.restore()
  }
  if(!reduce.matches){goldBank(false);goldBank(true)}
  // Open the side arcs around the eyes of both joining performers.
  function avoidEyes(x,y,rank){
    if(rank!==3)return x
    const k=clamp(1-Math.abs(y-474)/140)
    const d=k*k*(3-2*k)
    return x+(x<375?-1:1)*d*125
  }
  function shower(age,rank){
    const intensity=job.strength
    const count=[12,26,37,52][rank]+Math.round(intensity*13)
    const top=rank?-73:560,span=rank?1513:498
    for(let k=0;k<count;k++){
      const p=(age+(k%8)*.118)*(.59+(k%5)*.051)*(rank?1:1.52)-(k%13)*.042
      if(p<0)continue
      const u=p%1,v=(k*.61803)%1
      const steer=44*Math.sin(k*1.71+u*3.1)
      const d=18+v*(rank?124:132)+steer
      const y=top+span*(.20*u+.80*u*u)
      const x=avoidEyes(k%2?d:750-d,y,rank)
      const r=(rank?1:.64)*(14+18*((k*.79)%1)+(k%9===0?17:0))
      if(y+r<0||y-r>1334)continue
      const turn=k+u*(7+k%5*2.4)
      goldCoin(dust,x,y,r,turn,Math.sin(k*3.5+u*4)*.91)
      const glint=Math.cos(turn*2)
      if(glint>.86){
        const power=(glint-.86)/.14
        fx.glow(x-r*.45,y-r*.46,r*1.62,3,power*.61)
        star(x-r*.45,y-r*.56,r*.55,power)
      }
    }
  }
  function volley(rank,seconds,last){
    if(seconds<0||seconds>1.55)return
    const strength=job.strength
    const n=[13,23,30,39][rank]+Math.round(strength*10)
    const centreY=rank===3?1012:rank?960:787,launch=rank?322:211
    const lift=[124,319,412,515][rank]*(last?.88:1)
    const pulse=clamp(seconds/.07)*clamp(1-seconds/.45)
    for(const s of [-1,1]){
      const x=375+s*launch
      fx.glow(x,centreY,rank?178:113,3,pulse*.89)
      star(x,centreY,32*pulse,pulse)
    }
    for(let k=0;k<n;k++){
      const t=seconds-(k%7)*.017
      if(t<0)continue
      const side=(k%2?1:-1)
      const depth=(k*.618033+rank*.271)%1
      const u=t/((rank?.65:.54)+.22*depth)
      const r=(12+depth*22+(k%8===3?11:0))*(rank?1:.68)
      const dx=launch-45+((k*113)%103-45)*u+Math.sin(k*7.42+u*1.7)*61
      const speed=lift*(.36+.64*((k*19)%31)/31)
      const y=centreY+14+4*speed*u*(u-1)
      const x=avoidEyes(375+side*dx,y,job.rank)
      if(y>1334+r||x< -r||x>750+r)continue
      const tilt=.57*Math.sin(k*2+u*4)+side*.42
      const turn=side*(k+u*(6+(k%4)*2))
      if(k%4===0)fx.glow(x,y,1.8*r,3,.35)
      goldCoin(dust,x,y,r*clamp(t/.06),turn,tilt)
      if(Math.cos(turn*2)>.89)star(x-r*.43,y-r*.47,r*.67,.92)
    }
  }
  function gold(age,rank,t){
    const stop=age-(job.impactAt??job.duration)
    shower(age,rank)
    // Each successive tier inherits the tail of the preceding launch.
    for(let r=rank?1:0;r<=rank;r++)volley(r,age-arrivals[r]-.10,false)
    if(rank===3)volley(rank,t-1.01,false)
    if(stop>=0 && t-stop>.25)volley(rank,stop,true)
    goldFloor(dust,fx,age,rank,stop,rank?1334:993)
  }
  function paint(age,t,rank){
    dust.clearRect(0,0,750,1334)
    dust.save()
    if(!rank){
      for(let i=0;i<3;i++){
        const p=clamp((t-stagger[0][i]-.18)/.57)
        const x=137+i*238,amp=Math.sin(p*Math.PI)
        fx.glow(x,462,117,3,amp*.46)
        for(let k=-2;k<=2;k++){
          const y=470-(114-23*Math.abs(k))*p
          star(x+k*(22+18*p),y,14*amp,amp)
        }
      }
      dust.beginPath();dust.rect(22,591,706,402);dust.clip()
    }else{
      fountain(rank,t)
      if(rank===3){
        burst(97,202,t-.24,146,'#ffbd44')
        burst(641,155,t-.45,149,'#44f8f2')
        burst(137,84,t-.77,91,'#ff9eee')
      }
    }
    gold(age,rank,t)
    const stop=age-(job.impactAt??job.duration)
    if(stop>=0 && stop<.43){
      const c=clamp(stop/.43)
      const radius=rank?307:194
      const y=rank===3?1012:rank?960:787
      for(const s of [-1,1]){
        fx.glow(375+s*radius,y,133,3,(1-c)*.83)
        star(375+s*(radius+23*c),y,25*(1-c),1-c)
      }
    }
    dust.restore()
  }
  function step(dt){
    if(!job)return
    job.age+=dt
    const {age,final,total,duration,onDone}=job
    if(reduce.matches&&job.stillAt===null)job.stillAt=age
    const still=job.stillAt!==null||job.skipAt!==null
    const amount=still?total:amountAt(job)
    tier(Math.max(tierOf(amount),Math.min(final,1)))
    const rank=job.rank,t=age-job.rankAt
    if(job.skipAt===null && !job.impact){
      if(amount===total){
        job.impact=true;job.impactAt=age
        sound?.('impact',rank)
      }else if(amount>job.lastAmount&&age-job.coinAt>=.14){
        job.coinAt=age
        sound?.('coin',amount/100)
      }
      job.lastAmount=amount
    }
    const intro=still?1:clamp(t/.31)
    const before=still||rank>=final?0:clamp(1-(arrivals[rank+1]-age)/.155)
    const settle=still?0:Math.sin(Math.PI*clamp((age-(job.impactAt??duration))/.25))
    const bankPulse=still?0:Math.max(settle,Math.sin(Math.PI*clamp(t/.37)))
    bank.style.setProperty('--bank-light',String(bankPulse))
    const release=job.skipAt!==null?job.skipAt+.21:job.stillAt!==null?Math.min(duration+.37,job.stillAt+.61):duration+.41
    const leaving=age>=release,exit=still?0:clamp((age-release)/.19)
    type(rank,t,still,before,settle,exit)
    for(const frond of fronds){
      const side=Number(frond.dataset.side)
      const fan=still?1:clamp((t-.08)/.27)
      const spread=motionAt('ribbon',fan)*(1-before*.31)*(1-.78*exit)
      const ripple=still?0:Math.sin(t*5+side*.74)
      const s=spread*(1+.034*ripple+.09*settle)
      frond.style.transform='translateY('+(4*ripple+24*(1-spread))+'%) scale('+(-side*s)+','+s+') rotate('+(-8*(1-spread)+3*ripple)+'deg)'
    }
    value.textContent=display.format(amount/100)
    const rise=still?0:(1-clamp(age/.37))**2*23
    const deep=rank===3&&!still?(1-intro)**2*32:0
    bank.style.transform='translateY('+(rise-deep+36*exit**2)+'%) scale('+((1+.055*settle-.075*before)*(1-.21*exit**2))+')'
    value.style.setProperty('--shine',(still?-24:-30+165*clamp((t-.18)/.63))+'%')
    plate.style.opacity=still?'1':String(clamp(Math.min(age/.13,1-(age-release)/.19)))
    cast.style.transform='scale('+(still?1:1+.105*(1-intro)**2-.075*before-.11*exit**2)+')'
    rays.style.transform='rotate('+(still?0:age*16+rank*8)+'deg)'
    rays.style.opacity=still?'.54':String(.49+.31*(1-intro)+.20*before+.14*settle)
    tide.paint(rank,still?1:t/.51)
    performers(rank,t,still)
    if(still)dust.clearRect(0,0,750,1334)
    else paint(age,t,rank)
    if(leaving&&(still||age-release>=.19)){
      hide()
      onDone()
    }
  }
  return {play,step,hide,get visible(){return !!job},get target(){return cast.childElementCount?cast:null}}
}
