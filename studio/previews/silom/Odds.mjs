// Silom Splash free-play calibration. One unit is 0.45 demo credits.
// These are our own weights estimated from aggregate observations, not a
// recovered paytable. Never alter a draw based on balance, history or player.
const STAKE=9
const INITIAL_CREDITS=10000
const PRIZES=[45,90,450,1800]   // MINI, MINOR, MAJOR, GRAND
const PAY={
  duck:[9,54,360], flower:[6.75,36,279], ball:[4.5,27,180], glasses:[2.7,18,135],
  A:[1.35,6.75,40.5], K:[.9,4.5,31.5], Q:[.9,2.7,22.5], J:[.45,1.8,13.5]
}
const SYMBOL_WEIGHTS=[65,74,82,88,108,115,125,143]
const MEDAL_CHANCE=[.0273,.023,.1004] // red on internal reels only
const OPEN_CHANCE=[.031745,.015514,.00593] // once per color present
const GUARANTEE=[Infinity,3,6]
const PICK_WEIGHTS=[840,148,11,1]
const WHEEL=[8,5,15,7,20,10,5,10,8,20,7,15]
const WHEEL_WEIGHTS=[12,13,18,12,3,42,13,42,12,3,12,18]
const HOLD_LAND=[.16,.10,.003]
const COINS=[1.8,3.6,5.4,9,13.5,18,27,45,90,450]
const HOLD_WEIGHTS=[15,17,15,14,9,10,12,6,2,0]
const FREE_WEIGHTS=[100,130,140,130,110,110,140,90,40,1]
// A single sea state is drawn at the start of Free Games. The higher
// state produces correlated tall reels and larger groups of bubbles.
const HIGH_TIDE=.2086
const TIDES=[
  {rows:[44,10,12,14,10,10],bubble:.20},
  {rows:[18,10,13,15,16,28],bubble:.385}
]
export {STAKE,INITIAL_CREDITS,PRIZES,PAY,SYMBOL_WEIGHTS,MEDAL_CHANCE,OPEN_CHANCE,GUARANTEE,PICK_WEIGHTS,WHEEL,WHEEL_WEIGHTS,HOLD_LAND,COINS,HOLD_WEIGHTS,FREE_WEIGHTS,HIGH_TIDE,TIDES}
