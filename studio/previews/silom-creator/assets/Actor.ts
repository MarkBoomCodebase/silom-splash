// The acting of a jointed character. Pure arithmetic: SilomCast hands these
// numbers to DragonBones, and actor-lab.mjs draws the same ones in a page.
// Angles are degrees. An arm hangs at 0, points right at 90 and up at 180.
export type Joint = { name: string, parent?: string, transform?: { x?: number, y?: number } }
type Pose = typeof rest
const rest = {
    lift: 0, hx: 0, hy: 8, spin: 0, squash: 0, chest: 0, head: 0, headUp: 0, headSize: 1,
    aN: -12, eN: 14, wN: 0, aF: 14, eF: 14, wF: 0,          // near arm, far arm: shoulder, elbow, wrist
    nx: 0, ny: 0, na: 0, fx: 0, fy: 0, fa: 0, free: 0,       // feet: right, up, toe down. free = off the ground
    hold: 0, tilt: 0, tiltF: 0,                              // carried prop: absolute angle
    reach: 0, rx: 0, ry: 0,                                  // far hand holds a point of the near prop
    trunk: 28, curl: 26,
}
const JOY = 0, LAUGH = 1, SMILE = 2, WOW = 3, FOCUS = 4, WINK = 5
const PI = Math.PI, RAD = PI / 180
const sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min
const clip = (t: number) => max(0, min(1, t))
const ease = (t: number) => { t = clip(t); return t * t * (3 - 2 * t) }
const span = (t: number, a: number, b: number) => ease((t - a) / (b - a))
const bump = (t: number, a: number, b: number) => t > a && t < b ? sin(PI * (t - a) / (b - a)) : 0
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const rnd = (n: number) => { const s = sin(n * 91.7 + 13.1) * 9631.7; return s - Math.floor(s) }

// One jump: crouch, spring, float, land. Returns height and body squash.
function leap(p: Pose, v: number, high: number) {
    const down = bump(v, 0, .24), air = clip((v - .2) / .52), land = bump(v, .7, .98)
    p.lift = air > 0 && air < 1 ? high * 4 * air * (1 - air) : 0
    p.hy = 10 + 62 * down + 50 * land
    p.squash = -.05 * down + .07 * bump(v, .2, .4) - .06 * land
    return { down, land, air: bump(v, .2, .76) }
}
function gait(p: Pose, t: number, rate: number, stride: number, high: number) {
    const f = (t * rate) % 1
    ;[f, (f + .5) % 1].forEach((v, far) => {
        let x, y, a
        if (v < .4) { const s = v / .4; x = mix(stride, -stride, s); y = 0; a = 38 * ease((s - .55) / .45) }
        else { const s = (v - .4) / .6; x = -stride * cos(PI * s) + stride * .18 * sin(PI * s); y = high * sin(PI * s) ** .8; a = mix(48, -16, ease(s * 1.25)) }
        if (far) { p.fx = x; p.fy = y; p.fa = a } else { p.nx = x; p.ny = y; p.na = a }
    })
    const beat = sin(4 * PI * (f - .02))
    p.lift = 15 * max(0, -beat); p.hy = 20 + 13 * beat; p.squash = -.022 * beat
    return 2 * PI * f
}

