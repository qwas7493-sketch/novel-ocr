'use strict';
let meta10=null,imageName10='',importName10='',resultBase10=null,rubyDone10=new Map(),rubyUndo10=[],symbolUndo10=[],cache10=null,lastReview10=null;
const stamp10=()=>performance.now(),round10=n=>Math.round(n*10)/10;
function capture10(sourceType='ocr'){const crop=rect?{...rect}:null;return {version:'0.16',sourceType,sourceFile:imageName10||null,importFile:sourceType==='import'?importName10:null,engine:sourceType==='import'?'external':engine,preprocess:sourceType==='import'?null:$('prep').value,requestedScale:sourceType==='import'?null:Number($('zoom').value),actualScale:sourceType==='import'||!crop?null:Math.round(preview.width/crop.w*1000)/1000,imageWidth:image?.width??null,imageHeight:image?.height??null,crop,recognitionWidth:preview.width,recognitionHeight:preview.height,languageHint:$('hint').value,direction:$('direction').value,layout:$('layoutMode').value,timing:{},createdAt:new Date().toISOString()};}
const refreshOld10=refresh;refresh=function(force=false){refreshOld10(force);lastReview10=null;};
function reset10(){resultBase10=base;rubyDone10.clear();rubyUndo10=[];symbolUndo10=[];cache10=null;lastReview10=null;$('rubyUndo09').disabled=true;$('undoRegionEdit').disabled=true;$('undoBatch10').disabled=true;}
const beforeLoad10=loadData;loadData=function(d,img,cropped=false){beforeLoad10(d,img,cropped);reset10();if(meta10){meta10.recognitionWidth=base.width;meta10.recognitionHeight=base.height;if(meta10.sourceType==='import'&&!meta10.sourceFile&&typeof d.metadata?.sourceFile==='string')meta10.sourceFile=d.metadata.sourceFile;}};
function colCache10(d){if(cache10&&cache10.base===base&&cache10.img===runImage&&cache10.columns===d.columns)return cache10;const t=stamp10(),cols=new Map();for(const i of d.a.groups.flat().filter(i=>!d.a.ruby.has(i.id))){const c=d.columns.get(i.id);if(!c?.grid)continue;const cs=Position10.cells(d.ctx,i,c.grid),shapes=Position10.filterHeartShapes(c.grid,cs,c.shapes),allShapes=Position10.filterHeartShapes(c.grid,cs,c.allShapes||c.shapes),types=Position10.marks(i,c.grid,cs,allShapes);cols.set(i.id,{...c,shapes,allShapes,cs,types});}cache10={base,img:runImage,columns:d.columns,cols,ms:round10(stamp10()-t)};return cache10;}
function suggestBase10(d,cache){const out={plans:[],rows:[],byId:new Map()},t=stamp10();const baseline=proposals09({...d,columns:new Map([...d.columns,...cache.cols])});for(const i of d.a.groups.flat().filter(i=>!d.a.ruby.has(i.id))){const c=cache.cols.get(i.id);if(!c)continue;const old=baseline.plans.find(x=>x.i===i),initial=old?.next||i.text;const p=Position10.propose({...i,text:initial},c.grid,c.cs,c.types);const next=p.next;out.byId.set(i.id,{p,c,initial});if(next!==i.text)out.plans.push({i,old:i.text,next,count:(old?.count||0)+p.safe.length});
 // Review candidates are expressed relative to the actual current line, not virtual restored text.
 if(initial===i.text)for(const r of p.rows)out.rows.push({...r,i});else if(p.rows.some(r=>!r.safe)){const q=Position10.propose(i,c.grid,c.cs,c.types);for(const r of q.rows.filter(r=>!r.safe))out.rows.push({...r,i});}
 }
 out.ms=round10(stamp10()-t);return out;
}
// v0.12: keep the normal symbol/ruby path; use a private binary copy only for heart restoration.
const isHeart12=mark=>mark==='♥'||mark==='♡';
function heartColumns12(d,cache){
 if(cache.heart12)return cache.heart12;
 const start=stamp10(),cols=new Map(),ids=new Set();
 const w=d.ctx.canvas.width,h=d.ctx.canvas.height,canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.putImageData(d.ctx.getImageData(0,0,w,h),0,0);
 // The normal run image already has its selected preprocessing. Never mutate that canvas.
 if(meta10?.preprocess!=='background'&&meta10?.preprocess!=='binary')enhanceCanvas(ctx,w,h,'background');
 if(meta10?.preprocess!=='binary')enhanceCanvas(ctx,w,h,'binary');
 for(const i of d.a.groups.flat().filter(i=>!d.a.ruby.has(i.id))){
  const c=cache.cols.get(i.id);if(!c?.grid)continue;
  const u=Math.max(8,i.w),r=crop08(ctx,i.x-u*.08,i.y-u*.45,i.w+u*.16,i.h+u*1.0);
  const binary=r?Symbol08.scan(r.pixels.data,r.w,r.h,u).filter(x=>isHeart12(x.mark)&&x.score>=.94&&x.margin>=.12).map(({pixels,...v})=>({...v,x:v.x+r.x,y:v.y+r.y})):[];
  if(!binary.length)continue;
  const cs=Position10.cells(ctx,i,c.grid),hearts=Position10.filterHeartShapes(c.grid,cs,binary);
  if(!hearts.length)continue;
  const shapes=[...c.shapes.filter(x=>!isHeart12(x.mark)),...hearts],allShapes=[...c.allShapes.filter(x=>!isHeart12(x.mark)),...hearts];
  cols.set(i.id,{...c,cs,shapes,allShapes,types:Position10.marks(i,c.grid,cs,allShapes)});ids.add(i.id);
 }
 // Only masks, shapes and reused grids persist; the temporary canvas is not retained.
 return cache.heart12={cols,ids,ms:round10(stamp10()-start)};
}
function added12(raw,out){
 const a=Array.from(raw),added=[];let j=0;
 for(const c of out){if(c===a[j])j++;else added.push({i:j,c});}
 return j===a.length?added:null;
}
function mergeHearts12(raw,normal,binary){
 const a=added12(raw,normal),b=added12(raw,binary);
 if(!a||!b)return null; // fail closed: do not replace OCR text.
 const n=a.filter(x=>!isHeart12(x.c)),h=b.filter(x=>isHeart12(x.c)&&a.filter(y=>y.i===x.i&&y.c===x.c).length>b.slice(0,b.indexOf(x)).filter(y=>y.i===x.i&&y.c===x.c).length),out=[],chars=Array.from(raw);
 const key=x=>x.i+':'+x.c;
 for(let i=0;i<=chars.length;i++){
  const plain=n.filter(x=>x.i===i),hearts=h.filter(x=>x.i===i),bin=b.filter(x=>x.i===i);
  if(!hearts.length)out.push(...plain);
  else if(plain.map(key).join()===bin.filter(x=>!isHeart12(x.c)).map(key).join())out.push(...bin.filter(x=>!isHeart12(x.c)||hearts.includes(x)));
  else { // preserve normal punctuation order, even when the binary pass disagrees.
   const at=plain.findIndex(x=>'」』'.includes(x.c)),k=at<0?plain.length:at;
   out.push(...plain.slice(0,k),...hearts,...plain.slice(k));
  }
 }
 return {next:chars.concat(['']).map((c,i)=>out.filter(x=>x.i===i).map(x=>x.c).join('')+c).join(''),count:out.length};
}
function suggest10(d,cache){
 const t=stamp10(),normal=suggestBase10(d,cache);
 const already=!!cache.heart12,heart=heartColumns12(d,cache);
 const sub={...d,a:{...d.a,groups:d.a.groups.map(g=>g.filter(i=>heart.ids.has(i.id)))}};
 const binary=suggestBase10(sub,{...cache,cols:heart.cols});
 const plans=[],rows=[...normal.rows.filter(r=>!isHeart12(r.c.mark)),...binary.rows.filter(r=>isHeart12(r.c.mark)).map(r=>({...r,safe:!!r.safe&&(added12(r.i.text,normal.byId.get(r.i.id)?.p.next??r.i.text)||[]).some(q=>q.i===r.index&&q.c===r.c.mark)}))];
 for(const i of d.a.groups.flat().filter(i=>!d.a.ruby.has(i.id))){
  const a=normal.byId.get(i.id),b=binary.byId.get(i.id);
  if(!a)continue;
  const merged=mergeHearts12(i.text,a.p.next,b?.p.next??i.text);
  if(!merged)continue;
  a.p={...a.p,next:merged.next};
  if(merged.next!==i.text)plans.push({i,old:i.text,...merged});
 }
 return extendQuality16(d,cache,augmentKana13(d,cache,{...normal,plans,rows,ms:round10(stamp10()-t),heartAnalysisMs:already?0:heart.ms}));
}
// Apply only after the existing v0.15 symbol/kana plans, and only to untouched raw lines.
function extendQuality16(d,cache,p){
 if(!localMode||$('direction').value!=='vertical'||$('hint').value!=='ja'||engine!=='paddle'||meta10?.sourceType!=='ocr')return p;
 const began=stamp10(),raw=normalize(rawData).items,plans=new Map(p.plans.map(x=>[x.i.id,x]));
 const body=d.a.groups.flat().filter(i=>!d.a.ruby.has(i.id));
 for(const i of body){
  if(raw[i.id]?.text!==i.text)continue;
  const old=plans.get(i.id),initial=old?.next??i.text,c=cache.cols.get(i.id);
  if(!c||!cache.kana13)continue;
  const virtual={...i,text:initial};
  const oldShape=p.byId?.get(i.id);
  const q=[...c.types.values()].some(x=>'「」『』'.includes(x.mark))?(oldShape?.initial===initial?oldShape.p:Position10.propose(virtual,c.grid,c.cs,c.types)):null;
  const region=cache.kana13.regions.find(r=>r.id===i.id);
  const k=region?.cells.some(x=>x.bar)?Kana13.analyze(cache.kana13,virtual):null;
  const edits=Quality16.proposals(initial,virtual,q?{...q,quality:c.grid.quality}:null,k);
  if(!edits.length)continue;
  const next=Kana13.apply(initial,edits);
  plans.set(i.id,{...old,i,old:i.text,next,count:(old?.count||0)+edits.length,quality16:edits.map(e=>({index:e.k,next:e.str,kind:e.kind}))});
  // Preserve only still-valid, nonoverlapping pending review anchors.
  const pending=cache.kana13Pending?.get(i.id)||(!old?{old:initial,rows:(p.kana13Review||[]).filter(x=>x.i===i).map(x=>x.q)}:null);
  if(pending?.old===initial){
   const candidates=pending.rows.filter(r=>!edits.some(e=>r.kind==='bar'&&r.anchor?.k===e.k&&e.str==='ー')).map(r=>{
    const a=r.anchor;if(!a)return r;
    if(edits.some(e=>Kana13.conflict(e,a)))return {...r,anchor:null};
    return {...r,anchor:{...a,k:a.k+edits.filter(e=>e.k<a.k).length}};
   });
   cache.kana13Pending.set(i.id,{old:next,rows:candidates});
  }
 }
 return {...p,plans:[...plans.values()],ms:round10(p.ms+stamp10()-began)};
}
// New plans use the same original text coordinates; existing symbol edits win conflicts.
function augmentKana13(d,cache,p){
 const started=stamp10(),reviews=[],diagnostic=[];
 if(!localMode||$('direction').value!=='vertical'||$('hint').value!=='ja'||engine!=='paddle'||meta10?.sourceType!=='ocr')return p;
 const body=d.a.groups.flat().filter(i=>!d.a.ruby.has(i.id)),raw=normalize(rawData).items;
 if(!cache.kana13)cache.kana13=Kana13.profile(d.ctx,body);
 cache.kana13Pending??=new Map();
 const plans=new Map(p.plans.map(q=>[q.i.id,q]));
 for(const i of body){
  // Never reinterpret manually edited or previously restored text.
  if(raw[i.id]?.text!==i.text){const saved=cache.kana13Pending.get(i.id);if(saved?.old===i.text)reviews.push(...saved.rows.map(q=>({i,q,old:i.text})));continue;}
  const k=Kana13.analyze(cache.kana13,i),existing=plans.get(i.id),oldAdds=existing?added12(i.text,existing.next):[],accepted=[];
  for(const e of k.edits){
   if(e.kind==='kana'&&e.old){let n=0;for(const ch of e.str)if(ch===[...e.old][n])n++;
    if(n!==[...e.old].length){const r=cache.kana13.regions.find(r=>r.id===i.id),cells=r?.cells.filter(q=>q.a>=e.row.y-r.y&&q.b<=e.row.y-r.y+e.row.h)||[];if(!cells.length||cells.some(q=>q.ratio>.55)){e.row.action='review';continue;}}
   }
   if(!oldAdds||oldAdds.some(a=>Kana13.conflict(e,{k:a.i,len:0}))){e.row.action='review';continue;}
   accepted.push(e);
  }
  const combined=[];
  if(oldAdds){
   const adds=oldAdds.map(a=>({k:a.i,len:0,str:a.c,kind:'symbol'}));
   // Multiple existing insertions at one index preserve the verified punctuation order.
   for(const a of adds){const last=combined.at(-1);if(last&&last.k===a.k)last.str+=a.str;else combined.push({...a});}
  }
  if(accepted.length){
   const next=Kana13.apply(i.text,[...combined,...accepted]);
   plans.set(i.id,{i,old:i.text,next,count:(existing?.count||0)+accepted.reduce((n,e)=>n+[...e.str].length,0),kana13:accepted.map(e=>({index:e.k,old:e.old,next:e.str,kind:e.kind}))});
  }
  const pending=[];
  for(const q of k.rows){
   diagnostic.push({id:i.id,mark:q.mark,kind:q.kind,score:q.score,y:q.y,index:q.anchor?.k??null,anchorMargin:q.anchorMargin,lengthRatio:q.lengthRatio??null,action:q.action});
   if(q.action==='review'&&q.anchor&&q.anchor.old!==q.anchor.str){
    reviews.push({i,q,old:i.text});
    const edits=[...combined,...accepted],a=q.anchor;
    const unsafe=!oldAdds||edits.some(e=>Kana13.conflict(e,a));
    const shift=edits.filter(e=>e.k+e.len<a.k).reduce((n,e)=>n+[...e.str].length-e.len,0);
    pending.push({...q,anchor:unsafe?null:{...a,k:a.k+shift}});
   }
  }
  if(pending.length&&plans.get(i.id)?.next!==undefined)cache.kana13Pending.set(i.id,{old:plans.get(i.id).next,rows:pending});else cache.kana13Pending.delete(i.id);
 }
 const ms=round10(stamp10()-started);
 if(meta10){meta10.kana13??={applied:[],candidates:[]};if(diagnostic.length)meta10.kana13.candidates=diagnostic;meta10.kana13.reviewCount=reviews.length;meta10.timing.kana13Ms=ms;}
 return {...p,plans:[...plans.values()],kana13Review:reviews,kana13Ms:ms};
}
function renderKana13(d,p){
 if(!p.rows.length&&p.kana13Review?.length){$('quoteList').textContent='';}
 for(const {i,q,old} of p.kana13Review||[]){
  if(i.text!==old)continue;
  const row=document.createElement('div');row.className='symbolRow08';
  const cv=document.createElement('canvas'),crop=crop08(d.ctx,i.x-i.w*.12,q.y-i.w*.8,i.w*1.24,q.h+i.w*1.6);
  if(crop){cv.width=crop.w;cv.height=crop.h;cv.getContext('2d').putImageData(crop.pixels,0,0);}
  const body=document.createElement('div'),label=document.createElement('div');label.textContent=q.kind==='kana'?'작은 가나 치환 확인 · 원본 확인 필요':'장음 확인 후보 · 대시/세로획 가능성 · 원본 확인 필요';body.append(label);
  const original=document.createElement('small');original.textContent='현재: '+old;body.append(original);
  const inp=document.createElement('input');inp.lang='ja';inp.value=q.anchor?Kana13.apply(old,[q.anchor]):old;inp.style.width='100%';inp.setAttribute('aria-label','가나·장음 후보 확인');body.append(inp);
  const btn=document.createElement('button');btn.textContent='확인 후 적용';btn.onclick=()=>{if(busy||d.base!==base||d.img!==runImage||!active().includes(i)||i.text!==old||!inp.value||inp.value===old||!preserve())return;editRegion(i,inp.value);refresh(true);scan10(false);};
  const skip=document.createElement('button');skip.textContent='무시';skip.onclick=()=>row.remove();body.append(btn,skip);row.append(cv,body);$('quoteList').append(row);
 }
}
function rollbackSymbols10(){const batch=symbolUndo10.at(-1);if(!batch||batch.base!==base||busy||!preserve())return;if(batch.edits.some(e=>!lines.includes(e.i)||e.i.text!==e.next)){alert('다른 수정이 먼저 반영되었습니다. 해당 수정부터 취소하세요.');return;}for(const e of batch.edits)e.i.text=e.old;if(meta10?.kana13)meta10.kana13.applied=meta10.kana13.applied.filter(x=>!batch.edits.some(e=>e.i.id===x.id&&e.kana13?.some(k=>k.index===x.index&&k.next===x.next)));if(meta10?.quality16)meta10.quality16.applied=meta10.quality16.applied.filter(x=>!batch.edits.some(e=>e.i.id===x.id&&e.quality16?.some(k=>k.index===x.index&&k.next===x.next)));symbolUndo10.pop();refresh(true);scan10(false);};
function applySymbols10(plans){const edits=plans.filter(p=>lines.includes(p.i)&&p.i.text===p.old&&p.next!==p.old);if(!edits.length)return 0;symbolUndo10.push({base,edits});for(const e of edits){e.i.text=e.next;if(e.quality16?.length&&meta10){meta10.quality16??={applied:[]};meta10.quality16.applied.push(...e.quality16.map(k=>({id:e.i.id,...k})));}if(e.kana13?.length&&meta10){meta10.kana13??={applied:[],candidates:[]};meta10.kana13.applied.push(...e.kana13.map(k=>({id:e.i.id,...k})));}}return edits.reduce((n,e)=>n+e.count,0);}
function rubyEntries10(d,cache){const t=stamp10(),out=[];const byId=new Map(lines.map(i=>[i.id,i]));const colProposals=new Map();for(const [rid,bid] of d.a.ruby){const r=byId.get(rid),i=byId.get(bid),c=cache.cols.get(bid);if(!r||!i||!c)continue;let p=colProposals.get(bid);if(!p){p={a:Position10.align(c.grid,c.cs,c.types,i.text,0),b:Position10.align(c.grid,c.cs,c.types,i.text,1)};colProposals.set(bid,p);}
 const parts=Position10.splitRuby(d.ctx,r);for(let part=0;part<parts.length;part++){const q=parts[part],key=rid+':'+part;if(rubyDone10.has(key))continue;const hint=Position10.rubyHints(q,p);out.push({r,q,i,key,part,total:parts.length,hint,classification:Reading10.classify(q,hint)});}}
 return {out,ms:round10(stamp10()-t)};
}
function applyRuby10(entry,annotate=false,word='',manualIndex=null,auto=false){const {r,q,i,key,total,hint}=entry;if(resultBase10!==base||!lines.includes(i)||!lines.includes(r)||rubyDone10.has(key))return false;const old=i.text,wasExcluded=excluded.has(r.id);let next=old;if(annotate){const token=word.trim();if(!token)return false;const a=Position09.chars(old),b=Position09.chars(token);let matches=[];for(let k=0;k<=a.length-b.length;k++)if(a.slice(k,k+b.length).join('')===token)matches.push(k);let k=manualIndex!==null&&matches.includes(manualIndex)?manualIndex:matches.includes(hint.start)&&hint.word===token?hint.start:matches.length===1?matches[0]:-1;if(k<0){if(!auto)alert('대상 단어와 위치를 확인하세요. 같은 단어가 반복되면 위치 선택이 필요합니다.');return false;}next=Position09.insert(old,k+b.length,'（'+q.text+'）');}
 rubyDone10.set(key,{action:annotate?'annotate':'omit',word:word||hint.word||null,reading:q.text,auto,region:r.id,body:i.id});const count=Array.from(rubyDone10.keys()).filter(k=>k.startsWith(r.id+':')).length;if(count>=total)excluded.add(r.id);i.text=next;rubyUndo10.push({base,key,r,i,old,next,wasExcluded});return true;}
