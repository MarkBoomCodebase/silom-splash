import { Color, Graphics, Node, tween } from 'cc';
import { Kit } from './Kit';
import { Pose, Stagecraft, back, hue, who } from './Stagecraft';

const clamp = (t: number) => Math.max(0, Math.min(1, t));
const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3;
const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
const ink = ['#630735', '#042b83', '#003e39', '#68114b'];

// Everything here is children of the Cocos scene. The transition has its own
// parent and clock so that it can cover the point where the scene is exchanged.
export class Shows {
    private craft: Stagecraft;
    private turn = 0;
    constructor(private k: Kit) { this.craft = new Stagecraft(k); }

    award(value: number, tier: number, subtitle: string, done: () => void, boards: number[] = []) {
        const k = this.k, p = k.root, feature = Boolean(subtitle);
        const ledger = feature && boards.length > 0;
        const meterY = ledger ? 966 : 1001;
        const collectY = ledger ? 1232 : 1185;
        const final = Math.max(0, Math.min(3, tier));
        // Each promotion brings a new pose, and gives it time to land.
        const times = [0, 1.7, 3.7, 5.9];
        const duration = [1.8, 3.5, 5.5, 7.7][final];
        const hold = [1.4, 1.6, 1.8, 2.2][final];
        // Count in whole cents. Never cross a tier threshold before its title.
        const amount = Math.round(100 * value);
        const threshold = [0, 9000, 18000, 36000];
        const promote = amount >= threshold[final];
        const mix = (time: number, rank: number) => {
            const low = promote ? threshold[rank] : 0;
            const high = rank === final ? amount : threshold[rank + 1];
            const t0 = rank < 1 || !promote ? .26 : times[rank];
            const t1 = rank === final ? duration : times[rank + 1];
            const u = clamp((time - t0) / (t1 - t0));
            const f = rank === final ? 1 - (1 - u) ** 2.16 : u;
            return Math.min(high, low + Math.floor((high - low) * f));
        };
        const craft = this.craft;
        craft.backdrop(p, 3);
        const sky = final > 1 ? craft.fireworks(p, times[2], final > 2 ? .5 : .7) : () => {};
        this.stream(p, 'coin', 16 + 8 * final, true);
        // Every coin stays in this rear layer, underneath the cast, the
        // wordmarks and the prize. None can hide a face or a digit.
        k.burst('Shower', 375, 667);
        const showers = [0, 1].map(j => [70, 680].map(x => craft.fountain(p, 'coin', 24 + 4 * final, x, 1180,
            { vx: 150, vy: 1250, life: 1.9, seed: j * 100 + x })));
        const finale = craft.fountain(p, 'coin', 40 + 8 * final, 375, 1100, { vx: 380, vy: 1300, life: 2.1, spread: .9 });
        const sparkle = craft.fountain(p, 'star', 26, 375, 900, { vx: 460, vy: 900, life: 1.3, size: 58, seed: 9 });
        const rings = k.group(p, 'Promotions');
        const cast = k.group(p, 'AwardCast');
        // The feature's own host leads its award. Otherwise the three take turns.
        const lead = subtitle.includes('PICK') ? 0 : subtitle.includes('FREE') ? 1 : subtitle.includes('HOLD') ? 2 : this.turn++ % 3;
        const name = 'pose-' + who[lead];
        const acts: Pose[] = [], glass = k.group(p, 'WetEdges');
        const perform = (key: string, start: number, y: number, width: number, style: any) => {
            acts.forEach(a => a.leave(start));
            acts.push(craft.pose(cast, key, 375, y, width, start, style));
        };
        const entrances = [
            (t: number) => perform(name + '-nice', t, 395, 620, { tall: 640, hop: 24, beat: 1.1, tilt: 3, dx: 0 }),
            (t: number) => perform(name + '-big', t, 400, 700, { tall: 640, hop: 34, beat: 1.35, tilt: 5, dx: -260, turn: -14 }),
            (t: number) => perform('trio-mega', t, 425, 740, { tall: 620, hop: 26, beat: 1.2, tilt: 2.4 }),
            (t: number) => perform('trio-super', t, 420, 760, { tall: 620, hop: 20, beat: 1, tilt: 1.8 }),
        ];
        const halos: ((t: number) => void)[] = [];
        const water = k.img(p, 'splash', 375, 744, 807, 431);
        const pile = k.img(p, 'goldBank', 375, 1172, 763, 371);
        const coinStars = [63, 153, 309, 433, 570, 693].map((x, i) => {
            const y = 1295 - 192 * ((x - 375) / 375) ** 2;
            return k.img(p, 'star', x, y, 50 + i * 3, 50 + i * 3);
        });
        const heading = k.group(p, 'WinTitle', 375, 750);
        const titles = [0, 1, 2, 3].map(i => {
            const n = k.img(heading, 'win' + i, 0, 0, i ? 690 : 640, i ? 359 : 189);
            n.active = false;
            return n;
        });
        const meter = k.group(p, 'PrizeMeter', 375, meterY);
        const skins = ['blue', 'green', 'violet', 'red'].map(name => {
            const n = k.img(meter, name, 0, 0, 685, 167);
            n.active = false;
            return n;
        });
        const chase = craft.lamps(meter, 661, 141, 28);
        const size = Math.min(107, Math.floor(930 / Math.max(1, k.fmt(value).length)));
        const counter = k.label(meter, k.fmt(0), 0, -3, size, 600, '#fffcc4', '#6b1128', 6);
        counter.name = 'AwardValue';
        if (feature) k.label(p, subtitle, 375, 64, 36, 710, '#fff7b0', '#530835', 5);
        let skip = k.calm, finished = false, impactAt = -1, lastSound = 0, lastLabel = -1, punch = -1;
        let rank = -1, promotedAt = 0;
        const leave = () => { if (!finished) { finished = true; done(); } };
        const skipTouch = k.group(p, 'SkipWin', 375, 667, 750, 1334);
        const skipLabel = k.label(skipTouch, 'TAP TO SKIP', 0, collectY - 682, 36, 520, '#fffbd0', '#37104a', 5);
        k.hit(skipTouch, () => {
            if (impactAt >= 0 && !feature) leave();
            else skip = true;
        });
        // Show the board amounts only after the meter has landed. These are
        // the final numbers from the same committed plan, including Grand.
        const receipt = ledger ? k.group(p, 'BoardTotals', 375, 1105) : null;
        if (receipt) {
            receipt.active = false;
            const width = Math.min(680 / boards.length, 365);
            boards.forEach((v, j) => {
                const x = (j - (boards.length - 1) / 2) * width;
                k.rect(receipt, x, 0, width - 7, 95, '#ffdc7c', 19);
                k.rect(receipt, x, 0, width - 13, 89, ['#05265a', '#5a156c', '#013e3e'][j], 16);
                k.label(receipt, 'BOARD ' + (j + 1), x, -21, 25, width - 18, '#ffe887', '#180e45', 2);
                k.label(receipt, k.fmt(v), x, 16, 36, width - 24, '#ffffea', '#180e45', 2);
            });
        }
        const collect = feature ? k.button(p, 'Collect', 'COLLECT', 375, collectY, 435, 119, () => {
            if (impactAt >= 0) leave();
        }, 'green', 57) : null;
        if (collect) collect.active = false;
        k.tick((_, t) => {
            if (finished) return;
            const elapsed = skip ? duration : Math.min(t, duration);
            const step = !promote ? final : Math.min(final, elapsed >= times[3] ? 3 : elapsed >= times[2] ? 2 : 1);
            if (rank !== step) {
                rank = step;
                promotedAt = t;
                entrances[rank](t);
                showers[rank % 2].forEach(f => f.launch(t));
                if (rank && !skip) sparkle.launch(t);
                // Water answers every promotion, taller each time, behind the cast.
                if (!k.calm) {
                    for (const x of [58, 692]) halos.push(craft.geyser(rings, x, 1010, 560 + 110 * rank, t + .1, 1.6));
                    if (rank > 1) for (const x of [190, 560]) halos.push(craft.geyser(rings, x, 1010, 640, t + .3, 1.4));
                    if (rank && !skip) halos.push(craft.lens(glass, t + .12, 130, 640, 8 + 3 * rank));
                }
                halos.push(craft.ring(rings, 375, 480, 640, t, .8, hue[3]));
                titles.forEach((n, i) => { n.active = i === rank; skins[i].active = i === rank; });
                if (rank > 0 && !skip) k.sound('rankup');
                if (rank === final && final >= 2 && !skip) {
                    const shower = k.burst('Shower', 375, 667);
                    if (shower) shower.setSiblingIndex(cast.getSiblingIndex());
                }
                if (!skip) {
                    for (const x of [31, 719]) k.fx(x, 684, (['star', 'flower', 'water', 'coin'] as const)[rank], 7 + rank);
                }
            }
            const local = t - promotedAt, e = skip ? 1 : easeOut(local / .72);
            const show = skip ? 1 : easeOut(t / .82);
            const total = elapsed >= duration ? amount : mix(elapsed, rank);
            if (impactAt < 0 && (t - lastLabel > .035 || total === amount)) {
                lastLabel = t;
                k.text(counter, k.fmt(total / 100));
            }
            if (elapsed >= duration && impactAt < 0) {
                impactAt = t;
                k.sound(final >= 2 ? 'jackpot' : 'win');
                for (const x of [83, 667]) k.fx(x, 984, 'star', 10);
                skipLabel.active = false;
                if (collect) {
                    skipTouch.active = false;
                    collect.active = true;
                    if (receipt) receipt.active = true;
                }
                finale.launch(t); sparkle.launch(t);
                acts.forEach(a => k.jolt(a.node, 1.3));
                halos.push(craft.ring(rings, 375, meterY, 620, t, .8, '#fff3b0'));
                if (rank < 2) perform(name + '-dance', t + .2, 395, 680, { tall: 640, hop: 30, beat: 1.5, tilt: 6 });
            } else if (total > 0 && total < amount && t - lastSound > .112 + .135 * (elapsed / duration) ** 3 && local > .19) {
                k.sound('coin', elapsed / duration);
                lastSound = punch = t;
            }
            for (const act of acts) act.draw(t);
            const pulse = impactAt < 0 || k.calm ? 0 : Math.sin(Math.PI * clamp((t - impactAt) / .84));
            k.pos(heading, 375, (ledger ? 735 : 768) + 65 * (1 - e));
            k.scale(heading, skip || k.calm ? 1 : .3 + .7 * back(local / .5));
            k.pos(water, 375, 800 + 42 * (1 - e) + (k.calm ? 0 : 9 * Math.cos(t * 3)));
            k.pos(pile, 375, 1155 + 320 * (1 - show));
            // The figure kicks on each coin and once more when it settles.
            const kick = k.calm || punch < 0 ? 0 : Math.max(0, 1 - (t - punch) / .11);
            k.scale(meter, (.79 + .21 * show) * (1 + .07 * pulse));
            k.scale(counter, 1 + .055 * kick + .12 * pulse);
            chase(t, impactAt < 0 ? 0 : .5 + .5 * Math.sin((t - impactAt) * 11));
            for (const f of showers) for (const jet of f) jet.draw(t);
            finale.draw(t); sparkle.draw(t); sky(t);
            for (const ring of halos) ring(t);
            if (!k.calm) {
                if (collect && collect.active) k.pos(collect, 375, collectY + 65 * (1 - easeOut((t - impactAt) / .52)));
                if (receipt?.active) k.alpha(receipt, 255 * easeOut((t - impactAt) / .44));
                coinStars.forEach((n, i) => k.scale(n, show * (.15 + Math.cos(t * 1.9 + i * 2.32) ** 6)));
            }
            if (!feature && impactAt >= 0 && t > impactAt + (k.calm ? 1.45 : skip ? .58 : hold)) leave();
        });
    }

