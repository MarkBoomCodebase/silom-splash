> **Earlier studio kit** — historical reference only. Silom Splash uses [the current workflow](../SKILL.md). Old file paths, illustration examples, tools and payout rules below describe the previous kit. Its example art stays local. Current playtests use the native Cocos project.

# Architecture of the slot game

Taken from the code of Three Pots (Cocos Creator 3.8.8, about 4,500 lines in 27 small files). Use the same structure for a new slot; the names may change, the borders between the parts should not.

## What it is built with
| Part | Choice | Why |
|---|---|---|
| Engine | Cocos Creator 3.8.8, TypeScript, WebGL 2, web-mobile build | opens in a phone browser, about 15 MB |
| Characters | DragonBones (`*_ske.json`, `*_tex.json`, `*_tex.webp`) | moving 2D paintings; Spine costs a licence, 3D was rejected by the client |
| Everything else | sprites placed and moved by code | one place for every size, easy to change after client comments |
| Demo hosting | static files on Cloudflare Workers, with a noindex header | there is no server part yet |

The scene file is almost empty (Canvas and camera). `Main.ts` loads the art and adds `Game`; nothing is arranged by hand in the editor.

## Layers
```
Main            loads art, starts Game, then sound (the game shows before the sound has arrived)
 Game           the conductor: which state, what happens next, credit and bet
  Rules, Odds   what is won. Imports nothing from the engine
  Reels, Cell / Pots / Orbs / Hud / WinScreens / Menu     the main screen, one part per file
  DragonIntro   the way in and out of the blue bonus
  HoldScene extends Bonus    the bonus
     Bonus      way in and out, title, gods, summary: the same for any bonus
     Board      one board      Fire   fireballs      Orbit, Dragon   dragons
     Curtain, Badges, Fx
 Kit, Config, Rigs, Sound     used by all; they know nothing of the game
```
Rules for the layers:
- Imports go downwards only. A part never imports `Game`; it reports back through a callback that Game sets (`reels.landed`, `reels.finished`, `scene.covered`, `board.earned`).
- `Rules.ts` and `Odds.ts` never import `cc`, pictures or sound. That is what lets them move to a server and run in the simulator.
- `Config.ts` holds sizes and times (what a client comments on), `Odds.ts` holds money. Never mix them.
- One subject per file, up to about 450 lines. The project's README has a table "what to change, in which file"; keep it current.

## Flow
States of `Game` (`st`): `idle`, `win` / `nice` / `big` (a win screen is up), `intro` (dragon flight), `bonus`, `menu`.
Within `idle`, `flow` says what a spin still has to show: `spin` -> `lines` -> `screen` -> `open` (bonus) -> `''` ready.

One spin:
1. `go()` takes the bet and calls `Rules.spin(bet)`. **The whole result is known here**: grid, coins, wins, pots that open.
2. `Reels` shows it reel by reel; each stop calls `landed`, and `Orbs` sends the light to the pots.
3. `finished`: line wins are added to the credit and lit, then a win screen if large.
4. If a pot opened: `new Hold(opens, coins)`, curtain or dragon flight, `HoldScene`.
5. Inside the bonus every press of SPIN calls `hold.step()`; the scene plays what it returned.
6. The prize is added to the credit behind the curtain on the way out.

The change of scene always happens while the curtain or the clouds hide the screen (`covered`).

## Time and drawing
- One clock: `update(dt)` calls `Game.step(d)` (at most 0.05 s), which calls `step(d)` of every part. No tweens, no `setTimeout`, no scheduler. So turbo is a factor on `d`, and a test can play the game faster than real time.
- Coordinates everywhere: 750 x 1334, y **down**, measured like the design sheet. `Kit` (`box`, `Pic`, `Digits`) converts for Cocos, where y goes up. `seen` tells how much more the screen really shows.
- What is made first lies at the back: the order in `Game.build()` is the drawing order.
- All glowing sprites share one additive material. Sparks, coins, rings and fireballs are reused, not created again.
- `calm` (the player's device asks for less motion) means fewer sparks. The screen never shakes in any mode.
- Touch: one listener on the root; each part answers "was I hit" by coordinates.

## Files of the game
`assets/resources`: `art` (sprites), `bg` (large backgrounds, webp), `sfx`, `bgm`, the DragonBones files, and `metrics.json` with the design size of every picture (pictures are stored larger than they are shown). A new picture needs a line in `metrics.json` and a `.meta` file. Names that are put together in code (`'orb' + c`, `'blr' + i`) are not found by a text search: check before deleting "unused" art.

Sound: every file has the same loudness, the mix is the table `LEVEL` in `Sound.ts`. A missing sound is silent, never an error.

## Build and test
- `tools\build.ps1` builds `build\web-mobile`; with `-Debug` a build that names file and line. Cocos answers code 36 when all is well, and prints harmless warnings.
- `window.slot.game` is the running game, `info_()` its state, `demo([0,1,2])` opens a bonus with those powers.
- `scripts/look.js` plays a build in a hidden Edge window with its own clock and takes pictures.

## For real money (not built yet)
The client in the browser only shows. A server has to: hold the credit and the pot counts, draw every result with `Rules` and a certified random source, answer one spin or one bonus step at a time, store each round so that a broken connection can go on where it stopped, and refuse a bet that is not allowed. `Game.go()`, `Menu` purchase and `HoldScene.spin()` are the three places that then ask the server instead of `Rules`; `Hold` in the browser becomes a plain copy of the server's answer. `demo()`, `demoPots` and `demoCredit` are removed.
