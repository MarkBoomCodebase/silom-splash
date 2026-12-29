// Native Cocos smoke checks. Run from the workspace root with Playwright and Chrome.
// Only the stress case advances the scene clock directly. Other cases tap the live UI.
import { createRequire } from 'node:module'
import { existsSync } from 'node:fs'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright'),
  { spawn } = require('node:child_process'),
  { once } = require('node:events'),
  path = require('node:path'),
  os = require('node:os')
async function qa(scenario, site = '', width = 390, height = 844, hash = '') {
  let server, b
  const fatal = []
  try {
    if (!site) {
      if (!existsSync('studio/previews/silom-creator/build/web-mobile/index.html')) {
        throw Error('Run npm run build first, or pass a game URL after the scenario.')
      }
      server = spawn(process.execPath, ['studio/previews/silom-creator/serve.mjs'], { windowsHide: true })
      server.stderr.pipe(process.stderr)
      site = (await once(server.stdout, 'data'))[0].toString().match(/http:[^\s]+/)[0]
    }
    b = await chromium.launch({
      channel: process.env.SILOM_BROWSER || 'chrome',
      headless: true,
      args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
    })
    const p = await b.newPage({ viewport: { width, height }, isMobile: width < 500, hasTouch: true })
    p.on('console', (m) => {
      if (
        (m.type() === 'error' || m.type() === 'warning') &&
        !m.text().includes('GPU stall') &&
        fatal.length < 6
      ) {
        console.log(m.type(), m.text().slice(0, 420))
        if (m.type() === 'error') fatal.push(m.text())
      }
    })
    p.on('pageerror', (e) => {
      if (fatal.length < 4) console.log(e.stack.slice(0, 750))
      fatal.push(e.message)
    })
    p.on('response', (r) => {
      if (r.status() >= 400) fatal.push([r.status(), r.url().slice(-100)])
    })
    const wait = (n) => p.waitForTimeout(n),
      snap = async (n) => {
        const file = path.join(os.tmpdir(), 'native-' + n + '.png')
        await p.screenshot({ path: file })
        console.log('Image', n)
      }
    const state = () =>
      p.evaluate(() => {
        const c = window.host,
          k = c?.kit
        return [
          k?.root?.name,
          k?.locked,
          c?.game?.tally.count,
          k?.frames?.size,
          k?.cast?.actors?.size,
          k?.audio && Object.keys(k.audio.tracks).length,
          !!k?.audio?.channels?.find((s) => s.playing),
        ]
      })
    const see = async (name, timeout = 15500) =>
      p.waitForFunction((n) => window.findNode?.(n) && !window.host.kit.locked, name, { timeout })
    async function tap(name, delay = 130) {
      await see(name)
      await wait(delay)
      const [x, y] = await p.evaluate((name) => {
        const n = findNode(name),
          a = host.kit.parent.worldPosition,
          b = n.worldPosition,
          rect = document.getElementById('GameCanvas').getBoundingClientRect(),
          z = Math.min(rect.width / 750, rect.height / 1334)
        return [
          rect.x + rect.width / 2 + (b.x - a.x - 375) * z,
          rect.y + rect.height / 2 + (-b.y + a.y - 667) * z,
        ]
      }, name)
      await p.touchscreen.tap(x, y)
      await wait(130)
    }
    try {
      await p.addInitScript(() => {
        window.logAudio = []
        const f = AudioBufferSourceNode.prototype.start
        AudioBufferSourceNode.prototype.start = function (...args) {
          if (this.buffer)
            window.logAudio.push([Number(this.buffer.duration.toFixed(3)), this.context.state, this.loop])
          return f.apply(this, args)
        }
      })
      await p.goto(site + hash, { waitUntil: 'domcontentloaded', timeout: 70000 })
      await p.waitForFunction(() => typeof System !== 'undefined', null, { timeout: 16000 })
      await p.evaluate(async () => {
        window.engine = await System.import('cc')
      })
      await p.waitForFunction(
        () => {
          const cc = window.engine
          const c = cc.director.getScene()?.getChildByName('SilomSplash')?.getComponent('SilomSplash')
          if (c?.kit) {
            window.host = c
            window.engine = cc
            return true
          }
          return false
        },
        null,
        { timeout: 17000 },
      )
      await p.evaluate(() => {
        window.findNode = (name, n = host.kit.root) => {
          if (!n?.activeInHierarchy) return
          if (n.name === name) return n
          for (const child of n.children) {
            const result = findNode(name, child)
            if (result) return result
          }
        }
      })
      await p.waitForFunction(() => window.host?.game && window.host.kit.root?.name !== 'Ready', null, {
        timeout: 16000,
      })
      console.log(
        await p.evaluate(() => ({
          version: engine.VERSION,
          webgl: !!document.getElementById('GameCanvas').getContext('webgl2'),
          dom: document.querySelectorAll('button,main,dialog').length,
          canvas: document.querySelectorAll('canvas').length,
          sunlight: host.kit.glowMaterials.length,
          flight: !!host.kit.motion,
        })),
      )
      if (
        !(await p.evaluate(
          () =>
            engine.VERSION === '3.8.8' &&
            !document.querySelector('button,dialog,main') &&
            document.querySelectorAll('canvas').length === 1,
        ))
      )
        throw Error('Expected a native Cocos scene')
      if (!(await p.evaluate(() => host.kit.glowMaterials.length === 5 && !!host.kit.motion)))
        throw Error('Missing Sunlight or Flight material')
      await scenario({ p, wait, snap, see, tap, state })
      if (
        !(await p.evaluate(
          () => Object.keys(host.kit.audio.tracks).length === 70 && logAudio.some((s) => s[1] === 'running'),
        ))
      )
        throw Error('Missing audio')
      console.log('sound starts', await p.evaluate(() => logAudio.slice(-11)))
      console.log('finish', await state(), 'errors', fatal.length)
      if (fatal.length) process.exitCode = 1
    } catch (e) {
      console.log(e.message?.slice(0, 360), await state())
      await snap('fault' + width)
      process.exitCode = 1
    }
  } finally {
    await b?.close()
    server?.kill()
  }
}

