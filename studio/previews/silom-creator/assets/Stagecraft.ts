import { Color, Graphics, Node, UITransform } from 'cc'
import { Kit } from './Kit'

export const clamp = (t: number) => Math.max(0, Math.min(1, t))
export const out = (t: number) => 1 - (1 - clamp(t)) ** 3
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t) }
export const arc = (u: number) => 4 * u * (1 - u)
// Overshoots a little, then settles at one.
export const back = (t: number) => { t = clamp(t); return Math.max(.001, 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2) }
export const hue = ['#ff4465', '#3aa8ff', '#3df68c', '#ffc13b']
export const who = ['mali', 'chang', 'ton']
const PI = Math.PI
// A fixed scatter. It decorates a scene and never touches a result.
const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s) }

// Where the front rim of each painted bowl meets the gold, by bowl width.
const rims = [.0, -.067, .019]
type Draw = (t: number) => void
export type Pose = { node: Node, draw: Draw, leave: (t: number) => void }
type PoseStyle = { tall?: number, until?: number, hop?: number, beat?: number, tilt?: number, dx?: number, dy?: number, turn?: number, sway?: boolean }
type Spray = { vx?: number, vy?: number, g?: number, life?: number, spread?: number, size?: number, seed?: number }

// Painted poses, coins, petals and water for the story, entry and award scenes.
// Every piece is a function of the scene age, so a skipped or slow frame lands
// in the same place. The camera never moves.
export class Stagecraft {
    constructor(private k: Kit) {}

    backdrop(parent: Node, i: number, dark = 0) {
        const k = this.k
        k.img(parent, 'scene' + i, 375, 667, 750, 1334)
        if (dark) k.rect(parent, 375, 667, 750, 1334, '#040828', 0, 255 * dark)
    }

    beams(parent: Node, x: number, y: number, size: number, tone: string, strength: number, turn = 8): Draw {
        const k = this.k
        const glow = k.radiance(parent, x, y, size, size, tone)
        const rays = k.radiance(parent, x, y, size * 1.25, size * 1.25, '#fff0a8', 3)
        k.alpha(glow, 190 * strength)
        k.alpha(rays, 150 * strength)
        return t => { if (!k.calm) rays.angle = -turn * t }
    }

    // A pose arrives with a stretch, settles, then keeps hopping and swaying.
    pose(parent: Node, key: string, x: number, y: number, width: number, start: number, o: PoseStyle = {}): Pose {
        const k = this.k
        const node = k.still(parent, key, x, y, width, o.tall || 1200, o.sway !== false)
        let until = o.until ?? Infinity
        const beat = o.beat ?? 1.25
        const draw = (t: number) => {
            const u = t - start
            node.active = u >= 0 && t < until + .28
            if (!node.active) return
            if (k.calm) { k.pos(node, x, y); return }
            const e = back(u / .42), gone = smooth((t - until) / .28)
            const ready = clamp((u - .4) * 4)
            const swing = Math.sin((u - .4) * PI * beat)
            const land = (1 - Math.abs(swing)) * ready * .045
            const stretch = u < .42 ? .22 * Math.sin(PI * clamp(u / .42)) : 0
            const size = (.35 + .65 * e) * (1 + .35 * gone)
            k.pos(node, x + (o.dx ?? 0) * (1 - out(u / .5)),
                y + (o.dy ?? 120) * (1 - out(u / .42)) - (o.hop ?? 34) * Math.abs(swing) * ready)
            k.scale(node, size * (1 - stretch * .5 + land), size * (1 + stretch - land))
            node.angle = -((o.tilt ?? 3.2) * swing * ready + (o.turn ?? 0) * (1 - out(u / .5)))
            k.alpha(node, 255 * clamp(u * 9) * (1 - gone))
        }
        draw(-1)
        return { node, draw, leave: t => { until = Math.min(until, t) } }
    }

