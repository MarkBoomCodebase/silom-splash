import { Node } from 'cc'
import { Kit } from './Kit'
import { Stagecraft, back, clamp, hue, out, smooth, who } from './Stagecraft'

type Prompt = (name: string, text: string, y: number, fn: () => void, size?: number) => Node
const shade = ['#680934', '#092c72', '#003a42', '#371774']
const music = ['pick', 'free', 'hold', 'hold']
// One continuous scene: two shots of the journey, a close-up, then the title.
export const SHOT = 2.6, HIT = 5.2, TITLE = 6.7
const AUTO = 9.4, LANE = 1010
const captions = [
    ['Mali runs through the dark market', 'Her blessing water wakes the bowls'],
    ['A flood rolls down Silom Road', 'Chang leaps over the sky train'],
    ['Ton races across the rooftops', 'He takes aim at the golden tank'],
    ['Three friends join the water parade', 'They put their powers together'],
]
const lure = ['Match 3 prizes', 'Spin the wheel', 'Lock the coins', 'Collect the gold']

// The journey only presents the feature that Rules already selected. It runs on
// its own clock, so a tap can jump to the title without changing a result.
class CueSheet {
    clock = 0
    private tracks: ((age: number) => void)[] = []
    private cues: { time: number, act: () => void, played: boolean }[] = []
    frame(fn: (age: number) => void) { this.tracks.push(fn) }
    on(time: number, act: () => void) { this.cues.push({ time, act, played: false }) }
    // Cues that a skip passes over stay silent.
    jump(time: number) {
        for (const cue of this.cues) if (cue.time < time - .001) cue.played = true
        this.clock = Math.max(this.clock, time)
    }
    draw(quiet = false) {
        if (!quiet) for (const cue of this.cues) if (!cue.played && this.clock >= cue.time) { cue.played = true; cue.act() }
        for (const render of this.tracks) render(this.clock)
    }
}

export class Story {
    private craft: Stagecraft
    constructor(private k: Kit, private prompt: Prompt) { this.craft = new Stagecraft(k) }

    open(index: number, practice: boolean, done: () => void, powers: readonly number[] = [0, 1, 2]) {
        const k = this.k, s = new CueSheet(), root = k.root
        const cast = index < 3 ? index : powers.length === 1 ? powers[0] : 3
        const p = k.group(root, 'SilomStory')
        this.craft.backdrop(p, cast)
        const night = k.veil(p, 375, 667, 750, 1334, '#050720')
        const stage = k.group(p, 'Journey')
        let dusk = -1
        const dark = [.62, .12, .5, .1][cast]
        s.frame(t => {
            const v = dark * (1 - smooth((t - .3) / (HIT - 1))) + .16 * smooth((t - TITLE) / .3)
            if (Math.abs(v - dusk) > .008) night.cover(dusk = v)
            stage.active = t < HIT
        })
        ;[this.mali, this.chang, this.ton, this.trio][cast].call(this, s, stage)
        this.closeup(s, p, cast)
        const card = this.card(s, p, index, cast)

        const front = k.group(root, 'StoryCaptions')
        const plate = k.group(front, 'CaptionPlate', 375, 1196)
        k.rect(plate, 0, 0, 720, 82, '#f2b73d', 41)
        k.rect(plate, 0, 0, 712, 74, shade[cast], 37)
        const caption = k.label(plate, captions[cast][0], 0, 0, 38, 668, '#fffef0', '#1a0c44', 4)
        s.frame(t => {
            const beat = t < SHOT ? 0 : 1, ease = k.calm ? 1 : out((t - beat * SHOT) / .3)
            plate.active = t < HIT
            k.text(caption, captions[cast][beat])
            k.pos(plate, 375, 1196 + 150 * (1 - (beat ? 1 : ease)))
            k.alpha(caption, 255 * ease)
        })
        k.label(front, practice ? 'PRACTICE  ·  NO CREDIT CHANGE' : 'SILOM SPLASH', 375, 59, 34, 710, '#fff1a8', shade[cast], 5)
        const skip = k.group(front, 'SkipStory', 375, 667, 750, 1334)
        const skipText = k.label(skip, 'TAP TO SKIP', 0, 619, 29, 406, '#ffefae', '#080f34', 4)

        let left = false, titled = false
        const leave = () => {
            if (left) return
            left = true
            k.audio.loop(music[cast])
            done()
        }
        const title = () => {
            if (titled) return
            titled = true
            card.setSiblingIndex(p.children.length - 1)
            if (index > 2) { skipText.active = false; return }
            // The title waits for the player. Its scene name tells tools so.
            root.name = 'Intro' + index
            k.remove(skip)
            k.hit(k.group(front, 'EnterFeature', 375, 564, 750, 1128), leave)
            this.prompt('StartBonus', 'TAP TO START', 1212, leave, 51)
        }
        k.hit(skip, () => {
            if (titled) { leave(); return }
            k.audio.loop(music[cast])
            s.jump(TITLE)
        })
        const cues: [number, string][] = [[HIT, 'impact'], [HIT + .05, 'cheer'],
            [HIT + .25, 'pour'], [TITLE, 'win']]
        for (const [time, name] of cues) s.on(time, () => k.sound(name))
        s.on(TITLE, title)
        s.on(TITLE + 3.2, () => k.audio.loop(music[cast]))
        if (k.calm) {
            k.audio.loop(music[cast])
            s.clock = TITLE + 1
            s.draw(true)
            title()
            if (index > 2) k.after(1.4, leave)
            return
        }
        s.draw(true)
        k.tick(dt => {
            if (left) return
            s.clock += dt
            s.draw()
            if (index > 2 && s.clock >= AUTO) leave()
        })
    }

