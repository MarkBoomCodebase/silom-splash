import {STAKE,PRIZES} from './Odds.mjs'
import {cents,creditSum} from './Rules.mjs'

// Purchases are standalone free-play events. No pot progress, base-reel
// draws, account balance or presentation state enter the draw.
const BUY_OPTIONS=Object.freeze([
  Object.freeze({price:80,cost:80*STAKE,powers:1,coins:1}),
  Object.freeze({price:200,cost:200*STAKE,powers:3,coins:3})
])

// Keep purchased-coin odds separate from ordinary Hold & Spin. Weights
// use thousandths of a relative unit. Pay the same named awards as the HUD.
const buyCoins=[1,1.5,2,3,4,5,8,10,15].map(x=>cents(STAKE*x))
const buyWeights=[4500,9000,13500,16500,15500,13500,11200,8000,4200,3400,685,15]
const buyWeightSum=buyWeights.reduce((s,n)=>s+n,0)
const buyNames=['MINI','MINOR','MAJOR']
const buyCap=cents(500*STAKE)
const buyLand=[0,.000592,.01776,.0444,.0444]

function purchasedCoin(cells,jackpots,cell,random){
  let roll=random()*buyWeightSum
  let i=0
  while(i<buyWeights.length-1&&roll>=buyWeights[i])roll-=buyWeights[i++]
  const tier=i-buyCoins.length
  if(tier<0)cells[cell]=buyCoins[i]
  else {
    cells[cell]=cents(PRIZES[tier])
    jackpots[cell]=buyNames[tier]
  }
}

// Board amounts are maintained in integer hundredths. Only the event
// snapshots passed to rendering use demo credits, indexed by row * 5 + reel.
function purchasedBoard(start,tags,maxSpins,red,random){
  const cells=start.slice(),jackpots=tags.slice()
  const initial=cells.map(n=>n/100),rounds=[]
  let empty=15-cells.filter(Boolean).length,left=maxSpins
  while(left>0){
    const fresh=Array(15).fill(0),mults=[],targets=[]
    const p=buyLand[empty]??.074
    let added=0
    for(let cell=0;cell<15;cell++){
      if(cells[cell]){
        // Only coins locked before this spin can grow. A numeric amount
        // equal to a jackpot is still eligible unless it has a jackpot tag.
        if(red&&!jackpots[cell]&&cells[cell]<buyCap)targets.push(cell)
      }else if(random()<p){
        purchasedCoin(cells,jackpots,cell,random)
        fresh[cell]=cells[cell]/100
        added++
      }
    }
    if(targets.length&&random()<.295){
      const first=targets[Math.floor(random()*targets.length)]
      const factor=2+Math.floor(random()*3)
      for(const cell of targets){
        if(cell!==first&&random()>=.222)continue
        const old=cells[cell]
        cells[cell]=Math.min(buyCap,old*factor)
        mults.push({cell,factor,before:old/100,after:cells[cell]/100})
      }
    }
    empty-=added
    left=empty===0?0:added?maxSpins:left-1
    rounds.push({fresh,mults,left})
  }
  const grand=empty===0?PRIZES[3]:0
  const total=(cells.reduce((s,n)=>s+n,0)+cents(grand))/100
  return {initial,rounds,final:cells.map(n=>n/100),jackpots,grand,total}
}

function planPurchase(option,random=Math.random){
  if(option!==0&&option!==1)throw RangeError('Unknown bonus purchase')
  const {cost,coins}=BUY_OPTIONS[option]
  const powers=option===1?[0,1,2]:[Math.floor(random()*3)]
  const maxSpins=powers.includes(2)?5:3
  const boardRoll=option===0&&powers.includes(1)?random():0
  const count=option===1?3:boardRoll<.2?1:boardRoll<.7?2:3
  const start=Array(15).fill(0),tags=Array(15).fill('')
  const positions=Array.from({length:15},(_,i)=>i)
  for(let n=0;n<coins;n++){
    const i=Math.floor(random()*positions.length)
    const [cell]=positions.splice(i,1)
    purchasedCoin(start,tags,cell,random)
  }
  // Blue copies the initial layout, then each board has its own drops,
  // modifiers, remaining spins and ending. Every action is resolved now.
  const boards=Array.from({length:count},()=>purchasedBoard(start,tags,maxSpins,powers.includes(0),random))
  return {option,cost,powers,maxSpins,boards,total:creditSum(boards.map(b=>b.total))}
}

export {BUY_OPTIONS,planPurchase}
