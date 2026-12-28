import { Color, Graphics, Node, Sprite, dragonBones } from 'cc'
import { Kit } from './Kit'

const clamp = (t: number) => Math.max(0, Math.min(1, t))
const arc = (u: number) => 4 * u * (1 - u)
const at = (t: number, start: number, span: number) => clamp((t - start) / span)
const out = (u: number) => 1 - (1 - clamp(u)) ** 3
const glide = (u: number) => u * u * (3 - 2 * u)
const pi = Math.PI
const colors = ['#ff4465', '#3aebff', '#3df68c', '#ffb53b']
const shade = ['#680934', '#092c72', '#003a42', '#371774']
const gold = '#fff4a2'
const styles = ['flower', 'bubble', 'coin', 'star'] as const

// A prologue only reads the already selected feature. Its events advance
// on Kit's scene clock and never draw, award or change the game result.
class CueSheet {
    private tracks: ((age: number) => void)[] = []
    private cues: { time: number, act: () => void, played: boolean }[] = []
    ended = false
    frame(fn: (age: number) => void) { this.tracks.push(fn) }
    on(time: number, act: () => void) { this.cues.push({ time, act, played: false }) }
    draw(age: number, calm: boolean) {
        if (this.ended) return
        if (!calm) for (const cue of this.cues) {
            if (age >= cue.time && !cue.played) {
                cue.played = true
                cue.act()
            }
        }
        for (const render of this.tracks) render(age)
    }
}

export class Story {
    constructor(private k: Kit) {}

    open(index: number, done: () => void, powers: readonly number[] = [0,1,2]) {
        const k = this.k, scene = new CueSheet()
        const p = k.group(k.root, 'SilomStory')
        const duration = [3.76, 3.84, 3.92, 3.68][index]
        const solo = index === 3 && powers.length === 1
        const title = ["MALI'S WISH", "CHANG'S WAVE", "TON'S GOLD", solo ? "THE LUCKY MEDAL" : "THE SILOM TRIO"][index]
        const captions = [
            ['Mali catches golden coins', 'Three mystery bowls appear!'],
            ['Chang calls the water', 'A wheel rises from the waves!'],
            ['Ton takes aim', 'The splash locks the gold!'],
            solo ? ['One medal lights up', ['Mali powers up!', 'Chang powers up!', 'Ton powers up!'][powers[0]]] :
                ['Three friends join forces', 'Their powers unite!']
        ][index]
        this.street(scene, p, index)
        this.k.label(p, title, 375, 158, 58, 661, gold, shade[index], 7)
        this.fanfare(scene, p, index)
        const action = k.group(p, 'StoryAction')
        switch (index) {
            case 0: this.mali(scene, action); break
            case 1: this.chang(scene, action); break
            case 2: this.ton(scene, action); break
            case 3: this.trio(scene, action, powers); break
        }

        // Keep captions in front of the foam crest regardless of when a rig mounts.
        const front = k.group(k.root, 'StoryCaptions')
        this.light(front, 375, 1158, 1310, 459, '#020929', 245)
        this.light(front, 375, 1137, 1024, 201, shade[index], 235)
        const caption = k.label(front, captions[0], 375, 1129, 47, 702, '#fffef3', shade[index], 6)
        const skip = k.group(front, 'SkipStory', 375, 667, 750, 1334)
        k.label(skip, 'TAP TO SKIP', 0, 569, 31, 406, '#ffefae', '#080f34', 5)
        const leave = () => {
            if (scene.ended) return
            scene.ended = true
            done()
        }
        k.hit(skip, leave)
        const split = [2.02, 1.78, 2.04, 2.06][index]
        scene.frame(t => {
            const last = k.root.children.length - 1
            if (k.root.children[last] !== front) front.setSiblingIndex(last)
            const first = t < split
            k.text(caption, captions[first ? 0 : 1])
            const ease = glide(clamp(Math.abs(t - split) / .16))
            k.alpha(caption, 255 * ease)
            k.pos(caption, 375, 1129 + (first ? -1 : 1) * (1 - ease) * 16)
        })
        scene.draw(k.calm ? duration - .35 : 0, k.calm)
        k.tick((_, t) => {
            if (scene.ended) return
            if (t >= (k.calm ? 1.25 : duration)) { leave(); return }
            if (!k.calm) scene.draw(t, false)
        })
    }

