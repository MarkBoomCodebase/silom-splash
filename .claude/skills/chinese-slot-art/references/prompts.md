> **Earlier studio kit** — historical reference only. Silom Splash uses [the current workflow](../SKILL.md). Old file paths, illustration examples, tools and payout rules below describe the previous kit. Its example art stays local. Current playtests use the native Cocos project.

# Prompts behind the approved pictures

All with SDXL base 1.0, sampler `dpmpp_2m`, scheduler `karras`. "repaint" = started from another picture at that strength. `scripts/draw.py` adds the common style words; only the subject is listed here. The script's style words are a tidied version, so the same seed gives a similar picture, not the same one.

## Characters (896x1152, 28-30 steps, cfg 6.5-7)
| Picture | Subject | Seed |
|---|---|---|
| Red god of wealth | adorable plump old Chinese god of prosperity, very round chubby face, rosy cheeks, happy closed crescent eyes, big warm smile, fluffy long white beard and white eyebrows, small golden crown with jade gems, red silk robe with teal collar and gold embroidery, holding a golden ruyi scepter | 22, new |
| Green warrior god | jolly plump Chinese martial god of wealth, very round chubby face, rosy cheeks, big smile, long thick shiny black beard, black mustache, black eyebrows, ornate golden warrior helmet with green jade gems, golden dragon shoulder armor plates, emerald green silk robe with gold embroidery, holding a shiny gold pot, front view, symmetrical | 53, repaint 0.68 of the red god with robe turned green and beard turned black |
| Small blue-feature dragon | cute friendly golden chinese dragon, big round head, front view facing viewer, symmetrical, golden scales, two golden antlers, long curled whiskers, fluffy orange red mane, large sparkling blue eyes, happy smile, holding a big shiny gold pot full of gold coins with two claws, blue silk scarf | 52, new |

Avoid for the warrior: white beard, red robe, weapon. For the small dragon: lion, cow, bull, cat, dog, furry, crown, angry, side view.

## Big dragon (free game)
Drawn first at 896x1152, then enlarged to 1344x1728 and repainted at 0.32 for detail:
majestic brilliant shining imperial gold chinese loong dragon, polished metallic gold scales with sparkling highlights and deep amber shadows, ruby red mane and flame fins, glowing magenta ruby eye, open roaring mouth with sharp ivory fangs, intricate engraved details

Dragon filling a tall reel (576x1408): majestic golden chinese dragon coiled in spirals around a tall vertical ruby red lacquer column, dragon head at the top roaring facing the viewer, flaming mane, glowing violet magic light, dark violet background

## Objects (plain grey background)
- Pot, 1216x640: front of a wide round treasure bowl, glossy ruby red enamel, intricate raised golden filigree cloud and lotus ornaments on the left side and right side, smooth plain red in the middle, thick ornate engraved golden rim, bright reflections. Make one colour, then shift the hue for the others so the set matches. Leave the middle plain for the name.
- Gold ingot: one chinese gold sycee ingot yuanbao, boat shaped gold ingot with raised curled ends and a round dome in the middle, shiny, three quarter front view
- Coin: one ancient chinese gold coin with a square hole in the center, thick raised rim, embossed golden cloud pattern, front view, perfectly round
- Spin button: round casino spin button, glossy emerald green glass dome center, plain and empty, thick golden ring carved with golden dragon scales, golden dragon claws gripping on the left and right sides
- Cloud, 1216x704, on dark blue: one single big fluffy cream white cumulus cloud with curly chinese swirls, thin golden outlines, warm golden shading underneath

Pot, ingot, coin, button and cloud were repaints (0.55-0.8) of a rough shape drawn first. Do that whenever the shape must be exact.

## Reel symbols
- leaping golden orange koi carp fish with flowing fins, splashing turquoise water, lotus
- glowing red chinese silk lantern with golden caps and golden tassel, warm light, golden sparkles, deep red background with golden clouds
- pile of shiny chinese gold ingots yuanbao with a big ruby jewel, golden sparkles, vivid purple background
- Free game: pink and violet lotus / open golden fan with blue silk / golden temple bell, each with "richly glowing deep sapphire blue and violet night sky background with golden chinese clouds"

Give every symbol its own background colour, otherwise they blur together while spinning.

## Jackpot medallions
MINI jade green carved tortoise, emerald. MINOR sapphire blue carved koi, royal blue. MAJOR amethyst purple phoenix with spread golden wings, violet. GRAND golden chinese dragon head facing forward, ruby red.

## Backgrounds (704x1472)
- Behind the gods: radiant golden orange sky / radiant azure blue sky with white and cyan clouds / radiant emerald and lime green sky with jade clouds
- Whole screen, 832x1472: majestic red and gold sunset sky above a sea of golden chinese clouds, distant palace roofs, glowing warm light
- Red bonus: heavenly golden world, tall karst stone peaks on both sides rising out of a sea of glowing golden clouds, dark polished red stone terrace floor in the lower third
- Green bonus: mystic emerald jade temple arena in a storm, tall carved jade pillars with gold trim on both sides, swirling green energy clouds, green lightning, dark jade stone floor in the lower half

Keep the middle empty and calm: the reels go there.
