// Offline, seeded diagnostic. Uses exactly the same rules as interactive play.
// No inclusion of free trials, curated scenes or the 10-round presentation.
import {spinWays,cents} from './Rules.mjs'
import {STAKE} from './Odds.mjs'
import {writeFileSync} from 'node:fs'
const rounds=Number(process.argv[2]||3000000)
const seed=Number(process.argv[3]||27122026)
if(!Number.isSafeInteger(rounds)||rounds<1000||!Number.isSafeInteger(seed))throw Error('Use at least 1000 spins and an integer seed.')
let state=seed
function random(){
  state=(state+0x6d2b79f5)>>>0
  let x=Math.imul(state^(state>>>15),state|1)
  x^=x+Math.imul(x^(x>>>7),x|61)
  return ((x^(x>>>14))>>>0)/4294967296
}
const features=['Pick','Free','Hold'].map(name=>({name,opens:0,paid:0}))
const windows=[]
let hits=0,baseHits=0,base=0,total=0,sub=0,full=0,locked=0,overlap=0,entry=0,former=0,hitOld=0
for(let i=1;i<=rounds;i++){
  const spin=spinWays(random)
  base+=cents(spin.points)
  baseHits+=Number(spin.points>0)
  total+=cents(spin.total)
  hits+=Number(spin.total>0)
  overlap+=Number(spin.plans.length>1)
  let check=cents(spin.points)
  for(const plan of spin.plans){
    const bonus=features[plan.index]
    bonus.opens++
    bonus.paid+=cents(plan.total)
    check+=cents(plan.total)
    if(plan.index===1)sub+=plan.turns.length
    if(plan.index===2){
      full+=Number(plan.grand>0)
      entry+=plan.initial.filter(Boolean).length
      locked+=plan.board.filter(Boolean).length
    }
  }
  if(check!==cents(spin.total))throw Error('Inconsistent credit at spin '+i)
  if(i%1000===0){
    windows.push({hits:hits-hitOld,percent:(total-former)/(STAKE*1000)})
    former=total;hitOld=hits
  }
}
const fix=n=>Number(n.toFixed(4))
const perK=n=>fix(1000*n/rounds)
const stats={rounds,seed,stake:STAKE,gross:total/100,hits,hitPercent:fix(hits*100/rounds),baseHits,basePerK:perK(base/100),
  returnPercent:fix(total/(STAKE*rounds)),overlap,features:features.map(({name,opens,paid})=>({
    name,opens,perK:perK(opens),mean:fix(paid/100/opens),grossPerK:perK(paid/100)
  })),freeSpinsMean:fix(sub/features[1].opens),holdEntry:fix(entry/features[2].opens),holdEnd:fix(locked/features[2].opens),full,
  batches:windows.length}
for(const field of ['hits','percent']){
  const data=windows.map(w=>w[field]).sort((a,b)=>a-b)
  stats[field+'PerThousandPercentiles']=[.05,.50,.95].map(p=>fix(data[Math.floor((data.length-1)*p)]))
}
console.log(JSON.stringify(stats))
if(process.argv.includes('--save'))writeFileSync(new URL('../../briefs/ways-sim.json',import.meta.url),JSON.stringify(stats,null,2)+'\n')