    // A single expanding reflection bridges the hero gesture and the reveal.
    // The brightest area remains behind the prize, clear of faces and captions.
    private fanfare(s: CueSheet, p: Node, index: number) {
        const k = this.k, when = [2.04, 1.72, 2.78, 2.16][index]
        const ring = k.radiance(p, 375, 824, 618, 379, '#ffe3a2', 1)
        const halo = k.radiance(p, 375, 842, 1140, 491, '#ffe090')
        const glints = Array.from({length: 12}, (_, i) => {
            const n = k.group(p, 'FanLight')
            k.radiance(n, 0, 0, 204, 61, colors[index])
            k.img(n, 'star', 0, 0, 71, 28)
            n.angle = i * 30 + 11
            return n
        })
        s.frame(t => {
            const u = at(t, when, 1.38)
            const rise = out(u)
            k.scale(ring, .16 + 1.37 * rise)
            k.alpha(ring, 161 * arc(Math.sqrt(u)) + 51 * rise)
            k.scale(halo, .09 + 1.21 * rise)
            k.alpha(halo, 113 * arc(u) + 108 * rise)
            glints.forEach((n, i) => {
                const a = n.angle * pi / 180
                const v = at(t, when + i % 3 * .06, 1.21)
                const d = out(v)
                k.pos(n, 375 + Math.cos(a) * 368 * d, 810 - Math.sin(a) * 228 * d)
                k.scale(n, .3 * d + .78 * arc(v))
            })
        })
    }

    private light(p: Node, x: number, y: number, w: number, h: number, tone: string, opacity: number) {
        const n = this.k.img(p, 'glow', x, y, w, h)
        const c = new Color().fromHEX(tone)
        c.a = opacity
        n.getComponent(Sprite)!.color = c
        return n
    }

    private street(s: CueSheet, p: Node, index: number) {
        const k = this.k
        k.rect(p, 375, 667, 750, 1334, shade[index], 0, 148)
        this.light(p, 375, 462, 968, 930, colors[index], 221)
        this.light(p, 375, 481, 614, 650, '#ffffaf', 243)
        this.light(p, 375, 90, 1290, 362, shade[index], 207)
        // Two strands of festival lights recede into Silom Road. The lamps
        // brighten in sequence without moving the camera or the text.
        const wire = k.group(p, 'StringLights')
        const g = wire.addComponent(Graphics)
        g.lineWidth = 3
        g.strokeColor = new Color(255, 212, 125, 233)
        const lamps: Node[] = []
        for (const side of [-1, 1]) {
            g.moveTo(375, -84)
            for (let j = 1; j <= 9; j++) {
                const x = 375 + side * j * 43, y = 84 - 61 * (j / 9) ** 2
                g.lineTo(x, -y)
                const bulb = k.group(p, 'PetalLight', x, y + 5)
                this.light(bulb, 0, 0, 64, 64, j % 2 ? colors[index] : '#ffcf58', 237)
                k.img(bulb, j % 3 ? 'star' : 'flower', 0, 0, j % 3 ? 25 : 40, j % 3 ? 25 : 36)
                lamps.push(bulb)
            }
            g.stroke()
        }
        k.img(p, 'flower', 375, 85, 69, 62)
        const drift = Array.from({length: 12}, (_, j) => k.img(p, j % 3 ? styles[index] : 'star', 0, 0, j % 2 ? 45 : 31, j % 2 ? 43 : 30))
        s.frame(t => {
            lamps.forEach((n, j) => k.scale(n, .74 + .51 * Math.cos(t * 2.84 - j % 9 * .39) ** 6))
            drift.forEach((n, j) => {
                const u = (j * .618 + t * .214) % 1
                n.angle = 36 * j + 120 * u
                k.pos(n, 375 + (j % 2 ? 1 : -1) * (283 + 50 * Math.cos(j + u * 6)), 1118 - u * 918)
                k.alpha(n, 218 * Math.sin(pi * u))
            })
        })
    }

    private hero(s: CueSheet, p: Node, id: number, x: number, y: number, size: number, start: number, pose: string) {
        const k = this.k
        const actor = k.actor(p, id, x, y, size, k.calm ? 'Idle' : pose)
        // A curved float follows the character, hiding the lower cut of the bust.
        const float = k.group(actor, 'FestivalFloat', 0, size * .427)
        const crest = float.addComponent(Graphics)
        k.scale(float, size / 500)
        for (const [offset, ink] of [[-5, '#672411'], [0, '#ffcf25'], [5, '#fff7b3'],
                [9, shade[id]], [14, colors[id]]] as const) {
            crest.fillColor = new Color().fromHEX(ink)
            crest.moveTo(-207, 27 + offset)
            crest.quadraticCurveTo(0, -179 + offset, 207, 27 + offset)
            crest.quadraticCurveTo(0, -41 + offset, -207, 27 + offset)
            crest.close()
            crest.fill()
        }
        for (const side of [-1, 1]) {
            k.img(float, 'flower', 169 * side, -11, 76, 70)
            k.img(float, 'star', 133 * side, 15, 48, 48)
        }
        k.img(float, 'flower', 0, 37, 87, 79)
        s.frame(t => {
            const u = out(at(t, start, .65))
            k.scale(actor, .8 + .2 * u)
            k.alpha(actor, 255 * u)
            k.pos(actor, x, y + 138 * (1 - u))
        })
        return actor
    }

