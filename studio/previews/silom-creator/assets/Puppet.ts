// The acting of a painted pose. Pure arithmetic: SilomCast turns these numbers
// into DragonBones offsets, and the pose lab draws the same ones in a page.
type Bone = [string, number, number, number, number, number]
export type PoseRig = { w: number, h: number, cell: number, bones: Bone[], grid: string, quads: string, skin: string }
// Amounts are radians. `same` swings both arms one way instead of mirrored.
type Acting = { beat: number, chest: number, head: number, arm: number, fore: number, leg: number, foot: number, same?: boolean, wind: number, gust: number }
const base: Acting = { beat: 2.7, chest: .035, head: .06, arm: .09, fore: .15, leg: .035, foot: .08, wind: .07, gust: 2.4 }
const acting: Record<string, Partial<Acting>> = {
    act: { arm: .055, fore: .07, leg: .02, foot: .03 },
    big: { beat: 4.3, chest: .045, head: .075, arm: .14, fore: .2, leg: .07, foot: .14, wind: .09 },
    close: { beat: 3.4, chest: .03, head: .06, arm: .055, fore: .07, leg: .09, foot: .16, wind: .11, gust: 4 },
    dance: { beat: 3.2, chest: .06, head: .085, arm: .15, fore: .22, leg: .06, foot: .1, same: true, wind: .1 },
    nice: { beat: 2.9, chest: .03, head: .055, arm: .035, fore: .03, leg: .07, foot: .12 },
    run: { beat: 5.4, chest: .045, head: .05, arm: .2, fore: .2, leg: .17, foot: .26, same: true, wind: .13, gust: 7 },
    super: { beat: 3.1, chest: .03, head: .055, arm: .07, fore: .11, leg: .035, foot: .05, wind: .12, gust: 4 },
    mega: { beat: 3.8, chest: .035, head: .07, arm: .09, fore: .13, leg: .05, foot: .08, wind: .09 },
    story: { beat: 2.6, chest: .022, head: .055, arm: .02, fore: .03, leg: 0, foot: 0, wind: .07 },
    spirit: { beat: 6, chest: .05, head: .06, arm: .2, fore: .2, leg: .2, foot: .16, same: true, wind: .12, gust: 6 },
    tuktuk: { beat: 5, chest: .035, head: .07, arm: .08, fore: .1, wind: .13, gust: 7 },
}
// Particular limbs that tell the story of one picture.
const solo: Record<string, Record<string, number>> = {
}
const rnd = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 9631.7; return s - Math.floor(s) }
const soft = new Set(['hair', 'sash', 'drape', 'tassel', 'garland', 'pendant', 'ear'])
const PI = Math.PI

export class Puppet {
    // Per bone: turn, stretch across, stretch down, shift right, shift down.
    readonly out: Float32Array
    private act: Acting
    private parts: { kind: string, side: number, link: number, who: number, own?: number }[]
    private sway: Float32Array
    private speed: Float32Array
    private world: Float32Array
    private age = 0
    private kick = 0
    private blinkAt: number
    private twice = false
    private rig: PoseRig
    private name: string
    private seed: number

    // Plain fields, so that Node can strip the types for the pose lab.
    constructor(rig: PoseRig, name: string, seed = 1) {
        this.rig = rig; this.name = name; this.seed = seed
        const n = rig.bones.length
        this.out = new Float32Array(n * 5)
        this.sway = new Float32Array(n)
        this.speed = new Float32Array(n)
        this.world = new Float32Array(n)
        this.act = { ...base, ...acting[name.split('-').pop()!] }
        this.blinkAt = .9 + rnd(seed)
        this.parts = rig.bones.map(([key]) => {
            const [, who = '', word, side = '', link = '0'] = /^(mali|chang|ton)?([a-z]+?)([LR]?)(\d*)$/.exec(key)!
            return { kind: word === 'arms' ? 'arm' : word, side: side === 'L' ? -1 : side === 'R' ? 1 : 0, link: +link || 1,
                who: ['', 'mali', 'chang', 'ton'].indexOf(who), own: solo[name]?.[key] }
        })
    }
    // A shot, a throw or a landing runs through the whole body once.
    hit(power = 1) { this.kick = Math.max(this.kick, power) }

