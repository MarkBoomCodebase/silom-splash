import {STAKE,INITIAL_CREDITS,PRIZES,PAY,SYMBOL_WEIGHTS,MEDAL_CHANCE,OPEN_CHANCE,GUARANTEE,PICK_WEIGHTS,WHEEL,WHEEL_WEIGHTS,HOLD_LAND,COINS,HOLD_WEIGHTS,FREE_WEIGHTS,HIGH_TIDE,TIDES} from './Odds.mjs'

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
export {cents,creditSum,evaluateWays,spinWays,planBonus,resolveGrid}
