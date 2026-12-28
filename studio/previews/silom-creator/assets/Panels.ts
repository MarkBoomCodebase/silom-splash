import { Kit } from './Kit';
import { PAY, PRIZES, STAKE, INITIAL_CREDITS, BUY_OPTIONS } from './Rules';

const gold = '#ffea83', ice = '#9ef6ff', paper = '#fffceb', deep = '#071642';
const bonuses = ['PICK BONUS', 'FREE GAMES', 'HOLD & SPIN', 'BUY BONUS'];
const prizes = ['MINI', 'MINOR', 'MAJOR', 'GRAND'];
const skins = ['green', 'blue', 'violet', 'red'];
const rounds = [1, 2, 3, 5, 7, 10, 12, 15, 20, 30, 50, 100];
const titles = {
    menu: 'MENU', help: 'HOW TO PLAY', auto: 'AUTO SPINS', rounds: 'DEMO ROUNDS',
    gallery: 'WIN PREVIEW', history: 'ROUND HISTORY', summary: 'AUTO RESULTS',
    reset: 'RESTART DEMO?', detail: 'RESULT', breakdown: 'BONUS DETAILS'
};

export class Panels {
    private selected = 10;
    constructor(private k: Kit, private game: any) {}

    private text(text: string, y: number, size = 31, color = paper, x = 375, width = 637) {
        return this.k.label(this.k.root, text, x, y, size, width, color, deep, 2);
    }
    private btn(name: string, text: string, x: number, y: number, w: number, h: number,
        fn: () => void, skin = 'blue', size = 33) {
        return this.k.button(this.k.root, name, text, x, y, w, h, fn, skin, size);
    }
    private setup(name: string, title = titles[name]) {
        const k = this.k;
        k.scene('Panel' + name);
        const p = k.root;
        k.rect(p, 375, 667, 754, 1338, '#001542', 0, 189);
        k.rect(p, 375, 661, 708, 1058, '#ee9a18', 48);
        k.rect(p, 375, 657, 702, 1052, '#fff398', 48);
        k.rect(p, 375, 657, 693, 1043, '#081f62', 45);
        k.rect(p, 375, 692, 676, 946, '#061846', 37, 221);
        // Keep the sky light near the heading and just enough contrast for the
        // pay table. Nothing moves underneath a number the player is reading.
        k.alpha(k.radiance(p, 375, 205, 836, 475, '#38afff'), 103);
        k.alpha(k.radiance(p, 375, 125, 792, 282, '#ffb241'), 147);
        k.img(p, 'violet', 375, 130, 662, 134);
        this.text(title, 126, 54, gold, 375, 525);
        for (const side of [-1, 1]) {
            const blossom = k.img(p, 'flower', 375 + side * 313, 152, 95, 89);
            blossom.angle = side * 15;
            if (!k.calm) {
                const star = k.radiance(p, 375 + side * 350, 256, 132, 234, '#fff2be', 2);
                k.tick((_, t) => {
                    blossom.angle = side * (15 + 9 * Math.sin(t * 1.8));
                    const u = Math.min(1, ((t + (side > 0 ? 2.65 : 0)) % 5.3) / 2.18);
                    k.pos(star, 375 + side * 350, 162 + 971 * u * u * (3 - 2 * u));
                    k.scale(star, Math.sin(Math.PI * u));
                    star.angle = side * 150 * u;
                });
            }
        }
        this.btn('Close', 'X', 678, 54, 84, 84, () => this.game.home(), 'roundBlue', 38);
        if (!k.calm) {
            k.alpha(p, 30);
            let settled = false;
            k.tick((_, t) => {
                if (settled) return;
                const u = Math.min(1, t / .42);
                k.alpha(p, 30 + 225 * u * (2 - u));
                settled = u === 1;
            });
        }
    }
    private back(fn = () => this.game.home(), text = 'BACK') {
        this.btn('Back', text, 375, 1198, 389, 111, fn, 'green', 42);
    }
    private band(y: number, h = 72, color = '#123476') {
        return this.k.rect(this.k.root, 375, y, 635, h, color, 18);
    }
    private line(key: string, value: string, y: number, tint = gold) {
        this.text(key, y, 31, paper, 232, 355);
        this.text(value, y, 34, tint, 548, 259);
    }
    private cast(y: number, size: number) {
        const k = this.k;
        k.alpha(k.radiance(k.root, 375, y, size * 3.7, size * 1.98, '#41e9ff', 3), 164);
        [1, 0, 2].forEach((i, j) => {
            const actor = k.actor(k.root, i, 375 + (i - 1) * size * .72, y + (i === 1 ? -21 : 8),
                size * (i === 1 ? 1.13 : .93), 'Idle');
            if (!k.calm) k.after(j * .15 + .09, () => k.pose(actor, ['Invite', 'Cheer', 'Ready'][i]));
        });
        k.img(k.root, 'pool', 375, y + size * .56, size * 2.75, size * .72);
    }
    show(name: string) {
        if (name === 'help') return this.help();
        if (name === 'history') return this.history();
        const k = this.k, g = this.game;
        this.setup(name);
        if (name === 'menu') {
            this.cast(380, 229);
            (['music', 'sfx'] as const).forEach((key, i) => {
                const b = this.btn(i ? 'Sfx' : 'Music', '', 221 + 308 * i, 581, 298, 99,
                    () => { k.audio.toggle(key); sync(); });
                const label = k.label(b, '', 0, 0, 35, 254);
                const sync = () => {
                    k.swap(b, k.audio[key] ? 'green' : 'navy');
                    k.text(label, key.toUpperCase() + (k.audio[key] ? '   ON' : '   OFF'));
                };
                sync();
            });
            ['help', 'history', 'gallery', 'title'].forEach((action, i) =>
                this.btn('Menu' + action, ['HELP', 'HISTORY', 'WINS', 'TITLE'][i], 221 + 308 * (i % 2),
                    722 + Math.floor(i / 2) * 129, 296, 107,
                    () => action === 'title' ? g.title() : this.show(action), i === 2 ? 'violet' : 'blue', 38));
            this.btn('MenuReset', 'RESET DEMO', 375, 1012, 389, 93, () => this.show('reset'), 'red');
            this.back(() => g.home(), 'RESUME');
        } else if (name === 'gallery') {
            this.text('Watch any award without changing your credits.', 270, 29, ice);
            [15, 120, 300, 650].forEach((amount, i) => {
                const y = 424 + i * 185;
                const b = this.btn('Preview' + i, '', 375, y, 590, 155, () => g.preview(i), skins[i]);
                const aura = k.radiance(b, -126, -4, 405, 175, ['#99edff','#79ffd5','#ffd18f','#ffb151'][i]);
                k.alpha(aura, 136);
                const mark = k.img(b, 'win' + i, -126, -4, i ? 253 : 220, i ? 132 : 65);
                k.label(b, 'PREVIEW', 112, -28, 25, 215, paper);
                k.label(b, k.fmt(amount), 112, 18, 45, 225, '#fff9c0');
                if (!k.calm) k.tick((_, t) => {
                    const u = Math.min(1, Math.max(0, (t - i * .12) / .56));
                    k.scale(mark, .68 + .32 * (1 - (1 - u) ** 3));
                    k.alpha(aura, 122 + 92 * Math.cos(1.13 * t - i * .78) ** 4);
                });
            });
            this.back(() => this.show('menu'));
        } else if (name === 'reset') {
            this.cast(474, 246);
            this.text('Restore ' + INITIAL_CREDITS.toLocaleString('en-US') + ' demo credits?', 741, 44, gold);
            this.text('Round history and the gold collected\nin all three bowls will be cleared.', 854, 34);
            this.btn('Cancel', 'CANCEL', 222, 1041, 287, 104, () => this.show('menu'));
            this.btn('ConfirmReset', 'RESET', 528, 1041, 287, 104, () => g.reset(), 'red', 38);
        } else if (name === 'auto') {
            this.text('Select a number of spins to begin.', 293, 37);
            [10, 20, 50, 100].forEach((n, i) => this.btn('Auto' + n, String(n),
                222 + 306 * (i % 2), 427 + 156 * Math.floor(i / 2), 285, 133, () => g.autoStart(n, g.turbo), 'blue', 53));
            this.btn('UntilStop', 'UNTIL STOPPED', 375, 750, 587, 108, () => g.autoStart(Infinity, false), 'green', 42);
            this.btn('TurboAuto', 'TURBO UNTIL STOPPED', 375, 881, 587, 108, () => g.autoStart(Infinity, true), 'violet', 40);
            this.text('Tap STOP to end Auto.\nAuto pauses while you play a bonus.', 1039, 33, ice);
            this.back();
        } else if (name === 'rounds') {
            this.text('Choose how many rounds to play automatically.', 302, 31);
            const pick = (n: number) => {
                this.selected = n;
                buttons.forEach((node, i) => k.swap(node, rounds[i] === n ? 'green' : 'blue'));
                k.text(action, 'PLAY ' + n);
            };
            const buttons = rounds.map((n, i) => this.btn('Rounds' + n, String(n),
                171 + 204 * (i % 3), 438 + 130 * Math.floor(i / 3), 189, 113, () => pick(n), 'blue', 44));
            this.btn('Max', 'MAX', 183, 1010, 201, 116, () => pick(100), 'violet', 38);
            const start = this.btn('StartRounds', '', 497, 1010, 358, 116, () => g.autoStart(this.selected, g.turbo), 'green');
            const action = k.label(start, '', 0, 0, 43, 311);
            pick(this.selected);
            this.back();
        } else if (name === 'summary') {
            const s = g.summary;
            this.line('Rounds', String(s.rounds), 288);
            if (s.hits !== undefined) this.line('Hit spins', String(s.hits), 374);
            this.line('Credits used', k.fmt(s.spent), 464);
            if (s.features && s.awards) {
                for (let i = 0; i < 3; i++) {
                    this.band(564 + i * 81);
                    this.line(bonuses[i] + '  x ' + s.features[i], k.fmt(s.awards[i]), 564 + i * 81, ice);
                }
            } else this.cast(615, 171);
            this.line('Net change', k.fmt(Math.round((s.won - s.spent) * 100) / 100), 838);
            this.text('TOTAL WIN', 958, 37, ice);
            const amount = this.text(k.fmt(s.won), 1046, 72, gold);
            if (!k.calm) k.tick((_, t) => { if (t < 1.3) k.text(amount, k.fmt(s.won * (1 - (1 - Math.min(1, t)) ** 3))); });
            this.back(() => g.home(), 'CONTINUE');
        } else this.back();
    }
    private help(tab = 0, feature = 0) {
        const k = this.k;
        this.setup('help');
        ['PLAY', 'BONUSES', 'PAYS'].forEach((s, i) => this.btn('Help' + i, s, 166 + i * 209, 260,
            205, 87, () => this.help(i), tab === i ? 'green' : 'blue', 32));
        if (tab === 0) {
            this.text('243 WAYS TO WIN', 354, 45, gold);
            this.text(STAKE + ' credits per spin. Match on 3 or more reels\nfrom the left. Only the longest run pays.', 437, 30);
            // Cycle the four actual combinations, not pre-set pay lines.
            const example = [[0, 2], [1], [0, 2]];
            example.forEach((matches, c) => {
                for (let r = 0; r < 3; r++) {
                    const x = 136 + c * 73, y = 523 + r * 50;
                    k.rect(k.root, x, y, 67, 47, '#143775', 7);
                    if (!matches.includes(r)) continue;
                    const spot = k.rect(k.root, x, y, 66, 46, '#e67900', 7);
                    const duck = k.img(k.root, 'duck', x, y, 50, 45);
                    if (!k.calm) k.tick((_, t) => {
                        const step = Math.floor(t / .9) % 4;
                        const selected = c === 1 || r === (c ? step % 2 : step >> 1) * 2;
                        spot.active = selected;
                        k.alpha(duck, selected ? 255 : 116);
                    });
                }
            });
            this.text('2 x 1 x 2 = 4 WAYS', 547, 37, gold, 498, 324);
            this.text('Match in any row', 598, 28, ice, 498, 324);
            for (let i = 0; i < 3; i++) {
                const x = 177 + i * 198;
                k.img(k.root, 'medal' + i, x, 706, 101, 101);
                this.text(['WILD', 'FREE', 'HOLD'][i], 768, 28, gold, x, 160);
            }
            this.text('Red medals replace regular symbols on reels 2–4.\nGold fills the matching bowl. Any level can\ntrigger a bonus. Only that bowl resets.', 864, 29);
            this.text('Tap a hero to practice for free.\nTurbo speeds up the reels. Auto pauses during\nbonuses and resumes after you collect.', 1009, 29, ice);
        } else if (tab === 1) {
            [...bonuses].forEach((_, i) => this.btn('Guide' + i, ['PICK', 'FREE', 'HOLD', 'BUY'][i],
                141 + i * 156, 360, 152, 76, () => this.help(1, i), feature === i ? 'orange' : 'navy', 28));
            if (feature < 3) k.actor(k.root, feature, 375, 535, 197, 'Invite');
            else this.cast(541, 145);
            this.text(bonuses[feature], 693, 44, gold);
            const guide = [
                'A red Wild can open the Pick Bonus.\nTap bowls until 3 prizes match.\nThe order of reveals is set before you pick.\n\nSeveral features can open on the same spin.\nCollect each prize to move to the next.',
                '3 blue medals guarantee entry. Fewer can trigger it.\nSpin the wheel for 5, 7, 8, 10, 15 or 20 games.\nBubbles pay on consecutive reels from reel 2.\nA gap ends the chain. At 3 rows regular symbols\nalso pay. Three drops let reels 2–5 expand\nto as many as 8 symbols each.',
                '6 green medals guarantee entry. Fewer can\ntrigger it. Each green medal locks a coin.\nNew coins restore 3 respins. If all 3 opening\nspins miss, you get one retry of 3 spins.\n\nFill all 15 spots to win GRAND.',
                '1 random power costs ' + BUY_OPTIONS[0].cost + ' and starts with 1 coin.\nAll powers cost ' + BUY_OPTIONS[1].cost + ' and start with 3 boards,\n3 coins each and 5 respins. Mali multiplies by\n2, 3 or 4. Chang brings 1 to 3 boards. Ton gives\n5 respins. A new coin resets its own board.\nFull boards win GRAND. Your gold stays in place.'
            ];
            this.text(guide[feature], 889, 29);
            this.text('Demo credits only. No cash prizes.', 1068, 27, ice);
        } else {
            for (let i = 0; i < 4; i++) {
                const x = 142 + i * 156;
                this.text(prizes[i], 350, 26, ice, x, 148);
                this.text(k.fmt(PRIZES[i]), 394, 28, gold, x, 147);
            }
            this.text('CREDITS PER WAY', 469, 36, gold);
            ['Symbol', '3 reels', '4 reels', '5 reels'].forEach((s, i) => this.text(s, 528, 26, ice, 140 + i * 156, 143));
            Object.keys(PAY).forEach((key, i) => {
                const y = 589 + i * 62;
                if (i % 2 === 0) this.band(y, 58);
                k.img(k.root, key, 140, y, 61, 56);
                PAY[key].forEach((amount, j) => this.text(k.fmt(amount), y, 29, paper, 296 + j * 156, 142));
            });
            this.text('2 x 1 x 2 matching symbols pay 4 ways.', 1090, 27, ice);
        }
        this.btn('HelpHistory', 'HISTORY', 218, 1191, 286, 102, () => this.history());
        this.btn('GotIt', 'GOT IT', 533, 1191, 286, 102, () => this.game.home(), 'green');
    }