    // The host leaps at the viewer with the whole body in frame.
    private closeup(s: CueSheet, p: Node, cast: number) {
        const k = this.k, c = this.craft
        const gold = c.fountain(p, 'coin', 46, 375, 760, { vx: 520, vy: 1050, life: 1.7, spread: .5, size: 64 })
        const spray = c.fountain(p, cast === 0 ? 'flower' : 'drop', 26, 375, 760, { vx: 600, vy: 900, life: 1.5, spread: .3, size: 58, seed: 60 })
        gold.launch(HIT); spray.launch(HIT + .05)
        s.frame(gold.draw); s.frame(spray.draw)
        const node = k.still(p, cast === 3 ? 'trio-mega' : 'pose-' + who[cast] + '-close', 375, 620, 750, 900)
        s.frame(t => {
            const u = t - HIT
            node.active = u >= 0 && t < TITLE
            if (!node.active) return
            k.scale(node, (.25 + .75 * back(u / .34)) * (1 + .05 * u))
            k.pos(node, 375, 620 + 260 * (1 - out(u / .3)))
            node.angle = 5 * Math.sin(u * 3)
        })
        s.frame(c.flash(p, HIT - .05, .34, .42))
    }

    private card(s: CueSheet, p: Node, index: number, cast: number) {
        const k = this.k, c = this.craft, card = k.group(p, 'TitleCard')
        s.frame(c.rain(card, cast === 0 ? 'flower' : cast === 1 ? 'drop' : 'coin', 12, 40, .22))
        s.frame(cast === 3
            ? c.pose(card, 'trio-super', 375, 470, 700, TITLE, { hop: 12, beat: 1, tilt: 1.4, dy: 60 }).draw
            : c.pose(card, 'pose-' + who[cast] + '-big', 375, 450, 640, TITLE, { hop: 26, beat: 1.2, tilt: 4, dy: 60 }).draw)
        const burst = c.fountain(card, 'star', 24, 375, 870, { vx: 520, vy: 760, life: 1, size: 52 })
        burst.launch(TITLE + .16)
        s.frame(burst.draw)
        const badge = k.group(card, 'FeatureTitle', 375, 888)
        k.img(badge, 'entry' + index, 0, 0, 690, 377)
        const plate = k.img(card, ['red', 'blue', 'green', 'violet'][cast], 375, 1108, 470, 72)
        k.label(plate, lure[index], 0, -1, 37, 410, '#ffffff', shade[cast], 4)
        s.frame(t => {
            const u = t - TITLE
            card.active = u >= 0
            // The wordmark drops from close to the viewer and lands once.
            const land = out(u / .2)
            k.scale(badge, (1.7 - .7 * land) * (1 + .06 * Math.sin(Math.PI * clamp((u - .2) / .24))))
            k.alpha(badge, 255 * clamp(u * 22))
            k.scale(plate, back((u - .34) / .34))
        })
        s.frame(c.flash(card, TITLE + .14, .3, .3))
        return card
    }

    private spray(s: CueSheet, p: Node, kind: string, count: number, x: number, y: number, when: number, o = {}) {
        const f = this.craft.fountain(p, kind, count, x, y, o)
        f.launch(when)
        s.frame(f.draw)
    }

