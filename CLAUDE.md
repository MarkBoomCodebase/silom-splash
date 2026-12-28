# Silom Splash

Work from the repository root. The shipped game is the Cocos Creator 3.8.8 project in `studio/previews/silom-creator/`. Its entry point is `assets/Silom.scene` → `SilomSplash.ts` → `Game.boot()`. The adjacent `silom/` folder supplies rules, art inputs and rig sources. Its HTML and CSS belong to an earlier renderer.

## Shared project memory

@memory/silom/GAME-MEMORY.md

Use the [evidence index](memory/silom/README.md) for historical playtests and reference studies. Read [history](memory/silom/history.md) when tracing a past decision. Treat these records as observations tied to their build. The current owner request and the live source take precedence over the older studio kit.

Use [art](.claude/skills/chinese-slot-art/SKILL.md) for visual decisions, [gameplay](.claude/skills/hold-and-spin-slot/SKILL.md) for rules and credit flow, and [motion](.claude/skills/silom-motion/SKILL.md) for poses, FX or sound. The owner can request `/silom-splash` for an orientation or `/grill-me` for a decision interview. Research, implementation and independent review have [separate role guides](.claude/agents/). Work through those roles directly if subagents are unavailable.

## Start a change

1. Check `git status --short` and run `npm test` with Node.js 22 or newer. The tests work without an editor, installed npm packages or network access.
2. Use the [development guide](docs/development.md) to find the runtime owner, regenerate assets or choose a browser test. Read the existing scene and its caller before changing transitions.
3. Keep UI copy in English. Preserve the contemporary Silom Songkran setting, portrait composition, fixed camera, readable gold collection and reward-specific light, character motion and coin sounds. Respect reduced motion. Use Cocos nodes and DragonBones for the playable UI.

## Editing boundaries

- **Rules** — edit `studio/previews/silom/{Odds,Rules,BuyRules,demo}.mjs`. Run `npm run sync` and commit the updated `assets/Rules.ts` with its sources. Keep the 243 ways, three bonus paths and demo-credit accounting intact unless the task changes them. Presentation timing must never determine a payout.
- **Audio** — edit `silom-creator/coin-audio/` for effects or `silom/audio/bgm/` for themes under `studio/previews/`. Run `npm run sync` to regenerate `Effects.json` and `Themes.json`. Preserve Cocos asset UUIDs and include the corresponding `.meta` files.
- **Motion** — drive rig poses through `SilomCast.ts`. The scene advances the armatures once per frame. Keep source and runtime copies together when exporting rigs. Follow the [asset workflow](docs/development.md#asset-workflow) for changes to bones, clips, textures or shaders.
- **Publication** — the repository is public. Keep credentials, local notes, reference captures, logs, editor caches and generated web builds out of Git. Use `git check-ignore -v <path>` if a new source file is missing. Review the allowlist before sharing it.

## Finish a change

Run `npm test` again. For a UI or sound change, use `npm run build` and `npm run qa -- spin` plus the affected scenario. Verify the changed scene on the new build. A check against the hosted release only describes the release. If Creator is unavailable, report which runtime checks remain unverified. Review `git diff --check` and `git status --short` before handoff.