    // Keep a pool of light at the landing site. The crossing glint peaks
    // on contact, then the gold remains visible as the next prize arrives.
    private landing(s: CueSheet, p: Node, x: number, y: number, size: number, hue: string, when: number) {
        const k = this.k
        const pool = k.radiance(p, x, y, size * 2.05, size * 1.66, hue)
        const shine = k.radiance(p, x, y, size * 1.94, size * .19, '#fff5c3')
        s.frame(t => {
            const rise = out(at(t, when - .11, .28))
            const settle = glide(at(t, when + .18, 1.04))
            k.scale(pool, rise * (1 + .12 * settle))
            k.alpha(pool, 203 - 100 * settle)
            k.scale(shine, rise * (1 + .4 * settle))
            k.alpha(shine, 215 * (1 - settle))
        })
    }

    // Tangent-aligned glows overlap along the parabola and keep travelling
    // into the target after impact. No frame history is needed on slow phones.
    private flight(s: CueSheet, p: Node, key: string, size: number, x0: number, y0: number, x1: number, y1: number,
                   lift: number, delay: number, span: number, hue: string, origin?: () => [number,number]) {
        const k = this.k
        const path = k.group(p, 'StoryTrail')
        const tail = Array.from({length: 10}, () => k.radiance(path, 0, 0, 1, 1, hue))
        const core = k.radiance(path, 0, 0, size * 1.92, size * 1.92, hue)
        const item = k.img(path, key, 0, 0, size, size)
        const point = (node: Node, u: number) => k.pos(node, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - lift * arc(u))
        s.frame(t => {
            const raw = (t - delay) / span
            const u = clamp(raw)
            path.active = raw > 0 && raw < 1.57
            if (!path.active) return
            if (origin) {
                // Sample the moving nozzle only once at the point of release.
                ;[x0, y0] = origin()
                origin = undefined
            }
            tail.forEach((n, j) => {
                const v = raw - .054 * (j + .5)
                n.active = v > 0 && v < 1
                if (!n.active) return
                const dx = x1 - x0, dy = y1 - y0 - 4 * lift * (1 - 2 * v)
                const fade = 1 - j / tail.length
                point(n, v)
                n.angle = -Math.atan2(dy, dx) * 180 / pi
                k.scale(n, 34 + Math.hypot(dx, dy) * .22, size * (.2 + .64 * fade))
                k.alpha(n, 147 * fade * out(v * 10) * out((1 - v) * 10))
            })
            point(core, u)
            k.alpha(core, 187 * out(u * 6) * (1 - glide(at(raw, .94, .56))))
            point(item, u)
            const r = out(u * 4) * clamp((1 - u) * 12)
            k.scale(item, key === 'coin' ? r * (.16 + .84 * Math.abs(Math.cos(u * pi * 2))) : r, r)
            item.angle = (1 - u) * (x1 < x0 ? -117 : 117)
        })
        return item
    }

