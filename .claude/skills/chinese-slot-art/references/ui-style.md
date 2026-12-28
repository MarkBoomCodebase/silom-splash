> **Earlier studio kit** — historical reference only. Silom Splash uses [the current workflow](../SKILL.md). Old file paths, illustration examples, tools and payout rules below describe the previous kit. Its example art stays local. Current playtests use the native Cocos project.

# Frames, buttons and lettering

Drawn on a canvas and saved as pictures at 1.5-2x size. Design screen 750x1334, portrait.

## Colours
| Use | Values |
|---|---|
| Gold metal, top to bottom | `#fffbd2` 0, `#ffd75a` .18, `#c97c12` .45, `#8f4e08` .55, `#f0b437` .7, `#fff0a0` .88, `#a8620c` 1 |
| Gold ring, diagonal | `#fff8c8` 0, `#ffcf3c` .22, `#c67708` .45, `#ffe27c` .6, `#e09a18` .8, `#8c4a04` 1 |
| Line around gold | `#4a1404` (red game), `#030c34` (blue free game) |
| Feature light: red, blue, green | `#ff4a30`, `#3f9cff`, `#38f07a` |
| Jackpots GRAND, MAJOR, MINOR, MINI | `#ff4a30`, `#b45cff`, `#3f9cff`, `#38f07a` |
| Free-game panel, top to bottom | `#1c48b4`, `#0e2470`, `#060e38` |
| Free-game reels | `#0a0f3e`, `#142a80`, `#1a2f8c`, `#0a0f3e` |

The bright-dark-bright jump in the middle of the gold is what makes it look like polished metal. A plain two-colour fade looks like plastic.

## Frames
Thick dark line, gold band, thin dark line, bright hairline, then the content. Small carved corner pieces; round gems on the corners in the free game. Empty panels get a faint pattern of Chinese waves (three arcs, about 13 % visible).

## Lettering
Fonts: Bowlby One (BIG WIN, FREE GAME), Abril Fatface (A K Q J 10), Kanit 700 (Thai and small labels). Thai vowels need extra height: canvas about 1.9 x the font size.

Big titles, from back to front: dark shadow outline, coloured outline (red `#8e0f16` or blue), gold bevel, thin brown line, glossy gold face, soft white shine on the upper half.
```js
function letter(g,s,x,y,px,stops){               // stops: GOLD or RED
  g.font=`400 ${px}px "Bowlby One",Impact,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  const grad=a=>{const q=g.createLinearGradient(0,y-px*.42,0,y+px*.42);a.forEach(([p,c])=>q.addColorStop(p,c));return q};
  g.lineWidth=px*.24;g.strokeStyle='#4a0508';g.strokeText(s,x,y+px*.05);g.strokeStyle='#8e0f16';g.strokeText(s,x,y);
  g.lineWidth=px*.13;g.strokeStyle=grad([[0,'#fff3b0'],[.5,'#e58a0c'],[1,'#ffe27a']]);g.strokeText(s,x,y);
  g.lineWidth=px*.03;g.strokeStyle='#7a2c02';g.strokeText(s,x,y);g.fillStyle=grad(stops);g.fillText(s,x,y);
  g.save();g.globalCompositeOperation='source-atop';g.globalAlpha=.16;g.fillStyle='#fff';
  g.beginPath();g.ellipse(x,y-px*.34,px*4,px*.24,0,0,7);g.fill();g.restore();
}
const GOLD=[[0,'#fff6a8'],[.47,'#ffb90f'],[.53,'#e87800'],[1,'#ffd84a']], RED=[[0,'#ff7a5c'],[.46,'#ee1c1c'],[.54,'#b8040f'],[1,'#ff4a2e']];
```
Low symbols (A K Q J 10) use the same layers with a narrower outline: red faces in the main game; purple, blue, teal, pink and indigo in the free game.

## Movement that belongs to the look
- A light sweep crosses symbols, pots, jackpots and the SPIN button every few seconds, not all at once.
- Light flying to a pot: gathers, then follows a curve with a long fading tail; the pot jumps and throws sparks and coins.
- Big Win: dark screen, two sets of slowly turning rays, a cheering god, a title that pops in, a number counting up, coins thrown up in front of and behind the god.
- Full-screen changes hide behind something: a flood of coins, jade doors, closing clouds.
- Respect the phone's "reduce motion" setting: fewer particles. The screen never shakes, for anyone.