type Act = (p: Pose, t: number, who: number, a: Actor) => number | void
// `t` is the time since the act began. Each act returns a face.
const acts: Record<string, Act> = {
    idle(p, t, who) {
        const s = sin(t * 2.6), sway = sin(t * 1.3)
        p.hx = 7 * sway; p.hy = 12 + 5 * s; p.chest = 2.5 * sway; p.head = 5 * sin(t * 1.3 - .7); p.headUp = 2 * s
        p.aN = -18 - 5 * s; p.eN = 24 + 8 * sin(t * 2.6 - .8); p.aF = 18 + 5 * s; p.eF = 26 + 8 * sin(t * 2.6 - .8)
        if (who === 1) { p.trunk = 46 + 14 * sin(t * 1.7); p.curl = 30 + 10 * sin(t * 1.7 - .8) }
        return t % 5 > 3.8 ? SMILE : JOY
    },
    run(p, t, who) {
        const w = gait(p, t, [1.95, 2.15, 2][who], [82, 62, 88][who], [70, 58, 92][who])
        p.spin = [7, 9, 12][who]; p.chest = 4 + 4 * sin(w); p.head = -6 + 4 * sin(2 * w - .8); p.headUp = 5 * sin(2 * w - 1)
        const s = sin(w)
        if (who === 0) { p.aN = -112 + 8 * sin(2 * w); p.eN = -46 + 10 * sin(2 * w - .6); p.tilt = -12 + 10 * sin(2 * w - .5); p.aF = 34 + 46 * s; p.eF = 82 + 18 * s }
        else if (who === 1) { p.aN = -74 + 26 * s; p.eN = -18 + 20 * sin(w - .7); p.aF = 76 + 26 * s; p.eF = 26 + 20 * sin(w - .7); p.trunk = 128 + 12 * sin(2 * w); p.curl = 14 + 8 * sin(2 * w - .8) }
        else { p.aN = -14 - 26 * s; p.eN = 70 - 12 * s; p.tilt = -14 + 9 * sin(2 * w); p.aF = 20 + 56 * s; p.eF = 88 + 14 * s }
        return who === 2 ? FOCUS : t % 1.8 > 1.1 ? LAUGH : JOY
    },
    // Clears a gap: one leg reaches, one trails, the arms fly up.
    vault(p, t, who) {
        const u = clip(t / .6)
        p.free = 1; p.spin = mix(-12, 16, u); p.fx = mix(64, 104, u); p.fy = 74 - 62 * u; p.fa = -14; p.nx = -98; p.ny = 62 + 26 * sin(PI * u); p.na = 58
        p.aN = mix(-60, -118, ease(u * 2)); p.eN = -26; p.aF = mix(60, 138, ease(u * 2)); p.eF = 22; p.tilt = who === 2 ? -34 : 0; p.head = -8
        p.trunk = 140; p.curl = 10
        return u < .7 ? WOW : LAUGH
    },
    jump(p, t, who) {
        const v = (t / 1.12) % 1, side = Math.floor(t / 1.12) % 2 ? -1 : 1, { down, land, air } = leap(p, v, 54), up = span(v, .14, .34) * (1 - span(v, .74, .96))
        p.aN = mix(-24 + 60 * down, -136 + 12 * sin(t * 15), up); p.eN = mix(34, -12 - 16 * sin(t * 15), up)
        p.aF = mix(24 - 60 * down, (who === 1 ? 88 : 152) - 12 * sin(t * 15), up); p.eF = mix(34, (who === 1 ? 24 : 12) + 16 * sin(t * 15), up)
        p.nx = -16 - 22 * air; p.fx = 16 + 22 * air; p.ny = 48 * air; p.fy = 26 * air; p.na = 34 * air; p.fa = 26 * air
        p.spin = 7 * side * air; p.chest = -3 * side * air + 5 * down; p.head = 9 * down - 8 * air * side; p.headUp = 9 * land
        p.trunk = mix(40, 150, up); p.curl = mix(30, 12, up); if (who === 2) p.tilt = mix(0, -62, up)
        return air > .15 ? LAUGH : JOY
    },
    // A ramwong step: the hips lead, one hand rises as the other opens.
    dance(p, t, who) {
        const w = t * 5.2, s = sin(w), h = sin(w * .5), c = .5 + .5 * h, step = max(0, sin(w + PI / 2)), step2 = max(0, -sin(w + PI / 2))
        p.hx = 24 * s; p.hy = 26 - 14 * abs(cos(w)); p.spin = -5 * s; p.chest = 9 * s; p.head = -11 * sin(w - .5); p.headUp = 6 * abs(cos(w))
        p.nx = -22; p.fx = 24; p.ny = 26 * step; p.fy = 26 * step2; p.na = 24 * step; p.fa = 24 * step2
        p.aN = mix(-44, -128, c); p.eN = mix(-52, -24, c) + 14 * sin(w - .8); p.wN = -26 * sin(w - 1)
        p.aF = mix(who === 1 ? 92 : 128, 44, c); p.eF = mix(24, 52, c) - 14 * sin(w - .8); p.wF = 26 * sin(w - 1)
        p.trunk = 104 + 40 * s; p.curl = 18 + 16 * sin(w - .9); if (who === 2) p.tilt = -40 + 14 * s
        return t % 3.6 > 2.7 ? WINK : t % 1.8 > .9 ? LAUGH : JOY
    },
    // Balances on a moving board.
    surf(p, t, who) {
        const s = sin(t * 3.1), q = sin(t * 4.7 + 1)
        p.hx = 10 * s; p.hy = 36 + 9 * q; p.tilt = who === 2 ? -56 : 0; p.spin = 7 * s; p.chest = -9 * s; p.head = 6 * s + 3 * q
        p.nx = -46; p.fx = 50; p.aN = -92 + 20 * s; p.eN = -14 + 16 * sin(t * 3.1 - .8); p.aF = 92 + 20 * s; p.eF = 14 + 16 * sin(t * 3.1 - .8)
        p.trunk = 142 + 14 * q; p.curl = 12 + 9 * sin(t * 4.7)
        return t < .5 ? WOW : t % 1.6 > .9 ? LAUGH : JOY
    },
    // Lies along the flight like a small superhero.
    soar(p, t) {
        const s = sin(t * 7), kick = sin(t * 13)
        p.free = 1; p.spin = 34 + 4 * sin(t * 3); p.chest = 6; p.head = -30; p.nx = -24; p.fx = 8; p.ny = 26 + 22 * kick; p.fy = 26 - 22 * kick; p.na = 44; p.fa = 44
        p.aN = 82 + 5 * s; p.eN = 4; p.aF = 142 + 5 * s; p.eF = 14; p.trunk = 122 + 10 * s; p.curl = 8
        return t % 1.4 > .8 ? LAUGH : WOW
    },
    // Bursts out of the water toward the viewer. The whole picture grows; the
    // limbs keep their own size. Chang sits in the swim ring, so no legs show.
    close(p, t, who) {
        const g = ease(t / .34), s = sin(t * 6), w = sin(t * 3.4)
        p.free = 1; p.spin = 4 * w; p.head = -5 * sin(t * 3.4 - .7); p.chest = 3 * w; p.headUp = 5 * abs(s)
        p.nx = -26; p.fx = 30; p.ny = 26 + 12 * s; p.fy = 40 - 12 * s; p.na = 26; p.fa = 20
        if (who === 0) { p.aN = mix(-20, -104, g) + 6 * s; p.eN = -34 + 8 * sin(t * 6 - .7); p.tilt = -8 + 6 * w; p.aF = mix(20, 122, g) - 8 * s; p.eF = 20 - 12 * sin(t * 6 - .8) }
        else if (who === 1) { p.aN = mix(-20, -88, g) + 9 * s; p.eN = -36 + 14 * sin(t * 6 - .8); p.aF = mix(20, 88, g) - 9 * s; p.eF = 36 - 14 * sin(t * 6 - .8) }
        else { p.aN = 50 + 4 * s; p.eN = 36; p.tilt = -8 + 6 * w; p.aF = mix(20, 124, g) - 8 * s; p.eF = 18 - 12 * sin(t * 6 - .8) }
        p.trunk = 138 + 12 * s; p.curl = 12
        return t % 1.5 > 1 ? JOY : LAUGH
    },
    // Sits in the tuk-tuk. Only the upper body shows.
    ride(p, t, who) {
        const b = abs(sin(t * 8)), s = sin(t * 5 + who)
        p.hy = 6 + 10 * b; p.chest = 5 * s; p.head = -6 * sin(t * 5 + who - .7); p.headUp = 6 * b
        if (who === 0) { p.aN = -128 + 14 * s; p.eN = -20 + 24 * sin(t * 9); p.tilt = -20 + 20 * s; p.aF = 128 + 10 * s; p.eF = 20 }
        else if (who === 1) { p.aN = -92 + 10 * sin(t * 9); p.eN = -46; p.aF = 92 - 10 * sin(t * 9); p.eF = 46; p.trunk = 146 + 12 * s; p.curl = 10 }
        else { p.aN = 52 + 5 * s; p.eN = 34; p.aF = 62 - 5 * s; p.eF = 26; p.chest = 5 + 2 * s }
        return who === 2 ? (t % 2 > 1.2 ? LAUGH : JOY) : LAUGH
    },
    // Mali with the full bowl, ready to give a blessing.
    offer(p, t) {
        const s = sin(t * 2.8)
        p.hx = 9 * s; p.hy = 14 + 5 * abs(s); p.chest = 4 + 3 * s; p.head = 7 * sin(t * 2.8 - .7)
        p.aN = 34 + 4 * s; p.eN = 58 - 5 * s; p.tilt = 5 * s; p.reach = 1; p.rx = 62; p.ry = 18; p.nx = -8; p.fx = 12
        return t % 3 > 2.2 ? WINK : SMILE
    },
    // Ton takes aim with both hands.
    aim(p, t) {
        const s = sin(t * 3.2)
        p.nx = -42; p.fx = 48; p.hy = 26 + 4 * s; p.hx = -8; p.spin = 3; p.chest = 5 + s; p.head = 4 + 2 * s
        p.aN = 56 + 2 * s; p.eN = 36; p.tilt = -4 + 2 * s; p.reach = 1; p.rx = 128; p.ry = -16
        return FOCUS
    },
    // Floats in the swim ring.
    float(p, t) {
        const s = sin(t * 2.1)
        p.hy = 6 + 5 * s; p.spin = 4 * s; p.head = 7 * sin(t * 2.1 - .8); p.aN = -70 + 14 * sin(t * 4.2); p.eN = -24 + 12 * sin(t * 4.2 - .7); p.aF = 70 - 14 * sin(t * 4.2); p.eF = 24 - 12 * sin(t * 4.2 - .7)
        p.trunk = 130 + 16 * s; p.curl = 14 + 10 * sin(t * 2.1 - .9)
        return t % 4 > 2.8 ? WINK : JOY
    },
    // Arms round the neighbours, swaying together.
    parade(p, t, who) {
        const w = t * 4.2, s = sin(w), b = abs(cos(w))
        p.hx = 16 * s; p.hy = 20 - 12 * b; p.chest = 5 * s; p.head = 8 * sin(w - .5); p.headUp = 5 * b
        p.aN = who === 1 ? -92 + 10 * s : -98 + 12 * s; p.eN = -28 + 12 * sin(w - .7); p.aF = who === 1 ? 92 + 10 * s : 98 + 12 * s; p.eF = 28 + 12 * sin(w - .7)
        p.tilt = who === 2 ? -58 + 10 * s : 8 * s; p.tiltF = 10 + 7 * s; p.trunk = 140 + 12 * s; p.curl = 12
        return t % 2.4 > 1.4 ? LAUGH : JOY
    },
}
// Short performances. They return to the loop that was playing.
const shots: Record<string, { time: number, act: Act }> = {
    // The bowl dips, swings through and lets the water go at .3 s.
    pour: { time: .8, act(p, t) {
        const back = bump(t, 0, .32), go = span(t, .18, .36) * (1 - span(t, .56, .8))
        p.aN = 34 - 82 * back + 62 * go; p.eN = 58 - 30 * back - 34 * go; p.tilt = -26 * back + 98 * go; p.reach = 0; p.aF = 30 + 74 * go; p.eF = 44
        p.hx = -20 * back + 26 * go; p.hy = 20 + 24 * back; p.chest = -9 * back + 14 * go; p.head = -8 * back + 8 * go; p.fx = 12 + 34 * go; p.nx = -14; p.na = 26 * go
        return t < .3 ? SMILE : LAUGH
    } },
    // Both palms meet under the chin and the body bows.
    wai: { time: 1.25, act(p, t, who) {
        const g = span(t, 0, .22) * (1 - span(t, 1, 1.25)), bow = bump(t, .28, 1)
        // The elbows open so the hands meet over the heart without crossing.
        p.aN = mix(-12, [15, 32, 32][who], g); p.eN = mix(14, [145, 128, 128][who], g); p.aF = mix(14, [-14, -34, -34][who], g); p.eF = mix(14, [-146, -126, -126][who], g)
        p.chest = 13 * bow; p.head = 13 * bow; p.hy = 12 + 16 * bow; p.trunk = 24; p.curl = 24
        return SMILE
    } },
    wave: { time: 1.5, act(p, t, who) {
        const g = span(t, 0, .2) * (1 - span(t, 1.25, 1.5)), s = sin(t * 15)
        p.aF = mix(14, who === 1 ? 84 : 138, g); p.eF = mix(14, (who === 1 ? 44 : 18) + 24 * s, g); p.wF = 14 * sin(t * 15 - .8) * g; p.chest = -4 * g; p.head = 8 * g + 3 * s; p.hx = 8 * g; p.hy = 12 + 5 * abs(s)
        p.trunk = 60; return t > .7 ? WINK : LAUGH
    } },
    // Draws water in, puffs up, then trumpets it out at .34 s.
    spray: { time: 1.15, act(p, t) {
        const back = bump(t, 0, .42), go = span(t, .28, .42) * (1 - span(t, .88, 1.15)), s = sin(t * 46) * go
        p.trunk = 34 - 26 * back + 88 * go + 2 * s; p.curl = 34 * back + 4 * go; p.chest = -13 * back + 9 * go; p.head = 13 * back - 13 * go; p.headSize = 1 + .1 * back
        p.hy = 14 + 36 * back; p.hx = -10 * back + 10 * go; p.aN = -34 - 54 * go; p.eN = -20 * go; p.aF = 34 + 54 * go; p.eF = 20 * go; p.squash = -.05 * back + .05 * go
        return t < .3 ? WOW : LAUGH
    } },
    // One trigger pull. The body takes the recoil.
    fire: { time: .5, act(p, t, who, a) {
        acts.aim(p, t, who, a)
        const k = Math.exp(-t * 11) * (t > .02 ? 1 : 0)
        p.aN -= 32 * k; p.eN += 34 * k; p.tilt -= 20 * k; p.chest -= 20 * k; p.hx -= 38 * k; p.head -= 15 * k; p.hy += 16 * k; p.headUp = 5 * k
        return t > .1 ? LAUGH : FOCUS
    } },
    hop: { time: .62, act(p, t) {
        const { air, down, land } = leap(p, t / .62, 48)
        p.aN = -26 - 74 * air; p.aF = 26 + 74 * air; p.ny = p.fy = 20 * air; p.na = p.fa = 28 * air; p.head = 6 * down - 6 * air; p.headUp = 8 * land; p.trunk = 50 + 76 * air
        return LAUGH
    } },
    wow: { time: .8, act(p, t) {
        const g = span(t, 0, .12) * (1 - span(t, .6, .8))
        p.squash = .06 * bump(t, 0, .3); p.hy = 6; p.aN = -58 * g; p.eN = -74 * g; p.aF = 58 * g; p.eF = 74 * g; p.head = -7 * g; p.headSize = 1 + .06 * g; p.trunk = 110; return WOW
    } },
    // The winning pose: a fist to the sky with one knee up.
    star: { time: 1.5, act(p, t, who) {
        const g = span(t, .1, .26), { down, land } = leap(p, min(1, t / .8), 66), s = sin(t * 12)
        p.aF = mix(14 - 50 * down, who === 1 ? 82 : 138, g); p.eF = (who === 1 ? 18 * g : 0) + 6 + 5 * s * g; p.aN = mix(-12 + 40 * down, who === 2 ? -124 : -72, g); p.eN = mix(14, who === 2 ? -30 : -62, g); p.tilt = who === 2 ? -52 : 0
        p.fx = 26 * g; p.fy = 64 * g * (1 - .4 * land); p.fa = 34 * g; p.chest = -7 * g; p.head = 6 * g + 2 * s; p.trunk = 152; p.curl = 8
        return t > .75 ? WINK : LAUGH
    } },
}
const loops = Object.keys(acts)

