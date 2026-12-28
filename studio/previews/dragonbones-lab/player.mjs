const $ = q => document.querySelector(q)
const clips = [...document.querySelectorAll('.motion')]
const pause = $('#pause')
const speed = $('#speed')
const loop = $('#loop')
const focus = $('#focus')
const scene = $('main')
const still = matchMedia('(prefers-reduced-motion: reduce)')
async function start() {
  const surround = $('#city').cloneNode()
  surround.id = 'surround'
  document.body.prepend(surround)
  const texture = new Image()
  texture.src = source
  await texture.decode()
  const rig = silomRig(skeleton, atlas, texture)
  const canvas = $('canvas')
  let active = 'Idle', paused = still.matches, repeat = false
  const rates = [1, .5, .25, 1.5]
  let rate = 0, time = null, request = 0

  function tell() {
    for (const btn of clips) btn.setAttribute('aria-pressed', btn.dataset.clip === active)
    const motion = clips.find(btn => btn.dataset.clip === active).textContent
    pause.setAttribute('aria-pressed', paused)
    pause.setAttribute('aria-label', paused ? 'Resume' : 'Pause')
    pause.title = pause.getAttribute('aria-label') + ' (Space)'
    $('#status').textContent = motion + (paused ? ' Paused' : '')
  }
  function draw() {
    rig.render(canvas)
    if (!request && !paused && !document.hidden) request = requestAnimationFrame(step)
  }
  function step(now) {
    request = 0
    if (paused || document.hidden) return
    const dt = time === null ? 0 : Math.min((now-time) / 1000, .05)
    time = now
    let remaining = dt * rates[rate]
    while (remaining > 0) {
      const d = Math.min(.05, remaining)
      rig.advance(d)
      remaining -= d
    }
    if (rig.finished && active !== 'Idle') {
      if (!repeat) active = 'Idle'
      rig.play(active)
      if (active === 'Idle' && still.matches) paused = true
      tell()
    }
    draw()
  }
  function select(name) {
    rig.play(name)
    active = name
    paused = false
    time = null
    tell()
    draw()
  }
  function togglePause() {
    paused = !paused
    time = null
    tell()
    draw()
  }
  for (const button of clips) button.onclick = () => select(button.dataset.clip)
  $('#showcase').onclick = () => select('Spray')
  pause.onclick = togglePause
  speed.onclick = () => {
    rate = (rate + 1) % rates.length
    speed.textContent = rates[rate] + '×'
    speed.setAttribute('aria-label', 'Speed ' + rates[rate] + 'x')
    time = null
  }
  loop.onclick = () => {
    repeat = !repeat
    loop.setAttribute('aria-pressed', repeat)
  }
  focus.onclick = () => {
    const inspect = scene.dataset.focus !== 'true'
    scene.dataset.focus = inspect
    focus.setAttribute('aria-pressed', inspect)
    focus.querySelector('span').textContent = inspect ? 'Reels' : 'Model'
    focus.title = inspect ? 'Show reels' : 'Hide reels'
  }
  document.addEventListener('visibilitychange', () => {
    time = null
    if (document.hidden) {
      cancelAnimationFrame(request)
      request = 0
    } else draw()
  })
  document.addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.code === 'Space' && !e.target.closest('button')) {
      e.preventDefault()
      togglePause()
    }
    if (['1','2','3'].includes(e.key)) clips[Number(e.key) - 1].click()
  })
  still.addEventListener('change', () => {
    if (still.matches && !paused) togglePause()
  })
  tell()
  draw()
  for (const b of document.querySelectorAll('button')) b.disabled = false
  $('#notice').hidden = true
}
start().catch(error => {
  console.error(error)
  $('#notice').textContent = 'Unable to load. Open index.html in Edge or Chrome.'
})
