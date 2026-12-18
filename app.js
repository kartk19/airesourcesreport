import {lifetime,presets} from './lifetime.js'
import {createChart,chartDefaults} from './charts.js'
import {showerMinutes,showerResult,lenses,tier,allowed,choose,factors,diets,defaults,labels,categories,names,compute,rows,num,gallon} from './model.js'
import {sources,ranks} from './sources.js'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const icon=n=>`<svg aria-hidden="true"><use href="icons.svg#${n}"/></svg>`
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const options=(list,val)=>list.map((x,i)=>`<option value="${i}" ${+val===i?'selected':''}>${esc(x)}</option>`).join('')
const ref=id=>`<button class="ref" data-source="${id}">${icon('book-open')}${id}</button>`
const refs=ids=>ids.map(ref).join(' ')
const fmt=x=>x==null?'Unavailable':x.toLocaleString('en-US',{maximumSignificantDigits:5,maximumFractionDigits:9})
const display=r=>r.value==null?'Unavailable':fmt(r.value)+' '+r.unit
const box=$('dialog')
let s={...defaults},lib=0,limit=10,index=[]
const keys=['ai','diet','home']
const field=(key,label,min,max,step=1)=>`<label class="control">${label}<input required name="${key}" type="number" step="${step}" min="${min}" max="${max}" value="${s[key]}"></label>`
function modal(title,html){
 $('#modalHeading').textContent=title
 $('#content').innerHTML=html
 if(!box.open)box.showModal()
 box.scrollTop=0
 $('.modalhead button').focus({preventScroll:true})
}
const modelOptions=(selected)=>allowed(s.lens).map(i=>`<option value="${i}" ${i===selected?'selected':''}>${factors[i][0]}</option>`).join('')
const budgetNote='We estimate 150 billion lifetime queries per model release from ChatGPT and Claude usage and launch dates. Neither lab reports this lifetime total. Each query gets an equal share of training and development. Changing this estimate leaves the cost of serving a query unchanged.'
const filterNote='The filter applies to AI resource studies. All filters share the same adjustable lifetime assumption, which uses provider and third-party traffic data. Diet and household inputs stay fixed. Secondary sources can reuse research. No group has a verified complete lifecycle inventory.'
const whyLink='<button class="sub" data-action="lifetime">How we estimated 150 billion queries</button>'
function lifetimeExplanation(){
 const current=compute(s,0,0)
 return `<p><b>Current setting · ${num(s.billions)} billion queries per model.</b> This is the total across all users. ${budgetNote}</p>
 <p>${lifetime.scope}</p>
 ${lifetime.steps.map(({title,formula,note,refs:ids},i)=>`<h3>${i+1}. ${title}</h3><div class="math">${formula}</div><p>${note} ${refs(ids)}</p>`).join('')}
 <h3>What changes in your results?</h3>
 <p>${lifetime.sensitivity}</p>
 <p>Active user · ${current.method} · ${current.metric} · ${s.days} ${s.days===1?'day':'days'}</p>
 <div class="math">${current.formula}</div>
 <p>${filterNote}</p>`
}
function lifeInfo(r){
 return `<h3>Upstream allocation</h3><p>${r.stages} ${r.limits}</p><p>${budgetNote} ${whyLink}</p><p>Unreported stages remain outside this subtotal. ${refs(r.refs)}</p>`
}
function compare(){
 const chosen=allowed(s.lens)
 modal('Compare AI sources',`<p>${lenses[s.lens]} · ${names[s.metric]} · ${s.active} active queries/day × ${s.days} day${s.days===1?'':'s'}.</p><p>${filterNote}</p><p>Each row pairs a serving estimate with its available upstream stages. Different models, years and accounting choices confound any effect of bias.</p>
 ${chosen.map(i=>{
 const r=compute({...s,model:i},0,0)
 return details(r.method+' · '+display(r),`<p>${r.alignment} ${refs(r.refs)}</p><p>${r.scope}</p><div class="math">${r.formula}</div>${lifeInfo(r)}<button class="sub" data-factor="${i}">Use this estimate</button>`)
 }).join('')}`)
}
function lifecycle(){
 const r=compute(s,0,s.metric===2?0:s.ai)
 modal('AI lifecycle coverage',`<p>${r.method} · ${r.label} · ${r.metric}</p><div class="math">${r.formula}</div>${lifeInfo(r)}<h3>How lifetime use changes the estimate</h3>
 ${[...new Set([...presets,s.billions])].sort((a,b)=>a-b).map(b=>`<p>${num(b)} billion queries → ${display(compute({...s,billions:b},0,r.i))}</p>`).join('')}
 <p>${lifetime.sensitivity} Training data generation is explicit in the Olmo 3 study. No source covers all data collection, storage, hardware, networks and disposal.</p><button class="btn solid" data-action="adjust">Adjust inputs</button>`)
}
function adjust(){
 modal('Adjust inputs',`<form id="inputs"><h3>AI usage</h3>
 <p>${lenses[s.lens]} · Change the source filter on the calculator to see other estimates.</p><label for="factor">Active user estimate</label>
 <select name="model" id="factor">${modelOptions(s.model)}</select>
 <p class="mini" id="explain"></p>
 <label for="passiveFactor">Passive user estimate</label><select name="passiveModel" id="passiveFactor"><option value="-1">Same as active user</option>${modelOptions(s.passiveModel)}</select>
 <p class="mini" id="passiveExplain"></p>
 ${field('active','Active queries per day',0,100000)}${field('passive','Passive queries per day',0,100000)}
 <p class="mini">The 1,000 and 10 presets are examples. Use matching estimates to isolate frequency. Choose separate ones to model different tasks. No AI stays at zero.</p>
 <h3>Training and development</h3>
 ${field('billions','Lifetime queries (billions)',0.001,100000,.001)}<p class="mini">${budgetNote} Apply this assumption to each selected model or family, including passive use.</p>
 <h3>Brushing your teeth</h3>
 ${field('flow','Tap flow (US gal/min)',0.01,20,.01)}${field('minutes','Running minutes per brush',0,30,.01)}${field('times','Brushes per day',1,20)}
 <p class="mini">Use 2.2 for a standard US tap or 1.5 for the WaterSense limit. Time only the running water you could avoid.</p>
 <h3>Shower</h3>${field('shower','Shower flow (US gal/min)',0.01,20,.01)}
 <p class="mini">This rate applies to the 2, 5 and 10-minute daily showers. Standard US flow is 2.5 gallons per minute. WaterSense allows up to 2.0.</p>
 <button class="btn solid">Apply inputs</button></form>`)
 const explain=()=>$('#explain').textContent=factors[+$('#factor').value][5]
 $('#factor').onchange=explain;explain()
 const explainPassive=()=>$('#passiveExplain').textContent=factors[+$('#passiveFactor').value]?.[5]||''
 $('#passiveFactor').onchange=explainPassive;explainPassive()
 $('#inputs').onsubmit=e=>{
  e.preventDefault()
  Object.assign(s,Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,+v])))
  box.close();render()
 }
}
function math(g,i){
 const r=compute(s,g,i)
 modal(r.label,`<h3>${r.metric} · ${s.days} ${s.days===1?'day':'days'}</h3>
 <div class="math">${r.formula}</div>
 <p>${r.method}</p><p>${r.scope}</p>${g===0?lifeInfo(r):""}
 <h3>Assumptions</h3><p>${assumptions[g]}</p>
 <h3>Source notes and possible bias</h3>${r.refs.map(id=>sourceDetails(sources.find(x=>x.id===id))).join('')}
 ${g!==1?'<button class="btn outlined" data-action="adjust">Adjust inputs</button>':''}`)
}
const assumptions=[
 'Active and passive mean 1,000 and 10 deliberate queries per day by default. These are editable thought experiments, not observed user averages. Each profile repeats its selected factor every day. Longer tasks, images and tools can change it. We allocate reported upstream costs across lifetime queries.',
 'Daily and rare are shorthand for high and low average meat intake. The study did not group people by eating days. Plant-based here means vegan. These describe groups, not the effect of replacing one meal.',
 'Flow stays constant. Two minutes twice daily is a brushing recommendation. Leaving the tap on for that entire time is our scenario. Each shower scenario counts one full shower per day lasting 2, 5 or 10 minutes. You can adjust both fixture flow rates.'
]
const chart=createChart($('#chart'),{
 onChange({metric,days,toDiet}){
  if(metric===s.metric&&days===s.days&&toDiet===s.diet)return
  Object.assign(s,{metric,days,diet:toDiet})
  renderStats()
 },
 onCount(key,n){s[key]=n;render()},
 onLens(lens){changeLens(lens);render()},
 onOpen(r,c){
  const sections=[r.start,r.end].filter(Boolean)
  const ids=[...new Set(sections.flatMap(x=>x.refs))]
  modal(r.label,`<h3>${r.end.metric} · ${c.days} day${c.days===1?'':'s'}</h3>
   ${r.start&&r.value!=null?`<div class="math">${num(r.end.value)} − ${num(r.start.value)} = ${num(r.value)} ${r.unit}</div>`:''}
   ${sections.map((x,i)=>`<h3>${r.start?(i?'End · ':'Start · '):''}${x.method}</h3><div class="math">${x.formula}</div><p>${x.scope}</p>`).join('')}
   ${sections.filter((x,i,a)=>x.group===0&&a.findIndex(y=>y.method===x.method)===i).map(lifeInfo).join('')}
   <p>${assumptions[r.end.group]}</p>
   <h3>Evidence and potential bias</h3>${ids.map(id=>sourceDetails(sources.find(x=>x.id===id))).join('')}`)
 }
})
function render(focus,chartOptions){
 chart.update(s,{metric:s.metric,days:s.days,toDiet:s.diet,...chartOptions})
 renderStats()
 if(focus)$(focus)?.focus({preventScroll:true})
}
function renderStats(){
 const m=s.metric,d=s.days
 $('#lens').innerHTML=options(lenses,s.lens)
 $('#lifecycle').innerHTML=icon('info')+'Training included · '+num(s.billions)+'B queries'
 $('.metrics').innerHTML=names.map((n,i)=>`<button data-metric="${i}" aria-pressed="${m===i}">${icon(['droplet','cloud','zap'][i])}<span>${i===1?'Carbon<span class="wide"> emissions</span>':n}</span></button>`).join('')
 $('.period').innerHTML=[1,30,365].map((n,i)=>`<button data-days="${n}" aria-pressed="${d===n}">${['Daily','Monthly','Yearly'][i]}</button>`).join('')
 const groups=m===0?[0,1,2]:m===1?[0,1]:[0]
 $('#cards').innerHTML=(m===2?[0,0,0]:groups).map((g,j)=>{
 const i=m===2?j:s[keys[g]],r=compute(s,g,i)
 return `<article class="category g${g}"><div class="art" aria-hidden="true"></div>
 <h3>${m===2?r.label:categories[g]}</h3>
 ${m===2?'<div class="mini">'+(i===2?'No deliberate queries':r.method)+'</div>':`<select aria-label="${categories[g]}" data-choice="${keys[g]}">${options(labels[g],i)}</select>`}
 <div class="mini">${r.note}</div>
 <div class="value ${r.value==null?'na':''}" aria-live="polite">${fmt(r.value)} <small>${r.value==null?'':r.unit}</small></div>
 <button class="sub" data-math="${g},${i}">${icon('calculator')}View calculation</button></article>`
 }).join('')
 const ai=compute(s,0,m===2?0:s.ai)
 $('#boundary').innerHTML=icon('info')+`<span>${['AI water consumption, food production water use and household tap flow measure different things. Compare volumes only.','AI lifecycle estimates and whole-diet footprints cover different stages. Household emissions depend on local water treatment and heating.','Electricity includes model development or training and serving. The diet and household sources give no comparable electricity figures.'][m]} Lifecycle subtotal · ${ai.method}. ${ai.refs.includes('OLMO')?'Olmo 3 training proxy, including synthetic data.':'Some data preparation stages are unknown.'} ${refs(ai.refs)}</span>`
 findings();methods()
}
function findings(){
 const val=(g,i)=>compute(s,g,i).value, a=val(0,0),b=val(0,1),y=val(1,0),z=val(1,2),t=val(2,0)
 const unit=compute(s,0,0).unit
 const result=(title,body)=>'<p><b>'+title+'</b>'+body+'</p>'
 const ratio=(n)=>a>0?' That’s '+fmt(n/a)+' times the '+(s.metric?'emissions':'volume')+' of the active AI scenario.':''
 $('#findings').innerHTML=result('Active and passive AI',a==null||b==null?'Choose a different source under Adjust inputs to see this metric.':fmt(a)+' − '+fmt(b)+' = '+fmt(a-b)+' '+unit+' difference over ' + s.days + (s.days===1?' day.':' days.')+' '+refs([...new Set([0,1].flatMap(i=>compute(s,0,i).refs))]))+
 (s.metric!==2?result('Daily meat and plant-based diets',fmt(y)+' − '+fmt(z)+' = '+fmt(y-z)+' '+unit+' difference between study groups.'+ratio(y-z)+' '+ref('DIET')):'')+
 (s.metric===0?result('Turning off the tap',fmt(t)+' − 0 = '+fmt(t)+' L of delivered water saved.'+ratio(t)+' '+refs(['TAP','ADA'])):'')
}
const details=(title,body)=>`<details><summary>${title}</summary><div class="prose">${body}</div></details>`
function methods(){
 const open=$$('#methods details').map(e=>e.open)
 $('#methods').innerHTML=[
 details('Lifecycle stages and training data',`<p><b>Per person = queries per day × days × (serving per query + upstream total ÷ lifetime queries).</b> We convert serving mL, g and Wh to L, kg and kWh before adding. This allocates sunk costs across use. One more prompt does not retrain the model.</p>
 <p>${budgetNote} Your current assumption is ${num(s.billions*1e9)} queries. Each user scenario is an alternative, so we never add their shares together.</p>
 <p>The default uses the US average in the GPT-3 study for both serving and training. It has no separate figures for generating training data, development runs or hardware. ${ref('LI')}</p>
 <p>For OpenAI and Gemini estimates, we pair serving figures with Olmo 3 development totals because Olmo reports synthetic training data, development runs, final training and hardware. This cross-model proxy is hypothetical. It does not estimate actual OpenAI training. OpenAI reports 2.43 Wh per query for one flagship pretraining run at an interim date. We exclude that number to avoid counting training twice. ${refs(['OLMO','OAI'])}</p>
 <p>${filterNote} The neutral group uses a university-led GPT-3 study and public conversion data. Neutral means lower apparent conflict based on author affiliations. The university study’s funding is unverified. The critical group uses Earth.Org articles. Its two water scenarios share a power estimate. The AI-favorable group uses lab or provider reports. All sources unlocks every choice without averaging them.</p>
 ${[0,1].map(i=>{const r=compute(s,0,i);return '<h3>'+r.label+' · '+r.method+'</h3><div class="math">'+r.formula+'</div>'+lifeInfo(r)}).join('')}`),
 details('How we estimated 150 billion lifetime queries',lifetimeExplanation()),
 details('What counts as water use?',`<p>Withdrawal is water taken from a source. Consumption is the portion that does not return to the immediate water environment, for example through evaporation. Flow at your tap is delivered water, some of which can return after treatment. ${ref('USGS')}</p>
 <p>AI estimates may cover cooling alone or also the power supply. We keep the food study’s water-use measure in its own category. It describes production across a diet. We do not add green rainwater or grey pollution-dilution volumes from separate footprint studies. ${refs(['LI','DIET','FARM'])}</p>
 <p>Liters alone cannot express local harm. Water scarcity and season matter. One US analysis traced about one fifth of the direct server water footprint to watersheds under moderate to high stress. ${refs(['BASIN','OWID'])}</p>`),
 details('AI queries, cooling and electricity',`<p>${assumptions[0]} ${ref('HUG')}</p><p>The neutral filter starts with the historical GPT-3 US average. Its annual water estimate includes on-site cooling, power generation and a share of training. ${ref('LI')}</p><p>The All sources option starts with OpenAI’s mean, which includes demanding requests. We count water used for cooling and power generation. Applying a US grid value to fleet-wide cooling is an approximation. The operator’s numbers lack independent data verification. Its median direct estimate is much smaller. Comparing choices below changes workload, hardware and accounting together. ${refs(['OAI','SUM'])}</p>
 <p>These are the <b>serving</b> factors allowed by your filter. Combined results also include upstream allocation. The historical GPT-3 scenarios derive carbon from electricity. Open each result for the grid conversion.</p>
 ${allowed(s.lens).map(i=>{const [n,w,c,e,id,scope]=factors[i],r=compute({...s,metric:0,model:i},0,0);return `<p><b>${n}</b> ${refs(id==='EARTH'?['EARTH','GRID','TRAIN']:[id])}<br>${w.join(' + ')} mL · ${c==null?'Carbon modeled with eGRID':num(c)+' g CO₂e'} · ${e==null?'Energy unavailable':e+' Wh'}<br>${scope} ${i>=5&&i<=7?'Energy = 4 Wh × '+[1.17,1.18,1.28][i-5]+'.':''}<br>With upstream allocation, ${s.active} daily queries over ${s.days} day${s.days===1?'':'s'} give <b>${display(r)}</b>. <button class="sub" data-factor="${i}">Use this estimate</button></p>`}).join('')}`),
 details('Diet, carbon and land use',`<p>${assumptions[1]} Researchers linked food questionnaires from 55,504 UK participants to production estimates. We use medians normalized to 2,000 kcal/day, age and gender. The intervals reflect uncertainty in production and sourcing. ${refs(['DIET','OX'])}</p>
 ${diets.map(([n,w,c,l,note,wr,cr,lr])=>`<p><b>${n} · ${note}</b><br>Water = ${w} m³ × 1,000 × ${s.days} = ${num(w*1000*s.days)} L. Daily interval ${wr.join('–')} m³.<br>100-year warming impact = ${c} × ${s.days} = ${num(c*s.days)} kg CO₂e. Daily interval ${cr.join('–')} kg CO₂e.<br>Land use = ${l} × ${s.days} = ${num(l*s.days)} m² in the study’s accounting. Daily interval ${lr.join('–')} m².</p>`).join('')}
 <p>The main daily water gap is 890 − 410 = 480 L. The authors report 210 L in a secondary analysis using different food data. The choice of dataset matters. Differences between rounded group medians are our arithmetic, separate from the paper’s paired simulation results. ${ref('DIET')}</p>`),
 details('Running taps and showers',`<p>${assumptions[2]} ${refs(['ADA','TAP','SHW'])}</p><p>US gallons/min × ${gallon} L/gallon × minutes × events/day × days = delivered liters. Our standard flows are 2.2 for the tap and 2.5 for the shower. The WaterSense limits are 1.5 and 2.0 respectively. Measure your own flow by dividing liters collected by minutes elapsed and then by ${gallon}. ${ref('NIST')}</p>
 <div class="math">${compute({...s,metric:0},2,0).formula}</div><p>Tap off during brushing = zero extra running minutes. Water saved equals tap on minus tap off. Rinsing is outside both scenarios.</p><p>As a separate check, the EPA gives 8 US gallons/day, or 8 × 3.785412 = 30.283296 L/day. Our default is 2.2 × 2 × 2 = 8.8 US gallons/day. The EPA figure is a general example. Our scenario assumes full standard flow for all four minutes. ${ref('SAVE')}</p><h3>One shower per day</h3><p>Each duration is a separate choice. Totals counts the full flow for the selected period. Change compares each duration with zero minutes of showering.</p>${showerMinutes.map(t=>'<div class="math">'+showerResult({...s,metric:0},t).formula+'</div>').join('')}`),
 details('What the calculator leaves out',`<p>Daily, monthly and yearly use 1, 30 and 365 identical days. Results are scenarios, not measurements of your behavior or marginal savings from one fewer query. We show results to roughly five significant digits, calculate from unrounded inputs and show up to nine decimals in equations. The notes below the chart compare differences with active AI totals. The interactive chart uses a single axis across categories. Change = ending estimate minus starting estimate. Bars show absolute sizes with signed values. The magnitude ratio divides the absolute diet difference by the absolute AI difference. In Totals it divides the selected diet by active AI use. Log widths use log₁₀ of the magnitude relative to the displayed tick range. The summary uses the first active AI estimate. Additional AI rows use a fixed source for both query counts. All sources shows your chosen estimate plus one example from each remaining tier. The chart starts with yearly water totals on a linear scale. The chart and usage stats share the same period, metric and comparison diet.</p><p>We exclude implicit AI and personal devices. We count training and any hardware covered by the selected estimates. Individual source boundaries vary. Carbon is shown as CO₂ equivalent. Household treatment and heating lack local inputs. An unavailable value is never substituted with zero in an estimate.</p><p>Small per-query estimates can coexist with substantial infrastructure demand. Berkeley Lab estimated 66 billion liters of direct US data center water consumption in 2023. The IEA estimated 415 TWh of global data center electricity in 2024. Both include non-AI workloads. Neither number is allocated to your queries. ${refs(['LBNL','IEA'])}</p>`),
 details('How we assess possible bias',`<p>We rank apparent conflicts in tiers. First come public standards and studies with limited apparent commercial stakes, then sources with unresolved incentives. We flag providers, critical environmental coverage and explicit campaigns separately as directional risks of equal priority. Within each tier entries are alphabetical. These judgments are qualitative. They do not measure truthfulness or intent.</p><p>We consider disclosed funding, employer, product ownership, policy objectives, access to raw data and how boundaries could affect a result. We do not infer bias from the size of an estimate. For diet and home we assess the relevant industry or conservation incentive. Unknown funding stays unknown.</p><p>This report was assembled with OpenAI’s Codex. Its developer is also a source. The default uses the university-led GPT-3 study. You can compare other studies and inspect the code. No independent peer review of this report has taken place.</p>`)
 ].join('')
 $$('#methods details').forEach((e,i)=>e.open=!!open[i])
}
function screen(record){
 const [, , ,doi,f,a]=record
 const notes={
 '10.4018/979-8-3373-8434-4.ch008':'Oracle affiliation. A cloud vendor has a potential interest in defending data center expansion. The author’s position and funding are unverified.',
 '10.21105/joss.07471':'GenAI Impact affiliation. An evaluation tool can benefit from greater attention to measurement. This does not establish a stance on AI.',
 '10.1145/3725984':'A technology consultancy appears alongside academic affiliations. Commercial incentives could relate to adopting or assessing AI. Direction unknown.',
 '10.1109/itherm55375.2024.10709470':'Molex affiliation suggests a supplier interest in cooling and interconnect technology. No conclusion about AI advocacy.',
 '10.1145/3727200.3727208':'Green Coding Solutions affiliation suggests an interest in efficient software. No basis to infer a position on AI overall.',
 '10.1109/icepet61938.2024.10626044':'A technology company appears alongside a standards institute. Check for product-related interests before using any estimates.',
 '10.3390/s22103704':'The listed AI Research Institute belongs to a university. Its name alone does not demonstrate commercial AI sponsorship.',
 '10.1109/access.2021.3125092':'The funding record includes an industry group and a data center project. Commercial influence is possible but the direction is unknown.'
 }
 if(notes[doi])return notes[doi]
 if(f)return 'Funding is listed. No direct vendor role was established from the deposited funder names. Other sponsorship and the direction of any incentive remain unknown.'
 if(a)return 'Only affiliations are available for this screen. Employment alone cannot rule out sponsorship or identify an advocacy position.'
 return 'This record lacks funder and affiliation data. Its title and publisher alone cannot establish motives or independence.'
}
function sourceDetails(x){
 return `<div class="source"><h3>${esc(x.id)} · ${esc(x.title)}</h3><p>${esc(x.publisher)} · ${ranks[x.rank]}</p><p>${esc(x.evidence)}</p><p><b>Possible bias</b> ${esc(x.bias)}</p><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Open original source ${icon('arrow-up-right')}</a></div>`
}
function library(){
 $$('.libraryTabs button').forEach((b,i)=>{b.setAttribute('aria-pressed',i===lib);b.textContent=i?'Further reading ('+index.length+')':'Annotated sources ('+sources.length+')'})
 $('#coverage').textContent='Coverage through December 17, 2026. We reviewed selected studies, reports and articles. This is a curated search, and some publications, languages and paywalled material may be missing.'
 $('#ranking').innerHTML=lib?'We screened titles from nine Crossref searches covering AI, large language models, data centers, water and emissions. Up to 200 hits per query from 2016 onward, deduplicated by normalized title. These records have not had full-text review and supply no calculator values. We show deposited funding and affiliations. '+ref('CR'):'Sorted by apparent conflicts of interest. Directional risks are tied. A label reflects possible incentives, never proof of intent. Select any entry for the evidence and our reasoning. <button class="sub" data-action="rubric">Read the criteria</button>'
 $('#topic').innerHTML=options(lib?['All records','Water','Other impacts']:['All topics','AI','Diet','Home','Index'],0)
 $('#alignment').innerHTML=options(lib?['Any disclosure','Listed funders','Funders unknown']:['All alignments',...ranks],0)
 $('#query').value='';showList()
}
function showList(append=false){
 if(!append)limit=10
 const q=$('#query').value.trim().toLowerCase(),a=+$('#alignment').value,t=+$('#topic').value
 let data=lib?index.filter(x=>(!t||(/water|thirst/i.test(x[0])?1:2)===t)&&(!a||(x[4]?1:2)===a)):sources.filter(x=>(!t||x.topic===$('#topic').selectedOptions[0].textContent)&&(!a||x.rank===a-1)).sort((a,b)=>Math.min(a.rank,2)-Math.min(b.rank,2)||a.publisher.localeCompare(b.publisher))
 data=data.filter(x=>Object.values(x).join(' ').toLowerCase().includes(q))
 $('#resultcount').textContent=data.length?'Showing '+Math.min(limit,data.length)+' of '+data.length+' entries':'No matching entries. Try a broader search or clear a filter.'
 const old=append?$$('#results details').map(el=>el.open):[]
 $('#results').innerHTML=data.slice(0,limit).map(x=>{
 if(!lib)return details(`<span><small>${x.id} · ${x.publisher} · ${x.topic}</small>${x.title}</span><span class="rank r${x.rank}">${ranks[x.rank]}</span>`,sourceDetails(x))
 const [title,y,p,doi,f,aff,author,type]=x.map(esc)
 return details(`<span><small>${y} · ${author||'Author unavailable'} · ${p}</small>${title}</span><span class="rank r1">Metadata only</span>`,`<div class="source"><p>${type} · DOI ${doi}</p><p><b>Funders</b> ${f||'Unknown in Crossref'}</p><p><b>Affiliations</b> ${aff||'Unknown in Crossref'}</p><p><b>Preliminary assessment</b> ${screen(x)}</p><a href="https://doi.org/${encodeURI(x[3])}" target="_blank" rel="noopener noreferrer">Open publication ${icon('arrow-up-right')}</a></div>`)
 }).join('')
 $$('#results details').forEach((e,i)=>e.open=!!old[i])
 $('#more').hidden=data.length<=limit
}
function download(kind){
 const view=chart.snapshot()
 const records=[0,1,2].flatMap(metric=>rows({...s,metric}))
 for(const {label,start,end,value,unit} of view.bars){
   const parts=[start,end].filter(Boolean)
   records.push({...end,label,category:'Chart · '+(start?'change':'total'),value,
    formula:parts.map(x=>x.formula).join(' / ')+(start&&value!=null?' End − start = '+num(value)+' '+unit:''),
    refs:[...new Set(parts.flatMap(x=>x.refs))],serving:null,allocated:null,training:null})
 }
 const cols=Object.keys(records[0])
 const csv=[cols,...records.map(r=>cols.map(k=>r[k]))].map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
 const bundle={asOf:'2026-12-17',inputs:s,chart:view,defaults,assumptions,lifetime,budgetNote,filterNote,lenses,limitations:$('#gaps').textContent,records,sourceComparison:allowed(s.lens).flatMap(model=>[0,1,2].map(metric=>compute({...s,metric,model},0,0))),aiSchema:['scenario','waterComponentsML','gramsCO2e','Wh','source','scope'],factors,dietSchema:['diet','m3','kgCO2e','m2','definition','water95','carbon95','land95'],diets,showerMinutes,gallon,ranks,sources,preliminaryAssessments:index.map(screen),indexSchema:['title','year','publisher','DOI','funder','affiliations','firstAuthorFamily','type'],index}
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([kind==='csv'?csv:JSON.stringify(bundle,null,2)],{type:kind==='csv'?'text/csv;charset=utf-8':'application/json'}))
 link.download='airesourcesreport-'+s.days+'days.'+kind
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
const actions={
 close:()=>box.close(),adjust,compare,lifecycle,
 lifetime:()=>modal('Why 150 billion queries?',lifetimeExplanation()),
 reset:()=>{s={...defaults};render(null,chartDefaults)},
 download:()=>modal('Download data',`<p>Export the current ${s.days}-day scenario and the chart’s ${chart.snapshot().options.days}-day comparison. CSV includes all profiles, metrics, formulas and source IDs. Blank values mean unavailable.</p><button class="btn solid" data-action="csv">${icon('download')}Download results (CSV)</button><p>JSON also includes the lifetime query calculation, assumptions, defaults, source links, bias assessments and the reading list.</p><button class="btn outlined" data-action="json">${icon('download')}Download full dataset (JSON)</button>`),
 csv:()=>download('csv'),json:()=>download('json'),
 rubric:()=>{const el=$$('#methods details').at(-1);el.open=true;el.scrollIntoView()}
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button')
 if(!button)return
 const b=button.dataset
 if(b.action)actions[b.action]()
 if(b.source){
  const fromLifetime=box.contains(button)&&$('#modalHeading').textContent==='Why 150 billion queries?'
  const scroll=box.scrollTop
  modal('Source disclosure',sourceDetails(sources.find(x=>x.id===b.source))+(fromLifetime?'<button class="btn outlined" id="backToEstimate">Back to calculation</button>':''))
  if(fromLifetime)$('#backToEstimate').onclick=()=>{
   actions.lifetime()
   box.scrollTop=scroll
   box.querySelector('[data-source="'+b.source+'"]').focus({preventScroll:true})
  }
 }
 if(b.math)math(...b.math.split(',').map(Number))
 if(b.factor!=null){box.close();s.model=+b.factor;render();$('#compare').scrollIntoView()}
 if(b.lib!=null){lib=+b.lib;library()}
 for(const key of ['metric','days'])if(b[key]!=null){s[key]=+b[key];render('[data-'+key+'="'+b[key]+'"]',{[key]:s[key]})}
})
function changeLens(lens){
 s.lens=lens
 s.model=allowed(s.lens)[0]
 s.passiveModel=-1
}
$('#lens').onchange=e=>{changeLens(+e.target.value);render('#lens')}
$('#cards').onchange=e=>{const key=e.target.dataset.choice;if(key){s[key]=+e.target.value;render('[data-choice="'+key+'"]')}}
$('#more').onclick=()=>{limit+=10;showList(true)}
$('.filters').oninput=()=>showList()
function menu(on){
 $('#nav').classList.toggle('open',on);$('#menu').setAttribute('aria-expanded',on)
 $('#menu').innerHTML=icon(on?'x':'menu')
}
$('#menu').onclick=()=>menu(!$('#nav').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#menu')&&$('#nav').classList.contains('open'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
box.onclick=e=>{const r=box.getBoundingClientRect();if(e.target===box&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))box.close()}
function activeNav(){
 let current=0
 ;['#scenarios','#compare','#method','#sources','#limits'].forEach((id,i)=>{if($(id).getBoundingClientRect().top<=145)current=i+1})
 $$('#nav a').forEach((el,i)=>el.classList.toggle('current',i===current))
}
window.addEventListener('scroll',activeNav,{passive:true})
$$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
$('#gaps').innerHTML=`
 <article><h3>Training data and hardware</h3><p>Olmo 3 reports synthetic data generation and estimates hardware for development. The other studies provide less detail. We could not isolate all data collection, cleaning, storage, annotation, failed runs, retraining, chip production, construction, transport or disposal. Serving hardware, network traffic and end-user devices are incompletely covered.</p></article>
 <article><h3>How many queries share training?</h3><p>The 150 billion default depends on assumed routing, activity per user and Claude messages per session. ${lifetime.scope} ${whyLink}</p></article>
 <article><h3>Source filters and funding</h3><p>A publication’s stance is an editorial assessment. A critical article may cite a vendor, and universities can receive industry funding. We cannot establish every grant or motive. Changing groups changes model vintage, workload, geography and coverage together, so differences cannot be attributed to bias alone.</p></article>
 <article><h3>Water and carbon boundaries</h3><p>Cooling losses, power generation, food production and delivered tap water are distinct. We lack local return flows, seasonal scarcity, actual grid mix and home heating data. Market-based carbon, grid estimates and whole-diet footprints have different boundaries. Cross-category ratios compare quantities, not equivalent harm.</p></article>
 <article><h3>Individual behavior</h3><p>UK diet groups approximate frequency using average grams. Regional supply chains, calories and waste vary. US fixture ratings may overstate flow. Query counts are examples. Passive AI in search, recommendations and other products is excluded even for the no-AI scenario.</p></article>
 <article><h3>Research coverage</h3><p>This is an English-led web search and Crossref title screen through December 17, 2026. Non-indexed, proprietary, paywalled or newer work may be absent. Further reading is metadata only. We cannot independently verify provider logs or turn these scenarios into statistical confidence intervals.</p></article>`
render();library();activeNav()
fetch('index-data.json').then(r=>r.json()).then(data=>{index=data;$('.libraryTabs button:last-child').textContent='Further reading ('+index.length+')';if(lib)showList()}).catch(()=>{$('.libraryTabs button:last-child').textContent='Reading list unavailable'})
