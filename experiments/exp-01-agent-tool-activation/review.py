import unicodedata
import json,re,glob,csv,statistics,os
from pathlib import Path
tasks=[json.loads(l) for l in open('tasks.jsonl')]
def load(p):return json.load(open(p))
def save(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,indent=1))
def norm(s):return re.sub(r'[, *\n]','',unicodedata.normalize("NFKC",s).lower())
checks=Path('evidence.txt').read_text().strip().splitlines()
rows=[]
trace_docs={}
previous_reviews={}
for i,check in enumerate(checks,1):
 for g in 'AB':
  id=g+str(i).zfill(2)
  path=f'results/group-{g.lower()}/{id}.json'
  if not Path(path).exists():continue
  r=load(path);trace_doc=load('traces/'+id+'.json');trace_docs[id]=trace_doc;calls=trace_doc['calls']
  previous_path=Path(f'results/{id}-review.json')
  previous=load(previous_path) if previous_path.exists() else {}
  previous_reviews[id]=previous
  ans=norm(r['answer'])
  use_previous=any(c.get('result','').startswith('[release-removed:') for c in calls)
  facts={}
  for k in check.split():
   if use_previous and previous:
    facts[k]=previous.get('anchor_sequences',{}).get(k,[])
   else:
    facts[k]=[c['seq'] for c in calls if (c['actual'] or c['name'] in ['web_fetch','web_search','read','grep','bash','job_output']) and c['status']=='returned' and any(norm(v) in norm(c['result']) for v in k.split('|'))]
  misses=[k for k,v in facts.items() if not v]
  absent=[k for k in facts if not any(norm(v) in ans for v in k.split('|'))]
  if misses or absent:print(id,'trace',misses,'answer',absent)
  rows.append((r,calls,facts))
if len(rows)<48:quit()
dec=load('judgments.json')
def reason(c):
 s=c['result']
 if c['status']=='no-result':return '未返回'
 if s.startswith('[release-removed:'):return '有数据' if c['status']=='returned' else '后端错误'
 if c['status']=='empty' or re.search(r'"(?:total|total_count|total_matches|count)"\s*:\s*"?0\b',s[:165]):return '空结果'
 if c['status']=='returned':return '有数据'
 for a,b in [('参数','validation|required property|invalid argument|missing parameter'),('限流','rate limit|429'),('认证','unauthorized|api.key|credential|401|403'),('未命中','not found in GEO'),('超时','timeout|timed out'),('连接','connect|SSL|network')]:
  if re.search(b,s,re.I):return a
 return '后端错误'
for i in range(25,31):
 for g in 'AB':
  id=g+str(i);p=Path(f'results/group-{g.lower()}/{id}.json')
  if p.exists():
   trace_docs[id]=load('traces/'+id+'.json')
   rows.append((load(p),trace_docs[id]['calls'],{}))
out=[]
for r,calls,facts in rows:
 id=r['id'];i=int(id[1:]);pos=i<=24
 a=[c for c in calls if c['actual']]
 verdict=dec.get(id,{})
 previous_labels={str(x['seq']):x['label'] for x in previous_reviews.get(id,{}).get('execution',[])}
 for c in a:
  c['label']=verdict.get('labels',{}).get(str(c['seq']),previous_labels.get(str(c['seq']),reason(c)))
  c['relevant']=c['seq'] not in verdict.get('irrelevant',[])
 ok=[c for c in a if c['label']=='有数据']
 import hashlib
 approval=load('reviewed.json')[id]
 original_trace_hash=trace_docs[id].get('originalTraceSHA256',hashlib.sha256(Path('traces/'+id+'.json').read_bytes()).hexdigest())
 assert approval['session']==r['session'] and approval['answerSHA256']==hashlib.sha256(r['answer'].encode()).hexdigest() and approval['traceSHA256']==original_trace_hash
 passed=approval['complete'] and r['end']=='completed'
 evidence=approval['evidence']
 row=dict(id=id,session=r['session'],entry=r['entry'],discovery=r['discoveries']>0,used=bool(a),selected=any(c['relevant'] for c in a),execution=any(c['relevant'] for c in ok),complete=passed,evidence=evidence,discoveries=r['discoveries'],candidates=r['candidates'],loaded=len(r['loaded']),peak=r['peak'],distinct=len(r['tools']),calls=len(a),ok=len(ok),irrelevant=sum(not c['relevant'] for c in a),initial=r['initial'],initialBytes=r['initialBytes'],entryBytes=r['entryBytes'],peakBytes=r['peakBytes'],seconds=r['seconds'],**r['usage'])
 out.append(row)
 save('results/'+id+'-review.json',dict(metrics=row,anchor_sequences=facts,reason=verdict.get('note',dec.get(str(i))),execution=[{k:c[k] for k in ('seq','actual','label','relevant')} for c in a]))