function undoRuby10(){const e=rubyUndo10.at(-1);if(busy||!e||e.base!==base||e.i.text!==e.next||!preserve())return;rubyUndo10.pop();rubyDone10.delete(e.key);e.i.text=e.old;if(!e.wasExcluded)excluded.delete(e.r.id);else excluded.add(e.r.id);refresh(true);scan10(false);}
function missingRuby10(d){const ctx=d.ctx,body=d.a.groups.flat().filter(i=>!d.a.ruby.has(i.id)),byId=new Map(lines.map(i=>[i.id,i])),out=[];const u=d.a.unit;if(u<8)return out;
 for(const i of body){const x0=Math.floor(i.x+i.w+1),next=body.filter(b=>b.x>i.x+u&&Math.min(b.y+b.h,i.y+i.h)>Math.max(b.y,i.y)).reduce((n,b)=>Math.min(n,b.x-2),ctx.canvas.width);const x1=Math.min(ctx.canvas.width,Math.floor(x0+u*.8),Math.floor(next)),y0=Math.max(0,Math.floor(i.y-u*.5)),y1=Math.min(ctx.canvas.height,Math.ceil(i.y+i.h+u*.5));if(i.w>u*1.25){out.push({i,x:i.x,y:i.y,w:i.w,h:i.h,broad:true});continue;}if(x1-x0<u*.23||y1<=y0)continue;const w=x1-x0,h=y1-y0,p=ctx.getImageData(x0,y0,w,h).data,runs=[];let last=-100;for(let y=0;y<h;y++){let n=0;for(let x=0;x<w;x++){const k=(y*w+x)*4;if(p[k+3]>100&&(.299*p[k]+.587*p[k+1]+.114*p[k+2])<175)n++;}if(n){if(y-last>u*.30)runs.push({a:y,b:y+1,n:0});else runs.at(-1).b=y+1;runs.at(-1).n+=n;last=y;}}const existing=[...d.a.ruby].filter(([r,b])=>b===i.id).map(([r])=>byId.get(r));for(const v of runs){if(v.b-v.a<=u*.30||v.n<Math.max(9,u*.3))continue;const y=y0+v.a,h=v.b-v.a;if(existing.some(r=>Math.min(y+h,r.y+r.h)-Math.max(y,r.y)>=h*.4))continue;if(lines.some(r=>excluded.has(r.id)&&Math.min(y+h,r.y+r.h)-Math.max(y,r.y)>=h*.5&&Math.abs(r.x-x0)<u))continue;out.push({i,x:x0,y,w,h});}}
 return out;
}
function renderRuby10(d,entries,missing){const list=$('rubyList');list.replaceChildren();const summary=document.createElement('p');summary.className='muted';summary.textContent=`남은 독음 검수 ${entries.length}개 · 처리 완료 ${rubyDone10.size}개 · 미검출/합쳐진 영역 의심 ${missing.length}개 · 별도 분리 모드에서는 미확정 독음도 본문에 섞지 않습니다.`;list.append(summary);
 for(const e of entries){const {i,r,q,hint}=e,row=document.createElement('div');row.className='symbolRow08';const cv=document.createElement('canvas'),p=crop08(d.ctx,i.x-i.w*.1,q.y-i.w*.5,q.x+q.w-i.x+i.w*.2,q.h+i.w);if(p){cv.width=p.w;cv.height=p.h;cv.getContext('2d').putImageData(p.pixels,0,0);}
 const b=document.createElement('div'),label=document.createElement('div');label.textContent=`${q.text} → ${hint.word||'대상 확인'} · ${e.classification==='special-review'?'특수 독음 또는 오인식 의심':hint.certain?'위치 후보':'위치 불확실'}${q.split?' · 분리 추정':''}`;b.append(label);const orig=document.createElement('small');orig.textContent='본문: '+i.text;b.append(orig);const inp=document.createElement('input');inp.value=hint.certain?hint.word:'';inp.placeholder='대상 원문 단어';inp.lang='ja';inp.style.width='100%';b.append(inp);
 const select=document.createElement('select');select.setAttribute('aria-label','본문 단어 위치');select.style.width='100%';function occurrences(){select.replaceChildren();const a=Position09.chars(i.text),word=Position09.chars(inp.value.trim());for(let k=0;word.length&&k<=a.length-word.length;k++)if(a.slice(k,k+word.length).join('')===word.join('')){const o=document.createElement('option');o.value=String(k);o.textContent=`${k+1}번째 글자 · ${a.slice(Math.max(0,k-3),k+word.length+3).join('')}`;select.append(o);}if([...select.options].some(o=>Number(o.value)===hint.start))select.value=String(hint.start);if(select.options.length>1&&!hint.certain){const o=document.createElement('option');o.value='';o.textContent='대상 위치 선택';select.prepend(o);select.value='';}select.hidden=select.options.length<=1;}inp.oninput=occurrences;occurrences();b.append(select);
 for(const [name,annotate] of [['일반 독음 · 생략',false],['특수 독음 · 괄호',true]]){const btn=document.createElement('button');btn.textContent=name;btn.onclick=()=>{if(busy||d.base!==base||d.img!==runImage||!preserve())return;if(annotate&&select.options.length>1&&select.value===''){alert('대상 위치를 선택하세요.');return;}if(applyRuby10(e,annotate,inp.value,select.value!==''?Number(select.value):null)){refresh(true);scan10(false);}};b.append(btn);}row.append(cv,b);list.append(row);}
 for(const m of missing){const row=document.createElement('div');row.className='symbolRow08';const cv=document.createElement('canvas'),p=crop08(d.ctx,m.x,m.y,m.w,m.h);if(p){cv.width=p.w;cv.height=p.h;cv.getContext('2d').putImageData(p.pixels,0,0);}const text=document.createElement('div');text.textContent=`ID ${m.i.id+1} · ${m.broad?'본문/작은 글자 합침':'후리가나 미검출'} 의심 · 위치만 발견, 문자 미확인`;row.append(cv,text);list.append(row);}
 $('rubyUndo09').disabled=!rubyUndo10.length;
}
function render10(d,p,ruby,missing){render09(d,p);renderKana13(d,p);renderRuby10(d,ruby,missing);$('undoRegionEdit').disabled=!editHistory.some(e=>e.base===base);$('undoBatch10').disabled=!symbolUndo10.length;$('symbolSummary').textContent=`기호·장음 검수 ${p.rows.filter(r=>!r.safe).length+(p.kana13Review?.length||0)}개 · 일괄 후보 ${p.plans.reduce((n,x)=>n+x.count,0)}개${auto09Count?' · 자동 복원 '+auto09Count+'개':''} · 유사도는 확률 아님`;lastReview10={base,ruby,missing,symbols:p.rows.filter(r=>!r.safe)};}
function scan10(auto=false){if(busy)return;if(resultBase10!==base)reset10();const start=stamp10(),d=data09();if(!d){$('symbolSummary').textContent='세로쓰기 로컬 OCR 이미지가 필요합니다.';return;}const gridMs=round10(stamp10()-start),cache=colCache10(d),p=suggest10(d,cache),applyTime=stamp10();let applied=0;if(auto&&$('autoSymbols09').checked&&$('result').value===generated){applied=applySymbols10(p.plans);auto09Count+=applied;}
 if(applied)refresh(true);
 const rr=rubyEntries10(d,cache);let autoRuby=0;if(auto&&$('autoRuby10').checked&&$('rubyMode').value==='separate'&&$('result').value===generated){for(const e of rr.out)if(e.classification==='omit'&&applyRuby10(e,false,'',null,true))autoRuby++;if(autoRuby)refresh(true);}
 const missing=missingRuby10(d);const renderStart=stamp10();let display=p;if(applied){display={rows:p.rows.filter(r=>!r.safe),plans:[]}; // re-evaluate ambiguous rows on current text when manually rescanned
 if(display.rows.length||p.kana13Review?.length){const q=suggest10(d,cache);display=q;}}
 const remaining=rr.out.filter(e=>!rubyDone10.has(e.key));render10(d,display,remaining,missing);
 if(meta10){meta10.timing={...meta10.timing,gridAndShapeMs:gridMs,cellMaskMs:cache.ms,symbolAlignmentMs:p.ms,heartAnalysisMs:p.heartAnalysisMs,rubyAlignmentMs:rr.ms,applyAndReviewMs:round10(renderStart-applyTime-rr.ms),renderMs:round10(stamp10()-renderStart),kana13Ms:p.kana13Ms??0,correctionTotalMs:round10(stamp10()-start)};meta10.restoredSymbols=auto09Count;meta10.autoRuby=Array.from(rubyDone10.values()).filter(x=>x.auto).length;}
 return {applied,autoRuby,ms:round10(stamp10()-start)};
}
scan09=scan10;
$('quoteScan').onclick=$('rubyScan09').onclick=()=>{if(busy)return;try{scan10(false);}catch(e){$('symbolSummary').textContent='위치 검사 실패: '+e.message;}};
$('symbolBatch').onclick=()=>{if(busy||!review08||review08.base!==base||review08.img!==runImage||!preserve())return;const ps=review08.pairs.filter(p=>p.i.text===p.old);if(!ps.length||!confirm('선택된 기호 후보를 일괄 복원할까요?'))return;applySymbols10(ps);refresh(true);scan10(false);};
const undoOld10=$('undoRegionEdit').onclick;$('undoRegionEdit').onclick=()=>{if(editHistory.at(-1)?.base===base){undoOld10();scan10(false);}};$('undoBatch10').onclick=rollbackSymbols10;
$('rubyUndo09').onclick=undoRuby10;
const fileOld10=$('file').onchange;$('file').onchange=async e=>{const f=e.target.files[0];if(!busy&&f){imageName10=f.name;cache10=null;lastReview10=null;}await fileOld10(e);};
const importOld10=$('importJson').onchange;$('importJson').onchange=async e=>{const f=e.target.files[0];if(!f||busy)return;const old=base,prev=meta10;importName10=f.name;meta10=capture10('import');await importOld10(e);if(base===old)meta10=prev;};
$('run').onclick=async()=>{if(busy||modelBusy||!image)return;const prev=meta10,old=base,oldReport=report,started=stamp10(),token=imageToken;meta10=capture10();await runBefore09();if(base===old&&(!report||report===oldReport)){meta10=prev;return;}if(imageToken!==token)return;Object.assign(meta10.timing,runTiming15);meta10.timing.ocrWallMs=round10(stamp10()-started);meta10.timing.paddleMetrics=engine==='paddle'?rawData?.metrics||null:null;if(base!==old&&localMode&&runImage&&$('direction').value==='vertical'&&engine==='paddle'&&($('autoSymbols09').checked||$('autoRuby10').checked)){try{const r=scan10(true);if(r){$('status').textContent+=` · 보정 ${(r.ms/1000).toFixed(2)}초 · 총 ${((stamp10()-started)/1000).toFixed(2)}초`;if(compareRuns.length){compareRuns.at(-1).text=$('result').value;renderCompare();}}}catch(e){$('symbolSummary').textContent='보정 실패: '+e.message;}}
 meta10.timing.totalWallMs=round10(stamp10()-started);};
