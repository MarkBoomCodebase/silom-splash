> **Earlier studio kit** — historical reference only. Silom Splash uses [the current workflow](../SKILL.md). Old file paths, illustration examples, tools and payout rules below describe the previous kit. Its example art stays local. Current playtests use the native Cocos project.

# The bonus on the screen

Design screen 750 x 1334, y down. Taller phones show more above and below, wide windows more at the sides.

## Order
1. **Opening**: the pot bursts, a curtain in the colour of the character: coin flood (red), jade doors (green), clouds with the dragon flying through (blue). If blue is among the powers its scene wins, then red, then green. Title, then a list of the powers that are open. Skippable by a tap.
2. **boards**: with blue the great dragon spits out one board after the other as a blue ball of fire; else the one board is simply there.
3. **drop**: the starting coins land one by one.
4. **rest**: waits for SPIN. After a moment a hint blinks.
5. **spin**: empty fields spin and stop reel by reel; slower when it is the last spin.
6. **power**: fireballs fly; the next spin waits until all have hit.
7. **end**: totals of the boards, then the prize screen, and back the way it came.

## Every character shows its own power
- All light that does something is a **fireball**: red multiplies a coin, green gives the spins back ("รีสปิน!"), blue brings a board.
- With the dragon in the scene **all fire comes out of its open mouth**. Without it the god throws it from his pot, with his winning gesture.
- One shot after the other, 0.14 to 0.16 s apart (boards 0.32 s), 0.5 s in the air, with a flash at the mouth and a burst of light at the hit (never a shaking screen). The value changes at the hit, not before.
- One green ball per board and spin, even if several coins land.

## The dragon
- One or two boards: the great dragon stays above them and roars before it spits.
- Three boards leave no room: it flies off, and a long dragon circles the boards, passing behind them.
- When something waits to be shot it hurries to where its head can be seen, slows down, opens the mouth and spits. While it cruises it is quick behind the boards and slow where it is visible.
- It passes behind the buttons, but in front of them while it spits.

## Boards
- One: full width, plate with spins and count above. Two or three: scale 0.74, stacked, with the numbers in a panel at the side. Centres y 830 / 560, 880 / 212, 540, 868.
- Three boards on a phone shrink by another 10% to leave the dragon a little room.
- Five lamps need a smaller gap than three; check that they stay inside the panel.
- The sum of all boards stands under them, the SPIN button below that.

## Mistakes already made
- Fire made only of additive light turns into a white blob on a bright sky. Paint the ball as a normal picture (dark edge, colour, yellow, near-white core) and add only a faint glow.
- Something that "flies away" upwards must go further on tall phones, or its tail stays at the top edge.
- Never let the spins shown and the rules drift apart: wait for the last fireball.
- Moving DragonBones bones by code in Cocos: `animation.reset()`, then write `bone.animationPose` and call `bone.invalidUpdate()`. `animation.stop()` keeps writing the last pose, and `offset` has y and rotation turned round. In `globalTransformMatrix` y points up.
- A browser tab in the background runs the game very slowly; bring it to the front before judging.
- Changing a power means changing every place that names it: names on the pots, running message, list of powers, buy page, rules page, guide.