    // Throws coins, petals, drops or sparks from one point. launch() replays it.
    fountain(parent: Node, kind: string, count: number, x: number, y: number, o: Spray = {}) {
        const k = this.k
        const { vx = 230, vy = 900, g = 1500, life = 1.6, spread = .35, size = 44, seed = 0 } = o
        const layer = k.group(parent, 'Fountain')
        let start = Infinity
        const bits = k.calm ? [] : Array.from({ length: count }, (_, i) => {
            const s = size * (.65 + .6 * rnd(i * 7.7 + seed + 3))
            const n = k.img(layer, kind, x, y, s, s)
            n.active = false
            return n
        })
        const draw = (t: number) => {
            bits.forEach((n, i) => {
                const u = t - start - i * spread / count
                n.active = u >= 0 && u <= life
                if (!n.active) return
                const a = rnd(i + seed), b = rnd(i * 3.1 + seed + 7), side = (a - .5) * 2 * vx
                const lift = vy * (.55 + .45 * b)
                k.pos(n, x + side * u, y - lift * u + g * u * u / 2)
                const f = clamp(u * 12) * clamp((life - u) * 5)
                if (kind === 'coin') { k.scale(n, f * (.18 + .82 * Math.abs(Math.cos(9 * u + i))), f); n.angle = (.5 - a) * 200 * u }
                else if (kind === 'drop') { k.scale(n, f); n.angle = Math.atan2(side, g * u - lift) * 180 / PI }
                else { k.scale(n, f); n.angle = (a - .5) * 220 * u + i * 40 }
            })
        }
        return { draw, launch: (t: number) => { start = t } }
    }

    rain(parent: Node, kind: string, count: number, size = 38, speed = .16): Draw {
        const k = this.k
        if (k.calm) return () => {}
        const layer = k.group(parent, 'Rain')
        const bits = Array.from({ length: count }, (_, i) => {
            const s = size * (.6 + .7 * rnd(i * 2.2))
            return k.img(layer, kind, 0, 0, s, s)
        })
        return t => bits.forEach((n, i) => {
            const u = (t * speed * (.7 + .6 * rnd(i)) + rnd(i * 5)) % 1
            k.pos(n, rnd(i * 9.3) * 750 + 40 * Math.sin(u * 7 + i), 1474 * u - 60)
            if (kind === 'coin') k.scale(n, .18 + .82 * Math.abs(Math.cos(t * 6 + i)), 1)
            else if (kind === 'star') k.scale(n, Math.sin(PI * u))
            else n.angle = -t * 60 - i * 50
        })
    }

    ring(parent: Node, x: number, y: number, size: number, start: number, life: number, tone: string): Draw {
        const k = this.k, n = k.radiance(parent, x, y, size * 2, size * 2, tone, 1)
        n.active = false
        return t => {
            const u = (t - start) / life
            n.active = !k.calm && u > 0 && u < 1
            if (!n.active) return
            k.scale(n, out(u))
            k.alpha(n, 255 * (1 - u) ** 1.4)
        }
    }

    flash(parent: Node, start: number, life: number, strength = .55, tone = '#fff6cf'): Draw {
        const k = this.k, veil = k.veil(parent, 375, 667, 750, 1334, tone), n = veil.node
        n.active = false
        return t => {
            const u = (t - start) / life
            n.active = !k.calm && u > 0 && u < 1
            if (n.active) veil.cover(strength * (u < .18 ? u / .18 : (1 - (u - .18) / .82) ** 1.6))
        }
    }

    // Bursts of colored sparks in the sky. Each slot repeats at a new place.
    fireworks(parent: Node, start: number, every = .5, low = 520): Draw {
        const k = this.k
        if (k.calm) return () => {}
        const layer = k.group(parent, 'Fireworks'), cycle = every * 3
        const shells = [0, 1, 2].map(s => ({
            glow: k.radiance(layer, 0, 0, 420, 420, hue[(s + 3) % 4]),
            sparks: Array.from({ length: 14 }, (_, i) => k.radiance(layer, 0, 0, i % 2 ? 60 : 88, i % 2 ? 60 : 88, i % 2 ? '#fff6c4' : hue[s], 2)),
        }))
        return t => shells.forEach((shell, s) => {
            const v = (t - start - s * every) / cycle, n = Math.floor(v), u = (v - n) * cycle / 1.15
            const on = v >= 0 && u < 1
            shell.glow.active = on
            const x = 90 + 570 * rnd(n * 3 + s * 11), y = 90 + (low - 90) * rnd(n * 7 + s * 5 + 2)
            if (on) { k.pos(shell.glow, x, y); k.scale(shell.glow, .3 + .8 * out(u * 2)); k.alpha(shell.glow, 235 * (1 - u) ** 2) }
            shell.sparks.forEach((spark, i) => {
                spark.active = on
                if (!on) return
                const a = i / 14 * 2 * PI + n, r = (i % 2 ? 120 : 190) * out(u)
                k.pos(spark, x + Math.cos(a) * r, y + Math.sin(a) * r + 90 * u * u)
                k.scale(spark, .3 + .9 * (1 - u)); k.alpha(spark, 255 * clamp((1 - u) * 2.2)); spark.angle = 90 * u + i * 30
            })
        })
    }

