import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateWays, spinWays, planBonus, resolveGrid } from './Rules.mjs'
import { PAY, STAKE, PRIZES } from './Odds.mjs'

const symbols = ['duck', 'A', 'flower', 'J', 'glasses', 'Q', 'ball', 'K']
const faces = [8, 5, 15, 7, 20, 10, 5, 10, 8, 20, 7, 15]
const byNumber = (a,b) => a-b
const bySymbol = (a,b) => a.symbol.localeCompare(b.symbol)
const sum = values => values.reduce((a,b) => a+b, 0)
function seeded(seed) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0
    return seed / 2**32
  }
}

// Reject hidden precision loss at the API boundary. Add and compare integer
// hundredths throughout this independent reconstruction of a round.
function cents(value) {
  const n = Math.round(value*100)
  assert.ok(Number.isSafeInteger(n) && n>=0)
  assert.equal(value,n/100)
  return n
}

// Walk all 243 row selections. When a path stops early, its remaining row
// choices describe the same winning prefix and must be counted just once.
const paths = Array.from({length:243},(_,n) =>
  Array.from({length:5},(_,c) => Math.floor(n / 3**c)%3))
function enumerate(columns) {
  const longest = new Map()
  for (const path of paths) {
    const symbol = columns[0][path[0]]
    if (!symbols.includes(symbol)) continue
    const prefix = []
    for (const [c,r] of path.entries()) {
      const tile = columns[c][r]
      if (tile!==symbol && !(tile===0 && c>=1 && c<=3)) break
      prefix.push(r*5+c)
    }
    const length = prefix.length
    const best = longest.get(symbol)?.length ?? 0
    if (length<3 || length<best) continue
    if (length>best) longest.set(symbol,{length,routes:new Map()})
    longest.get(symbol).routes.set(prefix.join(','),prefix)
  }
  const cells = new Set()
  const wins = []
  for (const [symbol,{length,routes}] of longest) {
    for (const path of routes.values()) for (const cell of path) cells.add(cell)
    wins.push({symbol,length,ways:routes.size,amount:cents(PAY[symbol][length-3])*routes.size})
  }
  return {wins:wins.sort(bySymbol), cells:[...cells].sort(byNumber), points:sum(wins.map(w=>w.amount))}
}

function checkBase(columns,actual=evaluateWays(columns)) {
  const expected = enumerate(columns)
  const wins = actual.wins.map(({symbol,length,ways,amount})=>({symbol,length,ways,amount:cents(amount)}))
  assert.deepEqual(wins.sort(bySymbol),expected.wins)
  assert.deepEqual([...actual.featuredCells].sort(byNumber),expected.cells)
  assert.equal(cents(actual.points),expected.points)
  return expected.points
}

test('stake, prize tiers and the three longest-way awards for every symbol',()=>{
  assert.equal(STAKE,9)
  assert.deepEqual(PRIZES,[45,90,450,1800])
  for (const symbol of symbols) {
    assert.equal(PAY[symbol].length,3)
    for (const length of [3,4,5]) {
      const grid = Array.from({length:5},(_,c)=>Array(3).fill(c<length?symbol:1))
      const unit = cents(PAY[symbol][length-3])
      assert.ok(unit>0)
      assert.equal(checkBase(grid),unit*3**length)
    }
  }
})

test('shared wilds count for two symbols, with a separate stopping point for each',()=>{
  const grid = [['A','A','K'],[0,'A','K'],[0,'A','K'],[1,2,'K'],['A',1,2]]
  const result = evaluateWays(grid)
  assert.equal(checkBase(grid,result),8*cents(PAY.A[0])+4*cents(PAY.K[1]))
  assert.deepEqual([...result.featuredCells].sort(byNumber),[0,1,2,5,6,7,10,11,12,13])
})