const cases = {
  spin: async ({ p, tap, wait, snap, state }) => {
    await wait(1610)
    await snap('title')
    console.log(await state())
    await tap('Start')
    await wait(1200)
    await snap('base')
    console.log(await state())
    await tap('Spin')
    await wait(1180)
    await snap('roll')
    await wait(2090)
    await p.waitForFunction(() => host.game.tally.count.round === 1 && !host.game.reels.rolling, null, {
      timeout: 12000,
    })
    await snap('result')
  },
  practice: async ({ tap, wait, snap, see, state }) => {
    await tap('Start', 880)
    await see('Spin')
    for (let i of [0, 1, 2]) {
      await tap('Practice' + i, 300)
      await see('Story' + i)
      await wait(1265)
      await snap('story' + i)
      await see('StartBonus')
      await wait(785)
      await snap('intro' + i)
      await tap('StartBonus')
      await see('bonusSkip')
      await wait(1060)
      await snap('feature' + i)
      await tap(['pick0', 'wheelSpin', 'respin'][i])
      await wait(i === 1 ? 4100 : 850)
      await snap('play' + i)
      await tap('bonusSkip')
      await see('Award')
      await wait(990)
      await snap('award' + i)
      await see('Collect')
      await wait(380)
      await snap('payout' + i)
      await tap('Collect')
      await see('Spin')
      console.log('settled', i, await state())
    }
  },
  purchase: async ({ tap, wait, snap, see, state }) => {
    await tap('Start', 1000)
    await see('Spin')
    await tap('BuyBonus')
    await wait(900)
    await snap('buy')
    await tap('shopOffer1')
    await wait(350)
    await snap('confirm')
    await tap('shopConfirm')
    await see('Story3')
    await wait(1320)
    await snap('story3')
    await see('Purchased')
    await wait(4180)
    await snap('trio')
    await tap('respin')
    await wait(1100)
    await snap('respin')
    await tap('bonusSkip')
    await see('Award')
    await wait(2230)
    await snap('big')
    await see('Collect')
    await tap('Collect', 550)
    await see('Spin')
    await tap('menu')
    await wait(620)
    await snap('menu')
    await tap('Menuhistory')
    await wait(390)
    await snap('history')
  },
  menus: async ({ p, tap, wait, snap, see, state }) => {
    await tap('Start', 800)
    await see('Spin')
    await tap('turbo')
    await tap('auto')
    await snap('autoplay')
    await tap('Auto10')
    let lastName = ''
    for (let i = 0; i < 150; i++) {
      const [s, locked] = await state()
      if (s !== lastName) {
        console.log('state', s)
        lastName = s
      }
      if (s === 'Panelsummary') break
      if (!locked) {
        if (s.startsWith('Intro')) await tap('StartBonus', 270)
        if (s.startsWith('Bonus')) await tap('bonusSkip')
        if (s === 'Award' && (await p.evaluate(() => !!findNode('Collect')))) await tap('Collect', 410)
        if (s === 'Story0' || s === 'Story1' || s === 'Story2') await tap('SkipStory')
      }
      await wait(335)
    }
    await see('Panelsummary')
    await wait(1450)
    await snap('autosum')
    console.log('auto', await p.evaluate(() => [host.game.tally.count, host.game.summary]))
    await tap('Close')
    await tap('help')
    await tap('Help2')
    await wait(320)
    await snap('help')
    await tap('GotIt')
    await tap('menu')
    await tap('Music')
    await tap('Sfx')
    await wait(1080)
    console.log('muted', await state())
    await tap('Music')
    await tap('Sfx')
    await wait(1200)
    console.log('unmuted', await state())
    await tap('Menuhistory')
    await tap('Round10')
    await snap('detail')
  },
  stress: async ({ p, tap, see }) => {
    await tap('Start', 840)
    await see('Spin')
    const report = await p.evaluate(async () => {
      const g = host.game,
        k = host.kit
      const start = performance.now(),
        issues = [],
        totals = [0, 0, 0],
        tiers = [0, 0, 0, 0],
        before = g.tally.count.score
      let paid = 0,
        rounds = 0,
        currency = 0,
        done = 0
      const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()))
      function click(n) {
        const btn = findNode(n)
        if (btn && btn.activeInHierarchy) btn.emit('touch-end', { propagationStopped: false })
      }
      const doneFn = g.complete.bind(g)
      g.complete = (...a) => {
        doneFn(...a)
        if (g.summary.rounds > rounds) {
          rounds = g.summary.rounds
          const row = g.tally.recent[0]
          const cnt = g.tally.count
          paid += Math.round(row.total * 100)
          currency = before * 100 - 900 * rounds + paid
          if (
            Math.round(row.balance * 100) !== currency ||
            Math.round(cnt.score * 100) !== currency ||
            Math.round(row.total * 100) !== Math.round(row.base * 100) + Math.round(row.bonus * 100) ||
            row.round !== rounds
          )
            issues.push([rounds, currency, row.balance, cnt.score])
          row.bonuses.forEach((b) => totals[b.index]++)
          if (row.base >= 45) tiers[row.base >= 360 ? 3 : row.base >= 180 ? 2 : row.base >= 90 ? 1 : 0]++
          if (rounds % 50 === 0) console.log('Validated', rounds)
        }
      }
      g.turbo = true
      g.autoStart(400, true)
      for (let j = 0; j < 15000 && rounds < 400 && performance.now() - start < 250000; j++) {
        for (let f = 0; f < 18; f++) {
          if (k.locked) break
          let name = k.root.name
          if (name.startsWith('Panel')) break
          if (name.startsWith('Story')) click('SkipStory')
          if (name.startsWith('Intro')) click('StartBonus')
          if (name.startsWith('Bonus')) click('bonusSkip')
          if (name === 'Award') {
            click('SkipWin')
            if (findNode('Collect')) click('Collect')
          }
          if (k.locked) break
          k.step(0.05)
          if (rounds === 400) break
        }
        await nextFrame()
      }
      return {
        rounds,
        currency,
        paid,
        issues: issues.slice(0, 3),
        totals,
        tiers,
        ms: performance.now() - start,
        summary: g.summary,
        name: k.root.name,
      }
    })
    console.log('stress', JSON.stringify(report))
    if (report.issues.length || report.rounds !== 400) process.exitCode = 1
  },
}
const [mode = 'spin', url = ''] = process.argv.slice(2)
if (!Object.hasOwn(cases, mode)) throw Error('Choose spin, practice, purchase, menus or stress')
const size =
  mode === 'menus'
    ? [1200, 1200]
    : mode === 'purchase'
      ? [750, 1334]
      : mode === 'stress'
        ? [375, 667]
        : [390, 844]
await qa(cases[mode], url, ...size)
