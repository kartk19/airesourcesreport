import {defaultBillions} from "./lifetime.js"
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
  ['Earth.Org · 20 questions',[500/20],2.9*552/1287,2.9,'EARTH','Historical ChatGPT scenario. 500 mL ÷ 20 questions. Electricity and carbon are modeled from separate Earth.Org reports, not a measured query.'],
  ['Earth.Org · 50 questions',[500/50],2.9*552/1287,2.9,'EARTH','Historical ChatGPT scenario. 500 mL ÷ 50 questions. Electricity and carbon are modeled from separate Earth.Org reports, not a measured query.']
]
export const lenses=['All sources','AI-favorable only','Neutral only','AI-critical only']
export const tier=i=>i>=9?3:i>=5&&i<=7?2:1
export const allowed=lens=>factors.map((_,i)=>i).filter(i=>!lens||tier(i)===lens)
export const choose=(s,i)=>i===1&&s.passiveModel>=0?s.passiveModel:s.model
export const diets = [
  ['Daily meat',0.89,10.24,16.78,'High meat intake, at least 100 g/day',[0.63,2.04],[7.04,15.95],[10.31,60.84]],
  ['Rare meat',0.71,5.37,8.31,'Low meat intake, under 50 g/day among meat eaters',[0.48,1.70],[4.26,6.99],[5.91,12.95]],
  ['Plant-based',0.41,2.47,4.37,'Vegan diet, no animal products',[0.26,0.77],[2.09,3.36],[3.59,5.90]],
  ['Vegetarian',0.53,4.16,6.01,'Vegetarian, excluding meat and fish',[0.38,0.89],[3.31,5.82],[5.04,9.32]],
  ['Medium meat',0.78,7.04,11.28,'Medium meat intake, 50–99 g/day',[0.54,2.02],[5.26,9.39],[7.38,26.32]]
]
export const defaults={days:365,metric:0,ai:0,diet:0,home:0,active:1000,passive:10,model:5,lens:2,passiveModel:-1,billions:defaultBillions,flow:2.2,minutes:2,times:2,shower:2.5}
export const gallon=3.785412
export const units=['L','kg CO₂e','kWh']
export const names=['Water use','Carbon emissions','Electricity']
export const showerMinutes=[2,5,10]
export const labels=[['Active user','Passive user','No AI'],diets.map(d=>d[0]),['Tap left running','Tap turned off',...showerMinutes.map(t=>t+'-minute daily shower')]]
export const categories=['AI usage','Diet','Household water']
export const num=n=>n==null?'Unavailable':n.toLocaleString('en-US',{maximumFractionDigits:9})
export function compute(s,group,i){
 const {days:d,metric:m,flow,minutes,times}=s
 const period=d===1?'1 day':d+' days'
 const model=choose(s,i)
 const [name,water,carbon,power,ref,scope]=factors[model]
 const unit=units[m]
 const base={group,i,unit,label:labels[group][i],category:categories[group],days:d,metric:names[m]}
 if(group===0){
  const count=[s.active,s.passive,0][i],N=s.billions*1e9
  const pue=[1.17,1.18,1.28][model-5]
  const watts=power
  const carbonRate=ref==='LI'?power*770.9*0.4535924/1000:carbon
  const rate=[water.reduce((a,b)=>a+b),carbonRate,watts][m]
  const raw=['mL','g CO₂e','Wh'][m]
  const parts=[ref]
  let notes=scope,training,stages,limits
  if(m===0&&water.length>1)notes+=' '+num(water[0])+' mL cooling + '+num(water[1])+' mL power = '+num(rate)+' mL/query.'
  if(ref==='LI'){
    const kwh=1287000*pue,liters=[5439000,9629000,2442000][model-5]
    training=[liters,kwh*770.9*0.4535924/1000,kwh][m]
    stages=['Table 1 training water includes cooling and power generation.','Training electricity × US grid rate.','1,287 MWh × 1,000 × '+pue+' facility multiplier.'][m]
    if(m!==0)notes+=' Serving = 4 Wh × '+pue+'. Training = 1,287,000 kWh × '+pue+'.'
    if(m===1){
      parts.push('EPA','NIST')
      notes+=' We apply 770.9 lb CO₂e/MWh × 0.4535924 kg/lb ÷ 1,000 = '+num(770.9*0.4535924/1000)+' kg/kWh (numerically g/Wh) to both stages. This is a national proxy, not a site measurement.'
    }
    limits='Historical GPT-3 proxy. No separate amounts for data preparation, experiments, fine-tuning or hardware. Project funding unverified.'
  }else if(ref==='EARTH'){
    training=[700000,552000,1287000][m]
    stages=['Training cooling only. Training electricity water is missing.','552 tonnes CO₂e × 1,000 kg/tonne.','1,287 MWh × 1,000 kWh/MWh.'][m]
    if(m!==0){
      parts.splice(0,1,'GRID','TRAIN')
      if(m===1)notes+=' We reuse the historical training intensity as an inference proxy. 552 t CO₂e ÷ 1,287 MWh × 2.9 Wh = '+num(rate)+' g CO₂e/query. The original source of GRID’s carbon figure is vendor-linked (PATTERSON).'
    }
    limits='Only critical publications supply the figures. Their underlying estimates come from other researchers. No separate data preparation, hardware, development or fine-tuning figures.'
  }else if(ref==='MIS'&&m===2){
    return {...base,value:count?null:0,refs:parts,note:num(count)+' queries/day',method:name,scope,formula:count?'Mistral does not report comparable training or serving electricity. Choose another source.':'0 deliberate queries = 0 kWh allocated.',serving:count?null:0,allocated:count?null:0,training:null,lifetimeQueries:N,stages:'Training electricity is unavailable.',limits:'The public summary gives water and emissions only for these metrics.',alignment:lenses[tier(model)]}
  }else if(ref==='MIS'){
    training=[281000000,20400000][m]
    stages=m===0?'281,000 m³ × 1,000 L/m³.':'20.4 kt CO₂e × 1,000,000 kg/kt.'
    limits='We treat Mistral’s reported Large 2 training footprint as fixed and Le Chat as marginal. The 18-month summary includes upstream effects but does not fully separate data and development stages. The exact model mix and possible overlap are unknown.'
  }else{
    parts.push('OLMO')
    training=[15887000,4251000,12300000][m]
    stages=['(2,512 final training + 10,714 development + 2,621 synthetic training data + 40 hardware) kL × 1,000 L/kL.','(647 final training + 2,757 development + 675 synthetic training data + 172 hardware) tonnes × 1,000 kg/tonne.','12.3 GWh × 1,000,000 kWh/GWh. Includes final training, experiments and synthetic training data. Manufacturing electricity is missing.'][m]
    limits='Cross-model scenario. Olmo 3 family development stands in for undisclosed provider stages. It is not a measurement of '+name+'.'
  }
  const serving=count===0?0:rate==null?null:count*rate*d/1000
  const allocated=count*d*training/N
  const value=serving==null?null:serving+allocated
  const formula=count===0?'0 intentional queries × '+period+' = 0 '+unit+'. No share of training is allocated.':serving==null?'No serving value available. The upstream share alone is '+num(allocated)+' '+unit+'. Choose another source for a combined result.':
    num(count)+' queries/day × '+period+' × '+num(rate)+' '+raw+'/query ÷ 1,000 = '+num(serving)+' '+unit+' serving. '+num(training)+' '+unit+' ÷ '+num(N)+' lifetime queries × '+num(count*d)+' queries = '+num(allocated)+' '+unit+' upstream. Combined ≈ '+num(value)+' '+unit+'.'
  return {...base,value,refs:parts,note:num(count)+' queries/day',method:name,scope:notes,formula,serving,allocated,training,lifetimeQueries:N,stages,limits,alignment:lenses[tier(model)]}
 }
 if(group===1){
  const a=diets[i], k=m===0?1000:1, value=m===2?null:a[m+1]*k*d
  return {...base,value,refs:['DIET'],note:['100 g or more per day','Under 50 g per day','Vegan diet','No meat or fish','50–99 g per day'][i],method:'EPIC-Oxford · '+(m===1?'Table 3':'Table 4'),
   scope:a[4]+'. The group label approximates frequency using average mass. Estimates cover the whole diet at 2,000 kcal/day, standardized by age and gender.'+(m===2?'':' The published 95% uncertainty interval scales to '+a[m+5].map(x=>num(x*k*d)).join('–')+' '+unit+' over this period.'),
   formula:m===2?'Electricity is not reported separately.':num(a[m+1])+(m===0?' m³/day × 1,000 L/m³':' kg CO₂e/day')+' × '+period+' = '+num(value)+' '+unit}
 }
 if(i>=2)return showerResult(s,showerMinutes[i-2])
 const t=i===1?0:minutes
 const value=m===0?flow*gallon*t*times*d:null
 return {...base,value,refs:['TAP','ADA','NIST'],note:num(t)+' min × '+times+' brushes/day',method:'Avoidable brushing flow',
 scope:'Delivered water at the fixture. Wetting the brush and rinsing are assumed identical in both cases and cancel out. Turning off the tap saves the entire running-flow difference. A measured flow can replace the US reference rate.',
 formula:m!==0?'Local treatment, heating and pumping data are missing.':num(flow)+' US gal/min × '+gallon+' L/gal × '+t+' min × '+times+'/day × '+period+' = '+num(value)+' L'}
}
export function showerResult({days,metric,shower},duration){
 const i=duration===0?null:2+showerMinutes.indexOf(duration)
 const value=metric===0?shower*gallon*duration*days:null
 const period=days===1?'1 day':days+' days'
 return {group:2,i,category:categories[2],label:i===null?'No shower':labels[2][i],days,metric:names[metric],unit:units[metric],value,
  refs:['SHW','NIST'],note:duration+' min/day',method:duration?duration+'-minute daily shower':'No shower',
  scope:duration?'One shower every day at constant flow. Counts all water delivered while the shower runs. The durations are alternative scenarios. Change the flow rate under Adjust inputs.':'The comparison starts at zero minutes of shower flow.',
  formula:metric!==0?'Local treatment, heating and pumping data are missing.':num(shower)+' US gal/min × '+gallon+' L/gal × '+duration+' min/day × '+period+' = '+num(value)+' L'}
}
export function rows(s){return labels.flatMap((list,g)=>list.map((_,i)=>compute(s,g,i)))}