test('a later match cannot bridge a gap or start on a special symbol',()=>{
  assert.equal(checkBase([['A',1,2],[0,1,2],['K',1,2],['A',0,1],['A',1,2]]),0)
  assert.equal(checkBase([[1,2,1],[0,1,2],[0,1,2],[0,1,2],[1,2,1]]),0)
  assert.equal(checkBase([['Q',1,2],[0,1,2],[0,1,2],[0,1,2],['Q',1,2]]),cents(PAY.Q[2]))
})

function checkPick({reveals,tier}) {
  assert.equal(reveals.length,12)
  const counts = [0,0,0,0]
  let first
  for (const value of reveals) {
    assert.ok(Number.isInteger(value) && value>=0 && value<4)
    if (++counts[value]===3 && first===undefined) first = value
  }
  assert.deepEqual(counts,[3,3,3,3])
  assert.equal(tier,first)
  return cents(PRIZES[first])
}

function checkFree({sector,turns}) {
  assert.ok(Number.isInteger(sector) && sector>=0 && sector<faces.length)
  assert.equal(turns.length,faces[sector])
  let award = 0
  for (const {rows,columns,hits,drops,gain,stacked,waysGain,waysCells} of turns) {
    assert.ok(Number.isInteger(rows) && rows>=3 && rows<=8)
    assert.equal(stacked,rows>3)
    assert.deepEqual(columns.map(c=>c.length),[3,rows,rows,rows,rows])
    // Each turn starts with three rows before its own expansion.
    if (rows>3) assert.ok([1,2,3].includes(drops))
    else assert.equal(drops,0)

    // Evaluate a bubble by asking whether *every* preceding reel, starting
    // with the second, contains a bubble. Ignore any marked cells from Rules.
    const bubbles = columns.map(col=>col.some(v=>typeof v==='number'))
    assert.equal(bubbles[0],false)
    let collected = 0
    const expected = columns.map((col,c)=>col.map(value=>{
      if (typeof value!=='number') {
        assert.ok(symbols.includes(value))
        return false
      }
      const amount = cents(value)
      assert.ok(amount>0)
      const connected = c>0 && bubbles.slice(1,c).every(Boolean)
      if (connected) collected += amount
      return connected
    }))
    assert.deepEqual(hits,expected)
    const regular = rows===3 ? enumerate(columns) : {points:0,cells:[]}
    assert.deepEqual(waysCells,regular.cells)
    assert.equal(cents(waysGain),regular.points)
    assert.equal(cents(gain),collected+regular.points)
    award += collected+regular.points
  }
  return award
}

function checkHold({initial,rounds,board,grand},green) {
  assert.equal(initial.length,15)
  const occupied = initial.flatMap((v,i)=>cents(v)>0 ? [i] : [])
  assert.deepEqual(occupied,[...green].sort(byNumber))
  let locked = initial.slice(), remaining = 3
  for (const [n,{before,fresh,after,left,retry}] of rounds.entries()) {
    assert.ok(remaining>0 && locked.includes(0),'no turns after the board or the counter is complete')
    assert.deepEqual(before,locked)
    assert.equal(fresh.length,15)
    let added = 0
    for (const [i,value] of fresh.entries()) {
      if (cents(value)===0) continue
      assert.equal(locked[i],0,'locked coins cannot move or be replaced')
      locked[i] = value
      ++added
    }
    assert.deepEqual(after,locked)
    const initialMisses = n===2 && !added && remaining===1
    assert.equal(retry,initialMisses)
    remaining = added || initialMisses ? 3 : remaining-1
    assert.equal(left,remaining)
  }
  assert.deepEqual(board,locked)
  const full = locked.every(Boolean)
  assert.ok(full || remaining===0)
  assert.equal(grand,full?PRIZES[3]:0)
  return sum(locked.map(cents))+cents(grand)
}

