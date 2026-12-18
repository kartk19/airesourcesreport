import {presets} from './lifetime.js'
import {compute,showerMinutes,showerResult,defaults,lenses,units,allowed,tier,num} from './model.js'

const dietNames=['High meat','Low meat','Vegan','Vegetarian','Medium meat']
const order=[2,3,1,4,0]
const colors=['#932e27','#e7ac32','#29815b','#51b484','#ed8037']
const aiColors=['','#2761bc','#d58a26','#ce4841']
export const chartDefaults={metric:defaults.metric,days:defaults.days,change:0,log:0,fromDiet:2,toDiet:defaults.diet}
const fmt=v=>v==null?'Unavailable':v.toLocaleString('en-US',{maximumSignificantDigits:5})
const compact=n=>n.toLocaleString('en-US',{notation:'compact',maximumSignificantDigits:3})
const titleFor=m=>['Water use','Carbon emissions','Electricity'][m]

// Only the selected profile can mix two serving factors. The extra rows hold the
// factor constant while changing query counts. Never import excluded tiers.
export function compareRows(inputs,c){
 const state={...inputs,metric:c.metric,days:c.days}
 const calc=(g,i)=>compute(state,g,i)
 const list=[]
 const push=(label,color,end,start,kind)=>{
  const prior=c.change?start:null
  const value=end.value==null||(prior&&prior.value==null)?null:end.value-(prior?.value??0)
  list.push({label,color,value,unit:end.unit,end,start:prior,kind})
 }
 const first=state.model
 const models=state.lens?[first,...allowed(state.lens).filter(i=>i!==first)]:
  [first,...[0,5,9].filter(i=>tier(i)!==tier(first))]
 if(!c.change)push('AI · '+num(state.passive)+'/day','#73a3e3',calc(0,1),null,'baseline')
 for(const model of models){
  const scenario={...state,model,passiveModel:model===first?state.passiveModel:-1}
  const end=compute(scenario,0,0), start=compute(scenario,0,1)
  push('AI · '+end.method,aiColors[tier(model)],end,start,model===first?'ai':'alternative')
 }
 if(c.metric===0){
  push(c.change?'Brushing · tap off → on':'Brushing · tap on','#338dad',calc(2,0),calc(2,1),'tap')
  const noShower=c.change?showerResult(state,0):null
  const showerColors=['#6cbfc8','#389cae','#18778c']
  showerMinutes.forEach((minutes,i)=>{
   const end=showerResult(state,minutes)
   const label=c.change?'Shower · 0 → '+minutes+' min/day':end.label
   push(label,showerColors[i],end,noShower,'shower')
  })
 }
 if(c.metric!==2){
  if(c.change)push(dietNames[c.fromDiet]+' → '+dietNames[c.toDiet].toLowerCase(),colors[c.toDiet],calc(1,c.toDiet),calc(1,c.fromDiet),'diet')
  else for(const i of order)push(dietNames[i]+' diet',colors[i],calc(1,i),null,i===c.toDiet?'diet':'other')
 }
 return list
}