    private mali(s: CueSheet, p: Node) {
        const k = this.k
        const actor = this.hero(s, p, 0, 375, 512, 507, 0, 'Draw')
        const basin = k.img(p, 'bowl0', 375, 777, 391, 295)
        const blossom = k.img(p, 'flower', 375, 849, 83, 76)
        s.on(.68, () => k.pose(actor, 'Catch'))
        for (let i = 0; i < 3; i++) {
            const start = .18 + i * .33
            this.flight(s, p, 'coin', 101, i === 1 ? 706 : 38, 643 + i * 61, 322 + i * 53, 666,
                82 + 21 * i, start, .94, '#ffcf30')
            s.on(start + .94, () => {
                k.sound('coin')
                k.fx(322 + 53 * i, 676, 'star', 5)
            })
        }
        s.frame(t => {
            const caught = [1.12,1.45,1.78].reduce((n, beat) => n + arc(at(t, beat, .29)), 0)
            const hold = out(t / .52) * (1 - glide(at(t, 1.96, .46))) * (1 + .044 * caught)
            k.scale(basin, hold)
            k.scale(blossom, hold)
            blossom.angle = 55 * t
        })
        s.on(2.04, () => {
            k.pose(actor, 'Celebrate')
            k.sound('bowl')
            k.burst('Bloom', 375, 771, 1350)
            k.fx(375, 767, 'flower', 15)
        })
        for (let i = -1; i <= 1; i++) {
            const d = i === 0 ? 222 : 187
            const arrival = 3.00 + .14 * (i + 1)
            this.landing(s, p, 375 + i * 219, i ? 860 : 929, d, '#ffbe45', arrival - .19)
            const bowl = k.img(p, 'bowl', 375, 790, d, d * .97)
            const light = k.img(p, 'star', 375, 790, 74, 74)
            s.frame(t => {
                const u = glide(at(t, arrival - .98, .98))
                const x = 375 + i * out(u) * 219
                const y = 775 + (i ? 66 : 117) * u - (i ? 96 : 44) * arc(u)
                k.pos(bowl, x, y)
                bowl.angle = -i * 15 * arc(u)
                k.scale(bowl, out(u))
                k.pos(light, x + d * .32, y - 46)
                k.scale(light, u * Math.sin(pi * at(t, arrival - .37, .83)))
            })
            s.on(arrival, () => k.sound('bubble'))
        }
    }

    private chang(s: CueSheet, p: Node) {
        const k = this.k
        const actor = this.hero(s, p, 1, 375, 500, 536, 0, 'Ready')
        s.on(.54, () => k.pose(actor, 'Cast'))
        s.on(.81, () => {
            k.sound('spray')
            k.burst('Wave', 375, 562)
        })
        const center = this.light(p, 375, 801, 639, 543, '#69edff', 243)
        this.landing(s, p, 375, 832, 456, '#55ddff', 2.94)
        const wheel = k.group(p, 'RisingWheel', 375, 817)
        k.img(wheel, 'wheel', 0, 0, 438, 438)
        k.img(wheel, 'flower', 0, 0, 103, 94)
        for (let i = 0; i < 12; i++) {
            const a = i * pi / 6
            const x = Math.sin(a) * 144, y = -Math.cos(a) * 144
            const sector = k.img(wheel, 'star', x, y, 42, 42)
            s.frame(t => {
                const beat = at(t, 1.83 + ((12-i)%12)*.117, .57)
                k.scale(sector, .7 + .88 * arc(beat))
                sector.angle = 90 * beat
            })
            if (i % 2) continue
            const side = i % 4 ? 1 : -1
            this.flight(s, p, 'bubble', 46 + (i % 4) * 12, 375 + side * 301, 962, 375 + x, 817 + y,
                119 + 20 * (i % 5), .81 + .059 * i, .96, '#66ecff')
        }
        s.on(1.78, () => {
            k.pose(actor, 'Triumph')
            k.sound('wheel')
            k.fx(375, 790, 'water', 16)
        })
        s.on(3.18, () => {
            k.sound('bowl')
            k.fx(375, 842, 'star', 7)
        })
        s.frame(t => {
            const u = out(at(t, 1.68, 1.25))
            const turn = out(at(t, 1.71, 1.62))
            k.pos(wheel, 375, 836 + 134 * (1 - u))
            k.scale(wheel, u * (.94 + .08 * glide(at(t, 2.55, .76))))
            k.scale(center, out(at(t, 1.02, .81)))
            wheel.angle = (1 - turn) * 261
        })
    }

