import {STAKE,INITIAL_CREDITS} from './Odds.mjs'
import {cents,creditSum,spinWays} from './Rules.mjs'

import {BUY_OPTIONS,planPurchase} from './BuyRules.mjs'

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
export {normalSymbols,exampleSpin,createTally}
