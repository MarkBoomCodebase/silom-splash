// @ts-nocheck
// Generated from the shared, tested MJS rules by prepare.mjs.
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

// All credits leave the rules layer in units, with arithmetic in cents.
// Everything including the end of the last feature is resolved at Spin.
const cents=n=>Math.round(100*n)
const creditSum=values=>values.reduce((s,n)=>s+cents(n),0)/100
const kinds=Object.keys(PAY)
function weighted(weights){
  let total=0
  const ends=weights.map(n=>total+=n)
  return random=>{
    const x=random()*total
    for(let i=0;i<ends.length;i++)if(x<ends[i])return i
    return ends.findIndex(end=>end===total)
  }
}
const normalDraw=weighted(SYMBOL_WEIGHTS)
const pickDraw=weighted(PICK_WEIGHTS)
const wheelDraw=weighted(WHEEL_WEIGHTS)
const holdDraw=weighted(HOLD_WEIGHTS)
const freeDraw=weighted(FREE_WEIGHTS)
const rowsDraw=TIDES.map(tide=>weighted(tide.rows))

// Each leftmost symbol is counted once. Multiply the number of matching
// cells at every consecutive reel. Shorter prefixes never pay a second time.
function evaluateWays(columns){
  const wins=[]
  let gross=0, mask=0
  for(let row=0;row<3;row++){
    const symbol=columns[0][row]
    if(typeof symbol!=='string'||(row>0&&columns[0][0]===symbol)||(row===2&&columns[0][1]===symbol))continue
    let ways=1, length=0, hit=0
    for(let c=0;c<5;c++){
      let matches=0
      for(let r=0;r<3;r++){
        const value=columns[c][r]
        if(value===symbol||(value===0&&c>=1&&c<=3)){
          ++matches
          hit|=1<<(r*5+c)
        }
      }
      if(!matches)break
      ways*=matches
      length++
    }
    if(length<3)continue
    mask|=hit
    const unit=PAY[symbol][length-3]
    const amount=cents(unit)*ways
    gross+=amount
    wins.push({symbol,length,ways,unit,amount:amount/100})
  }
  const featuredCells=[]
  for(let i=0;i<15;i++)if(mask&(1<<i))featuredCells.push(i)
  return {points:gross/100,featuredCells,wins}
}
function pickPlan(random){
  // Fixed mystery reveal order, independent of the coordinates chosen.
  // Three copies of each prize. No other tier can complete first.
  const tier=pickDraw(random),total=PRIZES[tier]
  const reveals=[0,1,2,3,0,1,2,3]
  for(let i=7;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[reveals[i],reveals[j]]=[reveals[j],reveals[i]]
  }
  const second=reveals.lastIndexOf(tier)
  reveals.splice(second+1+Math.floor(random()*(8-second)),0,tier)
  for(let i=0;i<4;i++)if(i!==tier)reveals.push(i)
  return {index:0,tier,reveals,total,detail:{name:['MINI','MINOR','MAJOR','GRAND'][tier],values:[total]}}
}
function freePlan(random){
  const sector=wheelDraw(random), turns=[]
  const tide=Number(random()<HIGH_TIDE)
  for(let n=0;n<WHEEL[sector];n++){
    const rows=3+rowsDraw[tide](random)
    const drops=rows===3?0:1+Math.floor(random()*3)
    const columns=[], hits=[]
    let gain=0, chain=true
    for(let c=0;c<5;c++){
      const col=[], marked=[]
      let found=false
      for(let r=0;r<(c?rows:3);r++){
        if(c>0&&random()<TIDES[tide].bubble){
          const amount=COINS[freeDraw(random)]
          col.push(amount)
          marked.push(chain)
          if(chain)gain+=cents(amount)
          found=true
        }else{
          col.push(kinds[normalDraw(random)])
          marked.push(false)
        }
      }
      columns.push(col);hits.push(marked)
      if(c>0&&!found)chain=false
    }
    // With no expansion the left reel contains normal paying symbols.
    // Once the elephant fills reel one only connected bubbles pay.
    const regular=rows===3?evaluateWays(columns):null
    const waysGain=regular?.points??0
    turns.push({rows,drops,stacked:rows>3,columns,hits,waysGain,
      waysCells:regular?.featuredCells??[],gain:(gain+cents(waysGain))/100})
  }
  const values=turns.map(turn=>turn.gain)
  return {index:1,sector,turns,total:creditSum(values),detail:{name:'Free game',values}}
}
function holdPlan(greenCells,random){
  const board=Array(15).fill(0),rounds=[]
  for(const i of new Set(greenCells)){
    if(!Number.isInteger(i)||i<0||i>=15)throw RangeError('Invalid hold cell')
    board[i]=COINS[holdDraw(random)]
  }
  const initial=board.slice()
  let left=3, count=board.filter(Boolean).length
  while(left>0&&count<15){
    const before=board.slice(),fresh=Array(15).fill(0)
    const chance=HOLD_LAND[count<11?0:count<14?1:2]
    let added=0
    for(let i=0;i<15;i++){
      if(board[i]||random()>=chance)continue
      board[i]=fresh[i]=COINS[holdDraw(random)]
      added++
    }
    count+=added
    const retry=rounds.length===2&&!added&&left===1
    left=added||retry?3:left-1
    rounds.push({before,fresh,after:board.slice(),left,retry})
  }
  const grand=count===15?PRIZES[3]:0
  const values=board.filter(Boolean)
  return {index:2,initial,rounds,board,grand,total:creditSum([...values,grand]),detail:{name:'Locked coin',values,grand}}
}
function planBonus(index,greenCells=[2,7,12],random=Math.random){
  if(index===0)return pickPlan(random)
  if(index===1)return freePlan(random)
  if(index===2)return holdPlan(greenCells,random)
  throw RangeError('Unknown bonus')
}
function resolveGrid(columns,random=Math.random,previewOnly){
  const tiles=[],counts=[0,0,0],green=[]
  for(let c=0;c<5;c++)for(let r=0;r<3;r++){
    const i=columns[c][r]
    if(typeof i==='number'){
      tiles.push({i,c,r});counts[i]++
      if(i===2)green.push(5*r+c)
    }
  }
  const open=previewOnly??[0,1,2].filter(i=>counts[i]&&(counts[i]>=GUARANTEE[i]||random()<OPEN_CHANCE[i]))
  const plans=open.map(i=>planBonus(i,green,random))
  const base=evaluateWays(columns)
  return {...base,columns,tiles,plans,feature:open[0],total:creditSum([base.points,...plans.map(p=>p.total)])}
}
function spinWays(random=Math.random){
  const columns=[]
  const [red,blue,green]=MEDAL_CHANCE
  for(let c=0;c<5;c++){
    const col=[]
    for(let r=0;r<3;r++){
      const u=random()
      col.push(u<green?2:u<green+blue?1:c>0&&c<4&&u<red+blue+green?0:kinds[normalDraw(random)])
    }
    columns.push(col)
  }
  return resolveGrid(columns,random)
}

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

