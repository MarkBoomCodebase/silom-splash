// What happens and what it pays. No pictures and no sound: this file can move to a server as it is.
import { BLUE, GREEN, Odds, RED, WILD } from './Odds';

/** v: value times the bet. jp: 1 MAJOR, 2 MINOR, 3 MINI, 0 plain money. c: colour of the pot it belongs to. */
export interface Coin { v: number; jp: number; c: number }
export interface Win { line: number; symbol: number; cells: number[]; pay: number }
export interface Spin {
    grid: number[][];                       // grid[reel][row]
    coins: (Coin | null)[];                 // one per field, reel * 3 + row; only where a god landed
    wins: Win[];
    pay: number;                            // of all lines, in credits
    opens: number[];                        // colours whose pot opens the bonus
}

const chance = (p: number) => Math.random() < p;
/** place in a list of weights */
const draw = (w: number[]) => {
    let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < w.length - 1 && (r -= w[i]) >= 0)
        i++;
    return i;
};
export const round = (v: number) => Math.round(v * 100) / 100;

function newCoin(c: number, weights: number[]): Coin {
    const i = draw([...weights, ...Odds.coinJackpot]), n = weights.length;
    return i < n ? { v: Odds.coins[i], jp: 0, c } : { v: Odds.jackpots[i - n], jp: i - n, c };
}

// ---- the pots: how many gods of each colour have come, kept for every bet by itself
const counts: Record<number, number[]> = {};
export const potCounts = (bet: number) => counts[bet] || (counts[bet] = [0, 0, 0]);
export const openChance = (n: number) => {
    const o = Odds.open;
    return o.first + (Math.min(n, o.count) - 1) / (o.count - 1) * (o.full - o.first);
};

// ---- one spin of the main game
const SYMBOLS = [WILD, 3, 5, 4, 10, 6, 7, 8, 9, RED, BLUE, GREEN];

export function spin(bet: number): Spin {
    const grid = Odds.reels.map(([w, a, b, c, d, letter, god]) => {
        const p = [w, a, b, c, d, letter, letter, letter, letter, god, god, god];
        return [0, 1, 2].map(() => SYMBOLS[draw(p)]);
    });
    const have = potCounts(bet), opens = [] as number[];
    const coins = ([] as (Coin | null)[]).concat(...grid.map(r => r.map(k => {
        if (k > GREEN)
            return null;
        have[k]++;
        if (opens.indexOf(k) < 0 && chance(openChance(have[k])))
            opens.push(k);
        return newCoin(k, Odds.normal);
    })));
    opens.sort();
    opens.forEach(k => have[k] = 0);
    const wins = lineWins(grid, bet);
    return { grid, coins, wins, opens, pay: round(wins.reduce((a, w) => a + w.pay, 0)) };
}

/** Best prize of every line, from the left; WILD stands in for everything but the gods. */
export function lineWins(grid: number[][], bet: number): Win[] {
    const out: Win[] = [];
    Odds.lines.forEach((rows, line) => {
        const s = rows.map((j, r) => grid[r][j]);
        const run = (k: number) => {
            let n = 0;
            while (n < 5 && (s[n] === k || s[n] === WILD))
                n++;
            return n;
        };
        const first = s.find(k => k !== WILD);
        let best = 0, len = 0, symbol = WILD;
        for (const k of [WILD, first]) {
            if (k === undefined || k <= GREEN)
                continue;
            const n = k === WILD ? s.findIndex(q => q !== WILD) : run(k), m = n < 0 ? 5 : n;
            const p = m > 2 ? Odds.pays[k][m - 3] : 0;
            if (p > best) {
                best = p;
                len = m;
                symbol = k;
            }
        }
        if (best)
            out.push({
                line, symbol, pay: round(best * bet / 25), cells: rows.slice(0, len).map((j, r) => r * 3 + j)
            });
    });
    return out;
}

// ---- the bonus: coins stay, every new one gives the spins back
export interface HoldBoard { coins: (Coin | null)[]; left: number; over: boolean; full: boolean }
/** what one spin did on one board; times 0 = nothing was multiplied */
export interface HoldStep { board: number; landed: number[]; times: number; hit: number[]; again: boolean }

export class Hold {
    readonly boards: HoldBoard[];
    readonly spins: number;
    private weights: number[];

    /** powers: colours that opened it. bought: better coins. */
    constructor(readonly powers: number[], coins: (Coin | null)[], bought = false, boards = 0) {
        this.weights = bought ? Odds.bought : Odds.normal;
        this.spins = this.has(GREEN) ? Odds.hold.greenSpins : Odds.hold.spins;
        const n = !this.has(BLUE) ? 1 : boards || 1 + draw(Odds.hold.boards);
        this.boards = Array.from({ length: n }, () => ({
            coins: coins.map(c => c && { ...c }), left: this.spins, over: false, full: false
        }));
    }

    has(k: number) { return this.powers.indexOf(k) >= 0; }

    get over() { return this.boards.every(b => b.over); }

    /** One press of SPIN: every board that is still running spins once. */
    step(): HoldStep[] {
        const h = Odds.hold, out: HoldStep[] = [];
        this.boards.forEach((b, board) => {
            if (b.over)
                return;
            const locked = b.coins.map((c, i) => c && !c.jp && c.v < h.cap ? i : -1).filter(i => i >= 0),
                empty = b.coins.map((c, i) => c ? -1 : i).filter(i => i >= 0),
                n = empty.length,
                p = h.land[n > 4 ? 0 : n > 2 ? 1 : n > 1 ? 2 : 3];
            const landed = empty.filter(() => chance(p));
            for (const i of landed)
                b.coins[i] = newCoin(this.powers[Math.random() * this.powers.length | 0], this.weights);
            let times = 0, hit: number[] = [];
            if (this.has(RED) && locked.length && chance(h.multiply)) {
                const sure = locked[Math.random() * locked.length | 0];
                times = h.times[Math.random() * h.times.length | 0];
                hit = locked.filter(i => i === sure || chance(h.multiplyMore));
                for (const i of hit)
                    b.coins[i]!.v = Math.min(h.cap, b.coins[i]!.v * times);
            }
            b.left = landed.length ? this.spins : b.left - 1;
            b.full = landed.length === n;
            b.over = b.full || b.left < 1;
            out.push({ board, landed, times, hit, again: landed.length > 0 && !b.over });
        });
        return out;
    }

    /** value of one board, times the bet */
    value(b: HoldBoard) { return b.coins.reduce((a, c) => a + (c ? c.v : 0), b.full ? Odds.jackpots[0] : 0); }

    get total() { return this.boards.reduce((a, b) => a + this.value(b), 0); }
}

const scatter = (n: number, powers: number[], weights: number[]) => {
    const coins: (Coin | null)[] = Array(15).fill(null);
    for (let k = 0; k < n;) {
        const i = Math.random() * 15 | 0;
        if (!coins[i])
            coins[i] = newCoin(powers[k++ % powers.length], weights);
    }
    return coins;
};

/** A bonus that was paid for: random coins, and one power or all three. The pots keep what they have. */
export function buy(which: number): Hold {
    const o = Odds.buy[which], all = o.powers > 2, powers = all ? [RED, BLUE, GREEN] : [Math.random() * 3 | 0];
    return new Hold(powers, scatter(o.coins, powers, Odds.bought), true, all ? 3 : 0);
}

/** A bonus for showing the game only: always several boards when blue is in it. */
export const sample = (powers: number[]) =>
    new Hold(powers, scatter(3, powers, Odds.normal), false, powers.indexOf(BLUE) < 0 ? 0 : powers.length > 1 ? 3 : 2);