const filename10=()=>{const m=meta10||{},name=(m.sourceFile||m.importFile||'image').replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,80),prep=({original:'원본',gray:'회색조',contrast:'명암',binary:'흑백',adaptive:'적응형',background:'배경제거'})[m.preprocess]||'조건미상';return `${name}_v0.16_${prep}_${m.requestedScale??'unknown'}x_진단.json`;};
$('json').onclick=()=>{const metadata={...(meta10||capture10('import')),currentDirection:$('direction').value,currentLayout:$('layoutMode').value,rubyMode:$('rubyMode').value,autoSymbols:$('autoSymbols09').checked,autoRuby:$('autoRuby10').checked,readingEntries:Reading10.count(),rubyDecisions:[...rubyDone10.values()],unresolvedRuby:lastReview10?.ruby.map(r=>({region:r.r.id,body:r.i.id,reading:r.q.text,hint:r.hint,classification:r.classification}))||[],missingRuby:lastReview10?.missing.map(r=>({body:r.i.id,x:r.x,y:r.y,w:r.w,h:r.h,broad:!!r.broad}))||[],unresolvedSymbols:lastReview10?.symbols.map(r=>({id:r.i.id,mark:r.c.mark,index:r.index,score:r.c.score}))||[]};let data;if(localMode&&base)data={format:'novel-ocr-diagnostic-v03',width:base.width,height:base.height,rec_texts:lines.map(i=>i.text),rec_polys:lines.map(i=>i.poly),rec_scores:lines.map(i=>i.score),raw:rawData,region:filterRect,excluded:[...excluded],editedText:$('result').value,metadata};else data={...report,editedText:$('result').value,metadata};download(filename10(),JSON.stringify(data,null,2),'application/json');};
for(const id of ['txt','readerExport']){const old=$(id).onclick;$(id).onclick=()=>{if($('rubyMode').value==='separate'&&localMode&&base&&layoutFor(active(),$('direction').value).ruby.size&&!confirm('미확정 후리가나가 본문에서 분리되어 있습니다. 현재 본문 그대로 저장할까요?'))return;old();};}
$('dictImport10').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>8e6)throw Error('8 MB 이하 TSV 또는 JSON만 지원합니다.');const text=await f.text(),n=Reading10.load(text);let stored=true;try{localStorage.setItem('novel-ocr-readings10',text);}catch{stored=false;}$('dictStatus10').textContent=`사용자 사전 ${n}개 · 총 ${Reading10.count()}개 · ${stored?'기기 저장 완료':'현재 세션만 적용 (저장소 부족)'}`;}catch(err){$('dictStatus10').textContent=err.message;}finally{e.target.value='';}};
$('dictReset10').onclick=()=>{Reading10.reset();try{localStorage.removeItem('novel-ocr-readings10');}catch{}$('dictStatus10').textContent=`기본 독음 ${Reading10.count()}개`;};
try{const d=localStorage.getItem('novel-ocr-readings10');if(d)Reading10.load(d);}catch{}
$('dictStatus10').textContent=`독음 사전 ${Reading10.count()}개 (기본 목록 + 가져온 사전)`;