    // Separate the two halves so an expensive scene activation cannot skip
    // past the crest. Keep a solid frame on either side of the actual swap.
    private cover(parent: Node, span: number, switchScene: () => void, end: () => void,
        paint: (coverage: number, progress: number) => void, peak?: () => void) {
        const draw = (c: number, t: number) => { if (parent.isValid) paint(smooth(c), t); };
        draw(0, 0);
        tween({ t: 0 })
            .to(span * .40, { t: 1 }, { onUpdate: v => draw(v.t, v.t * .5) })
            .call(() => { if (parent.isValid) { draw(1, .5); peak?.(); } })
            .delay(span * .12)
            .call(() => { if (parent.isValid) switchScene(); })
            .delay(span * .05)
            .to(span * .43, { t: 0 }, { onUpdate: v => draw(v.t, 1 - v.t * .5) })
            .call(() => { if (parent.isValid) end(); }).start();
    }

    // Each host opens a scene with something from their own story: petals for
    // Mali, a wave for Chang, palm leaves for Ton. Gold leads home again.
    transition(parent: Node, index: number, switchScene: () => void, end: () => void) {
        const k = this.k, from = k.root.name;
        if (k.calm) {
            const fade = k.veil(parent, 375, 667, 750, 1334, ink[index]);
            this.cover(parent, .68, switchScene, end, s => fade.cover(s));
            return;
        }
        const kind = from === 'Title' ? 'petals' : (['petals', 'wave', 'leaves', 'coins'] as const)[index];
        k.sound({ petals: 'petals', wave: 'wave', leaves: 'rush', coins: 'pour' }[kind]);
        this.cover(parent, 1.4, switchScene, end, this.craft.curtain(parent, kind));
    }