    private pages(page: number, count: number, go: (p: number) => void, y: number) {
        if (count < 2) return;
        if (page > 0) this.btn('PrevPage', 'PREV', 190, y, 173, 76, () => go(page - 1));
        this.text((page + 1) + ' / ' + count, y, 32, paper, 375, 147);
        if (page + 1 < count) this.btn('NextPage', 'NEXT', 560, y, 173, 76, () => go(page + 1));
    }

    private history(filter = -1, page = 0) {
        this.setup('history');
        const k = this.k, tally = this.game.tally;
        const rows = tally.recent.filter(row => filter < 0 || row.bonuses.some(b => b.index === filter));
        this.text('CREDIT    ' + k.fmt(tally.count.score), 255, 37, gold);
        ['ALL', 'PICK', 'FREE', 'HOLD', 'BUY'].forEach((n, i) => this.btn('Filter' + n, n,
            119 + i * 128, 348, 125, 79, () => this.history(i - 1), filter === i - 1 ? 'green' : 'blue', 27));
        if (!rows.length) this.text(tally.recent.length ? 'No results for this bonus yet.' : 'Spin to see your results here.', 670, 35, ice);
        else {
            ['Round', 'Base', 'Bonus', 'Total'].forEach((s, i) => this.text(s, 439, 28, ice, [116, 253, 420, 602][i], 126));
            rows.slice(page * 6, page * 6 + 6).forEach((row, j) => {
                const y = 508 + 83 * j;
                const band = this.band(y, 76, j % 2 ? '#113674' : '#124690');
                band.name = 'Round' + row.round;
                k.hit(band, () => this.detail(rows, page * 6 + j, filter));
                this.text(String(row.round), y, 31, paper, 116, 106);
                this.text(k.fmt(row.base), y, 29, paper, 253, 152);
                const tags = row.bonuses.map(b => ['PICK', 'FREE', 'HOLD', 'BUY'][b.index]);
                if (tags.length) this.text(tags.join(' + '), y - 17, 21, ice, 420, 154);
                this.text(k.fmt(row.bonus), y + (tags.length ? 13 : 0), 29, paper, 420, 157);
                this.text(k.fmt(row.total), y, 30, gold, 602, 163);
            });
            this.pages(page, Math.ceil(rows.length / 6), n => this.history(filter, n), 1017);
            this.text('Tap a result to inspect the last 20 rounds.', 1100, 28, ice);
        }
        this.back(() => this.show('menu'));
    }

