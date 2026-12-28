// Every number that decides what the player wins. Nothing here is about pictures or time.
// These are demo numbers: they give back far more than they take. For real money the client sets them and a server rolls the dice.

/** symbols: 0-2 the gods (red, blue, green), 3-5 and 10 pictures, 6-9 A K Q J, 11 WILD */
export const RED = 0, BLUE = 1, GREEN = 2, WILD = 11;
export const JP_NAMES = ['GRAND', 'MAJOR', 'MINOR', 'MINI'];

export const Odds = {
    bets: [1, 2, 5, 10, 20, 50, 100],
    /** prize for 3, 4 and 5 from the left, times the bet of one line (bet / 25) */
    pays: {
        11: [55, 180, 500],
        3: [38, 115, 350],
        5: [28, 85, 260],
        4: [21, 62, 190],
        10: [16, 48, 145],
        6: [13, 24, 70],
        7: [12, 20, 60],
        8: [10, 16, 48],
        9: [9, 14, 38],
    } as Record<number, number[]>,
    /** how often each symbol comes on reels 1 to 5, in percent: WILD, 3, 5, 4, 10, each letter, each god */
    reels: [
        [2.24, 2.79, 3.91, 5.03, 10.06, 17.74, 1.67],
        [2.79, 2.79, 3.91, 10.06, 5.03, 17.6, 1.67],
        [2.79, 3.35, 4.47, 7.27, 7.82, 16.91, 2.22],
        [1.68, 2.24, 3.35, 6.15, 7.26, 18.58, 1.67],
        [1.11, 2.22, 3.33, 5.56, 6.67, 19.03, 1.67],
    ],
    /** row of each reel, 0 = top */
    lines: [
        [1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2],
        [0, 0, 1, 0, 0], [2, 2, 1, 2, 2], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [0, 1, 1, 1, 0],
        [2, 1, 1, 1, 2], [1, 0, 1, 0, 1], [1, 2, 1, 2, 1], [0, 1, 0, 1, 0], [2, 1, 2, 1, 2],
        [1, 1, 0, 1, 1], [1, 1, 2, 1, 1], [0, 0, 2, 0, 0], [2, 2, 0, 2, 2], [0, 2, 2, 2, 0],
        [2, 0, 0, 0, 2], [0, 2, 1, 2, 0], [2, 0, 1, 0, 2], [0, 0, 1, 2, 2], [2, 2, 1, 0, 0],
    ],
    /** a god on the reels opens the bonus with this chance: first of its colour ... tenth and later */
    open: { first: 0.01, full: 0.03, count: 10 },
    /** jackpots, times the bet: GRAND, MAJOR, MINOR, MINI */
    jackpots: [5000, 1000, 100, 20],
    /** value of a coin, times the bet, and how often it comes; jackpots as in the list above */
    coins: [1, 1.5, 2, 3, 4, 5, 8, 10, 15],
    normal: [23.21, 23.3, 21.43, 13.15, 7.57, 4.51, 1.68, 0.82, 0.22],
    bought: [4.5, 9, 13.5, 16.5, 15.5, 13.5, 11.2, 8, 4.2],
    coinJackpot: [0, 0.015, 0.685, 3.4],
    hold: {
        spins: 3,
        greenSpins: 5,                              // green pot
        /** chance of a coin in one empty field, by how many fields are still empty: 5 or more, 3-4, 2, 1 */
        land: [0.074, 0.0444, 0.01776, 0.000592],
        boards: [0.2, 0.5, 0.3],                    // blue pot, the dragon: 1, 2 or 3 boards
        multiply: 0.295,                            // red pot: chance per spin and board
        multiplyMore: 0.222,                        // each further coin that is multiplied with it
        times: [2, 3, 4],
        cap: 500,                                   // no coin grows beyond this, times the bet
    },
    /** price times the bet; powers 1 = one at random; coins on every board at the start */
    buy: [
        { price: 80, powers: 1, coins: 1 },
        { price: 200, powers: 3, coins: 3 },
    ],
};
