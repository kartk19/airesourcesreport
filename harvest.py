"""Build the supplementary Crossref title index (run from project root, Python 3)."""
import re, json, time, urllib.parse, urllib.request, html
queries=['artificial intelligence water footprint','AI data centers water consumption','large language models water energy', 'environmental impact of generative AI','carbon emissions large language models inference','water consumption data centres cooling','artificial intelligence freshwater demand', 'ChatGPT water footprint','water AI data center sustainability']
def clean(v):
 return ' '.join(re.sub('<[^>]+>','',html.unescape(v)).split())
def match(s,p): return re.search(p,s,re.I)
import re,json
def tidy(s):
 return ' · '.join(re.sub(' +',' ',a).strip(' ,') for a in re.sub(r'(,? ?Apt \d+|, 125 Dongseodaero Yuseong-gu|D01 K822|\b\d{3,}\b(-\d+)?|, Francisco J. Múgica S/N)','',s).split(' · ') if a.strip(' ,'))
items={}
for query in queries:
 url='https://api.crossref.org/works?'+urllib.parse.urlencode({'query.title':query,'rows':200,'filter':'from-pub-date:2016-01-01,until-pub-date:2026-12-17','select':'title,author,publisher,DOI,issued,funder,type'})
 try:
  with urllib.request.urlopen(url,timeout=45) as response:
   data=json.load(response)['message']['items']
 except Exception as e:
  print(e,query,flush=True)
  continue
 for row in data:
  title=clean((row.get('title') or [''])[0])
  if not match(title,r'\b(ai|gpt|llms?|genai|chatgpt)\b|artificial intelligence|language models?|data[ -]?cent(er|re)|generative (models|pre-trained)'): continue
  if not match(title,r'water|thirst|environmental (impact|cost|footprint)|carbon (footprint|emissions?)|energy (use|consumption|demand|footprint)'): continue
  if match(title,r'water quality|water treatment|wastewater|water resource management|water level|water supply|forecasting|erratum|retraction|water mark|watermark|water network|correction to|peer review|groundwater|water pollution|irrigation|using (artificial intelligence|AI) to|predicting water|for water|water management|water scarcity prediction'):continue
  if row['type'] in ['peer-review','component','dataset']:continue
  y=row['issued']['date-parts'][0][0]
  if not y or y>2026:continue
  author=(row.get('author') or [{}])[0]
  org=' · '.join(dict.fromkeys(f['name'] for f in row.get('funder',[]) if 'name' in f))
  aff=' · '.join(dict.fromkeys(a['name'] for p in row.get('author',[]) for a in p.get('affiliation',[]) if 'name' in a))
  key=re.sub(r'\W','',title.lower())
  old=items.get(key)
  if not old or len(org)+len(aff)>len(old[4])+len(old[5]):
   items[key]=[title,y,clean(row.get('publisher','')),row['DOI'],clean(org),tidy(clean(aff)),clean(author.get('family','')),row['type']]
 print(query,len(items),flush=True)
 time.sleep(1)
approved=set(json.load(open('screened-dois.json')))
items={k:v for k,v in items.items() if v[3] in approved}
if len(items)==len(approved):
 json.dump(sorted(items.values(),key=lambda x:(-x[1],x[0])),open('public/index-data.json','w'),ensure_ascii=False,indent=1)
