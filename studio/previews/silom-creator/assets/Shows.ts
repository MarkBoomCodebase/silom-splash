import { Color, Graphics, Node, Sprite, tween } from 'cc';
import { Kit } from './Kit';

const TAU = Math.PI * 2;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3;
const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
const accent = ['#ff5172', '#1ae6ff', '#51ff8c', '#ffbc24'];
const ink = ['#630735', '#042b83', '#003e39', '#68114b'];
const mist = ['flower', 'bubble', 'coin', 'star'];
const fx = ['flower', 'water', 'coin', 'star'] as const;

// Everything here is children of the Cocos scene. The transition has its own
// parent and clock so that it can cover the point where the scene is exchanged.
export class Shows {
    constructor(private k: Kit) {}

    private glow(parent: Node, x: number, y: number, w: number, h: number, hex: string, opacity = 255) {
        const n = this.k.img(parent, 'glow', x, y, w, h);
        const color = new Color().fromHEX(hex);
        color.a = opacity;
        n.getComponent(Sprite).color = color;
        return n;
    }

    // Keep the narrow hot centre and the soft spill on separate axes. This
    // gives the metalwork moving reflections without a full-screen flash.
    private flare(parent: Node, x: number, y: number, tint: string, width = 350) {
        const k = this.k, n = k.group(parent, 'FestivalLight', x, y);
        k.radiance(n, 0, 0, width * .7, width * .63, tint);
        k.radiance(n, 0, 0, width, width * .092, '#fff2ab');
        k.radiance(n, 0, 0, width * .068, width * .49, '#fffbd5');
        k.img(n, 'star', 0, 0, width * .24, width * .24);
        return n;
    }

    // Draw the two alternating sets of sunbeams as one piece of geometry.
    private sun(parent: Node, x: number, y: number, count: number, radius: number) {
        const sun = this.k.group(parent, 'FestivalRays', x, y);
        const g = sun.addComponent(Graphics);
        for (let band = 0; band < 2; band++) {
            g.fillColor = new Color(255, 249, 178, band ? 27 : 46);
            for (let i = 0; i < count; i++) {
                const a = TAU * (i + band * .44) / count;
                const b = a + (band ? .036 : .114);
                g.moveTo(0, 0);
                g.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
                g.lineTo(Math.cos(b) * radius, Math.sin(b) * radius);
                g.close();
            }
            g.fill();
        }
        return sun;
    }

    private horizon(index: number, title = false) {
        const k = this.k, p = k.root;
        if (!title) k.rect(p, 375, 667, 760, 1344, ink[index], 0, 218);
        this.glow(p, 375, 1065, 1550, 1600, title ? '#02165a' : ink[index], 228);
        const y = title ? 385 : 426;
        const halo = this.glow(p, 375, y, 1400, 1360, accent[index]);
        const sun = this.sun(p, 375, y, 20, 1100);
        this.glow(p, 375, y, 940, 940, '#ffef84', 247);
        this.glow(p, 375, y, 590, 580, '#ffffea', 235);
        const ring = k.group(p, 'FestivalMedallion', 375, y);
        const g = ring.addComponent(Graphics);
        g.strokeColor = new Color(255, 246, 156, 215);
        g.lineWidth = 3;
        g.circle(0, 0, 326);
        g.stroke();
        g.strokeColor = new Color(255, 252, 213, 171);
        g.lineWidth = 1.8;
        g.circle(0, 0, 314);
        g.stroke();
        g.fillColor = new Color(255, 252, 193, 241);
        for (let i = 0; i < 72; i++) {
            const a = i * TAU / 72;
            g.circle(Math.sin(a) * 320, Math.cos(a) * 320, i % 3 === 0 ? 3 : 1.35);
        }
        g.fill();
        const gleams: Node[] = [];
        for (let i = 0; i < 8; i++) {
            const a = i * TAU / 8;
            const x = Math.sin(a) * 320, y = Math.cos(a) * 320;
            gleams.push(i % 2 ? k.img(ring, 'star', x, y, 53, 53) : this.flare(ring, x, y, accent[index], 295));
        }
        const backlights = [-1, 1].map(side =>
            k.radiance(p, 375 + side * 253, y - 52, 510, 775, '#ffcb5b'));
        if (k.calm) return;
        k.tick((_, t) => {
            const rise = easeOut(t / 1.15);
            k.scale(ring, .5 + rise * .5);
            ring.angle = t * 5 + 40 * rise;
            sun.angle = -t * 4.5;
            k.scale(halo, 1 + .075 * Math.sin(t * 2));
            gleams.forEach((n, i) => k.scale(n, .36 + .87 * Math.cos(1.26 * t + i) ** 4));
            backlights.forEach((n, i) => {
                const u = Math.sin(t * 1.56 + i * 2.6);
                k.alpha(n, 161 + 70 * u);
                k.pos(n, 375 + (i ? 1 : -1) * (250 + 37 * u), y - 52 + 116 * Math.cos(t * 1.56 + i * 2.6));
            });
        });
    }