    // A runner crosses the shot with a hop, a lean and a splash at each step.
    private runner(s: CueSheet, p: Node, key: string, width: number, foot: number, path: (t: number) => { x: number, up?: number, tilt?: number, on: boolean, dry?: boolean }, stride = 5.4) {
        const k = this.k, n = k.still(p, key, 0, 0, width)
        const steps = k.calm ? [] : [0, 1, 2, 3, 4, 5].map(() => k.img(p, 'drop', 0, 0, 34, 34))
        s.frame(t => {
            const at = path(t), beat = Math.abs(Math.sin(t * stride)), up = at.up ?? 0
            n.active = at.on
            k.pos(n, at.x, foot - width / 2 - up - 26 * beat)
            k.scale(n, 1 + .035 * (1 - beat), 1 - .035 * (1 - beat))
            n.angle = -(at.tilt ?? 0) + 3.5 * Math.cos(t * stride)
            steps.forEach((d, i) => {
                const f = (t * 2.6 + i / 6) % 1
                d.active = at.on && !at.dry
                k.pos(d, at.x - 40 - 150 * f, foot - 14 - 170 * f * (1 - f) * (1 + i % 3 * .5))
                k.scale(d, 1 - f); d.angle = 60 + 90 * f
            })
        })
        return n
    }

    // Lanterns light one by one as Mali runs. Her water then fills three bowls.
    private mali(s: CueSheet, p: Node) {
        const k = this.k, c = this.craft
        const street = k.group(p, 'Market'), move = c.band(street, 'market', 950, 1180, 420)
        const lamps = [0, 1, 2, 3, 4].map(i => {
            const n = k.group(street, 'Lantern', 0, 0)
            const glow = k.radiance(n, 0, 20, 300, 300, '#ffab3d')
            const body = k.img(n, 'lantern', 0, 0, 104, 150)
            s.on(.35 + i * .44, () => k.sound('lantern'))
            return { n, glow, body, i }
        })
        s.frame(t => {
            street.active = t < SHOT + .5
            const far = 520 * t, gone = 1000 * smooth((t - SHOT) / .5)
            k.pos(street, 0, gone)
            move(far)
            for (const { n, glow, body, i } of lamps) {
                const lit = clamp((t - .35 - i * .44) * 5)
                k.pos(n, 330 + i * 300 - far * .52, 500 + 34 * Math.sin(i * 2.1) - gone)
                n.angle = 5 * Math.sin(t * 3 + i)
                // The street drops away while its lanterns fade where they hang.
                const stay = 1 - clamp((t - SHOT) / .25)
                k.alpha(glow, 150 * lit * stay); k.alpha(body, (110 + 145 * lit) * stay)
                k.scale(body, 1 + .16 * Math.sin(Math.PI * clamp((t - .35 - i * .44) / .3)))
            }
        })
        this.runner(s, p, 'pose-mali-run', 500, LANE + 130, t => ({ on: t < SHOT, x: -200 + 560 * out(t / .8) + 640 * smooth((t - 2.05) / .55) }))
        s.frame(c.rain(p, 'flower', 12, 40, .2))
        // The second shot stays on the bowls.
        const seat = k.group(p, 'Blessing')
        s.frame(t => { seat.active = t >= SHOT + .1 })
        const water = c.pose(seat, 'pose-mali-act', 285, 625, 590, SHOT + .1, { hop: 10, beat: .9, tilt: 2, dx: -420, dy: 0 })
        const places = [[375, 1000, 270], [140, 1090, 230], [610, 1090, 230]]
        places.forEach(([x, y, w], q) => {
            const n = k.group(seat, 'BlessedBowl', x, y), at = SHOT + .35 + q * .12, full = 3.7 + q * .42
            c.tray(n, q, w).fill(0)
            const pile = n.getChildByName('Heap')!
            s.frame(t => {
                k.scale(n, back((t - at) / .36) * (1 + .1 * Math.sin(Math.PI * clamp((t - full) / .4))))
                c.pile(pile, q, w, clamp((t - full) / .6))
            })
            this.spray(s, seat, 'coin', 14, x, y - 60, full + .1, { vx: 170, vy: 700, life: 1.1, seed: q * 20 })
            s.on(full, () => { k.sound('bowl'); k.sound('coin', q / 2) })
        })
        s.on(SHOT + .5, () => k.sound('spray'))
        s.frame(water.draw)
    }

