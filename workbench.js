const $=id=>document.getElementById(id), docs=[];
let mode='ask',busy=false;
function add(parent,tag,text,click){
 const el=document.createElement(tag);el.textContent=text;if(click)el.onclick=click;parent.append(el);return el
}
function normalize(s){return s.toLowerCase().normalize('NFKC').replace(/多少|多久|几天|什么|如何|是否|怎么|请问|哪些|怎样|几个|为什么|在哪|何时|的|吗|呢|需要|可以|应该|[^\p{L}\p{N}]/gu,'')}
function tokens(s){
 const v=normalize(s), set=new Set(v.match(/[a-z0-9]+/g)||[]);
 for(let i=1;i<v.length;i++)set.add(v.slice(i-1,i+1));
 return [...set]
}
// Port the upstream chunk.py tail-merge rule, keeping page boundaries.
function groupsOf(sentences){
 const groups=[];
 for(let i=0;i<sentences.length;i+=10){
  const tail=sentences.slice(i,i+10);
  if(tail.length<5 && groups.length)groups.at(-1).push(...tail);
  else groups.push(tail);
 }
 return groups;
}
function register(name,pages,pdf=false){
 const doc={name,active:true,rows:[]};let count=0;
 for(const [i,raw] of pages.entries()){
  const text=raw.replace(/\r/g,'').trim();if(!text)continue;
  const pos=pdf?'第 '+(i+1)+' 页':'第 '+(++count)+' 段';
  for(const group of groupsOf(text.match(/[^。！？!?\n]+[。！？!?]?/g)||[]))for(const sentence of group){
   for(const t of sentence.match(/.{1,380}/gu)||[]){
    if(t.trim())doc.rows.push({doc,pos,group,t:t.trim(),norm:normalize(t),idx:doc.rows.length});
    if(doc.rows.length>20000)throw Error('内容过长，请拆分文件')
   }
  }
 }
 if(!doc.rows.length)throw Error('没有可读取的文字，扫描件请先做 OCR');
 docs.push(doc)
}
async function parse(f){
 if(f.size>15*1024*1024)throw Error('超过 15 MB');
 const ext=f.name.split('.').pop().toLowerCase();
 if(ext==='pdf'){
 const lib=await import('./vendor/pdf.mjs');lib.GlobalWorkerOptions.workerSrc=new URL('vendor/pdf.worker.mjs',location.href).href;
 const pdf=await lib.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise;
 const pages=[];
 try{for(let i=1;i<=pdf.numPages;i++){
 const page=await pdf.getPage(i),content=await page.getTextContent();
 pages.push(content.items.map(x=>x.str||'').join(' ').replace(/(?<=[\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g,''));page.cleanup()
 }}finally{await pdf.destroy()}
 register(f.name,pages,true)
 }else if(ext==='docx'){
 const file=fflate.unzipSync(new Uint8Array(await f.arrayBuffer()),{filter:x=>x.name==='word/document.xml'&&x.originalSize<24000000})['word/document.xml'];
 if(!file)throw Error('无法读取 Word 正文或文件过大');
 const xml=new DOMParser().parseFromString(new TextDecoder().decode(file),'application/xml');
 register(f.name,[...xml.getElementsByTagNameNS('*','p')].map(p=>[...p.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('')))
 }else if(['txt','md','markdown'].includes(ext))register(f.name,(await f.text()).split(/\r?\n/));
 else throw Error('不支持此格式')
}

let version=0;
function clear(el){$(el).replaceChildren()}
function stage(n,status){
 clear('steps');$('state').textContent=status;
 ['任务拆分','资料检索','人工复核','报告导出'].forEach((s,i)=>add($('steps'),'span',s).className=i<n?'done':i===n?'current':'')
}
function log(s){add($('log'),'div',s)}
function reset(){
 version++;for(const id of ['out','log','actions'])clear(id);
 stage(0,'待执行');$('title').textContent='研读进度';
 add($('out'),'p','确认左侧资料和主题，点击“执行任务”。你可以检查每条摘录的出处，取消不合适的引用。');
 clear('list');for(const d of docs){
 const row=add($('list'),'div','');row.className='row';add(row,'span',d.name+' · '+d.rows.length+' 条');
 add(row,'button','移除',()=>{docs.splice(docs.indexOf(d),1);reset()}).disabled=busy
 }
 $('start').disabled=busy||!docs.length;$('example').disabled=$('load').disabled=busy
}
function example(){
 if(docs.some(d=>!d.sample)&&!confirm('将清空当前页面中的资料并载入示例，继续吗？'))return;
 docs.length=0;
 register('示例 A · 召回实验.md',['本组数据为教学模拟值。','混合检索在 20 个测试问题中命中 17 个，单路检索命中 14 个。','缩写词和产品编号对匹配效果影响明显。']);
 register('示例 B · 性能记录.txt',['混合检索的中位耗时为 180 毫秒，单路检索为 110 毫秒。','样本量较小，实验结论仅用于演示。']);
 docs.forEach(d=>d.sample=true);$('topic').value='混合检索的效果和耗时';$('status').textContent='示例数据为虚构教学数据。';reset()
}
async function ingest(files){
 if(!files.length||busy)return;busy=true;reset();let errors=[],ok=0;
 for(const f of files){
 $('status').textContent='读取中 · '+f.name;
 try{await parse(f);ok++}catch(e){errors.push(f.name+' '+e.message)}
 }
 if(ok&&docs.some(d=>d.sample)){docs.splice(0,docs.findIndex(d=>!d.sample));$('topic').value=''}
 busy=false;$('files').value='';$('status').textContent='导入 '+ok+' 份。'+errors.join('。');reset()
}
function execute(){
 reset();clear('out');const q=$('topic').value.trim(),kind=$('kind').value;
 if(!normalize(q))return add($('out'),'p','请先填写研究主题。');
 if(kind==='多文档对照'&&docs.length<2)return add($('out'),'p','对照需要至少两份资料。');
 const keys=tokens(q),term=normalize(q),seen=new Set(),found=[];
 log('拆分 · '+docs.length+' 份资料分别检索，按来源合并');
 for(const [i,d] of docs.entries()){
 const rows=d.rows.map(r=>({r,score:(r.norm.includes(term)?10:0)+keys.filter(k=>r.norm.includes(k)).length}))
 .filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 const n=found.length;
 for(const {r} of rows){
 if(seen.has(i+'|'+r.norm))continue;
 seen.add(i+'|'+r.norm);found.push({r,i});if(found.length-n===3)break
 }
 log('检索 · '+d.name+' · 扫描 '+d.rows.length+' 条，选取 '+(found.length-n)+' 条')
 }
 if(!found.length){stage(1,'未命中');return add($('out'),'p','未找到相关原文，请使用资料中的具体关键词。')}
 const selected=new Set(found);
 function review(){
 stage(2,'等待复核');clear('out');clear('actions');$('title').textContent='核对参考资料';
 for(const item of found){
 const {r,i}=item,card=add($('out'),'div','');card.className='card';
 const label=add(card,'label',''),check=add(label,'input','');check.type='checkbox';check.checked=selected.has(item);
 label.append(' '+r.t);check.onchange=()=>{if(check.checked)selected.add(item);else selected.delete(item);update()};
 add(card,'button','['+(i+1)+'] '+r.doc.name+' · '+r.pos,()=>{ $('where').textContent=r.doc.name+' · '+r.pos;
 $('context').textContent=r.doc.rows.slice(Math.max(0,r.idx-2),r.idx+3).map(x=>(x===r?'▶ ':'')+x.t).join('\n\n');document.querySelector('dialog').showModal()})
 }
 const count=add($('actions'),'small',''),btn=add($('actions'),'button','生成报告',report);btn.className='main';
 function update(){const size=new Set([...selected].map(x=>x.i)).size;count.textContent='已选 '+selected.size+' 条 / '+size+' 份资料';btn.disabled=!size||kind==='多文档对照'&&size<2;if(btn.disabled)count.textContent+=' · 请补选资料'}
 update()
 }
 function report(){
 stage(4,'已生成');$('title').textContent='研读报告';clear('out');clear('actions');
 const parts=['# '+q,kind+' · '+selected.size+' 条原文摘录',...(docs.some(d=>d.sample)?['示例数据为虚构教学数据。']:[])];
 for(const [i,d] of docs.entries()){
 const rows=found.filter(x=>x.i===i&&selected.has(x));
 if(!rows.length)continue;
 parts.push('## ['+(i+1)+'] '+d.name);
 for(const {r} of rows)parts.push('> '+r.t+'\n\n出处 · '+r.pos)
 }
 if(kind==='多文档对照')parts.push('## 数值对照（按原文顺序，单位请对照引用）',...docs.map((d,i)=>{const rs=[...selected].filter(x=>x.i===i);return rs.length?'['+(i+1)+'] '+(rs.flatMap(x=>x.r.t.match(/\d+(?:\.\d+)?%?/g)||[]).join('、')||'无数值'):''}).filter(Boolean));
 const text=parts.join('\n\n');add($('out'),'pre',text);log('复核 · 保留 '+selected.size+' 条，排除 '+(found.length-selected.size)+' 条');
 add($('actions'),'button','重新复核',review);add($('actions'),'button','下载报告',()=>{const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));link.download='研读报告.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);log('导出 · 已生成文本文件')}).className='main'
 }
 review()
}
$('files').onchange=e=>ingest([...e.target.files]);$('load').onclick=()=>$('files').click();$('example').onclick=example;$('start').onclick=execute;$('close').onclick=()=>document.querySelector('dialog').close();
$('topic').oninput=reset;$('kind').onchange=reset;example()