    // A pair of parabolic fountains, then a smaller rebound onto the pile.
    // Each launch is kicked by a promotion of the prize or the final impact.
    private jets(parent: Node, count: number) {
        const k = this.k, coins: Node[] = [];
        if (k.calm) return (_elapsed: number, _rank: number) => {};
        for (let j = 0; j < count; j++) {
            const d = 29 + j * 53 % 49;
            const n = k.img(parent, 'coin', 375, 1100, d, d);
            n.active = false;
            coins.push(n);
        }
        return (elapsed: number, rank: number) => {
            coins.forEach((coin, i) => {
                const u = (elapsed - i % 9 * .025) / (.77 + .035 * (i % 8));
                coin.active = u > 0 && u < 1.52;
                if (!coin.active) return;
                const side = i % 2 ? 1 : -1, v = i * .618034 % 1;
                const lift = (230 + 105 * rank) * (.43 + v * .64);
                const drift = (i * 97 % 144) - 80;
                // Leave the faces visible when the two flanking actors join.
                const x = 375 + side * (272 + drift * u + 35 * Math.sin(3 * u + i));
                const y = u < 1 ? 975 + 199 * u - 4 * lift * u * (1 - u) :
                    1174 + 180 * (u - 1) - 105 * Math.sin((u - 1) * 6);
                const s = clamp(11 * u) * clamp((1.52 - u) * 9);
                const clear = rank === 3 ? smooth(1 - Math.abs(y - 472) / 182) : 0;
                k.pos(coin, x + side * 104 * clear, y);
                k.scale(coin, s * Math.max(.15, Math.abs(Math.cos(11 * u + i))), s);
                coin.angle = side * (48 - 86 * u + i % 9);
            });
        };
    }