    // `ax` and `turn` describe how the picture itself was moved in this frame.
    step(dt: number, ax = 0, turn = 0) {
        dt = Math.min(dt, .05)
        const t = this.age += dt, a = this.act, o = this.out
        this.kick *= Math.exp(-dt * 6.5)
        const jolt = this.kick * Math.cos(this.kick * 9)
        let blink = (t - this.blinkAt) / .19
        if (blink > 1) {
            this.twice = !this.twice && rnd(t) > .7
            this.blinkAt = t + (this.twice ? .1 : 1.8 + 2.6 * rnd(t + this.seed)); blink = 0
        }
        const lid = blink > 0 ? Math.min(1, 1.5 * Math.sin(PI * Math.min(1, blink))) : 0
        for (let i = 0; i < this.parts.length; i++) {
            const { kind, side, link, who, own } = this.parts[i], parent = this.rig.bones[i][1]
            const beat = t * a.beat + who * 1.15, wave = Math.sin(beat)
            const mirror = a.same ? 1 : -side || 1
            let r = 0, sx = 1, sy = 1, dx = 0, dy = 0
            switch (kind) {
                case 'hip': case 'cart': r = (own ?? a.chest * .35) * wave; break
                case 'chest': r = a.chest * Math.sin(beat - .35) - .05 * jolt; sy = 1 + .012 * Math.sin(t * 2.6 + who) - .03 * jolt; sx = 2 - sy; break
                case 'head': r = a.head * Math.sin(beat - .95) - a.chest * .5 * wave + .07 * jolt; dy = -2.5 * Math.sin(beat * 2 - .6); break
                case 'arm': r = (own ?? a.arm) * mirror * Math.sin(beat - .6 + (a.same ? side * PI / 2 : 0)) - .1 * jolt * (side || 1); break
                case 'fore': case 'watch': r = (own ?? a.fore) * mirror * Math.sin(beat - 1.25 + (a.same ? side * PI / 2 : 0)) - .13 * jolt * (side || 1); break
                case 'leg': case 'shin': r = (own ?? a.leg) * (side || 1) * Math.sin(beat + .4) * (a.same ? side || 1 : 1) * (this.name.endsWith('run') ? side : 1); break
                case 'foot': r = (own ?? a.foot) * (side || 1) * Math.sin(beat - .3); break
                case 'gun': r = (own ?? .06) * Math.sin(beat - 1.6) - .16 * jolt * (side || 1); dx = -13 * this.kick * (side || 1) * (side ? 0 : 1); dy = side ? 10 * this.kick : 5 * this.kick; break
                case 'bowl': case 'cup': r = (own ?? .06) * Math.sin(beat - 1.5) + .06 * jolt; break
                case 'trunk': r = (.055 + .025 * link) * Math.sin(t * 3.1 - link * .85 + who) - .1 * jolt; break
                case 'ring': r = .02 * Math.sin(t * 2.1); sx = 1 + .012 * Math.sin(t * 2.6); sy = 2 - sx; break
                case 'wheel': dy = 3 * Math.sin(t * 19 + i); break
                case 'hands': sx = sy = 1 + .06 * Math.sin(t * 7); break
                // Water runs along its chain, away from the source.
                case 'water': case 'spray':
                    r = (.04 + .03 * link) * Math.sin(t * 7.5 - link * 1.5 + i) - (link < 2 && parent >= 0 ? .7 * this.world[parent] : 0); sx = 1 + .05 * Math.sin(t * 9 - link * 1.7) + .1 * this.kick; sy = 1 + .07 * Math.sin(t * 8.3 - link * 1.4) + .12 * this.kick; break
                case 'wave': r = .035 * Math.sin(t * 3.4 - link * 1.2); dx = 5 * Math.sin(t * 2.7 - link); dy = 6 * Math.sin(t * 3.4 - link * 1.3); break
                case 'eye': sy = 1 - .93 * lid; sx = 1 + .05 * lid; break
                case 'mouth': sy = 1 + .1 * Math.sin(t * 9.5 + who) * (.5 + .5 * Math.sin(t * 1.9 + who)) + .14 * this.kick; sx = 1 - .3 * (sy - 1); break
                case 'bit': r = .35 * Math.sin(t * 1.9 + i * 2.1); dx = 5 * Math.sin(t * 1.3 + i * 1.7); dy = 11 * Math.sin(t * 1.7 + i * 2.4); sx = sy = 1 + .07 * Math.sin(t * 3 + i); break
            }
            if (soft.has(kind)) {
                // Hair, cloth and ears hang from their parent and arrive late.
                const drop = kind === 'ear' ? .3 : 1, breeze = kind === 'ear'
                    ? (side || 1) * (.05 * Math.sin(t * 2.4 + who) + .13 * Math.max(0, Math.sin(t * 1.15 + who)) ** 6 * Math.sin(t * 15))
                    : a.wind * (.6 + .4 * link) * Math.sin(t * a.gust - link * 1.15 + i * .6)
                const goal = breeze - drop * .75 * (parent < 0 ? 0 : this.world[parent])
                const stiff = kind === 'ear' ? 190 : 95 / (.7 + .3 * link), damp = kind === 'ear' ? 13 : 8.5
                const push = Math.max(-26, Math.min(26, ax * .011 + turn * .8)) * (kind === 'tassel' || kind === 'pendant' ? 1 : .8)
                this.speed[i] += dt * (stiff * (goal - this.sway[i]) - damp * this.speed[i] + push + 9 * jolt * (link % 2 ? 1 : -1))
                this.sway[i] = Math.max(-.6, Math.min(.6, this.sway[i] + dt * this.speed[i]))
                r = this.sway[i]
            }
            this.world[i] = r + (parent < 0 ? 0 : this.world[parent])
            o[i * 5] = r; o[i * 5 + 1] = sx; o[i * 5 + 2] = sy; o[i * 5 + 3] = dx; o[i * 5 + 4] = dy
        }
    }
}

const bytes = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))
// Opens the packed grid: points, corners of each cell and up to four weights.
export function unpack(rig: PoseRig) {
    const grid = bytes(rig.grid), quads = new Uint16Array(bytes(rig.quads).buffer), skin = bytes(rig.skin)
    const points: number[] = [], triangles: number[] = [], weights: number[][] = []
    for (let i = 0; i < grid.length; i += 2) points.push(Math.min(rig.w, grid[i] * rig.cell), Math.min(rig.h, grid[i + 1] * rig.cell))
    for (let i = 0; i < quads.length; i += 4) {
        const [a, b, c, d] = [quads[i], quads[i + 1], quads[i + 2], quads[i + 3]]
        triangles.push(a, b, c, b, d, c)
    }
    for (let i = 0; i < skin.length;) { const n = skin[i++]; weights.push(Array.from(skin.subarray(i, i += 2 * n))) }
    return { points, triangles, weights }
}
