// The engine has resolved the entire feature before this presenter opens.
function createBonus(host, api) {
  const one = selector => host.querySelector(selector)
  const all = selector => [...host.querySelectorAll(selector)]
  const seq = (n, f) => Array.from({ length:n }, (_,i) => f(i))
  const clamp = n => Math.max(0, Math.min(1, n))
  const credits = new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}).format
  const compact = new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format
  const cents = value => Math.round(value * 100)
  const subtotal = values => values.reduce((sum,value)=>sum+cents(value),0)/100
  const tween = (start,end,t) => (cents(start)+Math.round((cents(end)-cents(start))*t))/100
  const tiers = ['MINI', 'MINOR', 'MAJOR', 'GRAND']
  const names = ['Pick Bonus', 'Free Games', 'Hold & Spin']
  function token(value) {
    const label = compact(value)
    return `<span class="sb-token${label.length>=4?' sb-wide':''}">${label}</span>`
  }
  const cta = (name, label) => `<button type="button" class="sb-button" data-sb="${name}">${label}</button>`
  let active = false, plan, prizes, job, handle, particles, ctx, tick, lastFocus
  const noop = () => {}
  function cue(seconds, draw, then) {
    job = { length:seconds, elapsed:0, draw, then }
    draw(0)
  }
  const after = (seconds, then) => cue(seconds, noop, then)
  // All effects use the host clock, in fixed 750 × 1334 stage coordinates.
  // Decorative motion consumes no game randomness.
  const brushes = new Map()
  // Portrait, ripples and meter accents run on the same clock as the reveal.
  // Every pulse originates at a visible contact, never a future outcome.
  const pulses = new Map()
  let water, halo, impulseAt = -5, impulsePower = 0
  function react(name,index) {
    if (api.reduced) return
    api.react?.(name,index)
    if(index!==undefined)return
    impulseAt = tick
    impulsePower = {Ready:.22,Catch:.45,Cheer:.66,Celebrate:.85,Triumph:1,
      Invite:.36,Draw:.42,Cast:.72,Boost:.78,Refill:.73,Jackpot:1}[name]??0
  }
  function pulse(node,amount=.075,duration=.28) {
    if (!api.reduced && node) pulses.set(node,{start:tick,amount,duration})
  }
  function updatePulses(finish=false) {
    for (const [node,p] of pulses) {
      const t=finish ? 1 : clamp((tick-p.start)/p.duration)
      if(t===1) {
        node.style.scale=''
        node.style.filter=''
        pulses.delete(node)
        continue
      }
      const wave = Math.sin(Math.PI*t)**.7
      node.style.scale=1+p.amount*motionAt('lock',t)
      node.style.filter='brightness('+(1+.33*wave)+') drop-shadow(0 0 '+(1.35*wave)+'cqw #fff8af)'
    }
  }
  function animateWater() {
    const u=clamp((tick-impulseAt)/.84)
    const power=impulsePower*Math.sin(u*Math.PI)**2
    const height=1+.019*Math.sin(tick*3.15)+impulsePower*.109*motionAt('lock',u)
    water.style.transform='scaleY('+height+')'
    halo.style.opacity=String(power)
    if(power>.001)halo.style.transform='scale(' + (.58+u*.84) + ')'
  }
  let rays, marquee, stream, luster
  // An enamel scroll for persistent counters, with raised tips and corners
  // kept outside of the number columns. Both sides share the same carving.
  function scroll(){
    return `<svg class="sb-scroll" viewBox="0 0 690 130" preserveAspectRatio="none" aria-hidden="true">
      <path d="M2 7Q48 19 94 9Q218-9 345 18Q472-9 596 9Q642 19 688 7L664 65 688 123Q637 110 596 120Q504 134 345 112Q186 134 94 120Q53 110 2 123L26 65Z" fill="url(#sb-scroll-ink)" stroke="#451325" stroke-width="9" stroke-linejoin="round"/>
      <path d="M2 7Q48 19 94 9Q218-9 345 18Q472-9 596 9Q642 19 688 7L664 65 688 123Q637 110 596 120Q504 134 345 112Q186 134 94 120Q53 110 2 123L26 65Z" fill="none" stroke="url(#sb-metal)" stroke-width="7" stroke-linejoin="round"/>
      ${[0,1].map(k=>`<g transform="${k?'translate(690 0) scale(-1 1)':''}">
        <path d="M13 16 Q74 43 41 80Q18 94 21 60Q30 46 38 57Q26 49 35 74Q57 60 13 16M7 116Q22 86 56 89Q39 92 28 111Z" fill="url(#sb-metal)" stroke="#974000" stroke-width="2"/>
        <path d="M67 19Q165-3 312 19 M94 113Q145 121 202 116" fill="none" stroke="#fff7cb" stroke-width="3" stroke-linecap="round"/>
      </g>`).join('')}
      <path d="M345 11Q338 43 326 65Q338 87 345 119Q352 87 364 65Q352 43 345 11Z" fill="url(#sb-metal)" stroke="#702208" stroke-width="2.5"/>
      <path d="M345 43L356 65 345 87 334 65Z" fill="url(#sb-sea)" stroke="#fff6a1" stroke-width="3"/>
    </svg>`
  }
  // The number is never boxed in. A pair of luminous wave tips traces an
  // open arc below it and frames a smaller enamel sash for the credit label.
  function garland(){
    return `<svg aria-hidden="true" class="sb-garland" viewBox="0 0 690 139" preserveAspectRatio="none">
      ${[0,1].map(k=>`<g class="sb-fin" transform="${k?'translate(690 0) scale(-1 1)':''}">
        <path d="M315 115C133 101 51 119 3 5Q51 62 88 53Q56 50 48 6Q94 74 174 59Q125 82 106 69Q145 107 315 103Z" fill="url(#sb-metal)" stroke="#8e3a0a" stroke-width="3"/>
        <path d="M24 40Q55 77 94 72Q79 87 133 99Q70 94 24 40" fill="url(#sb-sea)" stroke="#fff6ac" stroke-width="2.8"/>
        <path d="M191 85Q150 100 99 97L137 77 100 53Q156 64 215 45L211 101Z" fill="url(#sb-ruby)" stroke="url(#sb-metal)" stroke-width="6"/>
        <path d="M168 79L216 97 185 106Z" fill="#671444" stroke="#df8911" stroke-width="2.5"/>
      </g>`).join('')}
      <path d="M161 36 Q345 65 529 36L506 101Q345 136 184 101Z" fill="url(#sb-ruby)" stroke="#68200b" stroke-width="12" stroke-linejoin="round"/>
      <path d="M161 36 Q345 65 529 36L506 101Q345 136 184 101Z" fill="none" stroke="url(#sb-metal)" stroke-width="8" stroke-linejoin="round"/>
      <path d="M170 41Q345 68 520 41" stroke="#fff7da" fill="none" stroke-width="3"/>
    </svg>`
  }
  function awaken(plate,crest) {
    if(api.reduced)return
    const start=tick, flowers=crest?[...crest.querySelectorAll('.sb-bloom')]:[]
    luster=()=>{
      const age=tick-start,phase=age*3.7
      plate.style.setProperty('--sb-breath',Math.sin(phase))
      plate.style.setProperty('--sb-left',Math.max(0,Math.cos(phase))**6)
      plate.style.setProperty('--sb-right',Math.max(0,-Math.cos(phase))**6)
      flowers.forEach((flower,k)=>{
        const sign=k?-1:1
        const ease=(1-clamp(age/.5))**3
        flower.style.translate=sign*58*ease+'% '+(3*Math.sin(phase+sign)+27*ease)+'%'
        flower.style.rotate=sign*(5*Math.sin(phase*.66)+63*ease)+'deg'
      })
    }
    luster()
  }
  let rain
  function rainGold(container,rank){
    if(api.reduced)return
    const canvas=document.createElement('canvas')
    canvas.className='sb-rain'
    canvas.width=750;canvas.height=1334
    canvas.setAttribute('aria-hidden','true')
    container.prepend(canvas)
    const g=canvas.getContext('2d')
    const fx=festivalLight(g,noop),began=tick
    rain=()=>{
      const time=tick-began
      g.clearRect(0,0,750,1334)
      if(api.reduced)return
      const impact=rain.hit===undefined?-1:tick-rain.hit
      const star=(x,y,r,color,p=1)=>goldGlint(g,x,y,r,p)
      const volume=rank*9+11
      for(let i=0;i<volume;i++){
        const t=(time*(.48+.047*(i%5))+i*.382)%1
        const edge=18+(i*57)%114
        const x=(i%2?edge:750-edge)+17*Math.sin(t*7+i)
        goldCoin(g,x,-42+1390*t**1.5,13+i%5*5,time*6+i,.6*Math.cos(t*8+i))
      }
      // Two bursts, on reveal and on the exact landing of the total.
      if(time<.92)goldFountain(g,fx,star,time/.92,rank,375,822)
      if(impact>=0&&impact<.94)goldFountain(g,fx,star,impact/.94,rank,375,930)
      goldFloor(g,fx,time,rank,impact)
    }
  }
  function pearl(tint) {
    if (brushes.has(tint)) return brushes.get(tint)
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = 96
    const pen = sprite.getContext('2d')
    const aura = pen.createRadialGradient(48,48,1,48,48,48)
    aura.addColorStop(0, '#fff')
    aura.addColorStop(.3,tint+'cc')
    aura.addColorStop(1,tint+'00')
    pen.fillStyle = aura
    pen.fillRect(0,0,96,96)
    const glass = pen.createRadialGradient(42,39,2,48,48,22)
    ;['#fff',tint,'#1b60cb',tint,'#fff'].forEach((c,i) => glass.addColorStop([0,.35,.68,.92,1][i],c))
    pen.fillStyle = glass
    pen.beginPath()
    pen.arc(48,48,22,0,Math.PI*2)
    pen.fill()
    pen.fillStyle = '#fff'
    pen.beginPath()
    pen.ellipse(40,37,7.5,4,-.65,0,Math.PI*2)
    pen.fill()
    pen.beginPath()
    pen.arc(57,58,2,0,Math.PI*2)
    pen.fill()
    brushes.set(tint,sprite)
    return sprite
  }
  function locate(node, frame, anchor = .5) {
    const b = node.getBoundingClientRect()
    return {
      x:(b.left+b.width/2-frame.left) * 750/frame.width,
      y:(b.top+b.height*anchor-frame.top) * 1334/frame.height
    }
  }
  function spray(x,y,tint,size) {
    const sprite = pearl(tint)
    for (let i=0; i<size && particles.length<100; ++i) {
      const angle = i*2.4+tick, speed = 86+45*(i%6)
      particles.push({ x, y, u:Math.cos(angle)*speed, v:Math.sin(angle)*speed-125,
        age:0, life:.42+(i%6)*.052, hue:[tint,'#fffde1','#ffcf40','#fff'][i%4],
        r:4+i%6, sprite:i%3===0?sprite:null })
    }
  }
  function burst(node, color = '#64efff', size = 18, anchor = .5) {
    if (api.reduced || !ctx) return
    const frame = host.getBoundingClientRect()
    if (!frame.width || !frame.height) return
    const {x,y} = locate(node,frame,anchor)
    spray(x,y,color,size)
  }
  function confetti(tint) {
    if (api.reduced) return
    const colors = [tint,'#ffcb3a','#ff4c87','#fff79a','#2ff6ea','#bc89ff']
    for (let i=0;i<44 && particles.length<115;i++) {
      const side = i%2 ? -1 : 1
      particles.push({ ribbon:true, x:375-374*side, y:665+(i*59%221), u:side*(48+(i*67%139)),
        v:-590-(i*83%418), age:-(i%7)*.05, life:2.4, hue:colors[i%6], r:6+i%6 })
    }
  }
  function paintParticles(dt) {
    let keep = 0
    for (const p of particles) {
      const a = p.age += dt
      if (a>=p.life) continue
      particles[keep++] = p
      if (a<0) continue
      const r = p.r, fall = p.ribbon
      const x = p.x + (fall ? p.u*(1-Math.exp(-a*1.3)) + Math.sin(7*a+r)*22 : p.u*a)
      const y = p.y + p.v*a + (fall?395:440)*a*a
      if (y>1350 || y<0) continue
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(a*6+r)
      ctx.globalAlpha = clamp((p.life-a)*3.2)
      ctx.fillStyle = p.hue
      if (fall) {
        ctx.scale(.18+.82*Math.abs(Math.sin(a*9+r)),1)
        ctx.fillRect(-r*.53,-r,1.06*r,r*2)
        ctx.fillStyle='#ffffffa0'
        ctx.fillRect(-r*.53,-r,1.06*r,r*.35)
      } else if (p.sprite) {
        ctx.drawImage(p.sprite,-r*2,-r*2,4*r,4*r)
      } else {
        ctx.beginPath()
        for (let i=0; i<8; i++) {
          const edge = i%2 ? r*.33 : r*1.52
          ctx.lineTo(Math.cos(i*Math.PI/4)*edge,Math.sin(i*Math.PI/4)*edge)
        }
        ctx.closePath()
        ctx.fill()
      }
      ctx.restore()
    }
    particles.length = keep
  }

  // Shoot a light pearl from each valid cell to the nearest edge of its meter.
  // The overlay clips out the original values so trails never obscure credits.
  function route(nodes, meter, tint, duration, sequential = false) {
    if (!nodes.length || api.reduced || !ctx) return null
    const frame = host.getBoundingClientRect()
    if (!frame.width || !frame.height) return null
    const goal = locate(meter,frame,1)
    const beads = nodes.map((node,i) => {
      const pos = locate(node,frame,.14)
      const delay = i/Math.max(nodes.length-1,1)*(sequential ? .58 : .28)
      return {...pos, delay, flight:sequential && nodes.length>1 ? .42 : 1-delay,
        bend:(pos.x<goal.x?-1:1)*(28+11*(i%4)), lift:Math.min(98,Math.abs(pos.y-goal.y)*.22)}
    })
    const mask = new Path2D()
    mask.rect(0,0,750,1334)
    for (const item of all('.sb-token,.sb-medal')) {
      const b = item.getBoundingClientRect()
      const center = locate(item,frame)
      mask.rect(center.x-307*b.width/frame.width,center.y-409*b.height/frame.height,
        614*b.width/frame.width,818*b.height/frame.height)
    }
    return {beads,mask,goal,tint,brush:pearl(tint),age:0,duration}
  }
  function collect(nodes, meter, tint, wait, credit, done) {
    const hit = Math.min(.42,wait*.7)
    stream = route(nodes, meter, tint, hit)
    if (!stream) {
      credit()
      after(wait,done)
      return
    }
    const {goal} = stream
    let landed = false
    cue(wait,t => {
      if (landed || (!api.reduced && t*wait<hit)) return
      landed = true
      credit()
      pulse(meter)
      if (!api.reduced) {
        meter.classList.add('sb-powered')
        spray(goal.x,goal.y,tint,14)
      }
    }, () => {
      meter.classList.remove('sb-powered')
      done()
    })
  }
  function paintStream(dt) {
    const f = stream
    if (!f) return
    const t = clamp((f.age+=dt)/f.duration)
    ctx.save()
    ctx.clip(f.mask,'evenodd')
    ctx.lineCap = ctx.lineJoin = 'round'
    const width = f.beads.length>9 ? .64 : 1
    for (const p of f.beads) {
      const progress = (t-p.delay)/p.flight
      if (progress<=0 || progress>1) continue
      let x,y
      ctx.beginPath()
      for (let n=0;n<=6;n++) {
        const u = clamp(progress-(6-n)*.053)
        const curve = 4*u*(1-u)
        x = p.x+(f.goal.x-p.x)*u+p.bend*curve
        y = p.y+(f.goal.y-p.y)*u-p.lift*curve
        ctx.lineTo(x,y)
      }
      ctx.globalAlpha = .19
      ctx.strokeStyle = f.tint
      ctx.lineWidth = 17*width
      ctx.stroke()
      ctx.globalAlpha = .66
      ctx.lineWidth = 7*width
      ctx.stroke()
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 2.5*width
      ctx.stroke()
      ctx.globalAlpha = 1
      const r = 28*width
      ctx.drawImage(f.brush,x-r,y-r,r*2,r*2)
    }
    ctx.restore()
    if (t>=1) stream = null
  }
  function resetEffects() {
    updatePulses(true)
    impulseAt=-5
    if(halo)halo.style.opacity='0'
    if(water)water.style.transform=''
    particles = []
    rain = null
    stream = marquee = luster = null
    ctx?.clearRect(0,0,750,1334)
  }
  api.onTick(dt => {
    if (!active) return
    tick += dt
    if (!api.reduced) {
      updatePulses()
      animateWater()
      rays.style.transform = 'rotate('+(tick*4%360)+'deg)'
      marquee?.()
      luster?.()
      rain?.()
      if (ctx && (particles.length || stream)) {
        ctx.clearRect(0,0,750,1334)
        paintStream(dt)
        paintParticles(dt)
      }
    } else if (particles.length || stream || pulses.size || water.style.transform) resetEffects()
    const current = job
    if (!current) return
    current.elapsed += dt
    const t = clamp(current.elapsed / current.length)
    current.draw(t)
    if (t === 1 && job === current) {
      job = null
      current.then()
    }
  })
  function leave() {
    if (!active) return
    active = false
    const result = plan
    plan = null
    resetEffects()
    job = ctx = rays = null
    handle = noop
    host.hidden = true
    delete host.dataset.award
    delete host.dataset.fanfare
    delete host.dataset.banking
    host.innerHTML = ''
    lastFocus?.focus({preventScroll:true})
    // A quick exit, Escape and the end of the Collect animation all settle
    // exactly the same award and transaction detail, even for a zero return.
    api.done(result.total,result.detail)
  }
  function claim(reprise) {
    handle = noop
    host.focus({preventScroll:true})
    one('.sb-take').innerHTML = ''
    const exit = one('.sb-exit')
    exit.setAttribute('aria-label','Return to game')
    exit.lastElementChild.textContent = 'Return'
    const end = () => {
      if (!reprise) { leave(); return }
      resetEffects()
      delete host.dataset.award
      one('.sb-panel').innerHTML = reprise
      all('.sb-match').forEach(node=>burst(node,'#fff891',9,.12))
      after(.62,leave)
    }
    if (api.reduced) { end(); return }
    const beams = one('.sb-beams')
    beams.hidden = false
    cue(.56,t => {
      beams.style.opacity = api.reduced ? 0 : Math.sin(t*Math.PI)**.55
      if (!api.reduced) beams.style.transform = 'translateY('+((1-t)**2*43)+'cqw) scale(' +(.75+.55*t)+')'
    },end)
  }

  // Authored thresholds for presentation, independent of the credit award.
  const milestones = [90,180,360]
  const badges = ['Nice Win','Big Win','Mega Win','Super Mega Win']
  const colors = [1,0,2,3]
  const accent = ['#74ffd1','#77f4ff','#ff98ff','#ffd660']
  const rankOf = score => milestones.filter(n=>score>=n).length
  function milestoneCount(score,rank,t) {
    const p = t * Math.max(1,rank)
    const step = Math.min(Math.floor(p), Math.max(0,rank-1))
    const u = p-step
    const start = step ? milestones[step] : 0
    const end = step+1<rank ? milestones[step+1] : score
    return {level:rank ? step+1 : 0, u, amount:tween(start,end,1-(1-u)**1.3)}
  }
  function summary({ pickTier = -1, fast = false, grand = false } = {}) {
    const score = plan.total
    api.sound?.('total',score)
    resetEffects()
    delete host.dataset.banking
    if (score>0) react(grand||score>=360?'Jackpot':score>=90?'Triumph':score>=9?'Cheer':'Catch')
    const panel = one('.sb-panel')
    const reprise = pickTier<0 ? '' : panel.innerHTML
    const rank = pickTier<0 ? rankOf(score) : 0
    const title = pickTier < 0 ? 'Total Win' : tiers[pickTier]+' Win'
    const index = Number(host.dataset.feature)
    if (index===2) one('.sb-actor').style.cssText = ''
    const flower = `<span class="sb-bloom">${api.icon('flower')}</span>`
    panel.innerHTML = `<div class="sb-result" data-sb="reveal">
      <div class="sb-beams" hidden aria-hidden="true"></div>
      <div class="sb-cast" aria-hidden="true"></div>
      <div class="sb-crest" aria-hidden="true">${flower}
        <svg viewBox="0 0 160 86">
          <path d="M26 77 7 15 51 41 80 4 109 41 153 15 134 77Z" fill="url(#sb-metal)" stroke="#9c4211" stroke-width="4"/>
          <path d="M30 60 19 30 50 49 65 57 80 23 96 57 111 49 141 30 130 60Z" fill="var(--gemlo)"/>
          <path d="M80 21 103 47 80 69 57 47Z" fill="var(--gemmid)" stroke="#fff280" stroke-width="4"/>
          <path d="M64 46 80 27 81 45 96 47 79 62 75 47Z" fill="var(--gemhi)"/>
          <path d="M23 73H137" stroke="#913718" stroke-linecap="round" stroke-width="20"/>
          <path d="M23 73H137" stroke="#ffdf48" stroke-linecap="round" stroke-width="14"/>
          <path d="M23 70H137" stroke="#fff8bb" stroke-linecap="round" stroke-width="5"/>
        </svg>${flower}
      </div>
      <div class="sb-result-title">${title}</div>
      <div class="sb-award">${garland()}<div class="sb-value" aria-hidden="true">0.00</div><div class="sb-caption">Credits</div></div>
      <div class="sb-take"><button type="button" data-sb="skip">Tap to skip</button></div>
    </div>`
    const label = one('.sb-result-title'), value = one('.sb-value'), actions = one('.sb-take')
    const tide = titleTide(label)
    const crest = one('.sb-crest')
    const plate = one('.sb-award')
    awaken(plate,crest)
    const shine=p=>value.style.setProperty('--sb-reflection',(-34+170*p)+'%')
    const cast = one('.sb-cast')
    let guests = []
    function joinCast(still=false) {
      if (guests.length || !(rank===3 || pickTier>=2)) return
      const partners=[0,1,2].filter(i=>i!==index)
      cast.innerHTML=partners.map(i=>`<span class="sb-guest">${api.hero(i)}</span>`).join('')
      guests=all('.sb-guest')
      if(still||api.reduced)return
      const start=tick
      marquee=()=>{
        guests.forEach((node,k)=>{
          const u=clamp((tick-start-.085*k)/.38)
          if(u>0 && !node.dataset.joined){
            node.dataset.joined='1'
            react(k?'Celebrate':'Cheer',partners[k])
          }
          node.style.opacity=String(clamp(u*3))
          node.style.translate=(k?1:-1)*26*(1-u)**3+'% '+(-8*Math.sin(u*Math.PI))+'%'
        })
        if(tick-start>.47)marquee=null
      }
      marquee()
    }
    value.style.fontSize = Math.min(20,125/credits(score).length)+'cqw'
    if(score>0)rainGold(one('.sb-result'),Math.min(3,Math.max(1,rank,pickTier+1)))
    const glow = () => all('.sb-bloom').forEach(b => burst(b,accent[host.dataset.award],17))
    const award = pickTier >= 0 ? pickTier : colors[rank]
    const finish = () => {
      job = null
      tide.stop()
      if(rain&&rain.hit===undefined){
        rain.hit=tick
        if(!fast)api.sound?.('payout',score)
      }
      joinCast(true)
      if (api.reduced) guests.forEach(node=>{node.style.opacity='';node.style.translate=''})
      delete host.dataset.fanfare
      host.dataset.award = award
      crest.style.transform = label.style.transform = plate.style.transform = ''
      shine(1)
      label.textContent = title
      value.textContent = credits(score)
      handle = action => { if (action === 'claim') claim(reprise) }
      actions.innerHTML = cta('claim',api.practice?'End practice':'Collect')
      const button = one('[data-sb="claim"]')
      button.setAttribute('aria-label',api.practice?'End practice':'Collect '+credits(score)+' credits')
      button.focus({preventScroll:true})
      if (score>0) {
        if (score>=45) confetti(accent[award])
        pulse(plate,.032,.4)
        glow()
      }
    }
    if (grand) {
      one('.sb-caption').textContent = 'Grand included'
      one('.sb-caption').classList.add('sb-with-grand')
    }
    host.dataset.award = award
    if (fast || api.reduced) { finish(); return }
    handle = action => { if (action === 'skip' || action === 'reveal') finish() }
    one('[data-sb="skip"]').focus({preventScroll:true})
    const rollover = rank ? Math.max(milestones[rank-1],tween(0,score,.92)) : 0
    // The final plaque starts at the last fanfare's exact height. Its centre
    // rises from 79% to 68% on Super Mega, without a one-frame jump.
    const lower = 19.56, upper = lower-14
    const settle = () => {
      tide.stop()
      delete host.dataset.fanfare
      host.dataset.award = award
      label.textContent = title
      cue(rank ? .56 : .77,t=>{
        if (api.reduced) {finish(); return}
        const rise = (1-t)**3
        crest.style.transform = 'translateY('+(-4*rise)+'cqw)'
        label.style.transform = 'scale('+(1+rise*.18)+')'
        plate.style.transform = 'translateY('+(rise*(rank===1||rank===2 ? upper : lower))+'cqw)'
        value.textContent = credits(tween(rollover,score,1-(1-t)**1.65))
        shine(t)
      },finish)
    }
    if (!rank) {joinCast();settle();return}
    let stage = 0
    cue([0,.58,.91,1.29][rank],t=>{
      if (api.reduced) { finish(); return }
      const {level,u,amount} = milestoneCount(rollover,rank,t)
      if (stage!==level) {
        stage = level
        api.sound?.('tier',level)
        host.dataset.award = colors[level]
        host.dataset.fanfare = level
        label.textContent = badges[level]
        // Only create targets when the two guest armatures actually enter.
        if (level===3) joinCast()
        pulse(crest,.06+.025*level,.31)
        glow()
      }
      value.textContent = credits(amount)
      tide.paint(level,u)
      const lift = Math.exp(-7*u)*Math.cos(8*u)
      crest.style.transform = 'translateY('+(5.3*lift)+'cqw)'
      label.style.transform = 'translateY('+(2.1*lift)+'cqw)'
      // Pull the red plaque below the purple one on the last beat.
      plate.style.transform = 'translateY('+(upper + (stage===3 ? 14*(1-(1-u)**3) : 0))+'cqw)'
      shine(u)
    },settle)
  }
  function pick() {
    // Each selected position receives the next reveal in the committed order.
    const deck = [], seen = [0,0,0,0], chosen = new Set()
    let cursor = 0
    one('.sb-panel').innerHTML = `
      <div class="sb-prizes">${tiers.map((t,i) => `<div class="sb-type-${i}">${t}<strong>${compact(prizes[i])}</strong><span class="sb-track" aria-hidden="true"><i></i><i></i><i></i></span></div>`).join('')}</div>
      <div class="sb-hint" aria-live="polite">Match 3 to win</div>
      <div class="sb-pick-grid">${seq(12,i => `<button type="button" aria-label="Pick bowl ${i+1}" data-sb="${i}"><svg viewBox="0 0 120 116" aria-hidden="true"><use href="#sb-bowl"/></svg></button>`).join('')}</div>
      <div class="sb-foot">Pick a water bowl</div>`
    const bowls = all('.sb-pick-grid button')
    const tracks = all('.sb-track')
    const prizeTiles = all('.sb-prizes>div')
    // Only water in the unopened bowls moves. The currently selected cell
    // becomes still and the earned pip is lit on contact with its pearl.
    const tops = bowls.map(b=>b.firstElementChild)
    marquee = () => {
      tops.forEach((node,i)=>{
        if(chosen.has(i))return
        const t=tick*3.2-.47*i
        node.style.translate='0 '+(.96*Math.sin(t))+'%'
        node.style.rotate=(1.55*Math.cos(t))+'deg'
      })
    }
    const flip = t => api.reduced ? '' : 'perspective(55cqw) rotateY('+180*(t<.5?t:t-1)+'deg)'
    function reveal(i) {
      const p = deck[i], bowl = bowls[i]
      if(document.activeElement===bowl){
        const next=bowls.find((b,k)=>k>i&&!b.disabled) || bowls.find((b,k)=>k!==i&&!b.disabled)
        ;(next||host).focus({preventScroll:true})
      }
      bowl.disabled = true
      bowl.setAttribute('aria-label', tiers[p]+' '+credits(prizes[p])+' credits')
      bowl.innerHTML = `<span class="sb-medal sb-type-${p}">${tiers[p]}<strong>${compact(prizes[p])}</strong></span>`
    }
    handle = key => {
      const i = Number(key)
      if (job || !bowls[i] || chosen.has(i)) return
      deck[i] = plan.reveals[cursor++]
      const p = deck[i], bowl = bowls[i]
      const target = prizeTiles[p], pip=tracks[p].children[seen[p]]
      const tint = ['#56ffbc','#58edff','#ff8cfa','#ffd644'][p]
      tops[i].style.translate=tops[i].style.rotate=''
      chosen.add(i)
      ++seen[p]
      let flipped = false, launched=false
      cue(api.reduced ? .08 : .46, t => {
        const rotation=clamp(t*.46/.31)
        bowl.style.transform = rotation===1?'':flip(rotation)
        if (rotation>=.5 && !flipped) {
          flipped = true
          reveal(i)
          api.sound?.('pick',seen[p])
          react(seen[p]===3?'Boost':seen[p]===2?'Draw':'Catch')
        }
        if(rotation>=.65 && !launched && !api.reduced && t<1){
          launched=true
          stream=route([bowl],pip,tint,.46*(1-t))
          burst(bowl,tint,9,.16)
        }
      }, () => {
        bowl.style.transform = ''
        pip.classList.add('sb-lit')
        if(seen[p]===2)api.sound?.('pair',p)
        if(seen[p]===3)api.sound?.('match',prizes[p])
        pulse(pip,.85,.32)
        pulse(target,seen[p]===3?.08:.046)
        burst(pip,tint,4+seen[p]*3)
        target.classList.toggle('sb-pair',seen[p]===2)
        if (seen[plan.tier] < 3) {
          one('.sb-foot').textContent = Math.max(...seen) === 2 ? 'Find the third match' : 'Pick another bowl'
          return
        }
        handle = noop
        marquee = null
        prizeTiles.forEach(item=>item.classList.remove('sb-pair'))
        target.classList.add('sb-earned')
        one('.sb-foot').textContent = tiers[p] + ' match!'
        one('.sb-hint').textContent = 'You matched 3!'
        const chosenPrizes = [...chosen].filter(i=>deck[i]===plan.tier).map(i=>bowls[i])
        // Only the three confirmed matches light up. The final turn of all
        // remaining bowls is one simultaneous reveal, not more player picks.
        const rest = bowls.flatMap((b,j)=>chosen.has(j)?[]:[j])
        const dim = bowls.filter(b=>!chosenPrizes.includes(b))
        chosenPrizes.forEach(b=>b.classList.add('sb-match'))
        let shown = false
        cue(api.reduced?.04:.53,t=>{
          const u = api.reduced ? 1 : t
          if (!shown && u>=.5) {
            shown = true
            for (const j of rest) { deck[j] = plan.reveals[cursor++]; reveal(j) }
            dim.forEach(b=>b.classList.add('sb-muted'))
          }
          rest.forEach(j=>bowls[j].style.transform = u===1?'':flip(u))
          chosenPrizes.forEach((b,j)=>{
            const beat=Math.sin(Math.PI*clamp((u-.19*j)/.61))
            b.style.transform = u===1?'':'translateY('+(-4*beat)+'%) scale('+(1+.13*beat)+')'
          })
        },()=>collect(chosenPrizes,target,tint,api.reduced ? .45 : .85,
          () => burst(target,tint,16,1), () => summary({pickTier:plan.tier})))
      })
    }
  }

  function wheel() {
    const faces = [8,5,15,7,20,10,5,10,8,20,7,15]
    const angle = 360 / faces.length
    const disc = faces.map((n,i) => `<span style="transform:rotate(${i*angle}deg)">${n}</span>`).join('')
    const bulbs = seq(24,i => `<i style="transform:rotate(${i*15}deg)"></i>`).join('')
    one('.sb-panel').innerHTML = `<div class="sb-hint" aria-live="polite">Spin for free games</div>
      <button type="button" class="sb-wheel" data-sb="wheel" aria-label="Spin the free games wheel">
        <span class="sb-orbit"><span class="sb-disc">${disc}</span>${bulbs}</span>
        <span class="sb-pointer"></span><span class="sb-flare"></span><span class="sb-hub">SPIN</span>
      </button>`
    const lamps = all('.sb-wheel i'), needle = one('.sb-pointer')
    const orbit = one('.sb-orbit'), hub = one('.sb-hub'), flare = one('.sb-flare')
    const rotor = one('.sb-disc')
    function assemble(t) {
      // Hub first, rim next, then the twelve numbers and the ruby needle.
      const hubIn = clamp(t*2.7), rimIn = clamp((t-.18)*1.72)
      const lock = clamp((t-.63)*2.72)
      hub.style.transform = 'scale('+(1-(1-hubIn)**3+.075*Math.sin(hubIn*Math.PI))+')'
      orbit.style.transform = 'scale('+(1-(1-rimIn)**3+.038*Math.sin(rimIn*Math.PI))+')'
      orbit.style.setProperty('--sb-face',lock)
      needle.style.opacity = lock
      needle.style.transform = 'translateY('+(-8*(1-lock)**2)+'cqw)'
    }
    if (!api.reduced) cue(.63,t=>assemble(api.reduced?1:t),noop)
    let cursor = -1, running = false, lastTick = 0
    // Chase lights around the stationary rim. Update only when the head moves.
    marquee = () => {
      const head = Math.floor(tick*(running ? 20 : 8))%12
      if (cursor===head) return
      cursor = head
      lamps.forEach((lamp,i) => {
        const index = (i+12-head)%12
        const light = index===0 ? 'hot' : index===11 ? 'warm' : ''
        if (lamp.dataset.light!==light) lamp.dataset.light=light
      })
    }
    handle = action => {
      if (action !== 'wheel') return
      if (job) assemble(1)
      handle = noop
      running = true
      api.sound?.('wheel')
      const {sector} = plan, count = faces[sector]
      host.focus({preventScroll:true})
      one('.sb-wheel').disabled = true
      const target = 1440-sector*angle
      const duration = api.reduced ? .1 : 2.84
      let prepared=false
      cue(duration, t => {
        if (api.reduced) {
          rotor.style.transform = 'rotate('+target+'deg)'
          needle.style.transform = ''
          return
        }
        const rotation = target*(1-(1-t)**3)
        if(!prepared && t>.78){prepared=true;react('Draw')}
        rotor.style.transform = 'rotate('+rotation+'deg)'
        // Invert the easing at the last boundary to get the exact contact time.
        // A dropped frame skips old pin strikes rather than replaying them.
        const passed = Math.floor((rotation+angle/2)/angle)
        if (!passed) return
        const contact = 1-Math.cbrt(1-(passed-.5)*angle/target)
        const age = (t-contact)*duration
        needle.style.transform = 'rotate('+(-21*Math.exp(-16*age)*Math.sin(36*age))+'deg)'
        if (passed!==lastTick && contact>.65) {
          burst(needle,'#fff99d',4,.85)
          api.sound?.('pin',passed)
        }
        lastTick = passed
      }, () => {
        marquee = null
        needle.style.transform = ''
        lamps.forEach((lamp,i)=>lamp.dataset.light = !api.reduced && (i<3||i>21)?'hot':'')
        rotor.style.transform = 'rotate('+target+'deg)'
        rotor.children[sector].classList.add('sb-chosen')
        one('.sb-hint').textContent = count+' free games!'
        hub.textContent = count
        api.sound?.('land',count)
        pulse(hub,.16,.44)
        burst(hub, '#41faff', 25,.08)
        react(count>=15?'Triumph':count>=8?'Boost':'Catch')
        cue(.96,t=>{
          const u = api.reduced ? 0 : clamp((t-.55)/.45)
          flare.style.opacity = Math.sin(u*Math.PI)
          flare.style.transform = 'scale('+(.17+u*1.4)+') rotate('+(u*27)+'deg)'
        }, () => { resetEffects(); free() })
      })
    }
  }

  function free() {
    const {turns} = plan, count = turns.length
    const symbols = ['duck','flower','ball','glasses','A','J','K','Q']
    // The first reel always has three cells. Water lifts the other four
    // together, using one fixed baseline and a shorter cell for the high tide.
    const layout = {
      3: { height:39.72, width:96, actor:60, score:59 },
      4: { height:52.96, width:96, actor:60, score:59 },
      5: { height:66.20, width:96, actor:48, score:49.5 },
      6: { height:71.40, width:92, actor:42, score:44.5 },
      7: { height:76.02, width:87, actor:36, score:40 },
      8: { height:80.48, width:82, actor:31, score:36 }
    }
    function paintCell(item, hit) {
      if (typeof item!=='number') return api.icon(item)
      const tag = prizes.indexOf(item)
      const bubble = tag<0 ? token(item) :
        `<span class="sb-token sb-tag sb-type-${tag}"><span>${tiers[tag]}</span><b>${compact(item)}</b></span>`
      return hit ? bubble : '<span class="sb-missed">'+bubble+'</span>'
    }
    const panel = one('.sb-panel')
    panel.innerHTML = `<div class="sb-score"><div>Games left<strong class="sb-count"></strong></div><div>Credits<strong class="sb-sum">0.00</strong></div>${scroll()}</div>
      <div class="sb-grid sb-reels"></div>
      <div class="sb-hint" aria-live="polite">Collect purple bubbles</div>
      ${cta('finish','Show total')}`
    let shownCents = 0
    const actor = one('.sb-actor'), stats = one('.sb-score'), reels = one('.sb-reels')
    let resume
    // Regular paths are paid once as a group. Connected bubbles then add
    // their own visible values in reel order as each trail reaches the HUD.
    function payTurn(turn,regular,connected,meter,advance) {
      const {gain,waysGain,columns,hits}=turn
      if(!gain){after(api.reduced?.18:.37,advance);return}
      const before=shownCents, end=before+cents(gain)
      const pieces=regular.map((_,i)=>i===regular.length-1?cents(waysGain):0)
      columns.forEach((col,c)=>col.forEach((v,r)=>{if(hits[c][r])pieces.push(cents(v))}))
      const nodes=regular.concat(connected)
      const time=.53+Math.min(.64,Math.max(0,nodes.length-1)*.057)
      const tint=waysGain?'#ffd94d':'#de87ff'
      stream=route(nodes,meter,tint,time,true)
      const finish=()=>{
        shownCents=end
        meter.textContent=credits(end/100)
        meter.classList.remove('sb-powered')
        advance()
      }
      if(!stream){api.sound?.('bubble',gain);finish();return}
      const {beads,goal}=stream
      let sent=0,caught=0
      cue(time+.17,t=>{
        const phase=api.reduced?1:clamp(t*(time+.17)/time)
        while(sent<beads.length && phase>=beads[sent].delay) {
          const cell=nodes[sent++]
          pulse(cell,.055,.22)
        }
        while(caught<beads.length && phase>=beads[caught].delay+beads[caught].flight){
          const portion=pieces[caught++]
          if(!portion)continue
          shownCents+=portion
          api.sound?.('bubble',portion/100)
          meter.textContent=credits(shownCents/100)
          if(!api.reduced){
            meter.classList.add('sb-powered')
            pulse(meter,.075,.25)
            spray(goal.x,goal.y,tint,portion>=4500?14:6)
          }
        }
      },finish)
    }
    function celebrateRoll(gain, done) {
      // Show the single combined amount before the credit stream reaches
      // the running total. A tap on a large plaque follows the same path.
      if (gain>0) api.sound?.('freeWin',gain)
      if (!gain || api.reduced) {done(); return}
      if (gain<45) {
        reels.insertAdjacentHTML('beforeend',`<div class="sb-roll-win sb-small"><span class="sb-roll-card"><strong>+${credits(gain)}</strong></span></div>`)
        const popup = one('.sb-small')
        const label=popup.querySelector('strong')
        cue(.54,t=>{
          label.textContent='+'+credits(tween(0,gain,api.reduced?1:1-(1-clamp(3*t))**2))
          popup.style.opacity = api.reduced ? 1 : Math.min(1,t*9,(1-t)*8)
          popup.style.transform = api.reduced?'':'translateY('+(-t*3)+'cqw)'
        },()=>{popup.remove();done()})
        return
      }
      const rank = rankOf(gain)
      reels.insertAdjacentHTML('beforeend',`<button type="button" class="sb-roll-win" data-sb="resume" aria-label="Continue after ${credits(gain)} credits">
        <span class="sb-roll-card"><span class="sb-roll-label"></span><strong></strong><span class="sb-swell" aria-hidden="true"></span></span>
      </button>`)
      const popup = one('.sb-roll-win'), card = one('.sb-roll-card')
      const amount = popup.querySelector('strong'), label = one('.sb-roll-label')
      amount.style.fontSize = Math.min(14.8,86/(credits(gain).length+1))+'cqw'
      const tide = titleTide(label,.5,true)
      awaken(card)
      let stage = -1
      resume = () => {
        luster=null
        tide.stop()
        if (document.activeElement===popup) one('[data-sb="finish"]').focus({preventScroll:true})
        popup.remove()
        resume = null
        done()
      }
      cue([.87,1.05,1.38,1.69][rank],t=>{
        if (api.reduced) {tide.stop();popup.hidden=true; return}
        const {level,u,amount:n} = milestoneCount(gain,rank,clamp(t/.68))
        if (level!==stage) {
          stage=level
          popup.dataset.level=level
          label.textContent=badges[level]
          burst(card,accent[colors[level]],15,.02)
        }
        popup.style.opacity = clamp((1-t)*8)
        tide.paint(level,u)
        card.style.transform = 'translateY('+((1-u)**3*3)+'cqw)'
        amount.textContent = '+'+credits(n)
      },resume)
    }
    const restore = (fast = false) => {
      actor.style.opacity = ''
      actor.style.transform = ''
      actor.classList.remove('sb-diving')
      actor.style.height = ''
      actor.style.width = ''
      actor.style.left = ''
      summary({fast})
    }
    function setSize(from,to,p) {
      const eased = p*p*(3-2*p)
      const mix = key => from[key]+(to[key]-from[key])*eased
      const size = mix('actor'), width = size*52/60
      actor.style.height = size+'cqw'
      actor.style.width = width+'cqw'
      actor.style.left = (100-width)/2+'cqw'
      stats.style.top = mix('score')+'cqw'
      const span = mix('width')
      reels.style.width = span+'cqw'
      reels.style.left = (100-span)/2+'cqw'
      reels.style.setProperty('--wave-height',mix('height')+'cqw')
    }
    function next(n) {
      if (n === count) { restore(); return }
      const {columns,hits,drops,gain,rows,stacked,waysGain=0,waysCells=[]} = turns[n]
      // Expansion restarts at the three-cell baseline on every free spin.
      const from = layout[3], to = layout[rows]
      const expand = from !== to
      const twoLifts = rows>6
      const counter = one('.sb-count')
      counter.textContent = (count-n)+' / '+count
      let spent = false
      one('.sb-hint').textContent = 'Connect bubbles from reel 2'
      reels.classList.remove('sb-scored')
      reels.dataset.rows = rows
      reels.style.setProperty('--wave-cell', (to.height/rows)+'cqw')
      reels.innerHTML = columns.map((col,c) => `<div class="sb-reel"><div>${col.map((item,r)=>
        `<span class="sb-cell">${paintCell(item,hits[c][r])}</span>`).join('')}</div></div>`).join('')
      const strips = all('.sb-reel > div')
      const regular = waysCells.map(k=>strips[k%5].children[Math.floor(k/5)])
      const connected = all('.sb-cell > .sb-token')
      one('.sb-tide-label')?.remove()
      const lift=drops>0
      let tower, keys
      actor.style.opacity=actor.style.transform=''
      actor.classList.remove('sb-diving')
      if(lift){
        // The supplied one to three tide markers fill reel one. Only hit
        // bubbles in the other columns are eligible for the collection trail.
        strips[0].insertAdjacentHTML('beforeend','<span class="sb-keys" aria-hidden="true">'+
          '<i></i>'.repeat(3)+'</span>')
        keys=strips[0].querySelector('.sb-keys')
      }
      if(stacked) {
        strips[0].insertAdjacentHTML('beforeend','<span class="sb-tower">'+api.hero(1)+api.icon('flower')+'</span>')
        tower=strips[0].querySelector('.sb-tower')
        tower.hidden=true
        panel.insertAdjacentHTML('beforeend','<span class="sb-tide-label" hidden>High Tide <b>'+rows+' rows</b></span>')
      }
      // Keep the lower portion of a moving strip filled until it settles.
      if(!api.reduced)strips.forEach((strip,i)=>{
        const tiles=seq(i?8:3,k=>api.icon(symbols[(k+n+3*i)%symbols.length])).join('')
        strip.insertAdjacentHTML('beforeend','<div class="sb-trail" aria-hidden="true">'+tiles+'</div>')
      })
      // Keep the bottom edge fixed. High tides rise in two distinct lifts
      // (3 → 6 → 7 or 8), never revealing more than three new rows at once.
      const glints = expand && !api.reduced ? strips.slice(1).map(strip=>{
        const line = document.createElement('span')
        line.className = 'sb-flash'
        line.setAttribute('aria-hidden','true')
        strip.parentNode.append(line)
        return line
      }) : []
      let crests = 0
      cue(api.reduced ? .35 : twoLifts ? 1.78 : expand ? 1.48 : .87, t => {
        if (!spent && t>=.34) {
          counter.textContent = (count-n-1)+' / '+count
          if(expand)react('Cast')
          spent = true
        }
        const second = twoLifts && t>=.72
        const progress = api.reduced || !expand ? 1 :
          second ? clamp((t-.72)/.2) : clamp((t-.47)/(twoLifts?.21:.39))
        setSize(second && !api.reduced ? layout[6] : from,
          twoLifts && !second && !api.reduced ? layout[6] : to,progress)
        glints.forEach(line=>line.style.opacity = api.reduced ? 0 : Math.sin(progress*Math.PI))
        if(expand && crests<(second&&!api.reduced?2:1) && progress>=.84){
          ++crests
          api.sound?.('expand',twoLifts&&crests===1&&!api.reduced?6:rows)
          if(crests===1)react('Boost')
          pulse(one('.sb-tide-label'),.08,.26)
          glints.forEach(line=>burst(line,'#9dfaff',6))
        }
        if(lift || stacked){
          const slide=api.reduced?1:clamp((t-.22)/.23)
          const distance=100*(3-drops)/3
          if (keys) keys.style.transform='translateY('+(distance*(1-slide)**2)+'%)'
          if(stacked){
            const dive=api.reduced?1:clamp((t-.41)/.18)
            const slideIn = api.reduced ? 1 : clamp((t-.54)/.18)
            actor.style.transform='translate('+(-32*dive)+'cqw,'+(54*dive*dive)+'cqw) scale('+(1-.46*dive)+')'
            actor.style.opacity=String(1-dive*dive)
            tower.hidden=dive<.78
            tower.style.transform = slideIn===1 ? '' : 'translateY('+(-78*(1-slideIn)**2)+'%)'
            actor.classList.toggle('sb-diving',!tower.hidden)
            if (keys) keys.hidden=!tower.hidden
            one('.sb-tide-label').hidden=tower.hidden
          }
        }
        strips.forEach((strip,i) => {
          const local = lift&&!i ? clamp(t/.23) : clamp((t*1.55-i*.135))
          if (api.reduced) {
            strip.style.transform = strip.style.filter = ''
            strip.style.opacity = local===1?1:.24
            return
          }
          strip.style.opacity = ''
          const y = -100*(1-local)**2 + Math.sin(local*2*Math.PI)*(-2)
          strip.style.transform = 'translateY('+y+'%)'
          strip.style.filter = local<.68 ? 'blur(.5cqw)' : ''
        })
      }, () => {
        all('.sb-trail').forEach(strip=>strip.remove())
        glints.forEach(line=>line.remove())
        const hint = one('.sb-hint')
        hint.textContent = !gain ? 'No chain this time' : waysGain && waysGain<gain ?
          'Ways +'+compact(waysGain)+' · Bubbles +'+compact((cents(gain)-cents(waysGain))/100) :
          (waysGain?'Ways +':'Bubbles +')+credits(gain)
        if(gain){
          reels.classList.add('sb-scored')
          react(gain>=360?'Jackpot':gain>=90?'Celebrate':gain>=9?'Cheer':'Catch')
        }
        regular.forEach(cell=>cell.classList.add('sb-scoring'))
        connected.forEach(t => t.classList.add('sb-match'))
        connected.forEach(t => t.parentNode.classList.add('sb-scoring'))
        const meter = one('.sb-sum')
        const advance = () => {
          if(!expand || api.reduced){ next(n+1); return }
          // Return the armature from reel one and ease the four towers down.
          // Keep the last results in their own strips until the next draw.
          if(tower){
            tower.hidden = true
            actor.classList.remove('sb-diving')
            one('.sb-tide-label').hidden=true
            if (keys) keys.hidden=false
          }
          actor.style.transform=''
          cue(.3,t=>{
            const u=api.reduced ? 1 : t
            setSize(to,from,u)
            if(tower){
              actor.style.opacity=String(clamp(u*2))
              actor.style.transform=u===1?'':'translateY('+(22*(1-u)**2)+'cqw)'
            }
          },()=>next(n+1))
        }
        const show = () => celebrateRoll(gain,()=>payTurn(turns[n],regular,connected,meter,advance))
        if (gain && !api.reduced) after(.27,show)
        else show()
      })
    }
    handle = action => {
      if (action === 'resume') {resume?.();return}
      if (action !== 'finish') return
      job = null
      restore(!api.watching)
    }
    next(0)
  }

  function hold() {
    const {initial,board,rounds,grand} = plan
    one('.sb-actor').style.cssText='left:4cqw;top:14cqw;width:46cqw;height:53cqw'
    function locked(value) {
      const tier = prizes.indexOf(value)
      return tier<0 ? token(value) :
        `<span class="sb-token sb-gem sb-type-${tier}"><span>${tiers[tier]}</span><b>${compact(value)}</b></span>`
    }
    const panel = one('.sb-panel')
    panel.innerHTML = `<div class="sb-dial">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="46" fill="none" stroke="#731509" stroke-width="7"/>
          <circle class="sb-arc" cx="50" cy="50" r="46" pathLength="15" fill="none" stroke="#fff99d" stroke-width="6" transform="rotate(-90 50 50)"/>
          ${seq(15,i=>`<path d="M50 1 V8" stroke="#8a3714" stroke-width="1.35" transform="rotate(${i*24} 50 50)"/>`).join('')}
          <g class="sb-needle"><circle class="sb-dial-point" cx="50" cy="4" r="3.1" fill="#fff" stroke="#ffcf34" stroke-width=".9"/></g>
        </svg>
        <span>Locked</span><strong class="sb-count"></strong>
      </div><div class="sb-score">
        <div>Respins<strong class="sb-left">3</strong></div>
        <div>Credits<strong class="sb-sum"></strong></div>
          ${scroll()}
      </div><div class="sb-grid sb-locks"></div>
      <div class="sb-hint" aria-live="polite">New coins reset to 3</div>
      <div class="sb-actions">${cta('respin','Respin')}${cta('auto','Auto')}</div>`
    const spin = one('[data-sb="respin"]'), auto = one('[data-sb="auto"]')
    const dial = one('.sb-dial'), arc = one('.sb-arc')
    const point = one('.sb-dial-point'), grid = one('.sb-locks')
    const countLabel = one('.sb-count'), sum = one('.sb-sum')
    const showLocked = (count,value) => {
      countLabel.innerHTML = count+'<small> / 15</small>'
      arc.setAttribute('stroke-dasharray',count+' 15')
      point.parentNode.setAttribute('transform','rotate('+(count*24)+' 50 50)')
      sum.textContent = credits(value)
    }
    const score = (state, remaining) => {
      showLocked(state.filter(Boolean).length,subtotal(state))
      one('.sb-left').textContent = remaining
    }
    const emblem = `<span class="sb-seed">${api.hero(2)}</span>`
    one('.sb-locks').innerHTML = initial.map(v=>`<span class="sb-cell">${v ? emblem : ''}</span>`).join('')
    showLocked(0,0)
    const cells = all('.sb-cell')
    const seeds = cells.flatMap((cell,i)=>initial[i] ? [{cell,i}] : [])
    let dealt = 0, dealtCents = 0
    function deal(t) {
      for (const {cell,i} of seeds) {
        const local = api.reduced ? 1 : clamp((t-(i%5)*.048-Math.floor(i/5)*.042)/.72)
        if (local>=.5 && cell.firstElementChild.classList.contains('sb-seed')) {
          cell.innerHTML = locked(initial[i])
          api.sound?.('lock',initial[i])
          dealtCents+=cents(initial[i])
          showLocked(++dealt,dealtCents/100)
          pulse(point,.44,.2)
          if (dealt===seeds.length)react('Catch')
          if(t<1)burst(cell,'#ffe470',7,.22)
        }
        cell.firstElementChild.style.transform = local===1 ? '' :
          'perspective(40cqw) rotateY('+(180*(local<.5?local:local-1))+'deg)'
      }
    }
    let round = 0, running = false, opening = true
    auto.setAttribute('aria-pressed','false')
    function complete() {
      host.focus({preventScroll:true})
      spin.disabled = auto.disabled = true
      auto.textContent = 'Auto'
      auto.setAttribute('aria-pressed','false')
      handle = noop
      one('.sb-left').textContent = '0'
      const final = plan.total
      grid.classList.remove('sb-final')
      const hint = one('.sb-hint')
      const occupied = cells.flatMap((cell,i)=>board[i] ? [{cell,value:board[i]}] : [])
      const actionBar = one('.sb-actions')
      actionBar.innerHTML = '<div class="sb-bank">Total <strong>0.00</strong></div>'
      const bank = one('.sb-bank'), meter = bank.firstElementChild
      // The total first replaces the upper meter. Lock values arrive there
      // in grid order, then that same plaque travels into the action bar.
      host.dataset.banking = 'collect'
      bank.style.transform = 'translateY(-95.4cqw)'
      hint.textContent = 'Collecting locked coins'
      const finish = () => {
        if(grand){
          api.sound?.('bank',grand)
          react('Jackpot')
          pulse(dial,.075,.46)
          burst(dial,'#fff895',30,.74)
        }
        meter.textContent = credits(final)
        hint.textContent = grand ? 'Full board! +'+credits(grand)+' Grand' : 'All coins collected'
        one('.sb-sum').textContent = credits(final)
        const done=()=>after(grand ? .65 : .36,()=>summary({grand:!!grand}))
        if (api.reduced) {bank.style.transform='';delete host.dataset.banking;done();return}
        cue(.61,t=>{
          const u = api.reduced?1:clamp((t-.12)/.88)
          bank.style.transform='translateY('+(-95.4*(1-u*u*(3-2*u)))+'cqw)'
          if (u>.29) delete host.dataset.banking
        },()=>{burst(bank,'#ffda54',15,0);done()})
      }
      const duration = .55 + occupied.length*.056
      stream = route(occupied.map(o=>o.cell),bank,'#ffd347',duration,true)
      if (!stream) {api.sound?.('bank',subtotal(board));finish();return}
      const {goal,beads} = stream
      let shownCents = 0, launched = 0, caught = 0
      cue(duration,t=>{
        while (launched<beads.length && t>=beads[launched].delay) {
          if (!api.reduced) occupied[launched].cell.classList.add('sb-lifting')
          launched++
        }
        while (caught<beads.length && t>=beads[caught].delay+beads[caught].flight) {
          const {cell,value} = occupied[caught++]
          shownCents += cents(value)
          api.sound?.('bank',value)
          meter.textContent = credits(shownCents/100)
          pulse(meter,.055,.24)
          if(caught===1)react('Ready')
          if(caught===beads.length&&!grand)react(shownCents>=9000?'Celebrate':'Cheer')
          cell.classList.remove('sb-lifting')
          cell.classList.add('sb-counted')
          if (!api.reduced) spray(goal.x,goal.y,'#ffda54',7)
        }
      },()=>{
        // Let the final occupied cell land before adding the full-board prize.
        if (grand && !api.reduced) after(.2,finish)
        else finish()
      })
    }
    const ready = () => {
      opening = false
      if (!rounds.length) complete()
    }
    if (!rounds.length) spin.disabled = auto.disabled = true
    if (api.reduced) { deal(1); ready() }
    else cue(.78,deal,ready)
    function respin() {
      if (opening && rounds.length) {
        deal(1)
        job = null
        ready()
      }
      if (job || round>=rounds.length) return
      if(document.activeElement===spin)host.focus({preventScroll:true})
      spin.disabled = true
      const turn = rounds[round++]
      const spent = (round===1 ? 3 : rounds[round-2].left)-1
      const respins = one('.sb-left')
      let lockedCount = turn.before.filter(Boolean).length
      let lockedCents = cents(subtotal(turn.before))
      // The slower last spin depends only on the exposed board and counter.
      const deliberate = spent===0 || lockedCount>=12
      if(spent===0)api.sound?.('last')
      api.sound?.('respin',spent+1)
      const settled = new Set()
      let contactTime = -1
      grid.classList.toggle('sb-final',spent===0)
      respins.classList.toggle('sb-last',spent===0)
      if(deliberate)react('Ready')
      respins.textContent = spent
      one('.sb-hint').textContent = spent===0?'Last respin':'Lock more coins'
      // Reuse only already visible denominations in the passing strip.
      const passingValues = turn.before.filter(Boolean)
      for (const [i,cell] of cells.entries()) {
        if (turn.before[i]) continue
        const v=passingValues[(round+i)%passingValues.length]
        cell.innerHTML = '<span class="sb-haze"></span><span class="sb-passing" aria-hidden="true">'+(v?token(v):'')+'</span>'+ (turn.fresh[i]? locked(turn.fresh[i]):'')
      }
      cue(api.reduced ? .35 : spent===0 ? 1.55 : deliberate ? 1.32 : 1.04, t => {
        if(spent===0)grid.style.setProperty('--last-light',api.reduced?'0':String(Math.sin(Math.PI*t)))
        for (const [i,cell] of cells.entries()) {
          if (turn.before[i]) continue
          const local = clamp(t*1.64-(i%5)*.14-Math.floor(i/5)*.035)
          const haze = cell.firstElementChild
          const passing=haze.nextElementSibling
          const travel=clamp((local-.045*(i%3))/.54)
          passing.style.opacity=api.reduced?0:Math.sin(Math.PI*travel)*.68
          passing.style.transform='translateY('+(travel*245-121)+'%)'
          haze.style.opacity = api.reduced ? 0 : Math.sin(local*Math.PI)*.9
          if (!api.reduced) haze.style.transform = 'translateY('+((local*400)%100-50)+'%)'
          if (!turn.fresh[i]) continue
          const coin = cell.lastElementChild, land = clamp((local-.59)/.41)
          coin.style.opacity = api.reduced ? Number(local===1) : clamp(land*2)
          // Falling coins accelerate toward the socket and rebound once.
          const y = land<.75 ? -112*(1-(land/.75)**2) : -7*Math.sin((land-.75)*4*Math.PI)
          coin.style.transform = api.reduced ? '' : 'translateY('+y+'%)'
          if(land>=(api.reduced ? 1 : .75) && !settled.has(i)){
            settled.add(i)
            lockedCents+=cents(turn.fresh[i])
            api.sound?.('lock',turn.fresh[i])
            showLocked(++lockedCount,lockedCents/100)
            pulse(point,.57,.23)
            pulse(sum,.065,.22)
            if(settled.size===1)react('Catch')
            contactTime=tick
            const special=prizes.indexOf(turn.fresh[i])
            burst(cell,special<0?'#ffd552':accent[special],special<0?12:22,.21)
          }
        }
        if (contactTime>=0 && !api.reduced)
          dial.style.transform='scale('+(1+.055*Math.sin(Math.PI*clamp((tick-contactTime)/.22)))+')'
      }, () => {
        dial.style.transform=''
        grid.classList.remove('sb-final')
        respins.classList.remove('sb-last')
        all('.sb-haze,.sb-passing').forEach(node=>node.remove())
        const lockedNow = cells.filter((_,i) => turn.fresh[i])
        lockedNow.forEach(cell=>cell.lastElementChild.style.cssText='')
        score(turn.after,spent)
        if (lockedNow.length) {
          const amount=subtotal(turn.fresh)
          react(lockedCount===15?'Jackpot':amount>=45||lockedNow.length>=3?'Boost':'Refill')
        }
        one('.sb-hint').textContent = !turn.left ? 'All spins complete' : lockedNow.length ? 'New coins locked!' : turn.left===1 ? 'Last respin' : 'New coins reset to 3'
        if (round === rounds.length) {
          complete()
        } else {
          collect(lockedNow,respins,'#55ffe7',turn.retry ? 1.2 : lockedNow.length?.59:.4, () => {
            respins.textContent = turn.left
            if(turn.retry||lockedNow.length)api.sound?.('refill',turn.left)
            respins.classList.toggle('sb-last',turn.left===1)
            if (turn.retry) {
              one('.sb-hint').textContent = 'Fresh start! 3 extra respins'
              react('Refill')
              burst(respins,'#55ffe7',14)
            } else if (lockedNow.length) one('.sb-hint').textContent = 'Respins reset to 3!'
          }, () => {
            if (running) respin()
            else {
              spin.disabled = false
              if(document.activeElement===host)spin.focus({preventScroll:true})
            }
          })
        }
      })
    }
    handle = key => {
      if (key === 'respin') respin()
      if (key === 'auto') {
        running = !running
        auto.setAttribute('aria-pressed',running)
        auto.textContent = running ? 'Stop' : 'Auto'
        if (running) respin()
      }
    }
  }

  function waterscape() {
    return `<svg class="sb-water" viewBox="0 0 750 416" aria-hidden="true">
      <defs>
        <linearGradient id="sb-sea" x2="0" y2="1"><stop stop-color="#fcffff"/><stop offset=".35" stop-color="#2ee8ff"/><stop offset="1" stop-color="#076dda"/></linearGradient>
        <linearGradient id="sb-metal" x2=".05" y2="1"><stop stop-color="#fffca0"/><stop offset=".27" stop-color="#ffaf14"/><stop offset=".45" stop-color="#fff8a9"/><stop offset=".8" stop-color="#f28c0a"/><stop offset="1" stop-color="#803108"/></linearGradient>
        <linearGradient id="sb-ruby" x2="0" y2="1"><stop stop-color="#ff8c54"/><stop offset=".28" stop-color="#f8234c"/><stop offset=".52" stop-color="#bc003d"/><stop offset=".89" stop-color="#850334"/><stop offset="1" stop-color="#ee3854"/></linearGradient>
        <linearGradient id="sb-scroll-ink" x2="0" y2="1"><stop stop-color="#658cee"/><stop offset=".22" stop-color="var(--sb-shade)"/><stop offset=".75" stop-color="var(--sb-bottom)"/><stop offset="1" stop-color="var(--sb-shade)"/></linearGradient>
        <radialGradient id="sb-pink" cx=".36" cy=".2" r=".8"><stop stop-color="#ff9aba"/><stop offset=".28" stop-color="#ff3569"/><stop offset=".8" stop-color="#a30025"/><stop offset="1" stop-color="#540930"/></radialGradient>
        <g id="sb-bowl" stroke-linejoin="round">
          <ellipse cx="60" cy="106" rx="46" ry="7" fill="#4c0327" opacity=".55"/>
          <g stroke="#80240f" stroke-width="2">
            <path d="M28 90H92L98 105Q66 115 22 105Z" fill="url(#sb-metal)"/>
            <path d="M6 40 Q14 101 60 99 Q107 101 114 40Z" fill="url(#sb-pink)" stroke="url(#sb-metal)" stroke-width="5"/>
            <ellipse cx="60" cy="40" rx="55" ry="14" fill="url(#sb-metal)"/>
            <ellipse cx="60" cy="37" rx="50" ry="9" fill="#0079e5"/>
          </g>
          <path d="M12 37Q35 33 23 12Q38 16 41 29Q52 35 50 18Q64 23 62 33Q80 35 91 8Q97 30 85 35L107 37Q62 53 12 37Z" fill="url(#sb-sea)" stroke="#f2feff" stroke-width="1.8"/>
          <g fill="#7afcff" stroke="white" stroke-width="1.6"><circle cx="13" cy="16" r="4"/><circle cx="73" cy="12" r="5"/><circle cx="105" cy="23" r="3"/></g>
          <path d="M13 59 Q25 81 51 70 M107 59 Q95 81 69 70 M23 75 Q33 88 48 85 M97 75 Q87 88 72 85" fill="none" stroke="url(#sb-metal)" stroke-width="4"/>
          <circle cx="60" cy="73" r="21" fill="url(#sb-metal)" stroke="#893807" stroke-width="1.5"/>
          <circle cx="60" cy="73" r="16" fill="#bb1140" stroke="#930620"/>
          <path d="M53 68C53 57 72 58 69 69C69 73 61 75 61 78 M61 83h.2" fill="none" stroke="#fff792" stroke-width="5" stroke-linecap="round"/>
        </g>
        <g id="sb-splash" stroke="#efffff" fill="url(#sb-sea)" stroke-width="6">
          <path d="M-20,80Q103,98 130,300Q108,205 184,131Q156,242 260,333Q280,276 253,247Q305,261 322,354L445,422H-20Z"/>
          <ellipse cx="215" cy="181" rx="14" ry="26" transform="rotate(20 215 181)"/>
          <ellipse cx="88" cy="81" rx="16" ry="33" transform="rotate(-32 88 81)"/>
          <circle cx="17" cy="38" r="15"/><circle cx="147" cy="106" r="11"/>
          <path d="M-15 154Q21 166 39 208M190 285Q204 320 235 336" fill="none" stroke-linecap="round" stroke-width="13"/>
        </g>
      </defs>
      <use href="#sb-splash"/><use href="#sb-splash" transform="translate(750 0) scale(-1 1)"/>
    </svg>`
  }
  host.hidden = true
  host.tabIndex = -1
  host.setAttribute('role','dialog')
  host.setAttribute('aria-modal','true')
  host.addEventListener('click', event => {
    event.stopPropagation()
    const b = event.target.closest('[data-sb]')
    if (!active || !b || b.disabled || !host.contains(b)) return
    if (b.dataset.sb === 'exit') leave()
    else handle(b.dataset.sb)
  })
  host.addEventListener('keydown', event => {
    if (!active) return
    event.stopPropagation()
    if (event.key === 'Escape') leave()
    if (event.key !== 'Tab') return
    const focusable = all('button:not(:disabled)')
    const idx = focusable.indexOf(document.activeElement), n = focusable.length
    event.preventDefault()
    focusable[idx<0 ? 0 : (idx+n+(event.shiftKey?-1:1))%n]?.focus({preventScroll:true})
  })
  return (index,outcome) => {
    if (active || ![0,1,2].includes(index)) return
    if (outcome?.index!==index) throw new Error('Missing or mismatched bonus plan')
    active = true
    plan = outcome
    prizes = api.prizes
    handle = noop
    lastFocus = document.activeElement
    tick = 0
    particles = []
    host.dataset.feature = index
    host.setAttribute('aria-label', names[index])
    host.innerHTML = `<div class="sb-sky"></div><div class="sb-rays"></div><div class="sb-halo" aria-hidden="true"></div>
      <div class="sb-actor">${api.hero(index)}</div>${waterscape()}
      <div class="sb-title">${names[index]}</div><div class="sb-panel"></div>
      <button type="button" class="sb-exit" data-sb="exit" aria-label="Skip bonus and credit full win">
        <span aria-hidden="true">×</span><span>Skip &amp;<br>Credit</span>
      </button>
      <canvas class="sb-fx" width="750" height="1334" aria-hidden="true"></canvas>`
    if(api.practice){
      const close=one('.sb-exit')
      close.setAttribute('aria-label','Exit practice')
      close.lastElementChild.innerHTML='Exit<br>Practice'
    }
    const city = document.getElementById('city')
    if (city) {
      const bg = city.cloneNode(false)
      bg.removeAttribute('id')
      bg.className = 'sb-street'
      bg.alt = ''
      host.prepend(bg)
    }
    ctx = one('.sb-fx').getContext('2d')
    rays = one('.sb-rays')
    water = one('.sb-water')
    halo = one('.sb-halo')
    host.hidden = false
    react('Invite')
    ;[pick,wheel,hold][index]()
    host.focus({preventScroll:true})
  }
}
