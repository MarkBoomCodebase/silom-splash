import assert from 'node:assert/strict'
import {test} from 'node:test'
import {STAKE,PRIZES,INITIAL_CREDITS} from './Odds.mjs'
import {cents} from './Rules.mjs'
import {BUY_OPTIONS,planPurchase} from './BuyRules.mjs'
import {createTally,exampleSpin} from './demo.mjs'

function randomAt(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function scripted(...values){
  let i=0
  return ()=>values[i++]??.999999
}

test('buy prices scale with the configured spin, invalid options never draw',()=>{
  assert.deepEqual(BUY_OPTIONS.map(p=>p.cost),[80*STAKE,200*STAKE])
  for(const bad of [null,'0',undefined,-1,1.1,2,NaN])assert.throws(()=>planPurchase(bad,()=>assert.fail()),RangeError)
})

test('the blue draw uses 20%, 50%, 30% board weights and shares the opening layout',()=>{
  for(const [roll,count] of [[0,1],[.19999,1],[.2,2],[.699999,2],[.7,3],[.999,3]]){
    const blue=planPurchase(0,scripted(.5,roll))
    assert.deepEqual(blue.powers,[1])
    assert.equal(blue.boards.length,count)
    assert.equal(blue.maxSpins,3)
    for(const b of blue.boards){
      assert.equal(b.rounds.length,3)
      assert.deepEqual(b.initial,blue.boards[0].initial)
      assert.equal(b.initial.filter(Boolean).length,1)
    }
  }
})

test('all powers start three independent copies of the same three coins and award five spins',()=>{
  const all=planPurchase(1,scripted())
  assert.deepEqual(all.powers,[0,1,2])
  assert.equal(all.maxSpins,5)
  assert.equal(all.boards.length,3)
  for(const board of all.boards){
    assert.equal(board.initial.filter(Boolean).length,3)
    assert.deepEqual(board.rounds.map(r=>r.left),[4,3,2,1,0])
    assert.deepEqual(board.initial,all.boards[0].initial)
    assert.notEqual(board.initial,board.final)
    if(board!==all.boards[0])assert.notEqual(board.initial,all.boards[0].initial)
  }
  const green=planPurchase(0,scripted(.81))
  assert.deepEqual(green.powers,[2])
  assert.deepEqual(green.boards[0].rounds.map(r=>r.left),[4,3,2,1,0])
})

test('jackpot tags are immune even when the numeric amount also occurs on an ordinary coin',()=>{
  for(const [roll,tier] of [[.96,0],[.995,1],[.9999,2]]){
    const b=planPurchase(0,scripted(0,0,roll,...Array(14).fill(.9),0,0,.95)).boards[0]
    assert.equal(b.initial[0],PRIZES[tier])
    assert.equal(b.jackpots[0],['MINI','MINOR','MAJOR'][tier])
    assert.equal(b.final[0],b.initial[0])
  }
  const plain=planPurchase(0,scripted(0,0,.6,...Array(14).fill(.9),0,0,.95)).boards[0]
  assert.equal(plain.initial[0],5*STAKE)
  assert.equal(plain.jackpots[0],'')
  assert.equal(plain.final[0],20*STAKE)
})

test('capped multiplication never grants extra spins or goes beyond 500 times stake',()=>{
  const turn=[...Array(14).fill(.9),0,0,.99]
  const red=planPurchase(0,scripted(0,0,.95,...turn,...turn,...turn))
  const b=red.boards[0]
  assert.deepEqual(b.rounds.map(r=>r.left),[2,1,0])
  assert.deepEqual(b.rounds.map(r=>r.mults[0].after),[60*STAKE,240*STAKE,500*STAKE])
  assert.equal(red.total,500*STAKE)
})

test('all zeros fills three boards in one step, paying GRAND once on each and multiplying only old coins',()=>{
  const plan=planPurchase(1,()=>0)
  for(const b of plan.boards){
    assert.equal(b.rounds.length,1)
    assert.equal(b.rounds[0].fresh.filter(Boolean).length,12)
    assert.equal(b.rounds[0].mults.length,3)
    assert.equal(b.rounds[0].left,0)
    assert.equal(b.grand,PRIZES[3])
    assert.equal(b.total,PRIZES[3]+(12+2*3)*STAKE)
  }
  assert.equal(plan.total,3*(PRIZES[3]+18*STAKE))
})

test('independent event replay reconciles 4,000 complete purchases and every spin counter',()=>{
  const rng=randomAt(10023)
  let distinct=false,changed=false
  for(let n=0;n<4000;n++){
    const option=n%2
    const plan=planPurchase(option,rng)
    let total=0
    if(plan.boards.length>1&&new Set(plan.boards.map(b=>b.rounds.length)).size>1)distinct=true
    assert.equal(plan.cost,BUY_OPTIONS[option].cost)
    for(const b of plan.boards){
      const replay=b.initial.slice()
      assert.equal(replay.length,15)
      assert.equal(replay.filter(Boolean).length,BUY_OPTIONS[option].coins)
      assert.deepEqual(b.initial,plan.boards[0].initial)
      let left=plan.maxSpins
      for(const {fresh,mults,left:given} of b.rounds){
        assert(left>0)
        assert.equal(fresh.length,15)
        if(mults.length)changed=true
        const cells=new Set()
        for(const {cell,factor,before,after} of mults){
          assert(plan.powers.includes(0))
          assert(!cells.has(cell))
          cells.add(cell)
          assert(!b.jackpots[cell]&&before>0)
          assert.equal(replay[cell],before)
          assert.equal(factor,mults[0].factor)
          assert([2,3,4].includes(factor))
          assert.equal(cents(after),Math.min(cents(500*STAKE),cents(before)*factor))
          replay[cell]=after
        }
        for(const [cell,value] of fresh.entries())if(value){
          assert.equal(replay[cell],0)
          replay[cell]=value
        }
        left=replay.every(Boolean)?0:fresh.some(Boolean)?plan.maxSpins:left-1
        assert.equal(given,left)
      }
      assert.equal(left,0)
      assert.deepEqual(replay,b.final)
      assert.equal(b.grand,replay.every(Boolean)?PRIZES[3]:0)
      const boardTotal=replay.reduce((s,v)=>s+cents(v),cents(b.grand))
      assert.equal(cents(b.total),boardTotal)
      total+=boardTotal
    }
    assert.equal(cents(plan.total),total)
  }
  assert(changed&&distinct)
})

test('unavailable purchases do not draw or charge, exact funds suffice',()=>{
  const t=createTally()
  const never=()=>assert.fail('rejected purchase consumed a draw')
  for(const value of [-1,2,undefined,null,1.5,'0',NaN])assert.equal(t.purchase(value,never),null)
  for(const [option,{cost}] of BUY_OPTIONS.entries()){
    t.reset()
    t.count.score=cost-.01
    const before={...t.count}
    assert.equal(t.purchase(option,never),null)
    assert.deepEqual(t.count,before)
    assert.deepEqual(t.recent,[])
    t.count.score=cost
    const plan=t.purchase(option,randomAt(320))
    assert.equal(t.count.score,0)
    assert.equal(t.collectPurchase(plan),true)
    assert.equal(t.count.score,plan.total)
  }
})

test('one confirmed offer excludes all other play and settles exactly once by identity',()=>{
  const t=createTally()
  const plan=t.purchase(1,randomAt(214))
  const charged={score:INITIAL_CREDITS-plan.cost,round:1,win:0}
  assert.deepEqual(t.count,charged)
  assert.equal(t.purchase(0,()=>assert.fail()),null)
  assert.equal(t.purchase(1,()=>assert.fail()),null)
  assert.equal(t.start(),false)
  assert.equal(t.land(exampleSpin(0)),false)
  assert.equal(t.finish(plan),false)
  assert.equal(t.collectPurchase({...plan}),false)
  assert.deepEqual(t.count,charged)
  assert.equal(t.recent.length,0)
  assert.equal(t.collectPurchase(plan),true)
  assert.equal(t.collectPurchase(plan),false)
  assert.equal(t.collectPurchase(null),false)
  const score=(cents(charged.score)+cents(plan.total))/100
  assert.deepEqual(t.count,{round:1,score,win:plan.total})
  assert.equal(t.recent.length,1)
  const row=t.recent[0]
  assert.equal(row.stake,plan.cost)
  assert.equal(row.balance,score)
  assert.equal(row.total,plan.total)
  assert.equal(row.bonus,plan.total)
  assert.equal(row.base,0)
  assert.equal(row.feature,3)
  assert.deepEqual(row.bonuses,[{index:3,total:plan.total}])
  assert.equal(row.purchase.option,1)
  assert.deepEqual(row.purchase.powers,[0,1,2])
  assert.deepEqual(row.purchase.boards,plan.boards.map(b=>({
    total:b.total,grand:b.grand,coins:b.final.filter(Boolean).length,spins:b.rounds.length
  })))
  assert.equal(t.start(),true)
  assert.equal(t.count.round,2)
  assert.equal(cents(t.count.score),cents(score)-cents(STAKE))
})

test('a regular spin and its outstanding bonus queue both exclude a purchase',()=>{
  const t=createTally()
  const never=()=>assert.fail('purchase interrupted a regular spin')
  const spin=Array.from({length:10},(_,i)=>exampleSpin(i)).find(s=>s.plans.length)
  assert(spin)
  assert(t.start())
  assert.equal(t.purchase(1,never),null)
  assert(t.land(spin))
  for(const p of spin.plans){
    assert.equal(t.next,p)
    assert.equal(t.purchase(0,never),null)
    assert(t.finish(p))
  }
  assert.equal(t.next,undefined)
  assert.equal(t.count.round,1)
  const row=structuredClone(t.recent[0])
  const next=t.purchase(0,randomAt(18))
  assert.equal(t.count.win,0)
  assert(t.collectPurchase(next))
  assert.equal(t.count.round,2)
  assert.deepEqual(t.recent[1],row)
  assert.equal(cents(t.count.score),cents(row.balance)-cents(next.cost)+cents(next.total))
})

test('reset invalidates an unfinished purchase, including after an identical later draw',()=>{
  const t=createTally()
  const stale=t.purchase(1,randomAt(42))
  t.reset()
  assert.deepEqual(t.count,{round:0,win:0,score:INITIAL_CREDITS})
  assert.equal(t.collectPurchase(stale),false)
  const fresh=t.purchase(1,randomAt(42))
  assert.deepEqual(stale,fresh)
  assert.equal(t.collectPurchase(stale),false)
  assert(t.collectPurchase(fresh))
  assert.equal(t.recent.length,1)
  t.reset()
  assert.equal(t.recent.length,0)
  assert(t.start())
})

test('mixed paid purchases and base rounds rotate together in the twenty-entry ledger',()=>{
  const t=createTally()
  let balance=cents(INITIAL_CREDITS)
  for(let round=1;round<=48;round++){
    if(round%2){
      const plan=t.purchase(1,()=>0)
      assert(t.collectPurchase(plan))
      balance+=cents(plan.total)-cents(plan.cost)
    }else{
      const spin=exampleSpin(round)
      assert(t.start())
      assert(t.land(spin))
      for(const p of spin.plans)assert(t.finish(p))
      balance+=cents(spin.total)-cents(STAKE)
    }
    assert.equal(t.recent.length,Math.min(round,20))
    assert.equal(t.recent[0].round,round)
    assert.equal(cents(t.recent[0].balance),balance)
    assert.equal(cents(t.count.score),balance)
  }
  assert.equal(t.recent.at(-1).round,29)
})
