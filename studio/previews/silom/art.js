const featureNames = ['PICK BONUS', 'FREE GAMES', 'HOLD & SPIN']
const accents = ['#ff3b51','#00bcff','#19de7c']
const prizes = PRIZES
const hero = i => {
  const rect = ['0 0 636 792','638 0 711 792','1303 0 680 792'][i]
  const cut = ['leftTrim','midTrim','rightTrim'][i]
  return `<span aria-hidden="true" data-cast="${i}" class="hero hero-${i}"><svg viewBox="${rect}" preserveAspectRatio="xMidYMin meet"><use href="#cast" clip-path="url(#${cut})"/></svg></span>`
}
function icon(name) {
  if (typeof name === 'number') return `<span class="coin" style="--glow:${accents[name]}">${hero(name)}${name===0?'<b class="wild-tag">WILD</b>':''}</span>`
  const ref = ({A:'red',K:'green',Q:'violet',J:'cyan'})[name] || name
  return `<svg viewBox="-68 -62 136 124" aria-hidden="true"><use href="#${ref}"/></svg>`
}
// Layered minted coins. Every level is kept behind the previous level, so the
// lower edges sink into the heap. The bowl color identifies the destination.
function treasure(i) {
  // The front row hides the feet of the stacks. Each new row grows out
  // from the middle and overlaps the row below it, even at partial fill.
  const rows=[
    [[52,80,-8],[84,84,1],[119,85,3],[155,84,-3],[188,80,10]],
    [[40,72,-14],[73,66,2],[104,68,-9,1],[136,66,-4],[165,67,9],[199,73,18]],
    [[46,56,-12],[78,55,-2],[111,49,2],[143,52,6,1],[176,53,-5],[195,62,18]],
    [[54,43,-18,1],[87,37,3],[119,36,-2],[149,36,0],[180,42,18]],
    [[65,29,-13],[96,22,-3,1],[125,19,4],[155,22,2],[178,35,23,1]],
    [[78,12,-15],[111,3,1],[140,3,-6,1],[166,14,19]],
    [[92,-6,-14],[120,-17,9,1],[151,-8,17]]
  ]
  return rows.map((row,j)=>`<g class="coin-level" data-level="${j}" visibility="${j?'hidden':'visible'}">`+
    row.map(([x,y,r,u],k)=>{
      const scale=u?1.04:k%2?1:.96
      const support=u?'' : `<use href="#edge${i}" transform="translate(${k%2?2:-2} 8)"/>`
      return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${scale})">${support}<use href="#${u?'mint':'edge'}${i}"/></g>`
    }).join('')+'</g>').reverse().join('')
}
function bowl(i) {
  return `<svg class="bowl" viewBox="0 0 240 182" aria-hidden="true" preserveAspectRatio="none">
  <defs>
    <linearGradient id="enamel${i}" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="var(--c)"/><stop offset=".28" stop-color="var(--a)"/><stop offset=".76" stop-color="var(--b)"/><stop offset="1" stop-color="var(--a)"/>
    </linearGradient>
    <linearGradient id="foam${i}" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#fff"/><stop offset=".2" stop-color="var(--d)"/><stop offset=".6" stop-color="var(--a)"/><stop offset="1" stop-color="var(--b)"/>
    </linearGradient>
    <radialGradient id="shine${i}" cx=".3" cy=".18" r=".8"><stop stop-color="white"/><stop offset=".25" stop-color="var(--d)"/><stop offset=".67" stop-color="var(--a)"/><stop offset="1" stop-color="var(--b)"/></radialGradient>
    <linearGradient id="spec${i}" x1=".08" y1=".06" x2=".75" y2=".9">
      <stop stop-color="#fffadd"/><stop offset=".22" stop-color="#fff668"/><stop offset=".44" stop-color="#ffbd0d"/><stop offset=".67" stop-color="#ff8400"/><stop offset=".9" stop-color="#ffdf22"/><stop offset="1" stop-color="#fff397"/>
    </linearGradient>
    <linearGradient id="reed${i}" x2="1" y2="0">
      <stop stop-color="#863204"/><stop offset=".18" stop-color="#fff765"/><stop offset=".35" stop-color="#ff8904"/><stop offset=".6" stop-color="#9e3000"/><stop offset=".83" stop-color="#ffaf05"/><stop offset="1" stop-color="#ab3300"/>
    </linearGradient>
    <g id="edge${i}">
      <path d="M-25 -1 V6 C-25 20 25 20 25 6V-1Z" fill="url(#reed${i})" stroke="#922d00" stroke-width="1.6"/>
      <path d="M-21 4v6M-16 7v6M-10 9v6M-3 9v6M4 9v6M11 8v6M17 7v6M22 4v6" fill="none" stroke="#ffc323" stroke-width="1.6"/>
      <ellipse rx="25" ry="10" cy="-1" fill="url(#spec${i})" stroke="#b54600" stroke-width="1.45"/>
      <ellipse rx="19.6" ry="6.3" cy="-1.1" fill="none" stroke="#db6901" stroke-width="1.9"/>
      <path d="M-22 -4 Q-14 -12 4-9 M-18 6Q-6 10 12 7" stroke="#fffccb" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    </g>
    <g id="mint${i}">
      <circle r="21.5" cy="2.4" fill="url(#reed${i})" stroke="#9d3506" stroke-width="1.8"/>
      <circle r="21" fill="url(#spec${i})" stroke="#ffd831" stroke-width="1.8"/>
      <circle r="15.6" fill="url(#spec${i})" stroke="#bc5204" stroke-width="2.1"/>
      <circle r="13.9" fill="none" stroke="#ffec68" stroke-width="1.4"/>
      <path d="M0-11 Q12 1 7 8 Q0 14 -7 8 Q-12 1 0-11" fill="#ffdb15" stroke="#d46100" stroke-width="1.8"/>
      <path d="M-5 4 Q-6 2 0-7M-16-9Q-11-19 1-19" fill="none" stroke="#ffffc1" stroke-width="3" stroke-linecap="round"/>
    </g>
  </defs>
  <path d="M34 143 Q27 164 61 168 Q118 182 179 168 Q213 164 206 143Z" fill="url(#rim)" stroke="#813808" stroke-width="3"/>
  <path d="M9 83 Q11 163 70 162 Q120 170 170 162 Q229 163 231 83 Q120 53 9 83" fill="url(#gold)" stroke="#843405" stroke-width="3"/>
  <path d="M15 94 Q23 155 68 154 Q120 160 172 154 Q217 155 225 94 Q120 63 15 94" fill="url(#enamel${i})" stroke="#a74f0d" stroke-width="1.5"/>
  <ellipse cx="120" cy="78" rx="114" ry="30" fill="url(#rim)" stroke="#9f3a09" stroke-width="3"/>
  <ellipse cx="120" cy="75" rx="105" ry="24" fill="var(--b)" stroke="#fffcab" stroke-width="2"/>
  <ellipse cx="120" cy="80" rx="101" ry="19" fill="url(#foam${i})" />
  <g class="foam">
    <path d="M21 78Q34 59 51 71Q70 48 88 61Q124 41 150 65Q181 53 192 71Q204 65 218 78Q120 116 21 78" fill="url(#foam${i})" stroke="#fffee5" stroke-width="2.5"/>
    <path d="M24 79Q63 91 80 87 M170 84Q188 86 213 76" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    ${[44,65,185,204].map((x,n)=>`<circle cx="${x}" cy="${[64,49,55,69][n]}" r="${[8,5,8,5][n]}" fill="url(#shine${i})" stroke="#fffac5" stroke-width="1.3"/>`).join('')}
  </g>
  ${treasure(i)}
  <path d="M5 82Q120 122 235 82L231 94Q120 131 9 94Z" fill="url(#gold)" stroke="#983409" stroke-width="1.8"/>
  <path fill="none" stroke="#fff8c7" stroke-linecap="round" stroke-width="3.5" d="M14 88Q35 96 63 100M168 102Q193 99 223 89"/>
  <path d="M17 99Q33 100 45 112Q27 110 39 128Q25 119 17 99M223 99Q207 100 195 112Q213 110 201 128Q215 119 223 99" fill="url(#gold)" stroke="#97510d"/>
  <path d="M31 131Q45 150 64 149M209 131Q195 150 176 149" fill="none" stroke="#ffc952" stroke-width="4"/>
  <use href="#flower" transform="translate(25 88) scale(.29)"/>
  <use href="#flower" transform="translate(215 88) scale(.29)"/>
  </svg>`
}
function makeHero(i) {
  const words=[['PICK','BONUS'],['FREE','GAMES'],['HOLD &','SPIN']][i]
  return `<button class="pavilion" aria-label="Play ${featureNames[i]}">
  <span class="arch"></span>
  <span class="face">${hero(i)}</span><span class="sun-light"></span>${bowl(i)}
  <span class="feature">${words[0]}<span>${words[1]}</span></span></button>`
}
