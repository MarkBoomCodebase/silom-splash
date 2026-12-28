// Run with node simulate-buy.mjs 3000000 28122026 --save
// Count complete purchases separately, never blend them into base-game RTP.
import {writeFileSync} from 'node:fs'
import {BUY_OPTIONS,planPurchase} from './BuyRules.mjs'
import {STAKE} from './Odds.mjs'
import {cents} from './Rules.mjs'

const rounds=Number(process.argv[2]??3000000)
const seed=Number(process.argv[3]??28122026)
if(!Number.isSafeInteger(rounds)||rounds<1000||!Number.isSafeInteger(seed))
  throw RangeError('Use at least 1,000 purchases per option and an integer seed.')
let state=seed
function random(){
  state=(state+0x6d2b79f5)>>>0
  let x=Math.imul(state^(state>>>15),state|1)
  x^=x+Math.imul(x^(x>>>7),x|61)
  return ((x^(x>>>14))>>>0)/4294967296
}

const fix=n=>Number(n.toFixed(4))
const options=BUY_OPTIONS.map(({cost},option)=>{
  let paid=0,profit=0,spins=0,full=0,highest=0
  const byBoards=[0,0,0],byPower={0:0,1:0,2:0,'012':0}
  for(let i=0;i<rounds;i++){
    const plan=planPurchase(option,random)
    byPower[plan.powers.join('')]++
    byBoards[plan.boards.length-1]++
    let longest=0,audit=0
    for(const b of plan.boards){
      longest=Math.max(longest,b.rounds.length)
      full+=Number(b.grand>0)
      audit+=cents(b.grand)
      for(const n of b.final)audit+=cents(n)
    }
    if(audit!==cents(plan.total))throw Error('Payout mismatch at purchase '+i)
    spins+=longest
    paid+=audit
    profit+=Number(plan.total>cost)
    highest=Math.max(highest,plan.total)
  }
  if(!Number.isSafeInteger(paid))throw RangeError('Use fewer purchases')
  return {option,cost,spent:rounds*cost,paid:paid/100,meanPayout:fix(paid/100/rounds),
    returnPercent:fix(paid/(rounds*cost)),aboveCostPercent:fix(100*profit/rounds),
    highest,fullBoards:full,meanRespins:fix(spins/rounds),byBoards,byPower}
})
const report={mode:'Demo purchases only',stake:STAKE,purchasesPerOption:rounds,seed,options}
const json=JSON.stringify(report,null,2)
console.log(json)
if(process.argv.includes('--save'))writeFileSync(new URL('../../briefs/buy-sim.json',import.meta.url),json+'\n')
