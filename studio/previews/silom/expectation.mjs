// Expected gross credits, independent of a seed. Free-play model only.
// Count a longest way once. A prefix of length n<5 stops when all three
// positions on the following reel miss. Linearity also handles shared wilds.
import * as o from './Odds.mjs'
import {pathToFileURL} from 'node:url'
const sum=a=>a.reduce((s,v)=>s+v,0)
const mean=(w,x)=>sum(w.map((p,i)=>p*x[i]))/sum(w)
const bin=(n,k,p)=>{let v=(1-p)**(n-k)*p**k;for(let j=1;j<=k;++j)v*=(n-j+1)/j;return v}
function ways(chances){
  return sum(Object.values(o.PAY).map((pays,i)=>{
    const p=chances(o.SYMBOL_WEIGHTS[i]/sum(o.SYMBOL_WEIGHTS))
    return sum(pays.map((amount,k)=>amount*p.slice(0,k+3).reduce((a,b)=>a*3*b,1)*(1-(p[k+3]??0))**3))
  }))
}
const [red,blue,green]=o.MEDAL_CHANCE
const base=ways(p=>{const side=p*(1-blue-green),inner=side+(1-p)*red;return [side,inner,inner,inner,side]})
const entry=[red,blue,green].map((p,i)=>{
  const n=i?15:9
  return Array.from({length:n+1},(_,k)=>!k?0:bin(n,k,p)*(k>=o.GUARANTEE[i]?1:o.OPEN_CHANCE[i]))
})
const turns=mean(o.WHEEL_WEIGHTS,o.WHEEL)
const tides=o.TIDES.map(({rows,bubble:b})=>{
  const regular=ways(p=>[p,...Array(4).fill((1-b)*p)])
  return turns*mean(rows,rows.map((_,k)=>{
    const h=k+3, connected=1-(1-b)**h
    const coins=h*b*(1+connected+connected**2+connected**3)
    return coins*mean(o.FREE_WEIGHTS,o.COINS)+(k===0?regular:0)
  }))
})
const token=mean(o.HOLD_WEIGHTS,o.COINS),cache=new Map()
function hold(n,left=3,initial=true){
  const key=[n,left,initial].join()
  if(cache.has(key))return cache.get(key)
  if(n===15)return n*token+o.PRIZES[3]
  if(!left)return initial?hold(n,3,false):n*token
  const p=o.HOLD_LAND[n<11?0:n<14?1:2]
  let ev=0
  for(let k=0;k<=15-n;k++)ev+=bin(15-n,k,p)*hold(n+k,k?3:left-1,initial&&!k)
  cache.set(key,ev)
  return ev
}
const pick=mean(o.PICK_WEIGHTS,o.PRIZES)
const free=mean([1-o.HIGH_TIDE,o.HIGH_TIDE],tides)
const bonus=[sum(entry[0])*pick,sum(entry[1])*free,sum(entry[2].map((p,n)=>p?hold(n)*p:0))]
const total=base+sum(bonus)
export const report={base:1000*base,entries:entry.map(dist=>sum(dist)*1000),turns,tides,awards:bonus.map((x,i)=>x/sum(entry[i])),bonus:bonus.map(x=>1000*x),gross:1000*total,returnPercent:100*total/o.STAKE}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(report,null,2))