export class Actor {
    // Per bone: turn, stretch across, stretch down, shift right, shift down.
    readonly out: Float32Array
    // Picture shown in each named slot, or -1.
    readonly show: Record<string, number> = {}
    prop = 0
    propF = false
    // The swim ring covers everything below the shorts.
    ring = false
    private pose: Pose = { ...rest }
    private goal: Pose = { ...rest }
    private loop = 'idle'
    private shot = ''
    private age = 0
    private since = 0
    private left = 0
    private quick = 0
    private kick = 0
    private face = 0
    private blink = 1.2
    private mats: Float32Array
    private sway: Float32Array
    private speed: Float32Array
    private index = new Map<string, number>()
    private parents: number[]
    private spots: { x: number, y: number }[]
    private len: Record<string, number> = {}
    private who: number
    private tall: number

    constructor(joints: Joint[], who: number, seed = 0) {
        this.who = who
        const n = joints.length
        joints.forEach((j, i) => this.index.set(j.name, i))
        this.parents = joints.map(j => j.parent === undefined ? -1 : this.index.get(j.parent)!)
        this.spots = joints.map(j => ({ x: j.transform?.x ?? 0, y: j.transform?.y ?? 0 }))
        this.out = new Float32Array(n * 5); this.mats = new Float32Array(n * 6)
        this.sway = new Float32Array(n); this.speed = new Float32Array(n)
        this.age = rnd(seed + 1) * 3; this.blink = .7 + rnd(seed) * 2
        this.prop = who === 1 ? -1 : 0
        this.tall = [1035, 911, 1035][who]
    }
    // A loop stays until the next one. A shot plays once, from its beginning.
    act(name: string) {
        if (shots[name]) { this.shot = name; this.left = shots[name].time; this.since = 0; this.quick = name === 'fire' ? 0 : .1 }
        else if (loops.includes(name)) { if (this.loop !== name || this.shot) { this.quick = .16; this.since = 0 } this.loop = name; this.shot = '' }
        else throw Error('Unknown act ' + name)
    }
    static brief(name: string) { return !!shots[name] }
    get height() { return this.tall }
    get playing() { return this.shot || this.loop }
    hit(power = 1) { this.kick = max(this.kick, power) }