    // Chang outruns the flood, then the wave lifts him over the sky train.
    private chang(s: CueSheet, p: Node) {
        const k = this.k, c = this.craft
        const train = k.group(p, 'SkyTrain')
        for (const x of [-430, -40, 350]) {
            k.rect(train, x, 330, 74, 560, '#1c2c66')
            k.rect(train, x - 22, 330, 12, 560, '#3f59a8')
        }
        k.rect(train, 0, 88, 1230, 30, '#2a3d80')
        k.still(train, 'train', 0, 0, 1220, 900)
        const wall = k.group(p, 'WaveWall')
        for (let i = 0; i < 2; i++) k.img(wall, 'curl', -i * 420, 0, 830, 1070)
        s.frame(t => {
            train.active = t >= SHOT
            k.pos(train, 1420 - 560 * (t - SHOT), 660)
            wall.active = t < SHOT + .4
            k.pos(wall, -330 + 210 * smooth(t / 2) + 900 * smooth((t - 1.9) / .8), 905 + 14 * Math.sin(t * 5))
        })
        this.runner(s, p, 'pose-chang-run', 440, LANE + 50, t => ({ on: t < SHOT, x: 40 + 440 * smooth(t / 1.9) + 620 * smooth((t - 2.1) / .5), tilt: 4 }), 6.4)
        const jump = this.k.still(p, 'pose-chang-super', 0, 0, 560)
        s.frame(t => {
            const u = clamp((t - SHOT - .1) / 2.3)
            jump.active = t >= SHOT + .1
            k.pos(jump, -230 + 640 * u ** .8, 960 - 640 * Math.sin(Math.PI * u * .8))
            jump.angle = 16 - 34 * u
            k.scale(jump, .85 + .3 * u)
        })
        const near = k.group(p, 'NearWater')
        s.frame(c.surf(near, 1120, 520))
        this.spray(s, p, 'drop', 30, 120, 1000, SHOT + .1, { vx: 420, vy: 980, life: 1.3, size: 54, spread: .7 })
        this.spray(s, p, 'coin', 26, 375, 760, 4.1, { vx: 420, vy: 520, life: 1.4, spread: .8 })
        s.on(.4, () => k.sound('trumpet')); s.on(SHOT, () => k.sound('wave')); s.on(3.9, () => k.sound('trumpet')); s.on(1.5, () => k.sound('spray'))
    }

    // Ton clears two gaps in the skyline, then fires until the tank bursts.
    private ton(s: CueSheet, p: Node) {
        const k = this.k, c = this.craft
        const roofs = k.group(p, 'Rooftops'), blocks = [0, 1, 2].map(i => k.img(roofs, 'roof', 0, 0, 980, 372))
        const land = [.95, 1.95], air = (t: number) => land.reduce((h, at) => {
            const u = (t - at + .6) / .6
            return u > 0 && u < 1 ? 4 * u * (1 - u) : h
        }, 0)
        s.frame(t => {
            roofs.active = t < SHOT + .05
            blocks.forEach((n, i) => k.pos(n, 330 + i * 1120 - 1060 * t, 1000 + [0, -70, 30][i]))
        })
        this.runner(s, p, 'pose-ton-run', 470, 1045, t => ({ on: t < SHOT, x: -180 + 500 * out(t / .7) + 640 * smooth((t - 2.15) / .45),
            up: 210 * air(t) + 28 + 72 * smooth((t - .5) / .35) - 100 * smooth((t - 1.5) / .35), tilt: -12 * air(t), dry: air(t) > .05 }))
        land.forEach(at => { s.on(at - .6, () => k.sound('rush')); s.on(at, () => k.sound('medal')) })
        const shot = k.group(p, 'TankShot')
        s.frame(t => { shot.active = t >= SHOT })
        k.img(shot, 'roof', 375, 985, 1080, 410)
        const tank = k.group(shot, 'GoldenTank', 575, 985)
        const glow = k.radiance(tank, 0, -170, 460, 460, '#ffbe3a')
        const body = k.still(tank, 'tank', 0, -170, 350)
        const hits = [3.2, 3.7, 4.2, 4.6]
        hits.forEach((at, i) => {
            const y = 760 + [40, -50, 70, 0][i]
            s.frame(c.ring(shot, 520, y, 130, at + .22, .45, '#d6fbff'))
            this.spray(s, shot, 'drop', 12, 485, y, at + .1, { vx: 260, vy: 460, life: .8, size: 46, seed: i * 9 })
            this.spray(s, shot, 'coin', 6 + 3 * i, 575, 700, at + .24, { vx: 260, vy: 620, life: 1, seed: i * 12, size: 44 })
            s.on(at, () => k.sound('spray')); s.on(at + .22, () => { k.sound('stop' + (i + 1)); k.sound('coin', i / 3) })
        })
        s.frame(t => {
            const last = hits.filter(at => t > at + .22).length, u = t - (hits[last - 1] ?? 99) - .22
            k.scale(tank, back((t - SHOT - .1) / .35))
            k.scale(body, 1 + .045 * last + (u > 0 ? .1 * Math.exp(-u * 9) : 0), 1 + .02 * last - (u > 0 ? .08 * Math.exp(-u * 9) : 0))
            k.alpha(glow, 42 * last)
        })
        s.frame(c.pose(shot, 'pose-ton-act', 195, 800, 420, SHOT, { hop: 5, beat: 2.4, tilt: 1.2, dx: -340, dy: 0 }).draw)
        s.on(HIT - .05, () => k.sound('tank'))
    }