    award(value: number, tier: number, subtitle: string, done: () => void, boards: number[] = []) {
        const k = this.k, p = k.root, feature = Boolean(subtitle);
        const ledger = feature && boards.length > 0;
        const meterY = ledger ? 966 : 1001;
        const collectY = ledger ? 1232 : 1185;
        const final = Math.max(0, Math.min(3, tier));
        const times = [0, 0, 1.43, 3.04];
        const duration = [1.59, 2.36, 3.56, 4.64][final];
        const hold = [1.01, 1.14, 1.24, 1.36][final];
        // Count in whole cents. Never cross a tier threshold before its title.
        const amount = Math.round(100 * value);
        const threshold = [0, 0, 18000, 36000];
        const promote = amount >= threshold[final];
        const mix = (time: number, rank: number) => {
            const low = promote ? threshold[rank] : 0;
            const high = rank === final ? amount : threshold[rank + 1];
            const t0 = rank < 2 || !promote ? .26 : times[rank];
            const t1 = rank === final ? duration : times[rank + 1];
            const u = clamp((time - t0) / (t1 - t0));
            const f = rank === final ? 1 - (1 - u) ** 2.16 : u;
            return Math.min(high, low + Math.floor((high - low) * f));
        };
        this.horizon([1, 0, 3, 0][final]);
        this.stream(p, 'coin', 16 + 6 * final, true);
        // Insert both timed rigs into the same rear layer, underneath the cast,
        // wordmarks, and the prize. Neither a coin nor a jet can hide a digit.
        k.burst('Shower', 375, 667);
        const cast = k.group(p, 'AwardCast');
        const hosts = [0, 1, 2].map(i => k.actor(cast, i, 0, 0, 560, 'Idle'));
        hosts[1].setSiblingIndex(0);
        for (const host of hosts) host.active = false;
        const water = k.img(p, 'splash', 375, 744, 807, 431);
        const jets = this.jets(p, 15 + 5 * final);
        const glow = k.radiance(p, 375, 877, 1070, 435, '#ffae22');
        const pile = k.img(p, 'goldBank', 375, 1172, 763, 371);
        const coinStars = [63, 153, 309, 433, 570, 693].map((x, i) => {
            const y = 1295 - 192 * ((x - 375) / 375) ** 2;
            return k.img(p, 'star', x, y, 50 + i * 3, 50 + i * 3);
        });
        const heading = k.group(p, 'WinTitle', 375, 750);
        const crown = k.radiance(p, 375, 775, 1030, 610, '#fff5b4');
        crown.setSiblingIndex(heading.getSiblingIndex());
        // A gold rim glides outwards on each promotion, like the highlight
        // that travels down the reels after a win. The camera stays fixed.
        const rims = [-1, 1].map(side => this.flare(p, 375 + side * 300, 1001, '#ffac2c', 305));
        const fountains = [-1, 1].map(side =>
            k.radiance(p, 375 + side * 297, 1078, 403, 834, '#ffc440'));
        const titles = [0, 1, 2, 3].map(i => {
            const n = k.img(heading, 'win' + i, 0, 0, i ? 739 : 623, i ? 384 : 184);
            n.active = false;
            return n;
        });
        this.glintPath(p, 670, 263, 35);
        const meter = k.group(p, 'PrizeMeter', 375, meterY);
        const skins = ['blue', 'green', 'violet', 'red'].map(name => {
            const n = k.img(meter, name, 0, 0, 685, 167);
            n.active = false;
            return n;
        });
        const size = Math.min(107, Math.floor(930 / Math.max(1, k.fmt(value).length)));
        const counter = k.label(meter, k.fmt(0), 0, -3, size, 600, '#fffcc4', '#6b1128', 6);
        counter.name = 'AwardValue';
        rims.forEach(n => n.setSiblingIndex(p.children.length - 1));
        if (feature) k.label(p, subtitle, 375, 64, 36, 710, '#fff7b0', '#530835', 5);
        let skip = k.calm, finished = false, impactAt = -1, lastSound = 0, lastLabel = -1;
        let rank = -1, promotedAt = 0, launchedAt = 0;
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
                promotedAt = launchedAt = t;
                const main = subtitle.includes('PICK') ? 0 : subtitle.includes('FREE') ? 1 : subtitle.includes('HOLD') ? 2 : [2, 0, 1, 1][rank];
                titles.forEach((n, i) => { n.active = i === rank; skins[i].active = i === rank; });
                hosts.forEach((n, i) => {
                    n.active = rank === 3 || i === main;
                    if (n.active) k.pose(n, rank === 3 ? ['Triumph', 'Jackpot', 'Refill'][i] :
                        ['Cheer', 'Boost', 'Cast'][rank]);
                });
                if (rank > 1 && !skip) k.sound('impact');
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
                impactAt = launchedAt = t;
                k.sound('impact');
                for (const x of [83, 667]) k.fx(x, 984, 'star', 10);
                skipLabel.active = false;
                if (collect) {
                    skipTouch.active = false;
                    collect.active = true;
                    if (receipt) receipt.active = true;
                }
                hosts.forEach(n => { if (n.active) k.pose(n, rank > 1 ? 'Jackpot' : 'Celebrate'); });
            } else if (total > 0 && total < amount && t - lastSound > .112 + .135 * (elapsed / duration) ** 3 && local > .19) {
                k.sound('coin');
                lastSound = t;
            }
            hosts.forEach((n, i) => {
                if (!n.active) return;
                const flank = rank === 3 && i !== 1;
                const enter = flank && !skip ? easeOut((local - (i === 0 ? .08 : .22)) / .65) : show;
                const x = flank ? 375 + (i - 1) * (226 + 218 * (1 - enter)) : 375;
                const y = flank ? 494 : feature ? 423 : 391;
                const lift = rank === 3 && i === 1 ? 45 * e : 0;
                k.pos(n, x, y + 160 * (1 - enter) - lift);
                k.scale(n, flank ? .54 : (i === 1 ? 1.045 : .96) * (.74 + .26 * show));
            });
            const pulse = impactAt < 0 || k.calm ? 0 : Math.sin(Math.PI * clamp((t - impactAt) / .84));
            k.pos(heading, 375, (ledger ? 695 : 712) + 65 * (1 - e));
            k.scale(heading, .47 + .53 * e);
            k.pos(water, 375, 715 + 42 * (1 - e) + (k.calm ? 0 : 9 * Math.cos(t * 3)));
            k.pos(pile, 375, 1155 + 320 * (1 - show));
            k.scale(meter, (.79 + .21 * show) * (1 + .046 * pulse));
            k.scale(glow, .8 + .5 * pulse);
            k.alpha(crown, k.calm ? 65 : 105 + 144 * (1 - e) + 119 * pulse);
            const at = impactAt >= 0 ? t - impactAt : local;
            const glide = k.calm ? 1 : smooth(at / 1.02);
            for (const fountain of fountains) {
                k.alpha(fountain, k.calm ? 76 : 72 + 177 * Math.sin(glide * Math.PI));
                k.scale(fountain, 1, .58 + .66 * glide);
            }
            rims.forEach((n, i) => {
                const side = i ? 1 : -1;
                k.pos(n, 375 + side * (61 + 251 * glide), meterY - 73 + 42 * glide ** 6);
                k.scale(n, .44 + .86 * Math.sin(Math.PI * glide));
                n.angle = side * (glide - .5) * 10;
            });
            jets(t - launchedAt, rank);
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