    // Marquee lamps that chase around a rounded prize plate.
    lamps(parent: Node, w: number, h: number, count: number) {
        const k = this.k, r = h / 2, flat = w - h, span = 2 * flat + 2 * PI * r
        const lamps = Array.from({ length: count }, (_, i) => {
            let d = i / count * span, x = 0, y = 0
            if (d < flat) { x = d - flat / 2; y = -r }
            else if ((d -= flat) < PI * r) { x = flat / 2 + r * Math.sin(d / r); y = -r * Math.cos(d / r) }
            else if ((d -= PI * r) < flat) { x = flat / 2 - d; y = r }
            else { d -= flat; x = -flat / 2 - r * Math.sin(d / r); y = r * Math.cos(d / r) }
            return k.radiance(parent, x, y, 58, 58, i % 2 ? '#fff9cf' : '#ffc83c', 2)
        })
        return (t: number, full: number) => lamps.forEach((n, i) => {
            const lit = k.calm ? .5 : Math.max(full, ((i / 4 - t * 2.4) % 1 + 1) % 1 > .62 ? 1 : .18)
            k.alpha(n, 255 * lit); k.scale(n, .6 + .55 * lit)
        })
    }

    // A travelling stream of water. Its head arrives first, then the tail follows.
    jet(parent: Node, x0: number, y0: number, x1: number, y1: number, lift: number, start: number, span: number): Draw {
        const k = this.k, n = k.group(parent, 'WaterJet'), g = n.addComponent(Graphics)
        g.lineCap = Graphics.LineCap.ROUND
        g.lineJoin = Graphics.LineJoin.ROUND
        const drops = this.fountain(parent, 'drop', 12, x1, y1, { vx: 190, vy: 430, life: .8, size: 36, spread: .4, seed: start })
        drops.launch(start + span * .8)
        const inks = [[30, new Color(88, 220, 255, 85)], [17, new Color(56, 189, 248, 255)], [8, new Color(223, 252, 255, 255)]] as const
        return t => {
            drops.draw(t)
            const u = (t - start) / span
            n.active = !k.calm && u > 0 && u < 1.42
            if (!n.active) return
            const head = clamp(u * 1.25), tail = clamp((u - .75) * 1.5)
            g.clear()
            for (const [width, ink] of inks) {
                g.lineWidth = width
                g.strokeColor = ink
                let open = false
                for (let i = 0; i <= 26; i++) {
                    const v = i / 26
                    if (v < tail || v > head) continue
                    const x = x0 + (x1 - x0) * v + 4 * Math.sin(v * 20 - t * 22)
                    const y = y0 + (y1 - y0) * v - lift * arc(v) + 4 * Math.cos(v * 17 - t * 19)
                    if (open) g.lineTo(x, -y)
                    else g.moveTo(x, -y)
                    open = true
                }
                if (open) g.stroke()
            }
        }
    }

    // One row of real waves that runs past both sides of the screen.
    surf(parent: Node, y: number, speed: number, phase = 0): Draw {
        const move = this.band(parent, 'splash', y, 900, 450)
        const tiles = parent.children.slice(-3)
        return t => {
            move(phase + (this.k.calm ? 0 : t * speed))
            for (const n of tiles) n.setPosition(n.position.x, -y - (this.k.calm ? 0 : 10 * Math.sin(t * 2 + phase)))
        }
    }

    // A long strip of street that passes by. Every second tile is mirrored, so
    // the painted ends always meet.
    band(parent: Node, key: string, y: number, w: number, h: number) {
        const k = this.k, tiles = [0, 1, 2].map(() => k.img(parent, key, 0, y, w + 2, h))
        return (far: number) => {
            const first = Math.floor(far / w)
            tiles.forEach((n, j) => {
                const m = first + j
                k.pos(n, (m + .5) * w - far, y)
                k.scale(n, m % 2 ? -1 : 1, 1)
            })
        }
    }

    // An offering bowl in three layers: the open bowl, the gold and the front
    // rim. The gold rises from inside, so an empty bowl really is empty.
    tray(parent: Node, i: number, w: number) {
        const k = this.k
        const bowl = k.img(parent, 'tray' + i, 0, 0, w, w * .625)
        const heap = k.img(parent, 'heap', 0, 0, w * .8, w * .34)
        const lip = k.img(parent, 'lip' + i, 0, 0, w, w * .625)
        heap.name = 'Heap'
        return { bowl, heap, lip, fill: (u: number) => this.pile(heap, i, w, u) }
    }
    pile(heap: Node, i: number, w: number, u: number) {
        const k = this.k, v = clamp(u), size = heap.getComponent(UITransform)!.height
        heap.active = v > 0
        const grow = .3 + .7 * v
        k.scale(heap, .6 + .48 * v, grow)
        k.pos(heap, 0, w * (rims[i] + .03) - size * grow / 2)
    }

