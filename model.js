// Inputs are per query in mL, g CO2e and Wh. Null denotes an unreported quantity.
export const factors = [
  ['ChatGPT & Codex · mean', [0.97,11],1.5,2.9,'OAI','July 2026 traffic. We pair the fleet mean for cooling with a US electricity mean including gross reservoir evaporation. This mixed-geography proxy is our calculation. US grid carbon excludes manufacturing.'],
  ['ChatGPT & Codex · no hydro allocation',[0.97,5.7],1.5,2.9,'OAI','Same means, assigning zero reservoir evaporation to power generation. This changes water accounting only. The two allocations illustrate a choice, not a confidence interval.'],
  ['ChatGPT & Codex · cooling only',[0.97],1.5,2.9,'OAI','Fleet mean for direct water only. Carbon is the US electricity mean. Energy is the fleet mean.'],
  ['ChatGPT & Codex · median cooling',[0.002],0.15,0.33,'OAI','Separate median values for on-site water, US electricity emissions and fleet energy. Repeating a median misses the long tail. We never add separate medians.'],
  ['Gemini Apps · median text',[0.26],0.03,0.24,'GEM','May 2025 median text prompt. Water covers data center cooling only. Carbon uses market-based electricity accounting. Repeating a median is a scenario, not an expected total.'],
  ['GPT-3 · US average',[2.2,14.704],null,4.68,'LI','Historical model, up to 800 input words and 150–300 output words. On-site plus electricity water. Energy includes facility overhead.'],
  ['GPT-3 · Arizona',[6.52,23.406],null,4.72,'LI','Same historical request with Arizona cooling, electricity and facility assumptions.'],
  ['GPT-3 · Texas',[1,6.59],null,5.12,'LI','Same historical request with Texas cooling, electricity and facility assumptions.'],
  ['Le Chat · 400 tokens',[45],1.14,null,'MIS','Mistral’s marginal inference figure for a 400-token response excludes the user device. The public summary gives no directly comparable cooling split or Wh.'],
]
export const diets = [
  ['Daily meat',0.89,10.24,16.78,'High meat intake, at least 100 g/day',[0.63,2.04],[7.04,15.95],[10.31,60.84]],
  ['Rare meat',0.71,5.37,8.31,'Low meat intake, under 50 g/day among meat eaters',[0.48,1.70],[4.26,6.99],[5.91,12.95]],
  ['Plant-based',0.41,2.47,4.37,'Vegan diet, no animal products',[0.26,0.77],[2.09,3.36],[3.59,5.90]]
]
export const defaults={days:1,metric:0,ai:0,diet:0,home:0,active:100,passive:5,model:0,flow:2.2,minutes:2,times:2,shower:2.5,extra:1}
export const gallon=3.785412
export const units=['L','kg CO₂e','kWh']
export const names=['Water use','Carbon emissions','Electricity']
export const labels=[['Active user','Passive user','No AI'],diets.map(d=>d[0]),['Tap left running','Tap turned off','Extra shower time']]
export const categories=['AI usage','Diet','Household water']
export const num=n=>n==null?'Unavailable':n.toLocaleString('en-US',{maximumFractionDigits:9})
export function compute(s,group,i){
 const {days:d,metric:m,model,flow,minutes,times,shower,extra}=s
 const [name,water,carbon,power,ref,scope]=factors[model]
 const unit=units[m]
 const base={group,i,unit,label:labels[group][i],category:categories[group],days:d,metric:names[m]}
 if(group===0){
  const count=[s.active,s.passive,0][i],rate=[water.reduce((a,b)=>a+b),carbon,power][m]
  const raw=['mL','g CO₂e','Wh'][m]
  const details=m===0&&water.length>1?num(water[0])+' mL cooling + '+num(water[1])+' mL electricity = '+num(rate)+' mL/query. ':m===2&&ref==='LI'?'4 Wh server energy × '+[1.17,1.18,1.28][model-5]+' facility multiplier = '+num(rate)+' Wh/query. ':''
  const value=count===0?0:rate==null?null:count*rate*d/1000
  return {...base,value,refs:[ref],note:num(count)+' queries/day',method:name,scope:details+scope,
    formula:count===0?'0 intentional queries × '+d+' days = 0 '+unit+'. Background AI in other products is outside the estimate.':rate==null?'The selected source does not report this metric. Choose another AI estimate.':
    num(count)+' queries/day × '+d+' days × '+num(rate)+' '+raw+'/query ÷ 1,000 = '+num(value)+' '+unit}
 }
 if(group===1){
  const a=diets[i], k=m===0?1000:1, value=m===2?null:a[m+1]*k*d
  return {...base,value,refs:['DIET'],note:['100 g or more per day','Under 50 g per day','Vegan diet'][i],method:'EPIC-Oxford · '+(m===1?'Table 3':'Table 4'),
   scope:a[4]+'. The group label approximates frequency using average mass. Estimates cover the whole diet at 2,000 kcal/day, standardized by age and gender.'+(m===2?'':' The published 95% uncertainty interval scales to '+a[m+5].map(x=>num(x*k*d)).join('–')+' '+unit+' over this period.'),
   formula:m===2?'Electricity is not reported separately.':num(a[m+1])+(m===0?' m³/day × 1,000 L/m³':' kg CO₂e/day')+' × '+d+' days = '+num(value)+' '+unit}
 }
 const bath=i===2, f=bath?shower:flow,t=bath?extra:i===1?0:minutes,n=bath?1:times
 const value=m===0?f*gallon*t*n*d:null
 return {...base,value,refs:bath?['SHW','NIST']:['TAP','ADA','NIST'],note:bath?num(t)+' extra min/day':num(t)+' min × '+n+' brushes/day',method:bath?'Extra shower flow':'Avoidable brushing flow',
 scope:'Delivered water at the fixture. '+(bath?'One shower per day. Only the extra time counts.':'Wetting the brush and rinsing are assumed identical in both cases and cancel out. Turning off the tap saves the entire running-flow difference.')+' A measured flow can replace the US reference rate.',
 formula:m!==0?'Local treatment, heating and pumping data are missing.':num(f)+' US gal/min × '+gallon+' L/gal × '+t+' min × '+n+'/day × '+d+' days = '+num(value)+' L'}
}
export function rows(s){return labels.flatMap((list,g)=>list.map((_,i)=>compute(s,g,i)))}