function checkPlan(plan,green) {
  assert.ok([0,1,2].includes(plan.index))
  const award = [checkPick,checkFree,checkHold][plan.index](plan,green)
  assert.equal(cents(plan.total),award)
  const values = plan.index===0 ? [PRIZES[plan.tier]] :
    plan.index===1 ? plan.turns.map(turn=>turn.gain) : plan.board.filter(Boolean)
  assert.deepEqual(plan.detail.values,values)
  assert.equal(sum(plan.detail.values.map(cents))+cents(plan.detail.grand??0),award)
  return award
}

for (const [index,name] of ['Pick reveals','Free Games bubble paths','Hold & Spin locks'].entries()) {
  test(name+' reconcile with the final award',()=>{
    const random = seeded(87+index)
    for (let i=0;i<64;i++) {
      const green = [0,6,12,14]
      const plan = planBonus(index,green.slice(),random)
      assert.equal(plan.index,index)
      checkPlan(plan,green)
    }
  })
}

test('free games can pay ways alone or together with bubbles, never under the elephant',()=>{
  const rng=seeded(812)
  const turns=Array.from({length:300},()=>planBonus(1,[],rng).turns).flat()
  assert.ok(turns.some(t=>t.waysGain>0&&t.gain===t.waysGain))
  assert.ok(turns.some(t=>t.waysGain>0&&t.gain>t.waysGain))
  for(const n of [4,5,6,7,8]){
    const expanded=turns.filter(t=>t.rows===n)
    assert.ok(expanded.length>0)
    assert.ok(expanded.every(t=>t.stacked&&t.waysGain===0&&!t.waysCells.length))
  }
})

test('an initially full board pays Grand once without a respin',()=>{
  const green = Array.from({length:15},(_,i)=>i)
  const plan = planBonus(2,green.slice(),seeded(832))
  checkPlan(plan,green)
  assert.equal(plan.rounds.length,0)
  assert.equal(plan.grand,PRIZES[3])
})

test('three initial misses restore the counter only once',()=>{
  const green = [2,7,12]
  const plan = planBonus(2,green.slice(),()=>.999999)
  checkPlan(plan,green)
  assert.deepEqual(plan.rounds.map(turn=>turn.left),[2,1,3,2,1,0])
  assert.deepEqual(plan.rounds.map(turn=>turn.retry),[false,false,true,false,false,false])
  assert.deepEqual(plan.board,plan.initial)
})

function checkSpin(result) {
  const {columns,tiles,feature,plans,total} = result
  assert.deepEqual(columns.map(c=>c.length),[3,3,3,3,3])
  const expected = []
  columns.forEach((col,c)=>col.forEach((value,r)=>{
    if (symbols.includes(value)) return
    assert.ok([0,1,2].includes(value))
    if (value===0) assert.ok(c>=1 && c<=3)
    expected.push({i:value,c,r})
  }))
  assert.deepEqual(tiles.map(({i,c,r})=>({i,c,r})).sort((a,b)=>a.c-b.c||a.r-b.r),expected)
  assert.equal(feature,plans[0]?.index)
  assert.equal(new Set(plans.map(p=>p.index)).size,plans.length)
  const green = expected.filter(t=>t.i===2).map(t=>t.r*5+t.c)
  const base = checkBase(columns,result)
  const bonuses = plans.map(plan=>{
    assert.ok(expected.some(t=>t.i===plan.index))
    return checkPlan(plan,green)
  })
  assert.equal(cents(total),base+sum(bonuses))
}

test('a five-reel way and three simultaneous bonuses share one round total',()=>{
  const grid = [['A','K',2],[0,1,2],['A',1,2],[0,1,2],['A',2,2]]
  const round = resolveGrid(grid,seeded(17),[0,1,2])
  assert.deepEqual(round.plans.map(p=>p.index),[0,1,2])
  assert.equal(round.points,PAY.A[2])
  checkSpin(round)
})

test('1,000 seeded spins pay the displayed ways and each planned bonus once',()=>{
  const random = seeded(2026)
  for (let n=0;n<1000;n++) checkSpin(spinWays(random))
})