    private ton(s: CueSheet, p: Node) {
        const k = this.k
        const actor = this.hero(s, p, 2, 276, 510, 482, 0, 'Ready')
        const gun = actor.getComponentInChildren(dragonBones.ArmatureDisplay)?.armature()?.getBone('Stream')
        const tip = (): [number,number] => {
            if (!gun) return [419, 612]
            const m = gun.globalTransformMatrix
            return [276 + 482 * m.tx / 640, 510 + 482 * m.ty * (dragonBones.DragonBones.yDown ? 1 : -1) / 640]
        }
        s.on(.43, () => k.pose(actor, 'Cast'))
        s.on(.67, () => k.sound('spray'))
        for (let i = 0; i < 3; i++) {
            const target = k.group(p, 'LockTarget', 612, 407 + i * 145)
            const aura = k.radiance(target, 0, 0, 272, 272, '#ffce47')
            const ring = k.img(target, 'ring', 0, 0, 157, 157)
            const coin = k.img(target, 'coin', 0, 0, 125, 125)
            const mark = k.img(target, 'star', -40, -43, 82, 82)
            const strike = 1.25 + .31 * i
            this.flight(s, p, 'bubble', 52, 419, 612, 612, 407 + i * 145, 51, .67 + i * .25, .58 + .06 * i, '#58ffff', tip)
            s.on(strike, () => {
                k.sound(['stop1','stop3','stop5'][i])
                k.burst('Bloom', 612, 407 + 145 * i)
            })
            s.frame(t => {
                const hit = out(at(t, strike, .32))
                const drift = at(t, 2.16 + i * .11, .87)
                const u = glide(drift)
                // Keep the arc clear of Ton's head as the three locks settle.
                const travel = i === 0 ? glide(at(drift, .28, .72)) : u
                k.pos(target, 612 + (163 + 212 * i - 612) * travel, 407 + 145 * i + (480 - i * 145) * (i===0 ? out(drift) : u))
                k.scale(target, out(at(t, .05 + i * .08, .34)) * (1 + .36 * u))
                k.alpha(ring, 90 + 165 * hit)
                k.scale(aura, hit * (.95 + .26 * arc(drift)))
                k.scale(coin, hit * (.16 + .84 * Math.abs(Math.cos(pi * 2 * u))), hit)
                k.scale(mark, hit * (.36 + .64 * arc(drift) + .53 * arc(at(t, 3.04 + i * .13, .54))))
            })
        }
        s.on(2.16, () => { k.pose(actor, 'Boost'); k.sound('rush') })
        s.on(3.25, () => {
            k.sound('impact')
            k.fx(375, 907, 'star', 13)
        })
        s.frame(t => k.pos(actor, 276 + 99 * glide(at(t, 2.18, .89)), 510 + 138 * (1 - out(t / .65))))
    }

    private trio(s: CueSheet, p: Node, powers: readonly number[]) {
        const k = this.k
        const trio = powers.length === 3
        const order = trio ? [0,2,1] : [powers[0]]
        const focus = this.light(p, 375, 817, 604, 510, '#ffdd5f', 253)
        const actors = order.map((i, j) => {
            const side = trio ? i - 1 : 0
            const actor = this.hero(s, p, i, 375 + side * 205, side ? 551 : 444, trio ? (side ? 303 : 366) : 496,
                .12 + j * .25, 'Invite')
            s.on(1.19 + j * .24, () => {
                k.pose(actor, ['Cast','Draw','Boost'][i])
                k.sound('bubble')
            })
            return actor
        })
        for (let i = 0; i < 3; i++) {
            const medal = k.img(p, 'medal' + i, 156 + i * 219, 856, 178, 178)
            const active = powers.includes(i)
            if (active) this.flight(s, p, 'star', 48, 156 + i * 219, 856, 375, 815,
                91, 1.35 + i * .116, .78, colors[i])
            s.frame(t => {
                const arrival = out(at(t, .09 + i * .21, .55))
                const u = glide(at(t, 1.35 + i * .116, .78))
                k.scale(medal, arrival * (1 - u))
                k.alpha(medal, active ? 255 : 74)
                k.pos(medal, 375 + (i - 1) * 219 * (1 - u), 856 - 41 * u - 91 * arc(u))
                medal.angle = (1 - arrival) * 63 * (i - 1)
            })
        }
        const seal = k.group(p, 'PowerSeal', 375, 878)
        for (const i of order) {
            const side = trio ? i - 1 : 0
            const node = k.group(seal, 'UnlockedPower')
            const d = trio ? (side ? 199 : 230) : 297
            this.landing(s, node, 0, 0, d, colors[i], 2.72 + side * .2)
            k.img(node, 'ring', 0, 0, d*1.21, d*1.21)
            k.img(node, 'medal'+i, 0, 0, d, d)
            const glint = k.img(node, 'star', 0, 0, 88, 88)
            s.frame(t => {
                const open = out(at(t, 2.18, 1.08))
                k.pos(node, side * 208 * open, side ? -38 * open : 0)
                const sweep = at(t, 2.54 + side*.22, .93)
                const angle = pi * (.86 - sweep * .76)
                k.pos(glint, d * .49 * Math.cos(angle), -d * .49 * Math.sin(angle))
                k.scale(glint, arc(sweep))
            })
        }
        s.on(2.18, () => {
            actors.forEach(n => k.pose(n, 'Triumph'))
            k.sound('impact')
            k.fx(375, 858, 'star', 12)
            k.burst('Bloom', 375, 853, 1440)
        })
        s.frame(t => {
            k.scale(focus, out(at(t, 1.65, .77)))
            k.scale(seal, out(at(t, 2.15, .86)))
        })
    }
}
