> **Earlier studio kit** — historical reference only. Silom Splash uses [the current workflow](../SKILL.md). Old file paths, illustration examples, tools and payout rules below describe the previous kit. Its example art stays local. Current playtests use the native Cocos project.

# Hold & Spin slot, the approved way of playing

The way of playing and the look are two separate things. When the user asks for new rules, change only the rules: **the graphic direction stays unless they say otherwise**. Pictures come from the skill `chinese-slot-art`.

Talk to the user in plain Thai. Own art, own sound and own code only: a sample game may be played to learn its system, but its files are never copied.

## The game in short

**Main game**: 5 reels x 3 rows, 25 lines from the left, WILD stands in for everything but the three characters.

**Pots**: a character that lands is a coin with a value; it flies into the pot of its colour. Each one may open the bonus: 1% for the first of its colour, rising to 3% at the tenth and later. Counted per colour **and per bet**, so that changing the bet cannot be used to cheat. A pot that opens goes back to 0. A full-looking pot is still luck; the rules page says so.

**Bonus**: one bonus for all pots. The coins of that spin lock on a board of 15 fields, the empty fields spin.
- 3 spins; any new coin gives all spins back, on that board only.
- Ends when no spins are left or all 15 fields are full. Full pays GRAND on top.
- All coins are added up. Coins can also be MAJOR, MINOR or MINI.
- The player presses SPIN for every spin (or AUTO); after a wait it goes on by itself.

**Powers**: each character has one, which nobody else has. Pots that open together add up.

| Character | Power |
|---|---|
| Red god | on each spin and board a chance (29.5%) that a random locked coin, sometimes several, grows x2, x3 or x4 |
| Blue, the dragon | 1, 2 or 3 boards at once (20 / 50 / 30%), all starting with the same coins |
| Green god | 5 spins instead of 3 |

**Buying the bonus**: 80 x bet = one random power, 1 coin. 200 x bet = all three powers, 3 boards, 3 coins each. The pots keep what they have.

For a new theme keep the three jobs (grow coins, more boards, more spins) and give them to the new characters. The most impressive character gets the boards, because its scene is the biggest.

## Code to start from

- `scripts/Odds.ts`: every number that decides what is won. Nothing else.
- `scripts/Rules.ts`: spin, line wins, pots, `Hold` (the bonus), `buy`. No pictures, no sound, so it can run on a server as it is.
- `scripts/sim.js`: plays millions of rounds with those two files and prints the RTP.
- `scripts/look.js`: plays a finished build hidden and takes pictures.
- `references/architecture.md`: engine, layers, which file does what, flow of a spin, clock and coordinates, files, and what a server must do for real money. **Read it before starting a new slot or moving code between files.**

`Rules.ts` and `Odds.ts` are copies from Three Pots. If that project is on this PC (`threepots\assets\scripts`), compare first: the project is newer when they differ.

Keep the split between rules and pictures. `Rules` decides everything at the press of SPIN; the scene only shows it. The picture may lag behind (spins shown come back when the fireball hits), but it must agree with `Rules` before the next spin.

## Odds and RTP

```
node scripts/sim.js 3000000 <folder with Rules.ts and Odds.ts>
```
Run it after **every** change of rules or odds and tell the user the new number. A small-looking change moves it: 5 spins instead of 4 took the 200 x purchase from 478% to 694%.

The numbers in the file are for showing: about 213% comes back (lines 51%, the rest bonus, one bonus in about 46 spins, 75 x bet on average). Big and frequent bonuses are wanted in a demo. To bring RTP down for a real game, in this order:
1. `open` (how often the bonus comes): changes the bonus part in direct proportion
2. `hold.land` (chance of new coins): changes its size, strongly
3. `normal` coin weights, `boards`, `multiply`
4. `buy.price`: fair price = average win of that purchase / wanted RTP

**Before real money**: the client sets the RTP, results are drawn on a server, demo help is off (`demoPots`, `demoCredit`). Say this whenever it matters.

## Scenes and effects

Read `references/scenes.md` before building or changing the bonus on the screen: order of phases, which character does what, fireballs, flying dragon, sizes of boards on phones, sounds, and mistakes already made.

## Testing

1. Type check, then `sim.js`.
2. Play without pictures by the game's own clock: at least 400 spins, comparing credit, board values and spins left with `Rules` after each.
3. Auto play through a bonus with each power alone and with all three; each must return to the main screen.
4. Look at pictures in three sizes: tall phone 390x844, 750x1334, wide 1200x1200. Look at the moment something flies, not only at rest.
5. Try it on a real phone. Three boards with a dragon is the heaviest scene.

**The screen never shakes**: a firm rule of the client. Waiting scenes stay short, and every new game gets its own story for the way into the bonus.

Upload or commit only when the user says so; they like to see it first ("ขอดูก่อน").
