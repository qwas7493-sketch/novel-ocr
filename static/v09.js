'use strict';
// Image-based suggestions stay local, using the already recognized page, not another OCR pass.
let cache09=null,rubyHistory09=[],auto09Count=0,lastBase09=null;
const refreshBefore09=refresh;
refresh=function(force=false){refreshBefore09(force);if(base!==lastBase09){auto09Count=0;lastBase09=base;}if(rubyHistory09.length&&rubyHistory09.at(-1).base!==base)rubyHistory09=[];$('rubyUndo09').disabled=!rubyHistory09.length;};
function data09(){
 if(!base||!runImage||!localMode||$('direction').value!=='vertical')return null;
 const a=arrangeV06(active(),'vertical'),ctx=runImage.getContext('2d',{willReadFrequently:true}),body=a.groups.flat().filter(i=>!a.ruby.has(i.id));
 const key=imageToken+':'+a.groups.map(g=>g.filter(i=>!a.ruby.has(i.id)).map(i=>i.id).join(',')).join('|');
 if(cache09&&cache09.base===base&&cache09.img===runImage&&cache09.key===key)return {...cache09,a,ctx};
 const columns=new Map();
 for(const g of a.groups){
  const items=g.filter(i=>!a.ruby.has(i.id));
  const ps=items.map(i=>Position09.profile(ctx,i)),fit=Position09.fit(ps,a.unit);
  for(let j=0;j<items.length;j++){
   const i=items[j],u=Math.max(8,i.w),r=crop08(ctx,i.x-u*.08,i.y-u*.45,i.w+u*.16,i.h+u*1.0);
   const allShapes=r?Symbol08.scan(r.pixels.data,r.w,r.h,u).map(({pixels,...c})=>({...c,x:c.x+r.x,y:c.y+r.y})):[];
   const shapes=allShapes.filter(c=>c.score>=.94&&c.margin>=.12);columns.set(i.id,{grid:Position09.grid(ps[j],fit),shapes,allShapes});
  }
 }
 cache09={base,img:runImage,key,columns};return {...cache09,a,ctx};
}
function proposals09(d){
 const rows=[],plans=[];
 for(const i of d.a.groups.flat().filter(i=>!d.a.ruby.has(i.id))){
  const {grid,shapes}=d.columns.get(i.id)||{},u=Math.max(8,i.w);if(!shapes?.length)continue;
  const start=shapes.filter(c=>/[「『]/.test(c.mark)&&(c.y+c.h/2<=i.y+u*.85||grid&&Position09.slotFor(grid,c)===0)).sort((p,q)=>p.y-q.y)[0];
  const end=shapes.filter(c=>/[」』]/.test(c.mark)&&(c.y+c.h/2>=i.y+i.h-u*.85||grid&&Position09.slotFor(grid,c)===grid.slots.length-1)).sort((p,q)=>q.y-p.y)[0];
  const align=Position09.alignment(grid,i.text,shapes),pending=[];
  for(const c of shapes){
   const side=c===start?'start':c===end?'end':'inside';
   if(side==='start'&&/^[「『]/.test(i.text)||side==='end'&&/[」』]$/.test(i.text))continue;
   if(i.text.includes(c.mark))continue; // do not duplicate already recognized characters; ambiguity remains.
   const pos=align?.locate(c),index=side==='start'?0:side==='end'?Position09.chars(i.text).length:pos?.index;
   const confident=side==='inside'&&pos&&pos.margin>=1.25&&pos.extra<=.15&&grid.quality<.45&&c.score>=.97&&c.margin>=.20;
   pending.push({i,c,side,index,pos,confident});
  }
  const paired=start&&end&&({'「':'」','『':'』'}[start.mark]===end.mark)&&start.score>=.95&&end.score>=.95&&shapes.filter(c=>'「」『』'.includes(c.mark)).length===2&&!/[「」『』]/.test(i.text);
  const ends=pending.filter(p=>p.c===start||p.c===end);const endpoint=paired&&grid?.quality<.45&&ends.length===2&&ends.every(p=>p.pos&&p.pos.margin>=1.25&&p.pos.extra<=.15&&p.pos.index===p.index)?ends:[];
  // Interior automatic changes require an exact count of visible cells + unique alignment.
  // If another character may have been missed, use a review candidate instead.
  const exact=align&&grid.quality<.45&&align.missing===pending.length&&align.best<=pending.length*.1+.1&&new Set(pending.map(p=>p.pos?.slot)).size===pending.length;
  const inside=exact?pending.filter(p=>p.confident&&/[♥♡]/.test(p.c.mark)):[]; // interior dialogue marks still require review unless whole pair at endpoints
  const accepted=[...endpoint,...inside];
  if(accepted.length){
   let next=i.text;for(const p of [...accepted].sort((a,b)=>b.index-a.index||b.c.y-a.c.y))next=Position09.insert(next,p.index,p.c.mark);
   plans.push({i,old:i.text,next,count:accepted.length});
  }
  for(const p of pending)rows.push({...p,safe:accepted.includes(p)});
 }
 return {rows,plans};
}
function render09(d,p){
 const list=$('quoteList');list.replaceChildren();review08={base,img:runImage,pairs:p.plans,candidates:p.rows};
 $('symbolBatch').disabled=!p.plans.length;
 $('symbolSummary').textContent=`위치 후보 ${p.rows.length}개 · 일괄 적용 가능 ${p.plans.reduce((n,x)=>n+x.count,0)}개${auto09Count?' · 자동 복원 '+auto09Count+'개':''} · 유사도는 확률이 아닙니다.`;
 if(!p.rows.length)list.textContent='추가 후보 없음 (미검출 가능)';
 for(const {i,c,side,index,pos,safe} of p.rows){
  const row=document.createElement('div');row.className='symbolRow08';
  const cv=document.createElement('canvas'),r=crop08(d.ctx,i.x-i.w*.12,c.y-i.w*.8,i.w*1.24,c.h+i.w*1.6);
  if(r){cv.width=r.w;cv.height=r.h;cv.getContext('2d').putImageData(r.pixels,0,0);}
  const body=document.createElement('div'),label=document.createElement('div');label.textContent=`ID ${i.id+1} · ${c.mark} · ${Math.round(c.score*100)}% · ${safe?'일괄 적용 가능':side==='inside'?'내부 위치 확인':'양끝 확인'}`;body.append(label);
  const original=document.createElement('small');original.textContent='현재: '+i.text;body.append(original);
  if(side==='inside'){const note=document.createElement('small');note.textContent=pos?`글자 위치 추정: ${pos.options.map(k=>k+'자 뒤').join(' / ')} (정확한 위치는 원본 확인)`:'위치 추정 불가 · 직접 지정';body.append(note);}
  const input=document.createElement('input');input.type='text';input.lang='ja';input.value=index===undefined||(side==='inside'&&(!pos||pos.margin<.9||pos.extra>.2))?i.text:Position09.insert(i.text,index,c.mark);input.style.width='100%';input.setAttribute('aria-label','복원할 영역 전체 문장');body.append(input);
  if(side==='inside'&&pos&&pos.options.length>1){const options=document.createElement('div');options.className='row';for(const k of pos.options.slice(0,6)){const button=document.createElement('button');button.textContent=Position09.insert(i.text,k,c.mark).slice(Math.max(0,k-4),k+6);button.onclick=()=>{input.value=Position09.insert(i.text,k,c.mark);};options.append(button);}body.append(options);}
  const b=document.createElement('button');b.textContent='확인 후 적용';b.onclick=()=>{if(busy||!review08||review08.base!==base||review08.img!==runImage||!lines.includes(i)||!input.value||input.value===i.text||!preserve())return;editRegion(i,input.value);refresh(true);scan09();};
  const skip=document.createElement('button');skip.textContent='무시';skip.onclick=()=>row.remove();body.append(b,skip);row.append(cv,body);list.append(row);
 }
}
function ruby09(d){
 const list=$('rubyList');list.replaceChildren();const byId=new Map(lines.map(i=>[i.id,i]));
 if(!d.a.ruby.size){list.textContent='후리가나 후보 없음 (미검출 가능)';return;}
 for(const [id,bid] of d.a.ruby){
  const r=byId.get(id),i=byId.get(bid),col=d.columns.get(bid),a=Position09.alignment(col?.grid,i.text,col?.shapes),m=a?.ruby(r);
  const row=document.createElement('div');row.className='symbolRow08';const cv=document.createElement('canvas'),p=crop08(d.ctx,i.x-i.w*.1,r.y-i.w*.5,r.x+r.w-i.x+i.w*.2,r.h+i.w);
  if(p){cv.width=p.w;cv.height=p.h;cv.getContext('2d').putImageData(p.pixels,0,0);}
  const b=document.createElement('div'),label=document.createElement('div');label.textContent=`${r.text} → ${m?.word||'단어 확인 필요'} · ${m?.certain&&/^\p{Script=Han}+$/u.test(m.word)?'위치 후보':'위치 불확실'}`;b.append(label);
  const orig=document.createElement('small');orig.textContent='본문: '+i.text;b.append(orig);
  const inp=document.createElement('input');inp.value=m?.certain&&/^\p{Script=Han}+$/u.test(m.word)?m.word:'';inp.placeholder='대상 원문 단어';inp.lang='ja';inp.setAttribute('aria-label','후리가나 대상 원문 단어');b.append(inp);
  const act=annotate=>{if(busy||d.base!==base||d.img!==runImage||!active().includes(r)||!active().includes(i)||!preserve())return;let next=i.text;const word=inp.value.trim();if(annotate){const first=next.indexOf(word);if(!word||first<0||next.indexOf(word,first+word.length)>=0){alert('본문에서 한 번만 나타나는 정확한 대상 단어를 지정하세요.');return;}next=next.slice(0,first+word.length)+'（'+r.text+'）'+next.slice(first+word.length);}
   rubyHistory09.push({base,id,bid,old:i.text,next});i.text=next;excluded.add(id);refresh(true);scan09();};
  for(const [name,annotate] of [['일반 독음 · 생략',false],['특수 독음 · 괄호',true]]){const btn=document.createElement('button');btn.textContent=name;btn.onclick=()=>act(annotate);b.append(btn);}
  row.append(cv,b);list.append(row);
 }
}
$('rubyUndo09').onclick=()=>{const e=rubyHistory09.at(-1),i=e&&lines.find(x=>x.id===e.bid);if(busy||!e||e.base!==base||!i||i.text!==e.next||!excluded.has(e.id)||!preserve())return;rubyHistory09.pop();i.text=e.old;excluded.delete(e.id);refresh(true);scan09();};
function scan09(auto=false){
 if(busy)return;
 const d=data09();if(!d){$('symbolSummary').textContent='세로쓰기 로컬 OCR 이미지가 필요합니다.';return;}
 let p=proposals09(d);
 if(auto&&p.plans.length&&$('result').value===generated){
  for(const a of p.plans){editRegion(a.i,a.next);auto09Count+=a.count;}
  refresh(true);p=proposals09(d);
 }
 render09(d,p);ruby09(d);
}
$('quoteScan').onclick=()=>{try{scan09()}catch(e){$('symbolSummary').textContent='위치 검사 실패: '+e.message}};
$('rubyScan09').onclick=$('quoteScan').onclick;
$('symbolBatch').onclick=()=>{if(busy||!review08||review08.base!==base||review08.img!==runImage||!preserve())return;const p=review08.pairs.filter(a=>lines.includes(a.i)&&a.old===a.i.text);if(!p.length||!confirm(`${p.reduce((n,a)=>n+a.count,0)}개 기호 후보를 일괄 복원할까요?`))return;for(const a of p)editRegion(a.i,a.next);refresh(true);scan09();};
const fileBefore09=$('file').onchange;
$('file').onchange=async e=>{if(!busy&&e.target.files[0]){cache09=null;review08=null;auto09Count=0;$('symbolBatch').disabled=true;$('quoteList').replaceChildren();$('symbolSummary').textContent='이미지 검사 전';}await fileBefore09(e);};
const runBefore09=$('run').onclick;
$('run').onclick=async()=>{const old=base;await runBefore09();if(base!==old&&localMode&&runImage&&$('direction').value==='vertical'&&engine==='paddle'){
 auto09Count=0;if(!$('autoSymbols09').checked)return;const target=base,targetImage=runImage,token=imageToken,t=performance.now();$('symbolSummary').textContent='글자 위치 및 기호 검사 중…';await new Promise(r=>setTimeout(r,25));
 if(base!==target||runImage!==targetImage||imageToken!==token||busy)return;try{scan09(true);$('status').textContent+=` · 기호 검사 ${((performance.now()-t)/1000).toFixed(1)}초`;if(compareRuns.length){compareRuns.at(-1).text=$('result').value;renderCompare();}}catch(e){$('symbolSummary').textContent='위치 검사 실패: '+e.message;}
}};
