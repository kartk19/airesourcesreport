import {factors,diets,defaults,labels,categories,names,compute,rows,num,gallon} from './model.js'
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
function adjust(){
 modal('Adjust inputs',`<form id="inputs"><h3>AI usage</h3>
 <label for="factor">Estimate per query</label>
 <select name="model" id="factor">${options(factors.map(f=>f[0]),s.model)}</select>
 <p class="mini" id="explain"></p>
 ${field('active','Active queries per day',1,100000)}${field('passive','Passive queries per day',1,100000)}
 <p class="mini">The 100 and 5 presets are examples. Every query uses the selected factor so you can isolate frequency. No AI stays at zero.</p>
 <h3>Brushing your teeth</h3>
 ${field('flow','Tap flow (US gal/min)',0.01,20,.01)}${field('minutes','Running minutes per brush',0,30,.01)}${field('times','Brushes per day',1,20)}
 <p class="mini">Use 2.2 for a standard US tap or 1.5 for the WaterSense limit. Time only the running water you could avoid.</p>
 <h3>Shower</h3>${field('shower','Shower flow (US gal/min)',0.01,20,.01)}${field('extra','Extra minutes per day',0,120,.01)}
 <p class="mini">Standard US flow is 2.5. WaterSense allows up to 2.0. Diet values stay fixed to the study groups.</p>
 <button class="btn solid">Apply inputs</button></form>`)
 const explain=()=>$('#explain').textContent=factors[+$('#factor').value][5]
 $('#factor').onchange=explain;explain()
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
 <p>${r.method}</p><p>${r.scope}</p>
 <h3>Assumptions</h3><p>${assumptions[g]}</p>
 <h3>Source notes and possible bias</h3>${r.refs.map(id=>sourceDetails(sources.find(x=>x.id===id))).join('')}
 ${g!==1?'<button class="btn outlined" data-action="adjust">Adjust inputs</button>':''}`)
}
const assumptions=[
 'Active and passive mean 100 and 5 deliberate queries per day by default. These are editable thought experiments, not observed user averages. We repeat one factor for all queries and days. Longer tasks, images and tools can change it. No training allocation is added.',
 'Daily and rare are shorthand for high and low average meat intake. The study did not group people by eating days. Plant-based here means vegan. These describe groups, not the effect of replacing one meal.',
 'Flow stays constant. Two minutes twice daily is a brushing recommendation. Leaving the tap on for that entire time is our scenario. We assume one extra shower minute a day by default. All fixture inputs can be changed.'
]
function render(focus){
 const m=s.metric,d=s.days
 $('.metrics').innerHTML=names.map((n,i)=>`<button data-metric="${i}" aria-pressed="${m===i}">${icon(['droplet','cloud','zap'][i])}<span>${i===1?'Carbon<span class="wide"> emissions</span>':n}</span></button>`).join('')
 $('.period').innerHTML=[1,30,365].map((n,i)=>`<button data-days="${n}" aria-pressed="${d===n}">${['Daily','Monthly','Yearly'][i]}</button>`).join('')
 const groups=m===0?[0,1,2]:m===1?[0,1]:[0]
 $('#cards').innerHTML=(m===2?[0,0,0]:groups).map((g,j)=>{
 const i=m===2?j:s[keys[g]],r=compute(s,g,i)
 return `<article class="category g${g}"><div class="art" aria-hidden="true"></div>
 <h3>${m===2?r.label:categories[g]}</h3>
 ${m===2?'<div class="mini">'+factors[s.model][0]+'</div>':`<select aria-label="${categories[g]}" data-choice="${keys[g]}">${options(labels[g],i)}</select>`}
 <div class="mini">${r.note}</div>
 <div class="value ${r.value==null?'na':''}" aria-live="polite">${fmt(r.value)} <small>${r.value==null?'':r.unit}</small></div>
 <button class="sub" data-math="${g},${i}">${icon('calculator')}View calculation</button></article>`
 }).join('')
 $('#boundary').innerHTML=icon('info')+`<span>${['AI water consumption, food production water use and household tap flow measure different things. Compare volumes only.','AI operations and whole-diet footprints cover different stages. Household emissions depend on local water treatment and heating.','Electricity estimates cover AI inference. The diet and household sources give no comparable electricity figures.'][m]} AI estimate · ${factors[s.model][0]} ${ref(factors[s.model][4])}</span>`
 $('#chartintro').textContent=names[m]+' per person over '+d+(d===1?' day':' days')+'. Each category uses its own linear scale. Select a row to check its calculation.'
 $('#chart').innerHTML=groups.map(g=>{
 const list=labels[g].map((_,i)=>compute(s,g,i)),max=Math.max(...list.map(r=>r.value||0))
 return `<div class="chartgroup g${g}"><h3>${categories[g]}</h3>${list.map(r=>`<button class="row" data-math="${g},${r.i}"><span>${r.label}</span><span class="track"><span style="width:${max?100*r.value/max:0}%"></span></span><strong>${display(r)}</strong>${icon('chevron-down')}</button>`).join('')}</div>`
 }).join('')
 findings();methods()
 if(focus)$(focus)?.focus({preventScroll:true})
}
function findings(){
 const val=(g,i)=>compute(s,g,i).value, a=val(0,0),b=val(0,1),y=val(1,0),z=val(1,2),t=val(2,0)
 const unit=compute(s,0,0).unit
 const result=(title,body)=>'<p><b>'+title+'</b>'+body+'</p>'
 const ratio=(n)=>a>0?' That’s '+fmt(n/a)+' times the '+(s.metric?'emissions':'volume')+' of the active AI scenario.':''
 $('#findings').innerHTML=result('Active and passive AI',a==null?'Choose a different source under Adjust inputs to see this metric.':fmt(a)+' − '+fmt(b)+' = '+fmt(a-b)+' '+unit+' difference over the selected period. '+ref(factors[s.model][4]))+
 (s.metric!==2?result('Daily meat and plant-based diets',fmt(y)+' − '+fmt(z)+' = '+fmt(y-z)+' '+unit+' difference between study groups.'+ratio(y-z)+' '+ref('DIET')):'')+
 (s.metric===0?result('Turning off the tap',fmt(t)+' − 0 = '+fmt(t)+' L of delivered water saved.'+ratio(t)+' '+refs(['TAP','ADA'])):'')
}
const details=(title,body)=>`<details><summary>${title}</summary><div class="prose">${body}</div></details>`
function methods(){
 const open=$$('#methods details').map(e=>e.open)
 $('#methods').innerHTML=[
 details('What counts as water use?',`<p>Withdrawal is water taken from a source. Consumption is the portion that does not return to the immediate water environment, for example through evaporation. Flow at your tap is delivered water, some of which can return after treatment. ${ref('USGS')}</p>
 <p>AI estimates may cover cooling alone or also the power supply. We keep the food study’s water-use measure in its own category. It describes production across a diet. We do not add green rainwater or grey pollution-dilution volumes from separate footprint studies. ${refs(['LI','DIET','FARM'])}</p>
 <p>Liters alone cannot express local harm. Water scarcity and season matter. One US analysis traced about one fifth of the direct server water footprint to watersheds under moderate to high stress. ${refs(['BASIN','OWID'])}</p>`),
 details('AI queries, cooling and electricity',`<p>${assumptions[0]} ${ref('HUG')}</p><p>We start with OpenAI’s mean because it includes demanding requests, and show both cooling and power. Applying a US grid value to fleet-wide cooling is an approximation. The operator’s numbers lack independent data verification. Its median direct estimate is much smaller. Comparing choices below changes workload, hardware and accounting together. ${refs(['OAI','SUM'])}</p>
 <p><b>Query count × days × per-query factor ÷ 1,000</b> converts mL to L, grams to kg, or Wh to kWh. We never infer missing carbon or power from water.</p>
 ${factors.map(([n,w,c,e,id,scope],i)=>`<p><b>${n}</b> ${ref(id)}<br>${w.join(' + ')} mL · ${c==null?'Carbon unavailable':c+' g CO₂e'} · ${e==null?'Energy unavailable':e+' Wh'}<br>${scope} ${i>=5&&i<=7?'Energy = 4 Wh × '+[1.17,1.18,1.28][i-5]+'.':''}<br>For ${s.active} daily queries over ${s.days} day(s) this gives <b>${display(compute({...s,metric:0,model:i},0,0))}</b>. <button class="sub" data-factor="${i}">Use this estimate</button></p>`).join('')}`),
 details('Diet, carbon and land use',`<p>${assumptions[1]} Researchers linked food questionnaires from 55,504 UK participants to production estimates. We use medians normalized to 2,000 kcal/day, age and gender. The intervals reflect uncertainty in production and sourcing. ${refs(['DIET','OX'])}</p>
 ${diets.map(([n,w,c,l,note,wr,cr,lr])=>`<p><b>${n} · ${note}</b><br>Water = ${w} m³ × 1,000 × ${s.days} = ${num(w*1000*s.days)} L. Daily interval ${wr.join('–')} m³.<br>100-year warming impact = ${c} × ${s.days} = ${num(c*s.days)} kg CO₂e. Daily interval ${cr.join('–')} kg CO₂e.<br>Land use = ${l} × ${s.days} = ${num(l*s.days)} m² in the study’s accounting. Daily interval ${lr.join('–')} m².</p>`).join('')}
 <p>The main daily water gap is 890 − 410 = 480 L. The authors report 210 L in a secondary analysis using different food data. The choice of dataset matters. Differences between rounded group medians are our arithmetic, separate from the paper’s paired simulation results. ${ref('DIET')}</p>`),
 details('Running taps and showers',`<p>${assumptions[2]} ${refs(['ADA','TAP','SHW'])}</p><p>US gallons/min × ${gallon} L/gallon × minutes × events/day × days = delivered liters. Our standard flows are 2.2 for the tap and 2.5 for the shower. The WaterSense limits are 1.5 and 2.0 respectively. Measure your own flow by dividing liters collected by minutes elapsed and then by ${gallon}. ${ref('NIST')}</p>
 <div class="math">${compute({...s,metric:0},2,0).formula}</div><p>Tap off during brushing = zero extra running minutes. Water saved equals tap on minus tap off. Rinsing is outside both scenarios.</p><p>As a separate check, the EPA gives 8 US gallons/day, or 8 × 3.785412 = 30.283296 L/day. Our default is 2.2 × 2 × 2 = 8.8 US gallons/day. The EPA figure is a general example. Our scenario assumes full standard flow for all four minutes. ${ref('SAVE')}</p><div class="math">${compute({...s,metric:0},2,2).formula}</div>`),
 details('What the calculator leaves out',`<p>Daily, monthly and yearly use 1, 30 and 365 identical days. Results are scenarios, not measurements of your behavior or marginal savings from one fewer query. We show up to five significant digits, calculate from unrounded inputs and show up to nine decimals in equations. Ratios divide the stated difference by active AI use. Each chart divides by its own category maximum.</p><p>We exclude implicit AI, personal devices and any separate allocation for infrastructure, training or hardware. Individual source boundaries vary. Carbon is shown as CO₂ equivalent. Household treatment and heating lack local inputs. An unavailable value is never substituted with zero in an estimate.</p><p>Small per-query estimates can coexist with substantial infrastructure demand. Berkeley Lab estimated 66 billion liters of direct US data center water consumption in 2023. The IEA estimated 415 TWh of global data center electricity in 2024. Both include non-AI workloads. Neither number is allocated to your queries. ${refs(['LBNL','IEA'])}</p>`),
 details('How we assess possible bias',`<p>We rank apparent conflicts in tiers. First come public standards and studies with limited apparent commercial stakes, then sources with unresolved incentives. We flag vendors and explicit campaigns separately as directional risks of equal priority. Within each tier entries are alphabetical. These judgments are qualitative. They do not measure truthfulness or intent.</p><p>We consider disclosed funding, employer, product ownership, policy objectives, access to raw data and how boundaries could affect a result. We do not infer bias from the size of an estimate. For diet and home we assess the relevant industry or conservation incentive. Unknown funding stays unknown.</p><p>This report was assembled with OpenAI’s Codex. Its developer is also a source. The default uses OpenAI data. You can compare other studies and inspect the code. No independent peer review of this report has taken place.</p>`)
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
 const records=[0,1,2].flatMap(metric=>rows({...s,metric}))
 const csv=[Object.keys(records[0]),...records.map(r=>Object.values(r))].map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
 const bundle={asOf:'2026-12-17',inputs:s,defaults,assumptions,records,aiSchema:['scenario','waterComponentsML','gramsCO2e','Wh','source','scope'],factors,dietSchema:['diet','m3','kgCO2e','m2','definition','water95','carbon95','land95'],diets,gallon,ranks,sources,preliminaryAssessments:index.map(screen),indexSchema:['title','year','publisher','DOI','funder','affiliations','firstAuthorFamily','type'],index}
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([kind==='csv'?csv:JSON.stringify(bundle,null,2)],{type:kind==='csv'?'text/csv;charset=utf-8':'application/json'}))
 link.download='airesourcesreport-'+s.days+'days.'+kind
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
const actions={
 close:()=>box.close(),adjust,reset:()=>{s={...defaults};render()},
 download:()=>modal('Download data',`<p>Export the current ${s.days}-day scenario. CSV includes all profiles, metrics, formulas and source IDs. Blank values mean unavailable.</p><button class="btn solid" data-action="csv">${icon('download')}Download results (CSV)</button><p>JSON also includes assumptions, defaults, source links, bias assessments and the reading list.</p><button class="btn outlined" data-action="json">${icon('download')}Download full dataset (JSON)</button>`),
 csv:()=>download('csv'),json:()=>download('json'),
 rubric:()=>{const el=$$('#methods details').at(-1);el.open=true;el.scrollIntoView()}
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button')
 if(!button)return
 const b=button.dataset
 if(b.action)actions[b.action]()
 if(b.source)modal('Source disclosure',sourceDetails(sources.find(x=>x.id===b.source)))
 if(b.math)math(...b.math.split(',').map(Number))
 if(b.factor!=null){s.model=+b.factor;render();$('#compare').scrollIntoView()}
 if(b.lib!=null){lib=+b.lib;library()}
 for(const key of ['metric','days'])if(b[key]!=null){s[key]=+b[key];render('[data-'+key+'="'+b[key]+'"]')}
})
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
 ;['#compare','#method','#sources'].forEach((id,i)=>{if($(id).getBoundingClientRect().top<=145)current=i+1})
 $$('#nav a').forEach((el,i)=>el.classList.toggle('current',i===current))
}
window.addEventListener('scroll',activeNav,{passive:true})
$$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
render();library();activeNav()
fetch('index-data.json').then(r=>r.json()).then(data=>{index=data;$('.libraryTabs button:last-child').textContent='Further reading ('+index.length+')';if(lib)showList()}).catch(()=>{$('.libraryTabs button:last-child').textContent='Reading list unavailable'})
