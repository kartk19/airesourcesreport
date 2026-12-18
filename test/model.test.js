import test from 'node:test'
import assert from 'node:assert/strict'
import {compute,defaults,rows,factors,allowed} from '../public/model.js'
import {sources} from '../public/sources.js'
const d={...defaults,billions:10,days:1,active:100,passive:5,model:0,lens:0}
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,`${x} vs ${y}`)
test('OpenAI mixed means and separate medians',()=>{
 near(compute(d,0,0).serving,1.197)
 near(compute(d,0,1).serving,0.05985)
 near(compute({...d,model:3},0,0).serving,0.0002)
 near(compute({...d,metric:1},0,0).serving,.15)
 near(compute({...d,metric:2},0,0).serving,.29)
})
test('Geography, source and unavailable values',()=>{
 near(compute({...d,model:5},0,0).serving,1.6904)
 near(compute({...d,model:6},0,0).serving,2.9926)
 near(compute({...d,model:7},0,0).serving,.759)
 near(compute({...d,model:8},0,0).serving,4.5)
 assert.equal(compute({...d,model:8,metric:2},0,0).serving,null)
 assert.equal(compute({...d,model:8,metric:2},0,2).serving,0)
})
test('UK diet medians and US fixtures',()=>{
 assert.deepEqual(rows(d).slice(3,6).map(r=>r.value),[890,710,410])
 assert.deepEqual(rows({...d,metric:1}).slice(3,6).map(r=>r.value),[10.24,5.37,2.47])
 near(compute(d,2,0).value,33.3116256)
 near(compute(d,2,1).value,0)
 near(compute(d,2,2).value,18.92706)
 near(compute({...d,flow:1.5,days:365},2,0).value,1.5*3.785412*4*365)
})
test('All profiles scale and every reference resolves',()=>{
 const ids=new Set(sources.map(t=>t.id))
 assert.equal(ids.size,sources.length)
 for(const model of factors.keys())for(const metric of [0,1,2]){
  const daily=rows({...d,model,metric})
  for(const days of [1,30,365]){
   rows({...d,model,metric,days}).forEach(({value,formula,refs},i)=>{
    assert.ok(formula&&!/NaN|undefined/.test(formula))
    assert.ok(refs.length&&refs.every(id=>ids.has(id)))
    if(value!=null)near(value,daily[i].value*days)
   })
  }
 }
})
test('Upstream shares, synthetic data and missing metrics',()=>{
 near(compute(d,0,0).value,1.35587)
 near(compute({...d,metric:2},0,0).value,.413)
 near(compute({...d,metric:1},0,0).value,.19251)
 near(compute({...d,billions:20},0,0).allocated,.15887/2)
 near(compute({...d,model:5},0,0).value,1.74479)
 near(compute({...d,model:9},0,0).value,2.507)
 near(compute({...d,model:10,metric:2},0,0).value,.30287)
 near(compute({...d,passiveModel:4},0,1).serving,.0013)
 assert.equal(compute({...d,metric:2,model:8},0,0).value,null)
})
test('Filtered calculator uses only eligible AI inputs across every metric',()=>{
 for(const lens of [1,2,3]){
  for(const model of allowed(lens)) for(const metric of [0,1,2]){
   const r=compute({...d,model,lens,metric},0,0)
   for(const id of r.refs)assert.equal(sources.find(x=>x.id===id).rank,[null,2,0,3][lens])
   if(r.value!==null)near(r.value,r.serving+r.allocated)
  }
 }
})
import {makeScale,compareRows,chartDefaults} from '../public/charts.js'
test('Annual changes use identical days and signed differences across categories',()=>{
 const rows=compareRows(d,{...chartDefaults,change:1})
 near(rows[0].value,.0135587*95*365)
 near(rows.find(x=>x.kind==='diet').value,175200)
 near(rows.find(x=>x.kind==='tap').value,33.3116256*365)
 const reverse=compareRows({...d,passive:100,active:5},{...chartDefaults,change:1,metric:1,fromDiet:0,toDiet:2})
 near(reverse[0].value,-.0019251*95*365)
 near(reverse.at(-1).value,-7.77*365)
 const totals=compareRows(d,{...chartDefaults,change:0,days:1})
 assert.deepEqual(totals.slice(-5).map(x=>x.value),[410,530,710,780,890])
})
test('Filtered comparisons handle missing estimates, zeroes and log scaling',()=>{
 for(const lens of [1,2,3])for(const metric of [0,1,2])for(const log of [0,1]){
 const model=allowed(lens)[0]
 const data=compareRows({...d,model,lens,active:0,passive:0},{...chartDefaults,metric})
 const scale=makeScale(data,log)
 assert.equal(scale.width(0),0)
 for(const x of data){
  assert.ok(scale.width(x.value)>=0&&scale.width(x.value)<=100.00001)
  if(x.end.group===0)assert.ok(allowed(lens).map(i=>factors[i][0]).includes(x.end.method))
 }
 }
 assert.equal(compareRows({...d,model:8},{...chartDefaults,metric:2,change:1})[0].value,null)
})

