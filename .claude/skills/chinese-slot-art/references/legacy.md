> **Earlier studio kit** — historical reference only. Silom Splash uses [the current workflow](../SKILL.md). Old file paths, illustration examples, tools and payout rules below describe the previous kit. Its example art stays local. Current playtests use the native Cocos project.

# Chinese slot art, the approved look

The client rejected 3D and approved this 2D painted style. Keep the look; change theme, characters and rules of play freely.

Look at these before drawing (open the pictures, words are not enough):
- `assets/characters.jpg`: the approved gods and the small dragon
- `assets/game.jpg`: the main screen, everything together
- `assets/dragon.jpg`: the approved big dragon (free-game scene)
- `assets/free-game.jpg`: the blue and gold parts of the free game
- `assets/base-god.png`: the approved red god at full size, the starting picture for repaints

## What makes the look
- **2D painting**: thin clean lines, soft airbrush shading, hard bright highlights on metal. No 3D render, no thick comic outlines, no flat vector.
- **Characters are lovable**: very round face, rosy cheeks, crescent eyes, big smile, ornate tall gold headgear, silk robe with gold embroidery. Front view, symmetrical, bust.
- **Gold everywhere, but with contrast**: near-white highlight, yellow, deep amber, dark brown line. Gold without dark amber looks like flat yellow.
- **One strong colour per character or feature**: ruby red, sapphire blue, emerald green; purple for special items. Light, screens and effects of that feature use the same colour.
- **Bright and luminous**: glow behind the subject, light rays, curly Chinese clouds with thin gold edges.

## Drawing something new
1. Read `references/prompts.md` for the prompts behind the approved pictures and copy the nearest one.
2. Start the generator in the background, then draw several versions. `KIND` adds the style words, so describe only the subject.
   ```bash
   python scripts/draw.py serve                 # background task; first picture is slow, it loads the model
   PY="$(python scripts/draw.py where)"         # ComfyUI's Python, needed for cut and sheet
   "$PY" scripts/draw.py make character lady "adorable plump chinese goddess of fortune, pink silk robe" --seeds 1,2,3 --not "beard"
   "$PY" scripts/draw.py sheet choices.jpg art/lady_*.png
   ```
3. Look at every picture at full size: hands, eyes, doubled parts, fake writing. Throw bad ones away before the user sees them.
4. For main characters and big dragons, show the numbered sheet and let the user choose before cutting or animating. They have asked to see the design first.
5. `"$PY" scripts/draw.py cut` makes the background transparent. Check it on a dark and a bright colour. Gaps enclosed by the subject (between legs, inside a hanging ornament) stay grey and need a hand-drawn mask.
6. Stop the generator when done; it holds graphics memory.

To make a **matching set** (a second god beside the first), repaint the approved god with `--from assets/base-god.png --strength 0.65` instead of starting over: pose, size and light stay the same. Recolour the clothes and hair roughly first, because the repaint keeps large colours: tested without this step, a goddess kept the white beard even at 0.8. Strength 0.3 only refines, 0.55-0.7 changes the character, above 0.8 is nearly new.

Objects drawn from words alone drift toward a photo or 3D look, which the client rejected (seen with a drum). Sketch the shape roughly in flat colours and repaint it at 0.55-0.8, and compare with `assets/game.jpg` before using it.

Frames, buttons, letters and numbers are drawn with code, not generated: see `references/ui-style.md`. Generated pictures cannot spell and their frames are uneven.

## Lessons from the client's comments
- **"Dry" icons**: a still picture is not enough. Give special symbols a moving shine, a glow and sparkles.
- **Pots and coins looked pasted on**: draw pot, coins and background in the same style and light; never mix a code-drawn pot with painted characters. Coins lie in an irregular heap, not in rows, each with a soft brown shadow.
- **"The dragon looks funny"**: a thin body, small head and brown gold on a bright sky. Use a huge head, thick body in an S curve, clean metallic gold with ruby red fins, and darken the scene behind it.
- **Black jumping silhouette looked stiff**: a dragon flies along a curve with the body following the head. Never slide one still pose across the screen.
- **Each feature deserves its own scene**: own way in, own board, own colours, own way out. Do not reuse the main board for the free game.
- Light behind a character must not wash out the face.

## If the rules of play change
Art and rules are separate. The user said clearly: a new way of playing must never change the graphic direction. When a client sends another game as an example of how to play, study its rules only and dress them in this look. Ask what changes (reels and rows, ways or lines, pots, bonus games, number of characters) and list which pictures that adds or removes before drawing. On this PC the Three Pots project (`threepots`, see its README) keeps numbers in `Config.ts` and each screen part in its own file, so it can be the starting point.

## Limits
- Make original designs. Do not copy another game's files, characters or logo, also when the client sends one as an example: take over the mood, not the drawing.
- Not Chinese? Keep "What makes the look" and change the costume, ornaments and clouds.
- Before a commercial release, the client should check the licence of the picture model used.
