// One consumer message represents one query. Durations use elapsed calendar days.
const dates={openai:['2026-03-03','2026-05-05','2026-08-06'],anthropic:['2026-02-17','2026-06-30']}
function intervals(series){
 return series.slice(1).map((date,i)=>(Date.parse(date)-Date.parse(series[i]))/86400000)
}
const openaiDays=intervals(dates.openai), anthropicDays=intervals(dates.anthropic)
const mean=values=>values.reduce((sum,n)=>sum+n,0)/values.length
const weeklyMessages=18e9, weeklyUsers=700e6, laterWeeklyUsers=1.2e9
const sessionPercent={chatgpt:81.23,claude:7.2}, routingShare=.75
const dailyRate=weeklyMessages/weeklyUsers/7
const chatgptDaily=dailyRate*laterWeeklyUsers
const claudeDaily=chatgptDaily*sessionPercent.claude/sessionPercent.chatgpt
const openaiTotal=chatgptDaily*mean(openaiDays)*routingShare
const anthropicTotal=claudeDaily*mean(anthropicDays)*routingShare
const average=mean([openaiTotal,anthropicTotal])
export const defaultBillions=Math.round(average/1e10)*10
export const presets=[30,defaultBillions,400]
const billion=n=>(n/1e9).toFixed(4)
const steps=[
 {title:'Daily ChatGPT messages',refs:['USAGE','REACH'],
  formula:'18 billion messages ÷ 700 million weekly users ÷ 7 days ≈ '+dailyRate.toFixed(4)+' messages per user per day. Multiply by 1.2 billion weekly users ≈ '+billion(chatgptDaily)+' billion messages per day.',
  note:'We carry the July 2025 average forward to December 2026. OpenAI reports over 1.2 billion weekly users across products. We use 1.2 billion as a proxy for ChatGPT and assume unchanged activity per user. Both assumptions could shift the result.'},
 {title:'Daily Claude messages',refs:['SESSIONS','SHARES'],
  formula:billion(chatgptDaily)+' billion × (7.20% Claude ÷ 81.23% ChatGPT) ≈ '+billion(claudeDaily)+' billion messages per day.',
  note:'We use September 2026 worldwide web and app session shares from Graphite and Similarweb. We assume both services receive the same number of messages per session. This indirect estimate has greater uncertainty because session length and user behavior can differ.'},
 {title:'Time as the default model',refs:['GPT53','GPT55','GPT56','SON46','SON5'],
  formula:'OpenAI · ('+openaiDays.join(' + ')+') ÷ 2 = '+mean(openaiDays)+' days. Anthropic · '+mean(anthropicDays)+' days.',
  note:'We count days between 2026 release announcements. GPT-5.3 Instant on March 3, GPT-5.5 Instant on May 5 and the GPT-5.6 update on August 6 give two intervals. Claude Sonnet 4.6 on February 17 and Sonnet 5 on June 30 give one interval for Free and Pro. A rollout can take time and differ by plan.'},
 {title:'Messages handled by one release',refs:[],
  formula:'OpenAI · '+billion(chatgptDaily)+' billion × '+mean(openaiDays)+' days × 75% ≈ '+billion(openaiTotal)+' billion. Anthropic · '+billion(claudeDaily)+' billion × '+mean(anthropicDays)+' days × 75% ≈ '+billion(anthropicTotal)+' billion.',
  note:'We assume the default model handles three of every four messages at each lab. The remaining quarter allows for other models, including reasoning and smaller variants. This is a judgment call. We lack verified routing shares. We count each message once even when tools or agents make several calls.'},
 {title:'Why the default is 150 billion',refs:[],
  formula:'('+billion(openaiTotal)+' + '+billion(anthropicTotal)+') ÷ 2 ≈ '+billion(average)+' billion. Rounded to the nearest 10 billion ≈ '+defaultBillions+' billion.',
  note:'We give each lab equal weight to represent one typical release across the two labs. A traffic-weighted average would favor ChatGPT. Calculations use unrounded inputs. The estimate combines reports from different dates and assumes constant daily demand throughout each release.'}
]
export const lifetime={
 defaultBillions,presets,weeklyMessages,weeklyUsers,laterWeeklyUsers,sessionPercent,routingShare,
 dates,openaiDays,anthropicDays,dailyRate,chatgptDaily,claudeDaily,openaiTotal,anthropicTotal,average,steps,
 scope:'We approximate lifetime use with consumer messages during a release’s time as the default. We exclude API traffic and later use of older models. Several releases can share one training run. These gaps can undercount use and overstate training per query. Applying this modern estimate to historical GPT-3 or another family is hypothetical.',
 sensitivity:'30B and 400B are illustrative stress tests chosen below and above the two lab estimates. They are not measured limits or a statistical interval. At 30B the training share per query is 150 ÷ 30 = 5 times the default. At 400B it is 150 ÷ 400 = 37.5% of the default. Serving costs stay fixed.'
}