    private detail(rows: any[], index: number, filter: number) {
        const k = this.k, row = rows[index];
        this.setup('detail', 'ROUND ' + row.round);
        if (row.columns) {
            row.columns.forEach((items, c) => items.forEach((id, r) => {
                const lit = row.hits.includes(r * 5 + c) || row.bonuses.some(b => b.index === id);
                const x = 155 + 110 * c, y = 277 + r * 95;
                k.rect(k.root, x, y, 106, 91, lit ? '#dd900e' : '#153d83', 15);
                k.img(k.root, typeof id === 'number' ? 'medal' + id : id, x, y, typeof id === 'number' ? 81 : 88, 81);
            }));
            row.wins.forEach((w, n) => this.line(w.symbol.toUpperCase() + '   ' + w.length + ' reels   ' +
                w.ways + ' x ' + k.fmt(w.unit), k.fmt(w.amount), 550 + n * 45));
            if (!row.wins.length) this.text('No base win', 576, 30, ice);
        } else {
            this.cast(363, 195);
            this.text(row.purchase.option ? 'ALL 3 POWERS' : '1 RANDOM POWER', 546, 38, gold);
            this.text(row.purchase.powers.map(i => ['Multiplier', 'Boards', '5 respins'][i]).join(' + '), 602, 31);
        }
        if (row.bonuses.length) this.btn('Breakdown', 'BONUS DETAILS     ' + k.fmt(row.bonus), 375, 721, 563, 86,
            () => this.breakdown(row, () => this.detail(rows, index, filter)), 'violet', 32);
        this.line('Cost', k.fmt(row.stake), 803);
        this.line('Total win', k.fmt(row.total), 858);
        this.line('Net change', k.fmt(Math.round((row.total - row.stake) * 100) / 100), 913);
        this.line('Credit after round', k.fmt(row.balance), 968, ice);
        if (index > 0) this.btn('Newer', 'NEWER', 225, 1060, 272, 84, () => this.detail(rows, index - 1, filter));
        if (index + 1 < rows.length) this.btn('Older', 'OLDER', 525, 1060, 272, 84, () => this.detail(rows, index + 1, filter));
        this.back(() => this.history(filter, Math.floor(index / 6)));
    }

    private breakdown(row: any, back: () => void, page = 0) {
        const k = this.k, details: Array<[string, number]> = [];
        this.setup('breakdown');
        if (row.purchase) {
            row.purchase.boards.forEach((b, i) => {
                details.push(['Board ' + (i + 1) + '   ' + b.coins + ' coins', b.total]);
                if (b.grand) details.push(['Including GRAND', b.grand]);
            });
        } else row.bonuses.forEach(b => {
            details.push([bonuses[b.index], b.total]);
            b.detail.values.forEach((v, n) => details.push([b.detail.name + (b.detail.values.length > 1 ? ' ' + (n + 1) : ''), v]));
            if (b.detail.grand) details.push(['GRAND', b.detail.grand]);
        });
        this.text('ROUND ' + row.round + '    /    BONUS ' + k.fmt(row.bonus), 275, 37, gold);
        details.slice(page * 10, page * 10 + 10).forEach(([label, v], i) => {
            if (i % 2 === 0) this.band(365 + i * 65, 60);
            this.line(label, k.fmt(v), 365 + i * 65, bonuses.includes(label) ? gold : ice);
        });
        this.pages(page, Math.ceil(details.length / 10), n => this.breakdown(row, back, n), 1061);
        this.back(back);
    }
}