test('Default hero matches the yearly neutral water comparison',()=>{
 const bars=compareRows(defaults,chartDefaults)
 assert.deepEqual([chartDefaults.metric,chartDefaults.days,chartDefaults.change,chartDefaults.log,chartDefaults.toDiet],[0,365,0,0,0])
 assert.deepEqual([defaults.passive,defaults.active,defaults.lens,defaults.model],[10,1000,2,5])
 assert.equal(bars.length,13)
 near(bars[0].value,61.831949)
 near(bars[1].value,6183.1949)
 near(bars.at(-1).value,324850)
 assert.equal((bars.at(-1).value/bars[1].value).toFixed(3),'52.538')
 assert.deepEqual(makeScale(bars,chartDefaults.log).ticks,[0,80000,160000,240000,320000,400000])
})

test('Three full daily showers use the same flow rate in both chart modes',()=>{
 for(const days of [1,30,365])for(const change of [0,1])for(const shower of [2,2.5]){
  const state={...defaults,days,shower}
  const items=compareRows(state,{...chartDefaults,days,change}).filter(r=>r.kind==='shower')
  assert.equal(items.length,3)
  for(const [j,t] of [2,5,10].entries()){
   const row=items[j]
   const liters=t*shower*3.785412*days
   near(row.value,liters)
   near(compute(state,2,2+j).value,liters)
   assert.deepEqual(row.end.refs,['SHW','NIST'])
   assert.equal(row.start?.value,change?0:undefined)
   assert.match(row.end.formula,new RegExp(t+' min/day'))
  }
 }
 for(const metric of [1,2])assert.ok(!compareRows(defaults,{...chartDefaults,metric}).some(r=>r.kind==='shower'))
})

import {lifetime,presets} from '../public/lifetime.js'
test('Public traffic inputs reproduce the 150B lifetime estimate',()=>{
 assert.deepEqual(lifetime.openaiDays,[63,93])
 assert.deepEqual(lifetime.anthropicDays,[133])
 const daily=18e9/700e6/7*1.2e9
 near(lifetime.openaiTotal/1e9,daily*78*.75/1e9)
 near(lifetime.anthropicTotal/1e9,daily*7.2/81.23*133*.75/1e9)
 near(lifetime.average/1e9,148.42629771347)
 assert.equal(defaults.billions,150)
 assert.deepEqual(presets,[30,150,400])
 const ids=lifetime.steps.flatMap(step=>step.refs)
 assert.equal(ids.length,9)
 for(const id of ids)assert.ok(sources.some(x=>x.id===id&&x.bias&&x.url))
})
test('Switching lifetime queries changes only the upstream share',()=>{
 for(const metric of [0,1,2])for(const model of factors.keys()){
  const baseline=rows({...defaults,metric,model})
  for(const billions of presets){
   rows({...defaults,metric,model,billions}).forEach((r,i)=>{
    const original=baseline[i]
    if(r.group!==0 || r.allocated===null)return assert.equal(r.value,original.value)
    near(r.serving,original.serving)
    near(r.allocated,original.allocated*150/billions)
   })
  }
 }
})