    step(dt: number, ax = 0, turn = 0) {
        dt = min(dt, .05)
        this.age += dt; this.since += dt; this.quick -= dt
        if (this.shot && (this.left -= dt) <= 0) { this.shot = ''; this.since = 1; this.quick = .16 }
        const t = this.age, g = Object.assign(this.goal, rest), p = this.pose
        const act = this.shot ? shots[this.shot].act : acts[this.loop]
        let face = act(g, this.since, this.who, this) ?? JOY
        // Poses are chased, not set, so each change is drawn through.
        const near = 1 - Math.exp(-dt * (this.quick > 0 ? 17 : 34))
        for (const key in p) p[key as keyof Pose] += (g[key as keyof Pose] - p[key as keyof Pose]) * near
        this.kick *= Math.exp(-dt * 6.5)
        const jolt = this.kick * cos(this.kick * 9)
        this.blink -= dt
        if (this.blink < 0) this.blink = rnd(t) > .75 ? .28 : 1.6 + 2.4 * rnd(t + 3)
        // The laughing picture has closed eyes of the same head, one short blink.
        if (this.blink < .1 && (face === JOY || face === SMILE)) face = LAUGH
        this.face = face
        this.solve(p, t, dt, ax, turn, jolt)
        const mali = this.who === 0, grip = this.prop >= 0 ? 1 : 0
        const front = p.reach > .5 || this.shot === 'wai' || this.shot === 'pour'
        const s = this.show
        s.head = face
        s.legN = s.legF = s.shinN = s.shinF = this.ring ? -1 : 0
        const bare = this.shot === 'wai'
        s.foreN = bare ? 0 : grip; s.propN = bare ? -1 : this.prop
        const hand = mali && this.propF || this.who === 2 && p.reach > .5 ? 1 : 0
        s.armFB = front ? -1 : 0; s.armFT = front ? 0 : -1
        s.foreFB = front ? -1 : hand; s.foreFT = front ? hand : -1
        s.parasolB = this.propF && !front ? 0 : -1; s.parasolT = this.propF && front ? 0 : -1
    }