// Both charts encode magnitude. Sign is explicit so a reduction never looks
// like a gain, and zero has no mark in logarithmic mode.
export function makeScale(items,log){
 const values=items.map(x=>Math.abs(x.value)).filter(v=>v>0)
 const max=values.length?Math.max(...values):1
 if(log){
  const low=Math.floor(Math.log10(values.length?Math.min(...values):1))-1
  const high=Math.ceil(Math.log10(max))
  const step=Math.ceil((high-low)/5)
  const ticks=[]
  for(let exp=low;exp<=high;exp+=step)ticks.push(10**exp)
  if(ticks.at(-1)<max||ticks.length<2)ticks.push(10**(low+step*ticks.length))
  const width=v=>v?100*(Math.log10(Math.abs(v))-low)/(step*(ticks.length-1)):0
  return {ticks,width}
 }
 const base=10**Math.floor(Math.log10(max/5))
 const step=[1,1.5,2,2.5,3,4,5,6,8,10].find(n=>n*base>=max/5)*base
 const count=Math.ceil(max/step)
 return {ticks:Array.from({length:count+1},(_,i)=>i*step),width:v=>100*Math.abs(v||0)/(count*step)}
}
const group=(key,values,labels,title)=>`<div class="switch" role="group" aria-label="${title}">${values.map((v,i)=>`<button data-chart="${key}" data-option="${v}">${labels[i]}</button>`).join('')}</div>`
const dietSelect=(key,label)=>`<select aria-label="${label}" data-cfield="${key}">${order.map(i=>`<option value="${i}">${dietNames[i]}</option>`).join('')}</select>`
const countInput=(key,label)=>`<input aria-label="${label}" type="number" min="0" max="100000" required step="1" data-count="${key}">`
export function createChart(root,{onCount,onLens,onOpen,onChange,initial={}}={}){
 let c={...chartDefaults,...initial}, state={...defaults}, list=[]
 const el=sel=>root.querySelector(sel)
 root.innerHTML=`
 <div class="chart-head">
  ${group('metric',[0,1,2],['Water','Carbon','Electricity'],'Chart metric')}
  ${group('days',[1,30,365],['Daily','Monthly','Yearly'],'Chart period')}
 </div>
 <div class="chart-fields">
 <label>AI queries per day<span>${countInput('passive','Starting queries per day')} → ${countInput('active','Ending queries per day')}</span></label>
 <div class="diet-fields">Diet<span>${dietSelect('fromDiet','Starting diet')} → ${dietSelect('toDiet','Ending diet')}</span></div>
 <label>AI sources<select data-filter aria-label="Chart AI source filter">${lenses.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select></label>
 </div>
 <div class="chart-bar">${group('change',[1,0],['Change','Totals'],'Comparison type')}
  <div class="lifetime-control">
   <div><span class="lifetime-label">Lifetime queries</span><button class="why" data-action="lifetime">Why 150B?</button></div>
   ${group('billions',presets,presets.map(n=>n+'B'),'Lifetime queries per model')}
  </div>
  ${group('log',[0,1],['Linear','Log₁₀'],'Axis scale')}</div>
 <div class="vs-summary" aria-live="polite"></div>
 <div class="vs-label"></div>
 <div class="vs-plot"></div>
 <p class="vs-assumption"></p>
 <p class="vs-guide"></p>
 <div class="vs-details" hidden></div>`
 function draw(){
  list=compareRows(state,c)
  const {ticks,width}=makeScale(list,c.log)
  const ai=list.find(x=>x.kind==='ai'), diet=list.find(x=>x.kind==='diet')
  const unit=units[c.metric], span=c.days===1?'day':c.days+' days'
  const print=n=>n==null?'Unavailable':(c.change&&n>0?'+':'')+fmt(n)+' '+unit
  const comparison=diet&&ai.value&&diet.value?Math.abs(diet.value/ai.value):null
  const aiRange=c.change?num(state.passive)+' → '+num(state.active):num(state.active)
  el('.vs-summary').innerHTML=`<div><small>AI · ${aiRange} queries/day</small><strong>${print(ai.value)}</strong></div>`+
   (diet?`<div><small>${diet.label}</small><strong>${print(diet.value)}</strong></div>
   <div><small>${c.change?'Size of diet change ÷ AI change':'Diet ÷ AI'}</small><strong>${comparison==null?(ai.value&&diet.value===0?'0×':'—'):fmt(comparison)+'×'}</strong></div>`:'')
  el('.vs-label').textContent=titleFor(c.metric)+' per person · '+unit+' per '+span+(c.change?' · change from starting values':' · totals')
  const axis=ticks.map((n,i)=>`<span style="left:${width(n)}%">${Math.abs(n)<.001&&n!==0?n.toExponential(0):compact(n)}</span>`).join('')
  el('.vs-plot').innerHTML=list.map((r,i)=>`<button class="vs-row" data-bar="${i}" style="--row-tone:${r.color}" title="View calculation for ${r.label}"><span class="vs-name">${r.label}</span><span class="vs-track" style="--grid:${100/(ticks.length-1)}%"><span style="width:${width(r.value)}%"></span></span><b>${print(r.value)}</b></button>`).join('')+`<div class="vs-axis"><div>${axis}</div></div>`
  const source=ai.start&&ai.start.method!==ai.end.method?ai.start.method+' → '+ai.end.method:ai.end.method
  el('.vs-assumption').textContent='AI comparison uses '+source+' with '+(ai.end.refs.includes('OLMO')?'an Olmo 3 development proxy':'reported training costs')+' spread across '+num(state.billions)+' billion assumed lifetime queries.'
  el('.vs-guide').textContent='Select a bar for its calculation. '+(c.change?'Bars show the size of each change. Minus signs indicate reductions. ':'')+
   (c.log?'Each power of ten is a tenfold increase. Zero has no log position. ':'')+
   (c.metric===0?'AI consumption, tap flow and food-production water use are different measures. The ratio compares liters only.':c.metric===1?'AI and diet estimates cover different lifecycle stages.':'Comparable household and diet electricity data are unavailable.')
  el('.vs-details').hidden=true
  el('.lifetime-label').textContent='Lifetime queries'+(presets.includes(state.billions)?'':' · '+num(state.billions)+'B')
  root.querySelectorAll('[data-chart]').forEach(b=>{
   const value=b.dataset.chart==='billions'?state.billions:c[b.dataset.chart]
   b.setAttribute('aria-pressed',value===+b.dataset.option)
  })
  root.querySelectorAll('[data-cfield]').forEach(e=>e.value=c[e.dataset.cfield])
  root.querySelectorAll('[data-count]').forEach(e=>{if(document.activeElement!==e)e.value=state[e.dataset.count]})
  el('[data-filter]').value=state.lens
  el('.diet-fields').hidden=c.metric===2
  el('.diet-fields').firstChild.textContent=c.change?'Diet':'Diet for ratio'
  el('[data-cfield=fromDiet]').hidden=!c.change
  el('.diet-fields span').childNodes[1].textContent=c.change?' → ':''
  onChange?.(c,list)
 }
 root.addEventListener('click',event=>{
  const button=event.target.closest('button')
  if(!button)return
  const {chart,option,bar}=button.dataset
  if(chart==='billions'){
   state.billions=+option
   if(onCount)onCount('billions',state.billions)
   else draw()
  }else if(chart){c[chart]=+option;draw()}
  if(bar!=null){
   const r=list[+bar]
   if(onOpen)return onOpen(r,c)
   const pane=el('.vs-details')
   pane.hidden=false
   pane.textContent=[r.start?.formula,r.end.formula,r.end.stages,r.end.limits].filter(Boolean).join(' ')
  }
 })
 root.addEventListener('input',event=>{
  const e=event.target,k=e.dataset.count
  if(!k||!e.validity.valid)return
  state[k]=+e.value
  if(onCount)onCount(k,+e.value)
  else draw()
 })
 root.addEventListener('change',event=>{
  const e=event.target
  if(e.dataset.count&&!e.validity.valid)e.value=state[e.dataset.count]
  if(e.dataset.cfield){c[e.dataset.cfield]=+e.value;draw()}
  if(e.hasAttribute('data-filter')){
   const lens=+e.value
   if(onLens)onLens(lens)
   else {Object.assign(state,{lens,model:allowed(lens)[0],passiveModel:-1});draw()}
  }
 })
 function update(next,opts={}){
  state={...next}
  c={...c,...opts}
  draw()
 }
 draw()
 return {update,snapshot:()=>({options:{...c,billions:state.billions},bars:list})}
}