    transition(parent: Node, index: number, switchScene: () => void, end: () => void) {
        const k = this.k;
        const i = index === 0 || index === 2 ? index : 1;
        const from = k.root.name;
        // A story has just introduced its host. Let that pose dissolve into
        // the feature foreground instead of replaying its entrance badge.
        if (k.calm || from.startsWith('Story')) {
            const fade = k.group(parent, 'Dawn', 375, 667);
            k.rect(fade, 0, 0, 755, 1339, ink[i]);
            if (k.calm) {
                this.cover(parent, .68, switchScene, end, s => k.alpha(fade, s * 255));
                return;
            }
            this.glow(fade, 0, -147, 1270, 1070, accent[i]);
            const light = k.radiance(fade, 0, -147, 1140, 1160, '#ffe689', 3);
            const crest = this.flare(fade, 0, -147, '#ffefad', 825);
            const ripple = k.radiance(fade, 0, -147, 1040, 1040, '#fff5af', 1);
            this.cover(parent, .90, switchScene, end, (s, t) => {
                k.alpha(fade, 255 * s);
                k.scale(crest, .42 + .6 * s, .26 + .43 * s);
                k.scale(ripple, .18 + .94 * t);
                light.angle = 17 * t;
            }, () => k.sound('bubble'));
            return;
        }
        if (from.startsWith('Intro') || from === 'Award' || from === 'Title') {
            this.crossing(parent, from === 'Award' ? 3 : i, switchScene, end, from === 'Title');
            return;
        }
        const portal = k.group(parent, 'FestivalPortal', 375, 667);
        const rings = portal.addComponent(Graphics);
        // Radius 818 reaches the four corners before underscene replacement.
        for (const [radius, tone] of [[895, '#fffde5'], [875, accent[i]], [834, '#ffdc67'], [818, ink[i]]] as const) {
            rings.fillColor = new Color().fromHEX(tone);
            rings.circle(0, 0, radius);
            rings.fill();
        }
        const sun = this.sun(portal, 0, 0, 18, 812);
        this.glow(portal, 0, 0, 1480, 1480, accent[i]);
        const edge = k.radiance(portal, 0, 0, 1850, 1850, '#fff8ad', 1);
        const rays = k.radiance(portal, 0, 0, 1440, 1440, '#ffe68a', 3);
        const bead = k.group(parent, 'Ripple', 375, 667);
        const light = this.flare(bead, 0, 0, '#ffe998', 825);
        k.img(bead, index === 3 ? 'logo' : 'medal' + i, 0, 0,
            index === 3 ? 537 : 252, index === 3 ? 263 : 252);
        const streams = Array.from({ length: 15 }, (_, n) =>
            k.img(bead, n % 4 ? mist[i] : 'star', 0, 0, n % 2 ? 74 : 46, n % 2 ? 74 : 46));
        k.scale(portal, .001);
        k.scale(bead, .001);
        k.sound(i === 1 ? 'spray' : 'rush');
        this.cover(parent, 1.24, switchScene, end, (s, t) => {
            k.scale(portal, Math.max(.001, s));
            k.scale(bead, .001 + s * 1.18);
            k.scale(edge, 1.18);
            k.scale(light, .52 + .71 * s);
            rays.angle = -t * 26;
            sun.angle = t * 31;
            streams.forEach((n, j) => {
                const a = j * TAU / streams.length + t * .86;
                const d = 302 + 61 * Math.sin(t * Math.PI * 2 + j * .65) + 75 * t;
                k.pos(n, d * Math.cos(a), d * Math.sin(a));
                n.angle = j * 21 + t * 96;
            });
        }, () => k.sound('bowl'));
    }

