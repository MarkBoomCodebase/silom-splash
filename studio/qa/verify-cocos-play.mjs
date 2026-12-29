import fs from 'node:fs'
import assert from 'node:assert/strict'
import {evaluateWays,cents} from '../previews/silom/Rules.mjs'
// Check one played set of 1,000 rounds: node studio/qa/verify-cocos-play.mjs <version> [clips]
// The set is read from studio/briefs/native-audit/<version>-runs.
const [version,clips='60']=process.argv.slice(2)
if(!version)throw Error('Name the version that was played')
const place=new URL('../briefs/native-audit/'+version+'-runs/',import.meta.url)
const csv=['global_round,batch,batch_round,cost,base,pick_bonus,free_games,hold_and_spin,bonus_total,payout,credit_after,elapsed_ms,frames,ways,reel_1,reel_2,reel_3,reel_4,reel_5']
const results={rounds:0,wins:0,atLeastStake:0,stake:0,payout:0,base:0,bonus:0,maxWin:0,awards:0,features:[0,0,0],featuresPaid:[0,0,0],batches:[]}
const labels=['RED','BLUE','GREEN']
for(let i=1;i<=10;i++){
 const a=JSON.parse(fs.readFileSync(new URL('batch-'+i+'.json',place)))
 assert.ok(a.site.endsWith(version))
 assert.equal(a.flight,true)
 assert.deepEqual(a.skips,[])
 assert.equal(a.sounds.filter(e=>e[2]==='spin'&&e[1]==='BaseGame').length,100)
 assert.equal(a.version,'3.8.8');assert.equal(a.clips,Number(clips));assert.equal(a.id,i)
 assert.deepEqual(a.errors,[]);assert.equal(a.rows.length,100)
 const starts=a.events.filter(e=>e[1]==='Spin')
 assert.equal(starts.length,100);assert.equal(a.events.at(-1)[1],'Panelsummary')
 let balance=1000000,hit=0,total=0
 const counts=[0,0,0]
 for(const [j,r] of a.rows.entries()){
   const res=evaluateWays(r.columns)
   assert.equal(j+1,r.round);assert.equal(r.stake,9)
   assert.equal(r.base,res.points);assert.deepEqual(res.wins,r.wins)
   assert.deepEqual(res.featuredCells,r.hits)
   const wins=[0,0,0]
   for(const b of r.bonuses){
     counts[b.index]++
     wins[b.index]+=cents(b.total)
     results.features[b.index]++
     results.featuresPaid[b.index]+=cents(b.total)
   }
   assert.equal(wins.reduce((s,n)=>s+n,0),cents(r.bonus))
   assert.equal(cents(r.total),cents(r.base)+cents(r.bonus))
   balance+=cents(r.total)-900;assert.equal(cents(r.balance),balance)
   const start=starts[j]
   assert.equal(start[0],r.round);assert.ok(r.endMs>start[2]&&r.frames>0)
   results.rounds++
   results.stake+=r.stake
   if(r.total>0){results.wins++;hit++}
   if(r.total>=r.stake)results.atLeastStake++
   results.maxWin=Math.max(r.total,results.maxWin)
   results.base+=cents(r.base)
   results.bonus+=cents(r.bonus)
   results.payout+=cents(r.total);total+=cents(r.total)
   csv.push([results.rounds,i,r.round,r.stake,r.base,...wins.map(x=>x/100),r.bonus,r.total,r.balance,r.endMs-start[2],r.frames,r.wins.reduce((s,w)=>s+w.ways,0),...r.columns.map(c=>c.map(item=>labels[item]||item).join('|'))].join(','))
 }
 assert.deepEqual(a.summary.features,counts)
 assert.equal(a.summary.hits,hit);assert.equal(a.summary.rounds,100)
 assert.equal(cents(a.summary.won),total)
 assert.equal(a.summary.spent,900)
 counts.forEach((n,j)=>assert.equal(a.events.filter(e=>e[1]==='Bonus'+j).length,n))
 results.awards+=a.events.filter(e=>e[1]==='Award').length
 results.batches.push({id:i,total:total/100,hit,counts,seconds:a.seconds})
}
for(const k of ['base','bonus','payout'])results[k]/=100
results.featuresPaid=results.featuresPaid.map(x=>x/100)
assert.equal(results.rounds,1000)
fs.writeFileSync(new URL('1000-rounds.csv',place),'\ufeff'+csv.join('\r\n')+'\r\n')
fs.writeFileSync(new URL('verified.json',place),JSON.stringify(results,null,2))
console.log({...results,batches:results.batches.length})