    // The tuk-tuk drives into the parade. The friends join hands on a float.
    private trio(s: CueSheet, p: Node) {
        const k = this.k, c = this.craft
        const street = k.group(p, 'Market'), move = c.band(street, 'market', 950, 1180, 420)
        s.frame(t => { street.active = t < SHOT + .5; k.pos(street, 0, 1000 * smooth((t - SHOT) / .5)); move(760 * t) })
        s.frame(c.rain(p, 'flower', 12, 40, .3))
        const cart = k.still(p, 'tuktuk', 0, 0, 690, 700)
        const loose = k.calm ? [] : [0, 1, 2, 3, 4, 5, 6, 7].map(i => k.img(p, i % 2 ? 'drop' : 'coin', 0, 0, 44, 44))
        s.frame(t => {
            const x = -420 + 800 * out(t / .9) + 900 * smooth((t - 2) / .6)
            cart.active = t < SHOT
            const bump = Math.abs(Math.sin(t * 8))
            k.pos(cart, x, 890 - 12 * bump)
            cart.angle = 3 * Math.sin(t * 4) + 7 * Math.sin(Math.PI * clamp((t - 1.1) / .6))
            loose.forEach((n, i) => {
                const f = (t * 1.5 + i / 8) % 1
                n.active = cart.active
                k.pos(n, x - 240 - 330 * f, 850 - 500 * f * (1 - f) + 260 * f * f)
                k.scale(n, (1 - f * .6) * (i % 2 ? 1 : .2 + .8 * Math.abs(Math.cos(t * 9 + i))), 1 - f * .6)
            })
        })
        s.on(.15, () => k.sound('tuktuk')); s.on(1.4, () => k.sound('trumpet')); s.on(SHOT, () => k.sound('petals'))
        const dais = k.group(p, 'ParadeFloat', 375, 975)
        k.still(dais, 'float', 0, 0, 760, 420)
        const friends = c.pose(p, 'trio-story', 375, 690, 720, SHOT + .25, { hop: 6, beat: 1.2, tilt: .8, dy: 260 })
        s.frame(t => {
            dais.active = t >= SHOT
            k.pos(dais, 375, 975 + 420 * (1 - out((t - SHOT) / .5)) + 6 * Math.sin(t * 3))
        })
        s.frame(friends.draw)
        const orbs = [0, 1, 2].map(q => { const n = k.group(p, 'Power', 0, 0); k.radiance(n, 0, 0, 190, 190, hue[q]); k.img(n, 'medal' + q, 0, 0, 96, 96); return n })
        s.frame(t => orbs.forEach((n, q) => {
            // Each medal rises from the water and joins the hands, below the faces.
            const u = clamp((t - 3.3 - q * .22) / .4), go = smooth((t - 4.25 - q * .08) / .5)
            n.active = u > 0 && go < 1
            k.scale(n, back(u) * (1 - .7 * go))
            k.pos(n, 375 + (q - 1) * 250 * (1 - go), (q === 1 ? 1065 : 1010) - 235 * go - 14 * Math.sin(t * 4 + q))
        }))
        ;[0, 1, 2].forEach(q => s.on(3.3 + q * .22, () => k.sound('medal')))
        s.on(4.4, () => k.sound('rankup'))
    }
}
