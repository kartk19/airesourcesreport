import test from 'node:test'
import assert from 'node:assert/strict'
import {compute,defaults as d,rows,factors} from '../public/model.js'
import {sources} from '../public/sources.js'
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,`${x} vs ${y}`)
test('OpenAI mixed means and separate medians',()=>{
 near(compute(d,0,0).value,1.197)
 near(compute(d,0,1).value,0.05985)
 near(compute({...d,model:3},0,0).value,0.0002)
 near(compute({...d,metric:1},0,0).value,.15)
 near(compute({...d,metric:2},0,0).value,.29)
})
test('Geography, source and unavailable values',()=>{
 near(compute({...d,model:5},0,0).value,1.6904)
 near(compute({...d,model:6},0,0).value,2.9926)
 near(compute({...d,model:7},0,0).value,.759)
 near(compute({...d,model:8},0,0).value,4.5)
 assert.equal(compute({...d,model:8,metric:2},0,0).value,null)
 assert.equal(compute({...d,model:8,metric:2},0,2).value,0)
})
test('UK diet medians and US fixtures',()=>{
 assert.deepEqual(rows(d).slice(3,6).map(r=>r.value),[890,710,410])
 assert.deepEqual(rows({...d,metric:1}).slice(3,6).map(r=>r.value),[10.24,5.37,2.47])
 near(compute(d,2,0).value,33.3116256)
 near(compute(d,2,1).value,0)
 near(compute(d,2,2).value,9.46353)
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