// Presentation-only stories. Used solely while the orange PLAY overlay
// is visible. A manual spin always calls spinWays without a selected seed.
const normalSymbols = ['duck','A','flower','J','glasses','Q','ball','K']
function exampleSpin(n) {
  let x=[607,602,646,600,827,606,639,638,798,1033][n%10]
  return spinWays(()=>{
    x=(Math.imul(1664525,x)+1013904223)>>>0
    return x/4294967296
  })
}

function createTally(){
  const count={score:INITIAL_CREDITS,round:0,win:0}
  const recent=[]
  let spinning=false,pending=null,sale=null
  const reset=()=>{
    Object.assign(count,{score:INITIAL_CREDITS,round:0,win:0})
    recent.length=0
    spinning=false
    pending=null
    sale=null
  }
  function start(){
    if(spinning||pending||sale||cents(count.score)<cents(STAKE))return false
    spinning=true
    count.round++
    count.win=0
    count.score=(cents(count.score)-cents(STAKE))/100
    return true
  }
  function land(outcome){
    if(!spinning)return false
    spinning=false
    count.score=creditSum([count.score,outcome.points])
    count.win=outcome.points
    const row={round:count.round,stake:STAKE,base:outcome.points,columns:outcome.columns,wins:outcome.wins,
      hits:outcome.featuredCells,feature:outcome.feature,bonus:0,bonuses:[],total:outcome.points,balance:count.score}
    recent.unshift(row)
    if(recent.length>20)recent.pop()
    if(outcome.plans.length)pending={row,plans:outcome.plans.slice()}
    return true
  }
  function finish(plan){
    if(!pending||plan!==pending.plans[0])return false
    const {row,plans}=pending
    plans.shift()
    row.bonuses.push({index:plan.index,total:plan.total,detail:plan.detail})
    row.bonus=creditSum([row.bonus,plan.total])
    row.total=creditSum([row.base,row.bonus])
    count.score=row.balance=creditSum([count.score,plan.total])
    count.win=row.total
    if(!plans.length)pending=null
    return true
  }
  // Only a confirmed offer can debit. Bind settlement to that exact plan,
  // independent of the animation, repeated input and the normal spin queue.
  function purchase(option,random=Math.random){
    if(!Number.isInteger(option)||!BUY_OPTIONS[option]||spinning||sale||pending)return null
    const {cost}=BUY_OPTIONS[option]
    if(cents(count.score)<cents(cost))return null
    sale=planPurchase(option,random)
    count.score=creditSum([count.score,-cost])
    count.win=0
    count.round++
    return sale
  }
  function collectPurchase(plan){
    if(!sale||plan!==sale)return false
    sale=null
    const {total,cost,option,powers,boards}=plan
    count.win=total
    count.score=creditSum([count.score,total])
    recent.unshift({round:count.round,stake:cost,base:0,wins:[],hits:[],feature:3,
      purchase:{option,powers:[...powers],boards:boards.map(b=>({total:b.total,grand:b.grand,coins:b.final.filter(Boolean).length,spins:b.rounds.length}))},
      bonus:total,bonuses:[{index:3,total}],total,balance:count.score})
    if(recent.length>20)recent.pop()
    return true
  }
  return {count,recent,start,land,finish,reset,purchase,collectPurchase,get next(){return pending?.plans[0]}}
}
export { STAKE, INITIAL_CREDITS, PRIZES, PAY, WHEEL, BUY_OPTIONS, cents, creditSum, spinWays, evaluateWays, planBonus, planPurchase, exampleSpin, createTally }