    // Two scalloped sheets meet along a gold seam. They fill the canvas even
    // if the browser misses the midpoint frame. Each sheet moves just once.
    private crossing(parent: Node, i: number, swap: () => void, end: () => void, title: boolean) {
        const k = this.k, award = i === 3;
        const sheets = [-1, 1].map(side => {
            const n = k.group(parent, 'FoamCrest', 375 + side * 920, 667);
            const shape = n.addComponent(Graphics);
            k.scale(n, side, 1);
            for (const [edge, tone] of [[50, '#fffbde'], [43, '#ffd450'], [33, accent[i]], [12, ink[i]]] as const) {
                shape.fillColor = new Color().fromHEX(tone);
                shape.moveTo(0, -720);
                shape.lineTo(680, -720);
                shape.lineTo(680, 720);
                shape.lineTo(-edge, 720);
                for (let j = 0; j < 8; j++) {
                    const y = 720 - j * 180;
                    const bulge = (j % 2 ? 143 : 91) + edge;
                    shape.bezierCurveTo(-bulge, y - 16, -bulge, y - 164, -edge, y - 180);
                }
                shape.close();
                shape.fill();
            }
            this.glow(n, 37, 0, 703, 1690, accent[i], 192);
            k.radiance(n, 115, 0, 506, 1980, accent[i]);
            for (let j = 0; j < 7; j++) {
                const d = j % 2 ? 64 : 47;
                k.radiance(n, -(j % 2 ? 98 : 61), -540 + j * 180, 207, 278, '#fff6aa');
                k.img(n, award ? 'coin' : mist[i], 58 + 30 * (j % 2), -540 + j * 180, d, d);
                k.img(n, 'star', 114, -458 + j * 180, 43, 43);
            }
            return n;
        });
        const shine = k.group(parent, 'GoldenSeam', 375, 667);
        k.radiance(shine, 0, 0, 382, 2034, '#fff9cc');
        k.radiance(shine, 0, 0, 1220, 1070, accent[i], 3);
        const flares = [-1, 1].map(side => this.flare(shine, 0, side * 370, '#ffea82', 530));
        const gem = k.img(shine, award ? 'coin' : title ? 'bubble' : mist[i], 0, 0, 183, 183);
        if (!title && !award) k.sound('rush');
        this.cover(parent, title ? 1.02 : award ? .96 : 1.08, swap, end, (s, t) => {
            sheets.forEach((node, j) => k.pos(node, 375 + (j ? 1 : -1) * (642 - 654 * s), 667));
            k.alpha(shine, 255 * s ** 2);
            k.scale(gem, .52 + .48 * s);
            flares.forEach((n, j) => k.pos(n, 0, (j ? 1 : -1) * (123 + 486 * (1 - s))));
        }, () => k.sound(award ? 'coin' : 'bubble'));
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

    private glintPath(parent: Node, y: number, span: number, curve: number) {
        const k = this.k;
        if (k.calm) return;
        const glint = k.group(parent, 'GildedEdge', 375, y);
        k.radiance(glint, 0, 0, 158, 121, '#ffd747');
        k.radiance(glint, 0, 0, 149, 182, '#fffbaa', 2);
        k.tick((_, t) => {
            const p = clamp(((t + 2.84) % 3.7) / 1.30);
            const d = 2 * p - 1;
            k.scale(glint, Math.sin(p * Math.PI));
            k.pos(glint, 375 + span * d, y + d * d * curve);
            glint.angle = -p * 120;
        });
    }

    // The cast and lettering stay in front of the strongest highlights.
    // The two tips travel up the sides of the emblem like curling spray.
    private emblem(parent: Node, y: number, i: number) {
        const k = this.k;
        const light = k.radiance(parent, 375, y, 1050, 480, accent[i]);
        k.alpha(light, 145);
        if (k.calm) return;
        const tips = [-1, 1].map(side => this.flare(parent, 375 + side * 284, y, '#ffda51'));
        const bow = k.radiance(parent, 375, y, 920, 483, '#ffe68d', 1);
        k.tick((_, t) => {
            const u = clamp((t - .28) / 1.12);
            const angle = smooth(u) * Math.PI * .54;
            const drift = Math.sin(1.89 * t);
            k.scale(bow, .26 + .74 * easeOut(u) + .024 * drift);
            k.alpha(bow, 115 + 72 * Math.sin(Math.PI * u) + 41 * drift);
            k.alpha(light, 178 + 62 * drift);
            tips.forEach((n, j) => {
                const side = j ? 1 : -1;
                k.pos(n, 375 + side * (327 + 18 * drift) * Math.sin(angle),
                    y + 154 * Math.cos(angle) + side * 54 * Math.cos(t * 1.6));
                k.scale(n, .77 + .28 * Math.cos(t * 2.2 + 2 * j));
                n.angle = side * (19 - u * 24);
            });
        });
    }

    private prompt(name: string, text: string, y: number, fn: () => void, size = 55) {
        const k = this.k, p = k.group(k.root, name + 'Dock', 375, y);
        const aura = k.radiance(p, 0, 0, 855, 324, '#ffbb1e');
        k.alpha(aura, 183);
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
            k.alpha(aura, 146 + 103 * q);
            k.pos(p, 375, y + 85 * (1 - easeOut(t / .86)));
            arrows.forEach((n, i) => k.pos(n, (i ? 1 : -1) * (282 - 12 * q), 0));
        });
        return button;
    }

    title(start: () => void) {
        const k = this.k, p = k.root;
        this.horizon(3, true);
        this.stream(p, 'bubble', 21);
        const chang = this.hero(p, 1, 375, 365, 566, 'Cast', .02);
        const mali = this.hero(p, 0, 164, 547, 354, 'Invite', .14, -210);
        const ton = this.hero(p, 2, 588, 551, 356, 'Cheer', .21, 210);
        const wave = k.img(p, 'splash', 375, 702, 792, 420);
        k.img(p, 'bowl1', 375, 726, 398, 282);
        this.emblem(p, 830, 3);
        const logo = k.img(p, 'logo', 375, 832, 733, 360);
        this.glintPath(p, 769, 248, 38);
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

    intro(index: number, practice: boolean, launch: () => void) {
        const k = this.k, p = k.root;
        this.horizon(index);
        this.stream(p, mist[index], 24);
        k.burst(index === 1 ? 'Wave' : 'Shower', 375, 667);
        const lead = this.hero(p, index, 375, 463, [551, 595, 529][index],
            ['Invite', 'Cast', 'Boost'][index], 0);
        const foreground = k.group(p, 'CeremonialArch', 375, 681);
        if (index === 1) {
            k.img(foreground, 'splash', 0, -29, 785, 420);
        } else {
            // Tiered garlands for Mali, an overlapping lock of coins for Ton.
            for (const side of [-1, 1]) {
                for (let j = 0; j < 8; j++) {
                    const u = j / 7, d = 37 + u * 56;
                    const petal = k.img(foreground, mist[index], side * (345 - 221 * u * u),
                        -231 + 244 * u, d, d);
                    petal.angle = side * (j * 54 + 12);
                }
            }
        }
        this.glow(foreground, 0, 35, 775, 195, accent[index], 225);
        this.emblem(p, 831, index);
        const words = k.img(p, 'entry' + index, 375, 831, 715, 391);
        this.glintPath(p, 777, 253, 25);
        k.label(p, practice ? 'PRACTICE  ·  NO CREDIT CHANGE' : 'SILOM SPLASH',
            375, 59, 34, 710, '#fff1a8', ink[index], 5);
        k.label(p, ['Match 3 prizes', 'Spin the wheel', 'Lock the coins'][index],
            375, 1063, 49, 650, '#ffffff', ink[index], 5);
        let leaving = false;
        const enter = () => { if (!leaving) { leaving = true; launch(); } };
        const backdrop = k.group(p, 'EnterFeature', 375, 564, 750, 1128);
        k.hit(backdrop, enter);
        this.prompt('StartBonus', 'TAP TO START', 1210, enter, 51);
        const chime = ['bowl', 'spray', 'coin'][index];
        if (k.calm) { k.sound(chime); return; }
        k.after(.69, () => {
            if (leaving) return;
            k.sound(chime);
            for (const x of [90, 660]) k.fx(x, 670, fx[index], 14);
        });
        let gesture = -1;
        k.tick((_, t) => {
            const ease = easeOut((t - .24) / .83);
            k.pos(foreground, 375, 681 + 203 * (1 - ease) + 5 * Math.sin(t * 2));
            k.scale(foreground, .6 + ease * .4);
            k.scale(words, .01 + .99 * easeOut((t - .34) / .84));
            const beat = Math.floor((t - 2.45) / 3.7);
            if (beat > gesture && !leaving) {
                gesture = beat;
                k.pose(lead, (beat % 2 ? ['Draw', 'Cast', 'Refill'] : ['Celebrate', 'Cheer', 'Triumph'])[index]);
                k.fx(index ? 628 : 115, 598, fx[index], 10);
            }
        });
    }
}