    // The curtain between two scenes: petals, a wave, tropical leaves or gold.
    curtain(parent: Node, kind: 'petals' | 'wave' | 'leaves' | 'coins'): (cover: number, t: number) => void {
        const k = this.k
        if (kind === 'wave') { const paint = this.flood(parent); return (cover, t) => paint(cover, t * 1.5) }
        const veil = k.veil(parent, 375, 667, 750, 1334, { petals: '#ffd3df', leaves: '#0b5a2f', coins: '#d98a0c' }[kind])
        let shown = -1
        const back = (cover: number) => {
            const v = smooth((cover - .74) / .2)
            if (Math.abs(v - shown) > .01) veil.cover(shown = v)
        }
        if (kind === 'leaves') {
            const leaves = Array.from({ length: 16 }, (_, i) => {
                const n = k.img(parent, 'leaf', 0, 0, 640, 640)
                return { n, side: i % 2 ? 1 : -1, y: -30 + (i >> 1) * 196 + (i % 2) * 90, lag: rnd(i) * .3 }
            })
            return (cover, t) => {
                back(cover)
                leaves.forEach(({ n, side, y, lag }, i) => {
                    const u = smooth(cover * 1.3 - lag)
                    k.pos(n, 375 + side * (175 + 760 * (1 - u)), y + 60 * (1 - u))
                    k.scale(n, -side, 1)
                    n.angle = side * (24 * (1 - u) + 4 * Math.sin(t * 5 + i))
                })
            }
        }
        const keys = kind === 'coins' ? ['coin'] : ['flower', 'hibiscus', 'flower', 'marigold', 'flower']
        const bits = Array.from({ length: 84 }, (_, i) => {
            const c = i % 6, r = Math.floor(i / 6), size = 200 + 90 * rnd(i + 4)
            const n = k.img(parent, keys[(i * 7 + r) % keys.length], 0, 0, size, size)
            return { n, x: c * 150 + (r % 2 ? 75 : 0) - 20, y: r * 104 - 10 + 40 * rnd(i * 5), lag: .42 * rnd(i * 3 + 1), spin: 200 * (rnd(i * 9) - .5) }
        })
        return (cover, t) => {
            back(cover)
            const falling = t > .5
            bits.forEach(({ n, x, y, lag, spin }) => {
                const u = smooth(cover * 1.42 - lag)
                n.active = u > .001
                k.pos(n, x + 60 * (1 - u) * (falling ? 1 : -1), y + (falling ? 1 : -1) * 1500 * (1 - u))
                n.angle = spin * (t + 1 - u)
                k.scale(n, kind === 'coins' && u < 1 ? .35 + .65 * Math.abs(Math.cos(6 * (1 - u))) : 1, 1)
            })
        }
    }

    // One wall of water rises over the screen, then falls away. Two rows of
    // waves move against each other along its top.
    flood(parent: Node): (cover: number, t: number) => void {
        const k = this.k
        const far = k.group(parent, 'FarSwell'), rear = this.band(far, 'splash', 60, 1000, 520)
        const body = k.group(parent, 'Sea')
        for (const y of [0, 1]) k.scale(k.img(body, 'sea', 375, 800 + y * 1330, 780, 1334), 1, y ? -1 : 1)
        const near = k.group(parent, 'NearSwell'), front = this.band(near, 'splash', 105, 1150, 560)
        const spray = Array.from({ length: k.calm ? 0 : 26 }, (_, i) => {
            const s = 22 + 34 * rnd(i * 4)
            return k.img(parent, 'drop', 0, 0, s, s)
        })
        const petals = this.rain(parent, 'flower', 8, 50, .5)
        return (cover, t) => {
            const top = (1 - cover) * 1700 - 160
            k.pos(far, 0, top - 60)
            k.pos(body, 0, top)
            k.pos(near, 0, top)
            rear(3000 - t * 420); front(t * 560)
            spray.forEach((n, i) => {
                const f = (t * 1.3 + rnd(i)) % 1, up = 250 * arc(f) * (.4 + .6 * rnd(i * 7))
                k.pos(n, rnd(i * 3) * 790 - 20 + 60 * f, top + 60 - up)
                k.scale(n, Math.sin(PI * f)); n.angle = Math.atan2(60, -990 * (1 - 2 * f)) * 180 / PI
            })
            petals(t)
        }
    }
}