    // The stream hugs the left and right edges. A separate rear layer lets
    // coins pass behind faces and lettering instead of obscuring either.
    private stream(parent: Node, kind: string, count: number, rain = false) {
        const k = this.k, parts: Node[] = [];
        if (k.calm) return;
        for (let i = 0; i < count; i++) {
            const w = (rain ? 28 : 16) + (i * 23 % 35);
            parts.push(k.img(parent, i % 7 === 0 ? 'star' : kind, 0, 0, w, w));
        }
        k.tick((_, t) => {
            parts.forEach((part, i) => {
                const side = i % 2 === 0 ? -1 : 1;
                const p = (t * ((rain ? .36 : .15) + (i % 7) * .032) + i * .618034) % 1;
                const span = rain ? 157 : 95;
                const d = 340 - i * 41 % span + 31 * Math.sin(i + p * 6);
                const y = rain ? -42 + 1410 * (.2 * p + .8 * p * p) : 1085 - 1110 * p;
                k.pos(part, 375 + side * d, y);
                const s = Math.min(1, Math.sin(Math.PI * p) * 3.7);
                const turn = kind === 'coin' && i % 7 ? .15 + .85 * Math.abs(Math.cos(i + 12 * p)) : 1;
                k.scale(part, s * turn, s);
                part.angle = i * 47 + side * p * (rain ? 140 : 210);
            });
        });
    }

