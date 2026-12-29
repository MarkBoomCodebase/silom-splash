# Developing Silom Splash

Run commands from the repository root. Start with [CLAUDE.md](../CLAUDE.md) for the project conventions. The playable [Sunlight release](https://github.com/MarkBoomCodebase/silom-splash/releases/tag/sunlight-bedd1aaa) is a reference build. Use the full repository to edit the game.

## Choose a workflow

| Goal | Prerequisites | Commands |
| --- | --- | --- |
| Check rules and packaged resources | Node.js 22+ with npm | `npm test` |
| Repack rules, SFX and BGM | Node.js | `npm run sync` then `npm test` |
| Build the game | Windows with Cocos Creator 3.8.8 | `npm run build` then `npm start` |
| Test the local export | Chrome and `npm ci` | `npm run qa -- spin` |
| Test the published reference without Creator | Chrome and `npm ci` | `npm run qa -- spin https://silom-splash-demo.pulse-arcade.workers.dev/` |
| Rebuild artwork or character rigs | `npm ci` then `npm run setup:art` | Follow the [asset workflow](#asset-workflow) |

On hosts without Chrome, install the Playwright browser with `npx playwright install chromium` after `npm ci`. Set `SILOM_BROWSER=chromium` in the environment for the QA and art commands. In PowerShell use `$env:SILOM_BROWSER = 'chromium'`. The game requires WebGL.

Open [silom-creator](../studio/previews/silom-creator/) in the editor to generate its local TypeScript configuration. Open `assets/Silom.scene` for previews. For an editor installed elsewhere, set `COCOS_CREATOR_388` to the full path of the 3.8.8 executable.

The CLI runs the sync step, stages a copy in `%TEMP%/SilomSplash-388/project` and checks for Creator exit code 36. See `%TEMP%/SilomSplash-388/creator-build.log` on failure. The staging directory is shared across checkouts by default. Use a fresh checkout and distinct `TEMP` and `TMP` directory for parallel work or to rule out stale assets after renaming files. The final export is `studio/previews/silom-creator/build/web-mobile/`. The server prints a loopback URL and stops with Ctrl+C.

## Runtime map

The paths below start in [silom-creator/assets](../studio/previews/silom-creator/assets/).

| Change | Start here | Verify |
| --- | --- | --- |
| Reels, gold piles, HUD | `Reels.ts` handles the spin, stops, coin flights and payout. `Game.ts` owns the round. | One debit, one landing, visible collection and no second spin during settlement |
| Three earned bonuses | `Reels.summon` → curtain → `Story.ts` (two shots, close-up, title card) → `Bonuses.play` → award → next queued bonus | Mali / red / Pick Bonus, Chang / blue / Free Games, Ton / green / Hold & Spin |
| Buying a bonus | `Game.shop`, `Bonuses.ts`, shared `BuyRules.mjs` | Confirm price, collect once, inspect history. Practice leaves credit and history unchanged |
| Title, win tiers and transitions | `Shows.ts` and `Game.change` | Wait for the transition lock to clear. Check skip and the next queued award |
| Animation, light and audio | `Kit.ts`, `SilomCast.ts`, `Sound.ts`, `resources/Sunlight.effect`, `resources/Flight.effect` | Readable amounts, stationary camera, one synchronized cue per event |
| Auto, help and history | `Panels.ts` and `Game.ts` | Stop auto, inspect the summary and replay a history detail |

The scene uses a 750 × 1334 design with top-left coordinates in `Kit`. The 5 × 3 reel grid has 243 ways. `createTally` handles demo balances and history. Keep planning and credit arithmetic in [the shared rules](../studio/previews/silom/). The scene reads planned results. A skipped animation must reach the same settlement as a completed one.

## Asset workflow

Prepared assets are already tracked. Run only the exporters needed for the change. Review generated diffs and preserve existing `.meta` UUIDs.

- **Cast** — edit the part table in [build.mjs](../studio/previews/silom/cast/build.mjs), the poses in `motion.mjs` or the painted layers in `layers/` under `studio/previews/silom/cast`. Pass `mali`, `chang` or `ton` to `build.mjs` to export one character. The first cast (`parts.mjs`, `powers.mjs`) is kept in `classic/`. Use `npm run rig:check` to inspect the baked clips. After pose or spring changes, install `studio/tools/motion-kit/requirements.txt` in a Python virtual environment, run `python studio/previews/silom/cast/bake.py`, then `npm run rig:build`. The latter writes both the source and runtime copies. Use `python studio/previews/silom/cast/bake.py --check` to check the bake without changing it.
- **Actors** — the full-body characters in every special scene are painted in separate parts (`paint/actors/` under `studio/previews/silom-creator`). Edit the part, bone and slot tables in `actor-rig.py`, run `python studio/previews/silom-creator/actor-rig.py [mali|chang|ton]` (numpy, scipy, Pillow), and look at `node --no-warnings studio/previews/silom-creator/actor-lab.mjs <folder> [actor] [act]`. `Actor.ts` holds the acting: loops such as `run`, `ride` and `dance`, and single performances such as `pour`, `spray` and `fire`. In a scene, `Kit.player` or `Kit.still('pose-…' or 'trio-…')` adds an actor, `Kit.act` and `Kit.program` direct it, `Kit.spot` gives the live position of a hand, bowl, muzzle or trunk, and `Kit.jolt` passes a landing through it. Reduced motion shows one held pose.
- **River spirit** — `spirit` is one painting skinned over its own texture. Its joints are in `pose-bones.py`, `pose-rig.py spirit` rebuilds `Poses.json`, `pose-lab.mjs` draws it and `Puppet.ts` moves it. The older `pose-*`, `trio-*` and `tuktuk` masters stay in `paint/` and are no longer shipped.
- **Art and Festival effects** — painted masters live in `studio/previews/silom-creator/paint/`. `paint.mjs` fits them to texture sizes. `npm run art:build` rebuilds textures from artwork inputs, exports the Festival DragonBones rig, then syncs generated resources. Inspect the result in the game with Chrome. The art tools use packages from both npm lockfiles.
- **Water blaster** — run `node studio/previews/dragonbones-lab/build-art.mjs` after editing the Silom rig. Copy `silom_ske.json`, `silom_tex.json` and `silom_tex.webp` from that folder into `studio/previews/silom-creator/assets/resources/silom/`. Keep their existing metadata.
- **Sound** — `Sound.ts` controls playback and levels. `studio/previews/silom-creator/master-cues.py` (add `CUES_ONLY=1` to leave the music alone) builds 46 effects, the four theme loops and the four story scores from the recordings in `silom/audio/slot`, using NumPy and FFmpeg with libmp3lame. Every effect comes from a recording. The eight collect notes and six stings with a key have a second copy ending in `h`, one semitone higher, for the Hold & Spin theme and the scores in its key. `sound('coin', progress)` climbs eight steps in pitch. The strongest bar of a `story` score lands on the close-up or title, so retime it in `master-cues.py` if `HIT` or `TITLE` changes in `Story.ts`. Each theme loops on a whole bar. The older `remix-coins.py` rebuilds the first water set from `silom/audio/sfx` and overwrites the current effects. Run `npm run sync` after changing the prepared MP3s. Changes to the clip list also affect the audio assertions in `studio/qa/`.

## Review a change

Run `npm run qa -- <scenario>` after a build. The test starts its own server and writes screenshots to the OS temporary directory. Pass an explicit URL after the scenario to inspect an existing deployment.

| Scenario | Coverage |
| --- | --- |
| `spin` | Title, Start, one reel spin, loaded light materials and audio playback |
| `practice` | All three stories with their title cards, bonus actions, awards and return to base |
| `purchase` | Three-power offer, confirmation, respin, award and history |
| `menus` | Turbo auto, summary, help, audio settings and round details |
| `stress` | 400 accelerated rounds with skips, useful for accounting checks only |

For manual checks append `#review-pick`, `#review-free`, `#review-hold`, `#review-buy`, `#review-nice`, `#review-big`, `#review-mega` or `#review-super` to the game URL. Enter through START for audio checks. Use a normal spin to check payout behavior. The review shortcuts and `#watch` intentionally bypass normal play.

When preparing a release, keep the export and launcher separate from the editable source and retain the bundled third-party notices. Check the build locally before any deployment. The repository contains no Cloudflare credentials.
