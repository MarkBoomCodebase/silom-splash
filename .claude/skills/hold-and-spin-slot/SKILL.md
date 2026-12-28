---
name: hold-and-spin-slot
description: Trace, edit or test Silom Splash rules, 243 ways, feature queues, Hold and Spin, demo purchases, award math and Cocos scene ownership. Use for กติกา โบนัส รีสปิน and อัตรารางวัล.
---

# Silom rules and bonus flow

Start with [the current rules](../../../studio/previews/silom/Rules.mjs), [weights and prizes](../../../studio/previews/silom/Odds.mjs), [purchase plans](../../../studio/previews/silom/BuyRules.mjs) and [the Cocos controller](../../../studio/previews/silom-creator/assets/Game.ts).

1. Identify the path. A normal spin uses the 5 × 3 grid and 243 ways. Practice opens a character's bonus without changing credit or history. Purchasing a bonus is a separate, confirmed demo-credit transaction. A review shortcut or scripted watch sequence is a presentation example.
2. Trace the plan before the animation. Read `createTally`, `spinWays`, `planBonus` and `planPurchase` as applicable. Follow the red Pick Bonus, blue Free Games and green Hold & Spin queue through `Game.settled`, `trigger`, `play` and `complete`. Exercise a multi-feature round. For a purchase trace `shop` through collection and history.
3. Keep arithmetic in the shared rules, using the existing cent helpers. The credit delta is the settled payout less the cost. Preserve one debit and one settlement through manual, skip and auto paths. A visual pile, session balance or device frame rate must not change a draw.
4. Add or update checks in [ways.test.mjs](../../../studio/previews/silom/ways.test.mjs) or [buy.test.mjs](../../../studio/previews/silom/buy.test.mjs) for a rule change. Run `npm run sync`, `npm test`, then the affected [browser checks](../../../docs/development.md#review-a-change). Keep the generated `Rules.ts` in sync.
5. Compare results using the [versioned data](../../../memory/silom/README.md). Separate observed frequencies from simulations. A 1,000-round sample cannot establish an exact paytable or theoretical return.

## Earlier 25-line kit

Read [the legacy rules](references/legacy.md), [architecture](references/architecture.md) and [scene notes](references/scenes.md) for historical comparisons. The [legacy scripts](references/legacy-scripts/) use the prior game's single bonus and test harness. Keep them isolated from the Cocos build. Use [native.mjs](../../../studio/qa/native.mjs) to play the current game.