if len(out)!=60:quit()
assert len({x['session'] for x in out})==60
pairs=[]
for a,b in zip(out[::2],out[1::2]):
 pairs.append({'id':a['id'][1:],'outcome':('AB' if b['complete'] else 'A') if a['complete'] else ('B' if b['complete'] else 'neither'),**{r['id'][0]+'_'+k:v for r in (a,b) for k,v in r.items()}})
with open('results/paired-results.csv','w',encoding='utf-8-sig') as f:
 w=csv.DictWriter(f,fieldnames=pairs[0]);w.writeheader();w.writerows(pairs)
data={};table=[]
def add(title,k,kind='rate'):
 vals=[];disp=[]
 for g in 'AB':
  rr=[r for r in out if r['id'][0]==g and (int(r['id'][1:])>24)==(kind=='neg')]
  v=[r.get(k) for r in rr if r.get(k)!=None]
  if kind=='mean':
   if not v or (g=='A' and k in ['loaded','peak','peakBytes']):vals.append(None);disp.append('—');continue
   x=statistics.mean(v);disp.append(f'{x:,.1f}'+(f' (n={len(v)})' if len(v)!=24 else ''))
  else:
   n=sum(v);d=sum(r['calls'] for r in rr) if kind=='call' else len(rr)
   x=n*100/d;disp.append(f'{n}/{d} ({x:.1f}%)')
  vals.append(x)
 delta='—' if None in vals else f'{vals[1]-vals[0]:+.1f}'+(' pp' if kind!='mean' else '')
 table.append('|'+title+'|'+'|'.join(disp)+'|'+delta+'|')
 data[title]=dict(A=vals[0],B=vals[1],display=disp)
for t,k in zip('科研入口 主动发现 具体科研工具使用 正确工具选择 相关执行成功 科研任务完成 证据完整'.split(),'entry discovery used selected execution complete evidence'.split()):add(t,k)
add('逐调用成功','ok','call');add('负例误触发','entry','neg');add('负例正确响应','complete','neg')
for t,k in zip('发现次数 候选条目数 加载去重数 峰值同时加载 调用工具去重数 无关调用数 初始工具总数 初始全部Schema字节 初始科研入口字节 峰值新增Schema字节 输入Token 输出Token 缓存读取Token 总Token 耗时秒'.split(),'discoveries candidates loaded peak distinct irrelevant initial initialBytes entryBytes peakBytes inputTokens outputTokens cacheReadTokens totalTokens seconds'.split()):add(t,k,'mean')
groups={k:[p['id'] for p in pairs[:24] if p['outcome']==k] for k in ['AB','A','B','neither']}
save('results/summary.json',dict(metrics=data,paired=groups,records=out))
Path('table.md').write_text('|指标|A 原生|B 工作台|B − A|\n|---|---:|---:|---:|\n'+'\n'.join(table)+'\n\n'+ ' · '.join({'AB':'两组通过','A':'仅 A','B':'仅 B','neither':'均未通过'}[k]+' '+str(len(v))+' 题' for k,v in groups.items()))