    private solve(p: Pose, t: number, dt: number, ax: number, turn: number, jolt: number) {
        const { mats: M, out: o } = this, n = this.parents.length
        for (let i = 0; i < n; i++) {
            const name = this.nameOf(i), par = this.parents[i], P = max(0, par) * 6
            const pr = par < 0 ? 0 : Math.atan2(M[P + 1], M[P])
            let r = 0, sx = 1, sy = 1, dx = 0, dy = 0
            const far = name.endsWith('F'), side = far ? 1 : -1
            switch (name) {
                case 'root': break // written at the end, so the solving space stays plain
                case 'hip': dx = p.hx; dy = p.hy; r = p.spin; break
                case 'chest': r = p.chest - 4 * jolt; sy = 1 + .012 * sin(t * 2.6) - .03 * jolt; sx = 2 - sy; break
                case 'head': r = p.head - p.chest * .35 + 5 * jolt; dy = p.headUp; sx = sy = p.headSize; break
                case 'armN': r = -p.aN + 7 * jolt; break
                case 'armF': r = -p.aF - 7 * jolt; break
                case 'foreN': r = -p.eN + 9 * jolt; break
                case 'foreF': r = -p.eF - 9 * jolt; break
                case 'handN': r = -p.wN; break
                case 'handF': r = -p.wF; break
                case 'propN': r = p.tilt - pr / RAD; break
                case 'propF': r = p.tiltF - pr / RAD; break
                case 'earN': case 'earF': case 'trunk1': case 'trunk2': case 'trunk3': case 'trunk4': case 'trunk5': break
            }
            r *= RAD
            if (name === 'legN' || name === 'legF') r = this.leg(i, par, far, p)
            else if (name.startsWith('shin')) r = this.bent[far ? 1 : 0]
            else if (name.startsWith('foot')) {
                const flat = (far ? p.fa : p.na) * RAD, hip = Math.atan2(M[6 * this.index.get('hip')! + 1], M[6 * this.index.get('hip')!])
                r = flat + hip * p.free - pr
            } else if (name.startsWith('trunk')) {
                const link = +name[5]
                // The trunk aims in the scene, not with the nodding head.
                // It leaves the face sideways and rises beyond the eyes.
                const base = min(p.trunk, 66), more = (p.trunk - base) / 3
                const goal = link === 1 ? -base * RAD - pr * .8 : -(p.curl + more) * (link < 4 ? .75 : 1.5) * RAD
                r = this.spring(i, goal + (.03 + .025 * link) * sin(t * 3.1 - link * .85), dt, 150 / (.8 + .2 * link), 12, (ax * .006 + turn * .5) + 6 * jolt)
            } else if (/^(hair|sash|tail|ear)/.test(name)) {
                const ear = name.startsWith('ear'), link = ear ? 1 : +name.slice(-1)
                const breeze = ear ? side * (.07 * sin(t * 2.4) + .2 * max(0, sin(t * 1.15)) ** 6 * sin(t * 15)) : .055 * link * sin(t * 2.4 - link * 1.15)
                const wind = this.loop === 'run' && !this.shot ? (ear ? .16 : .34) : this.loop === 'surf' || this.loop === 'soar' ? .2 : 0
                r = this.spring(i, breeze + wind - (ear ? .3 : .75) * pr, dt, ear ? 170 : 90 / (.7 + .3 * link), ear ? 11 : 8, ax * .011 + turn * .8 - this.fall * (ear ? side * .02 : .012) + 9 * jolt * side)
            }
            this.write(i, P, par, r, sx, sy, dx, dy)
            if (name === 'propN' && p.reach > .01) this.hold(p)
        }
        // Lift and squash belong to the ground point.
        const up = p.lift
        this.fall = clamp((up - this.high) / max(dt, .001), 900); this.high = up
        o[1] = 1 - p.squash * .8; o[2] = 1 + p.squash; o[4] = -up
    }
    private fall = 0
    private high = 0
    private bent = [0, 0] // each knee keeps its own bend
    private names?: string[]
    private nameOf(i: number) { return (this.names ??= Array.from(this.index.keys()))[i] }
    private spring(i: number, goal: number, dt: number, stiff: number, damp: number, push: number) {
        this.speed[i] += dt * (stiff * (goal - this.sway[i]) - damp * this.speed[i] + max(-30, min(30, push)))
        this.sway[i] += dt * this.speed[i]
        return this.sway[i] = goal + clamp(this.sway[i] - goal, .85)
    }
    private write(i: number, P: number, par: number, r: number, sx: number, sy: number, dx: number, dy: number) {
        const { mats: M, out: o } = this, c = cos(r), s = sin(r), { x, y } = this.spots[i], X = x + dx, Y = y + dy, k = i * 6
        const [a, b, d, e, f, h] = par < 0 ? [1, 0, 0, 1, 0, 0] : [M[P], M[P + 1], M[P + 2], M[P + 3], M[P + 4], M[P + 5]]
        M[k] = a * c * sx + d * s * sx; M[k + 1] = b * c * sx + e * s * sx; M[k + 2] = -a * s * sy + d * c * sy; M[k + 3] = -b * s * sy + e * c * sy
        M[k + 4] = a * X + d * Y + f; M[k + 5] = b * X + e * Y + h
        o[i * 5] = r; o[i * 5 + 1] = sx; o[i * 5 + 2] = sy; o[i * 5 + 3] = dx; o[i * 5 + 4] = dy
    }
    // Two-bone solve. Knees bend forward; the ankle meets its mark.
    private leg(i: number, par: number, far: boolean, p: Pose) {
        const M = this.mats, P = par * 6, f = far ? 'F' : 'N', shin = this.spots[this.index.get('shin' + f)!], foot = this.spots[this.index.get('foot' + f)!]
        const hip = this.spots[1], me = this.spots[i]
        const x0 = M[P] * me.x + M[P + 2] * me.y + M[P + 4], y0 = M[P + 1] * me.x + M[P + 3] * me.y + M[P + 5]
        const ax = me.x + shin.x + foot.x + (far ? p.fx : p.nx), ay = me.y + shin.y + foot.y - (far ? p.fy : p.ny)
        const gx = mix(hip.x + ax, M[P] * ax + M[P + 2] * ay + M[P + 4], p.free), gy = mix(hip.y + ay, M[P + 1] * ax + M[P + 3] * ay + M[P + 5], p.free)
        const pr = Math.atan2(M[P + 1], M[P])
        const [turn, knee] = bend(gx - x0, gy - y0, shin, foot, 1)
        this.bent[far ? 1 : 0] = knee
        return turn - pr
    }
    // The far hand takes hold of the prop in the near hand.
    private hold(p: Pose) {
        const M = this.mats, q = this.index.get('propN')! * 6, i = this.index.get('armF')!, par = this.parents[i], P = par * 6
        const fore = this.index.get('foreF')!, hand = this.index.get('handF')!, me = this.spots[i]
        const gx = M[q] * p.rx + M[q + 2] * p.ry + M[q + 4], gy = M[q + 1] * p.rx + M[q + 3] * p.ry + M[q + 5]
        const x0 = M[P] * me.x + M[P + 2] * me.y + M[P + 4], y0 = M[P + 1] * me.x + M[P + 3] * me.y + M[P + 5]
        const tip = this.spots[hand], [turn, elbow] = bend(gx - x0, gy - y0, this.spots[fore], { x: tip.x, y: tip.y * 1.25 }, -1)
        const w = clip(p.reach), pr = Math.atan2(M[P + 1], M[P]), near = (a: number, b: number) => a + Math.atan2(sin(b - a), cos(b - a)) * w
        this.write(i, P, par, near(-p.aF * RAD, turn - pr), 1, 1, 0, 0)
        this.write(fore, i * 6, i, near(-p.eF * RAD, elbow), 1, 1, 0, 0)
        this.write(hand, fore * 6, fore, -p.wF * RAD, 1, 1, 0, 0)
    }
    // A point of a bone, measured from the ground point between the feet.
    spot(bone: string, x = 0, y = 0) {
        const M = this.mats, k = this.index.get(bone)! * 6, o = this.out
        return { x: (M[k] * x + M[k + 2] * y + M[k + 4]) * o[1], y: (M[k + 1] * x + M[k + 3] * y + M[k + 5]) * o[2] + o[4], angle: Math.atan2(M[k + 1], M[k]) }
    }
}
const clamp = (v: number, m: number) => max(-m, min(m, v))
function bend(x: number, y: number, a: { x: number, y: number }, b: { x: number, y: number }, way: number) {
    const A = Math.hypot(a.x, a.y), B = Math.hypot(b.x, b.y), d = max(abs(A - B) + 1, min(A + B - .5, Math.hypot(x, y)))
    const restA = Math.atan2(a.y, a.x), restB = Math.atan2(b.y, b.x), aim = Math.atan2(y, x)
    const at = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), 1)), inner = Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), 1))
    const turn = aim - way * at, second = turn + way * (PI - inner)
    return [turn - restA, second - turn - (restB - restA)]
}