    // Small stagger in the entry timing, followed by live DragonBones clips.
    // The poses, rather than a looping transform on the portrait, carry motion.
    private hero(p: Node, i: number, x: number, y: number, w: number, pose: string, delay: number, dx = 0) {
        const k = this.k;
        const dock = k.group(p, 'Arrival' + i, x + dx, y + 155);
        const actor = k.actor(dock, i, 0, 0, w, 'Idle');
        if (k.calm) {
            k.pos(dock, x, y);
            return actor;
        }
        k.scale(dock, .001);
        k.after(delay + .03, () => k.pose(actor, pose));
        let settled = false;
        k.tick((_, t) => {
            if (settled || t < delay) return;
            const u = clamp((t - delay) / .55), e = easeOut(u);
            k.pos(dock, x + dx * (1 - e), y + (1 - e) * 155);
            k.scale(dock, e);
            settled = u === 1;
        });
        return actor;
    }

    prompt(name: string, text: string, y: number, fn: () => void, size = 55) {
        const k = this.k, p = k.group(k.root, name + 'Dock', 375, y);
        const button = k.button(p, name, text, 0, 0, 501, 128, fn, 'green', size);
        const arrows = [-1, 1].map(side => {
            const n = k.group(p, 'Guide', side * 281, 0);
            const g = n.addComponent(Graphics);
            g.strokeColor = new Color(255, 251, 172, 254);
            g.lineWidth = 8;
            for (let j = 0; j < 2; j++) {
                g.moveTo(side * (j * 20 + 11), 21);
                g.lineTo(side * (j * 20 - 6), 0);
                g.lineTo(side * (j * 20 + 11), -21);
            }
            g.stroke();
            return n;
        });
        if (!k.calm) k.tick((_, t) => {
            const q = Math.sin(t * 1.62) ** 2;
            k.scale(button, 1 + .035 * q);
            k.pos(p, 375, y + 85 * (1 - easeOut(t / .86)));
            arrows.forEach((n, i) => k.pos(n, (i ? 1 : -1) * (282 - 12 * q), 0));
        });
        return button;
    }

    title(start: () => void) {
        const k = this.k, p = k.root;
        this.craft.backdrop(p, 3);
        k.alpha(k.radiance(p, 375, 360, 900, 860, '#ffd98a'), 110);
        this.stream(p, 'bubble', 21);
        const chang = this.hero(p, 1, 375, 322, 520, 'Cast', .02);
        const mali = this.hero(p, 0, 158, 512, 430, 'Invite', .14, -210);
        const ton = this.hero(p, 2, 606, 520, 420, 'Cheer', .21, 210);
        const wave = k.img(p, 'splash', 375, 702, 792, 420);
        k.img(p, 'bowl1', 375, 726, 398, 282);
        const logo = k.img(p, 'logo', 375, 832, 733, 360);
        let leaving = false;
        this.prompt('Start', 'START', 1141, () => {
            if (leaving) return;
            leaving = true;
            start();
        }, 77);
        k.label(p, 'SONGKRAN FESTIVAL', 375, 1266, 31, 615, '#fff3a7', '#06266d', 4);
        if (k.calm) return;
        let cycle = -1;
        const hosts = [chang, mali, ton];
        k.tick((_, t) => {
            const u = easeOut((t - .2) / .86);
            k.scale(logo, .22 + .78 * u);
            k.pos(logo, 375, 832 + 180 * (1 - u));
            k.pos(wave, 375, 702 + 160 * (1 - easeOut(t / .61)) + 10 * Math.sin(t * 2));
            const turn = Math.floor((t - 2.35) / 2.27);
            if (turn > cycle && !leaving) {
                cycle = turn;
                const i = turn % 3;
                k.pose(hosts[i], ['Celebrate', 'Draw', 'Refill', 'Cheer', 'Invite', 'Boost'][turn % 6]);
                k.fx([375, 117, 642][i], i ? 641 : 508, (['water', 'flower', 'star'] as const)[i], 9);
            }
        });
    }
}
