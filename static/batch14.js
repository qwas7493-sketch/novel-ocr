'use strict';
(()=>{
 const C=BatchCore14, get=id=>document.getElementById(id), files=new Map();let p=C.project(),selected=null,working=false,stop=false,adding=false,viewToken=0,loaded=null,follow=true,windowStart=0,settingsReady=false,cropSide='odd',cropLocked=true,booting=true,saveBlocked=false,saveFailed=false,saveSerial=0,editTimer=null,dirty=new Set(),runStart=0,runDone=0,runTotal=0,wakeLock=null;
 const checked16=new Set();
 const originalRun=$('run').onclick, originalTab=tab;
 const batch=get('batch14'), panel=get('batchPageList'), cv=get('batchPreview'), ctx=cv.getContext('2d');
 const controls=['prep','hint','zoom','direction','layoutMode','rubyMode','indent','autoSymbols09','autoRuby10'];
 const changeLocked=()=>working||adding||busy||modelBusy||booting;
 const page=()=>p.pages.find(q=>q.id===selected);
 const selectedPages=()=>checked16.size?p.pages.filter(q=>checked16.has(q.id)):p.pages.filter(q=>q.id===selected);
 const syncCropSide=()=>{const i=p.pages.indexOf(page());if(i>=0)cropSide=i%2?'even':'odd'};
 const cropWarning=next=>{const n=C.cropChanges(p,next);return n?'\n홀짝 인식 영역이 변경되는 '+n+'페이지는 기존 결과를 유지하고 필요한 경우 재인식 대상으로 표시합니다.':''};
 const setMsg=s=>get('batchMsg').textContent=s;
 const cropKey=()=>p.cropMode==='split'?(cropSide==='odd'?'oddCrop':'evenCrop'):'crop';
 const currentCrop=()=>p[cropKey()];
 function refreshStale(){const old=new Map(p.pages.map(q=>[q.id,q.needsRerun]));C.stale(p);for(const q of p.pages)if(old.get(q.id)!==q.needsRerun)dirty.add(q.id)}
 function touch(q){if(q)dirty.add(q.id)}
 function saveNow(full=false,deleted=[]){
  clearTimeout(editTimer);editTimer=null;if(booting||saveBlocked)return Promise.resolve(false);
  const ticket=++saveSerial,ids=[...dirty];dirty.clear();get('batchSaveState').textContent='자동 저장 중…';
  return BatchStore15.save(p,ids,deleted,full||saveFailed).then(()=>{saveFailed=false;if(ticket===saveSerial)get('batchSaveState').textContent='자동 저장 완료';return true}).catch(e=>{saveFailed=true;for(const id of ids)dirty.add(id);get('batchSaveState').textContent='자동 저장 실패: '+e.message+' · 백업 JSON을 저장하세요.';return false});
 }
 function later(q){touch(q);clearTimeout(editTimer);editTimer=setTimeout(()=>saveNow(),1000)}
 get('batchSaveRetry').onclick=()=>saveNow(true);
 async function wakeOn(){if(!working||!p.wake||wakeLock||!navigator.wakeLock||document.visibilityState==='hidden')return;try{const w=await navigator.wakeLock.request('screen');if(!working){await w.release();return}wakeLock=w;w.addEventListener('release',()=>{if(wakeLock===w)wakeLock=null});}catch{get('batchWakeState').textContent='화면 유지 미지원/실패 · 기기 설정 확인'}}
 async function wakeOff(){const w=wakeLock;wakeLock=null;try{await w?.release()}catch{}}
 if(document.addEventListener)document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(editTimer)saveNow()}else if(working)wakeOn()});
 if(window.addEventListener)window.addEventListener('pagehide',()=>{if(editTimer)saveNow()});
 function switchSub(which){for(const n of ['pages','ocr','review','files']){get('batchPane_'+n).classList.toggle('hidden',n!==which);get('batchNav_'+n).classList.toggle('primary',n===which)}if(which==='ocr'||which==='review')showPreview()}
 for(const n of ['pages','ocr','review','files'])get('batchNav_'+n).onclick=()=>switchSub(n);
 get('batchWake').onchange=e=>{p.wake=e.target.checked;saveNow()};

 function view(which){if(changeLocked())return;originalTab(which==='settings');batch.classList.toggle('hidden',which!=='batch');if(which==='batch'){$('work').classList.add('hidden');$('workTab').classList.remove('primary');$('settingsTab').classList.remove('primary');get('batchTab').classList.add('primary');if(!settingsReady){readSingleSettings();fillSettings();settingsReady=true;saveNow()}render();showPreview()}else{get('batchTab').classList.remove('primary');releasePreview()}}
 $('workTab').onclick=()=>view('single');$('settingsTab').onclick=()=>view('settings');get('batchTab').onclick=()=>view('batch');
 // The original model-install warning may switch tabs itself; batch calls the installed model only.
 function readSingleSettings(){for(const k of controls){let e=$(k);p.settings[k]=e.type==='checkbox'?e.checked:e.value}}
 for(const k of controls){const old=$(k),e=old.cloneNode(true);e.id='batch_'+k;e.removeAttribute('name');const label=document.createElement('label');label.textContent=({prep:'전처리',hint:'언어',zoom:'확대',direction:'쓰기 방향',layoutMode:'페이지 구조',rubyMode:'후리가나',indent:'문단 추정',autoSymbols09:'기호·작은 가나·장음 자동 복원',autoRuby10:'일반 후리가나 자동 분리'})[k];label.append(e);get('batchSettings').append(label);e.onchange=()=>{p.settings[k]=e.type==='checkbox'?e.checked:e.value;refreshStale();render();saveNow()}}
 function fillSettings(){for(const k of controls){const e=get('batch_'+k);if(e.type==='checkbox')e.checked=p.settings[k];else e.value=p.settings[k]}get('batchTitle').value=p.title;get('batchAuthor').value=p.author;get('batchJoin').value=p.join;get('batchSort').value=p.sort;get('batchWake').checked=p.wake;fillCrop()}
 function fillCrop(){const c=currentCrop();for(const k of ['x','y','w','h'])get('batchCrop'+k).value=Number((c[k]*100).toFixed(4));get('batchCropMode').value=p.cropMode;get('batchCropSide').value=cropSide;get('batchCropSide').disabled=p.cropMode!=='split'||changeLocked();get('batchCopyCrop').disabled=p.cropMode!=='split'||cropLocked||changeLocked();get('batchCropLock').textContent=cropLocked?'영역 잠금 해제':'영역 잠그기';cv.style.touchAction=cropLocked?'pan-y':'none'}
 function applyArea(c){if(cropLocked||changeLocked()||!C.validCrop(c))return;p[cropKey()]=c;refreshStale();fillCrop();drawPreview();render();saveNow()}
 function cropFromFields(){const c=Object.fromEntries(['x','y','w','h'].map(k=>[k,Number(get('batchCrop'+k).value)/100]));if(!C.validCrop(c)){setMsg('영역은 0~100% 안에 있어야 합니다.');fillCrop();return}applyArea(c)}
 get('batchCropApply').onclick=cropFromFields;get('batchCropReset').onclick=()=>applyArea(C.full());
 get('batchCropLock').onclick=()=>{cropLocked=!cropLocked;fillCrop();drawPreview();render()};
 get('batchCropMode').onchange=e=>{p.cropMode=e.target.value;syncCropSide();refreshStale();fillCrop();render();saveNow();showPreview()};
 get('batchCropSide').onchange=e=>{cropSide=e.target.value;const q=p.pages.find((q,i)=>i%2===(cropSide==='odd'?0:1)&&files.has(q.id))||p.pages.find((q,i)=>i%2===(cropSide==='odd'?0:1));if(q)choose(q.id);else{fillCrop();showPreview()}};
 get('batchCopyCrop').onclick=()=>{if(cropLocked||changeLocked())return;p.oddCrop={...p.crop};p.evenCrop={...p.crop};refreshStale();fillCrop();drawPreview();render();saveNow()};
 function releasePreview(){viewToken++;loaded?.close();loaded=null;cv.width=cv.height=1;get('batchPreviewLabel').textContent='이미지를 연결한 페이지를 선택하세요.';get('batchReviewImage').width=get('batchReviewImage').height=1}
 function drawPreview(){if(!loaded||working||adding)return;const w=cv.width,h=cv.height;ctx.drawImage(loaded,0,0,w,h);const c=currentCrop();ctx.fillStyle='rgba(20,25,35,.45)';ctx.fillRect(0,0,w,h);ctx.drawImage(loaded,c.x*loaded.width,c.y*loaded.height,c.w*loaded.width,c.h*loaded.height,c.x*w,c.y*h,c.w*w,c.h*h);ctx.strokeStyle='#3895ff';ctx.lineWidth=2;ctx.strokeRect(c.x*w,c.y*h,c.w*w,c.h*h);if(!cropLocked){ctx.fillStyle='#fff';for(const x of [c.x,c.x+c.w/2,c.x+c.w])for(const y of [c.y,c.y+c.h/2,c.y+c.h])if(x!==c.x+c.w/2||y!==c.y+c.h/2){ctx.fillRect(x*w-5,y*h-5,10,10);ctx.strokeRect(x*w-5,y*h-5,10,10)}}}
 async function showPreview(){releasePreview();const q=page(),f=q&&files.get(q.id);if(!f||working||adding)return;const t=viewToken;try{const b=await createImageBitmap(f);if(t!==viewToken){b.close();return}if(b.width*b.height>25e6){b.close();throw Error('2500만 픽셀 초과')};loaded=b;const sz=Math.min(1,700/b.width,650/b.height);cv.width=Math.max(1,Math.round(b.width*sz));cv.height=Math.max(1,Math.round(b.height*sz));const rc=get('batchReviewImage');rc.width=cv.width;rc.height=cv.height;rc.getContext('2d').drawImage(b,0,0,rc.width,rc.height);get('batchPreviewLabel').textContent=q.name+' · '+b.width+'×'+b.height+' · '+(p.cropMode==='split'?(cropSide==='odd'?'홀수':'짝수'):'공통')+' 영역';drawPreview()}catch(e){if(t===viewToken)get('batchPreviewLabel').textContent='미리보기 실패: '+e.message}}
 let dragStart=null;function point(e){const r=cv.getBoundingClientRect();return {x:Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y:Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))}}
 cv.onpointerdown=e=>{if(!loaded||changeLocked()||cropLocked)return;const a=point(e),c={...currentCrop()},r=cv.getBoundingClientRect(),tolX=14/r.width,tolY=14/r.height;const withinX=a.x>=c.x-tolX&&a.x<=c.x+c.w+tolX,withinY=a.y>=c.y-tolY&&a.y<=c.y+c.h+tolY;let x=withinY&&Math.abs(a.x-c.x)<=tolX?-1:withinY&&Math.abs(a.x-c.x-c.w)<=tolX?1:0,y=withinX&&Math.abs(a.y-c.y)<=tolY?-1:withinX&&Math.abs(a.y-c.y-c.h)<=tolY?1:0;dragStart={a,c,x,y,mode:x||y?'resize':a.x>=c.x&&a.x<=c.x+c.w&&a.y>=c.y&&a.y<=c.y+c.h?'move':'new'};cv.setPointerCapture(e.pointerId)};
 function dragged(e){const {a,c,x,y,mode}=dragStart,b=point(e),dx=b.x-a.x,dy=b.y-a.y,m=.005;let l=c.x,t=c.y,r=c.x+c.w,d=c.y+c.h;if(mode==='new')return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(dx),h:Math.abs(dy)};if(mode==='move'){l=Math.max(0,Math.min(1-c.w,c.x+dx));t=Math.max(0,Math.min(1-c.h,c.y+dy));return {x:l,y:t,w:c.w,h:c.h}}if(x<0)l=Math.max(0,Math.min(r-m,c.x+dx));if(x>0)r=Math.min(1,Math.max(l+m,c.x+c.w+dx));if(y<0)t=Math.max(0,Math.min(d-m,c.y+dy));if(y>0)d=Math.min(1,Math.max(t+m,c.y+c.h+dy));return {x:l,y:t,w:r-l,h:d-t}}
 cv.onpointermove=e=>{if(!dragStart)return;const c=dragged(e);if(C.validCrop(c)&&c.w>=.005&&c.h>=.005){p[cropKey()]=c;fillCrop();drawPreview()}};
 cv.onpointercancel=()=>{if(dragStart)p[cropKey()]=dragStart.c;dragStart=null;fillCrop();drawPreview()};
 cv.onpointerup=e=>{if(!dragStart)return;const c=dragged(e),old=dragStart.c;dragStart=null;p[cropKey()]=old;if(C.validCrop(c)&&c.w>=.005&&c.h>=.005)applyArea(c);else{fillCrop();drawPreview()}};
 const statusLabel=q=>({pending:'대기',running:'인식 중',done:'완료',failed:'실패'})[q.status]+(q.needsRerun?' · 재인식 필요':'')+(files.has(q.id)?'':' · 이미지 미연결');
 function choose(id,user=true){if(dragStart){p[cropKey()]=dragStart.c;dragStart=null;}selected=id;if(user)follow=false;const ix=p.pages.findIndex(q=>q.id===id);if(ix>=0){windowStart=Math.floor(ix/40)*40;cropSide=ix%2?'even':'odd';}fillCrop();render();if(!working)showPreview()}
 function render(){
  const q=page(),count=p.pages.length,done=p.pages.filter(x=>x.status==='done').length,failed=p.pages.filter(x=>x.status==='failed').length,n=files.size;
  get('batchProgress').max=Math.max(count,1);get('batchProgress').value=done;get('batchStats').textContent=`완료 ${done}/${count} · 실패 ${failed} · 이미지 연결 ${n}/${count}`;
  get('batchETA').textContent=working&&runDone?('평균 '+((performance.now()-runStart)/runDone/1000).toFixed(1)+'초/장 · 남은 시간 약 '+Math.ceil((performance.now()-runStart)/runDone*Math.max(0,runTotal-runDone)/60000)+'분'):'';
  get('batchStale').textContent=p.pages.some(x=>x.needsRerun)?'설정/이미지 변경: 재인식 필요 '+p.pages.filter(x=>x.needsRerun).length+'페이지 (기존 결과 유지)':'';
  
  get('batchSort').value=p.sort;windowStart=Math.max(0,Math.min(windowStart,Math.floor(Math.max(count-1,0)/40)*40));
  const scroll=panel.scrollTop;panel.replaceChildren();p.pages.slice(windowStart,windowStart+40).forEach((x,j)=>{const entry=document.createElement('div');entry.className='batchEntry16';const label=document.createElement('label');label.className='batchCheck16';const cb=document.createElement('input');cb.type='checkbox';cb.checked=checked16.has(x.id);cb.disabled=changeLocked();cb.setAttribute('aria-label',(windowStart+j+1)+'번 페이지 선택');cb.onchange=()=>{if(changeLocked())return;if(cb.checked)checked16.add(x.id);else checked16.delete(x.id);render()};label.append(cb);const b=document.createElement('button');b.type='button';b.className='batchPage14'+(x.id===selected?' current14':'');const a=document.createElement('strong');a.textContent=(windowStart+j+1)+'. '+x.name;const s=document.createElement('small');s.textContent=statusLabel(x);b.append(a,s);b.onclick=()=>choose(x.id);entry.append(label,b);panel.append(entry)});panel.scrollTop=scroll;
  const ix=p.pages.indexOf(q);get('batchOCRPosition').textContent=count?(ix+1)+' / '+count:'이미지 없음';get('batchOCRNumber').max=count;get('batchNumber').max=count;get('batchOCRPrev').disabled=ix<=0;get('batchOCRNext').disabled=ix<0||ix+1>=count;get('batchOCRGo').disabled=!count;get('batchOCRNumber').disabled=!count;get('batchPrevPage').disabled=ix<=0;get('batchNextPage').disabled=ix<0||ix+1>=count;get('batchSelectionCount').textContent=checked16.size+'개 선택';get('batchSelectAll').disabled=changeLocked()||!count||checked16.size===count;get('batchSelectNone').disabled=changeLocked()||!checked16.size;
  get('batchListRange').textContent=count?`${windowStart+1}–${Math.min(count,windowStart+40)} / ${count}`:'이미지 없음';get('batchPrevList').disabled=windowStart===0;get('batchNextList').disabled=windowStart+40>=count;
  const editor=get('batchText');if(editor.dataset.page!==q?.id||document.activeElement!==editor){editor.value=q?.text||'';editor.dataset.page=q?.id||''}editor.disabled=working||!q||q.status==='running'||(q.status!=='done'&&!q.diagnostic);
  get('batchPageName').textContent=q?`${p.pages.indexOf(q)+1}. ${q.name} · ${statusLabel(q)}`:'페이지 선택';get('batchPageError').textContent=q?.error||'';
  const locked=changeLocked();for(const id of ['batchFiles','batchReplace','batchDelete','batchMove','batchCropApply','batchCropReset','batchSort','batchRestore','batchNew','batchInsert','batchStart','batchRetry','batchReOCR','batchTab','workTab','settingsTab','batchUseSingle','batchReAll','batchCropMode','batchCropSide','batchCopyCrop','batchCropLock','batchWake','batchTitle','batchAuthor','batchJoin',...controls.map(k=>'batch_'+k),...['x','y','w','h'].map(k=>'batchCrop'+k)])get(id).disabled=locked;
  for(const id of ['batchReplace','batchReOCR'])get(id).disabled=locked||!q;for(const id of ['batchDelete','batchMove'])get(id).disabled=locked||!selectedPages().length;
  get('batchReOCR').disabled=locked||!q||!files.has(q.id);get('batchReAll').disabled=locked||!n;get('batchCropSide').disabled=locked||p.cropMode!=='split';get('batchCopyCrop').disabled=locked||cropLocked||p.cropMode!=='split';for(const k of ['batchCropApply','batchCropReset',...['x','y','w','h'].map(k=>'batchCrop'+k)])get(k).disabled=locked||cropLocked;
  get('batchStart').disabled=locked||!p.pages.some(x=>files.has(x.id)&&(x.status==='pending'||x.needsRerun&&x.status!=='failed'));
  get('batchRetry').disabled=locked||!p.pages.some(x=>x.status==='failed'&&files.has(x.id));get('batchStop').disabled=!working||stop;
  get('batchDiagnostic').disabled=!q?.diagnostic;get('batchTXT').disabled=get('batchReader').disabled=!p.pages.some(x=>(x.status==='done'||x.diagnostic)&&x.text.trim());get('batchBackup').disabled=!count;
 }
 get('batchText').oninput=e=>{const q=page();if(q&&q.status!=='running'){q.text=e.target.value;follow=false;later(q);get('batchTXT').disabled=get('batchReader').disabled=!p.pages.some(x=>(x.status==='done'||x.diagnostic)&&x.text.trim())}};
 get('batchText').onblur=()=>{if(editTimer)saveNow()};
 get('batchTitle').oninput=e=>{p.title=e.target.value;later()};get('batchAuthor').oninput=e=>{p.author=e.target.value;later()};for(const id of ['batchTitle','batchAuthor'])get(id).onblur=()=>{if(editTimer)saveNow()};get('batchJoin').onchange=e=>{p.join=e.target.value;saveNow()};
 get('batchPrevPage').onclick=()=>{const i=p.pages.indexOf(page());if(i>0)choose(p.pages[i-1].id)};
 get('batchNextPage').onclick=()=>{const i=p.pages.indexOf(page());if(i>=0&&i+1<p.pages.length)choose(p.pages[i+1].id)};
 get('batchOCRPrev').onclick=get('batchPrevPage').onclick;get('batchOCRNext').onclick=get('batchNextPage').onclick;
 get('batchOCRGo').onclick=()=>{const n=Number(get('batchOCRNumber').value);if(Number.isInteger(n)&&p.pages[n-1])choose(p.pages[n-1].id);else setMsg('유효한 페이지 번호를 입력하세요.');};
 get('batchSelectAll').onclick=()=>{if(changeLocked())return;for(const q of p.pages)checked16.add(q.id);render()};get('batchSelectNone').onclick=()=>{if(changeLocked())return;checked16.clear();render()};
 get('batchSort').onchange=e=>{if(changeLocked())return;const next={...p,pages:[...p.pages]};C.sort(next,e.target.value);const warning=cropWarning(next);if(warning&&!confirm('페이지 정렬을 변경할까요?'+warning)){get('batchSort').value=p.sort;return}p.pages=next.pages;p.sort=next.sort;refreshStale();if(page())choose(page().id);else render();saveNow()};get('batchPrevList').onclick=()=>{windowStart-=40;render()};get('batchNextList').onclick=()=>{windowStart+=40;render()};
 get('batchGo').onclick=()=>{const q=p.pages[Number(get('batchNumber').value)-1];if(q)choose(q.id)};
 get('batchMove').onclick=()=>{if(changeLocked())return;const group=selectedPages(),ids=group.map(q=>q.id),n=Number(get('batchNumber').value),next={...p,pages:[...p.pages]};if(!C.moveMany(next,ids,n-1)){setMsg('이동할 첫 페이지 번호를 입력하세요. 가능한 범위: 1–'+Math.max(1,p.pages.length-group.length+1));return}const warning=cropWarning(next);if(warning&&!confirm(group.length+'개 페이지를 이동할까요?'+warning))return;p.pages=next.pages;p.sort=next.sort;refreshStale();choose(ids[0]);saveNow();setMsg(group.length+'개 페이지 이동 완료')};
 get('batchDelete').onclick=()=>{if(changeLocked())return;const group=selectedPages(),ids=new Set(group.map(q=>q.id));if(!group.length)return;const i=Math.min(...group.map(q=>p.pages.indexOf(q))),next={...p,pages:p.pages.filter(q=>!ids.has(q.id))};if(!confirm(group.length+'개 페이지를 삭제할까요? 해당 페이지의 인식 결과도 제거됩니다.'+cropWarning(next)))return;const keep=selected&&!ids.has(selected)?selected:next.pages[Math.min(i,next.pages.length-1)]?.id||null;for(const id of ids){files.delete(id);checked16.delete(id)}p.pages=next.pages;refreshStale();choose(keep);saveNow(false,[...ids]);setMsg(group.length+'개 페이지 삭제 완료')};
 get('batchUseSingle').onclick=()=>{readSingleSettings();refreshStale();fillSettings();render();saveNow();setMsg('단일 OCR 설정을 가져왔습니다.')};
 get('batchNew').onclick=()=>{if(p.pages.length&&!confirm('현재 작업을 비우시겠습니까? 먼저 JSON으로 백업하세요.'))return;files.clear();checked16.clear();p=C.project();selected=null;windowStart=0;fillSettings();render();showPreview();saveNow(true)};
 async function add(list,insert=false,replaceId=null){
  if(changeLocked()||!list.length)return;adding=true;releasePreview();render();let linked=0,created=0,skipped=0,errs=0;let order=p.pages.reduce((n,q)=>Math.max(n,q.order),-1)+1,insertAt=p.pages.findIndex(q=>q.id===selected)+1;
  try{for(const f of list){try{if(!/\.(png|jpe?g|webp)$/i.test(f.name)&&!/^image\/(png|jpeg|webp)$/.test(f.type))throw Error('지원하지 않는 이미지');setMsg(`이미지 확인 중 · ${linked+created+skipped+errs+1}/${list.length}`);const h=await C.hash(f);
   if(replaceId){const q=p.pages.find(x=>x.id===replaceId);if(!q)break;if(q.hash!==h&&!confirm('이미지 내용이 다릅니다. 기존 텍스트는 유지하고 재인식 대상으로 지정할까요?'))break;const changed=q.hash!==h;Object.assign(q,{name:f.name,size:f.size,hash:h});if(changed){q.needsRerun=true;q.sourceChanged=true;}touch(q);files.set(q.id,f);linked++;break}
   const match=C.match(p,f,h,files);if(match){files.set(match.id,f);linked++;continue}
   if(!insert&&p.pages.some(q=>q.hash===h&&q.size===f.size)){skipped++;continue}
   const same=p.pages.filter(q=>q.name===f.name&&q.hash!==h);
   if(!insert&&same.length===1&&confirm(f.name+' 파일명이 같지만 내용이 다릅니다. 기존 페이지 이미지를 교체할까요? (취소: 신규 페이지 추가)')){const q=same[0];Object.assign(q,{name:f.name,size:f.size,hash:h,needsRerun:true,sourceChanged:true});touch(q);files.set(q.id,f);linked++;continue}
   const q=C.newPage(f,h,order++);touch(q);files.set(q.id,f);if(insert){p.pages.splice(insertAt++,0,q);p.sort='manual'}else p.pages.push(q);created++;
  }catch(e){errs++;setMsg(e.message)}}
  if(!insert&&!replaceId)C.sort(p);
  if(!page())selected=p.pages[0]?.id||null;setMsg(`연결 ${linked} · 추가 ${created} · 중복 건너뜀 ${skipped} · 오류 ${errs}`);
  }finally{adding=false;refreshStale();syncCropSide();fillCrop();render();showPreview();saveNow()}
 }
 get('batchFiles').onchange=e=>{const a=Array.from(e.target.files);e.target.value='';add(a)};
 get('batchInsert').onclick=()=>get('batchInsertFile').click();get('batchInsertFile').onchange=e=>{const a=Array.from(e.target.files);e.target.value='';add(a,true)};
 get('batchReplace').onclick=()=>get('batchReplacementFile').click();get('batchReplacementFile').onchange=e=>{const a=Array.from(e.target.files).slice(0,1);e.target.value='';add(a,false,selected)};
 function resetRuntime(){
  image?.close();image=null;rect=null;rawData=null;lines=[];base=null;runImage=null;report=null;localMode=false;generated='';filterRect=null;excluded=new Set();cache09=null;review08=null;rubyHistory09=[];auto09Count=0;lastBase09=null;editHistory.length=0;retryCandidate=null;reset10();meta10=null;imageToken++;
  for(const el of [source,overlay,preview,originalPreview,$('resultImage')])el.width=el.height=1;
  for(const k of ['result','compareTextA','compareTextB','retryText'])$(k).value='';
  for(const k of ['rawText','diagnostic','metrics','status','symbolSummary','layoutInfo','dims','zoomNote'])$(k).textContent='';
  for(const k of ['lineList','rubyList','quoteList','gapList','suspects','retryRegion'])$(k).replaceChildren();
  $('regionFields').classList.add('hidden');compareRuns.length=0;compareUI();for(const k of ['txt','json','readerExport','reorder','retryOne','retryApply','symbolBatch'])$(k).disabled=true;enable();
 }
 function getDiagnostic(){let result;const save=download;try{download=(name,value)=>{result=JSON.parse(value)};$('json').onclick();return result}finally{download=save}}
 async function recognize(q){
  const f=files.get(q.id);if(!f)throw Error('이미지 연결 필요');
  resetRuntime();const begin=performance.now();const b=await createImageBitmap(f);const decode=performance.now()-begin;image=b;if(b.width*b.height>25e6)throw Error('2500만 픽셀 초과');
  imageName10=q.name;source.width=overlay.width=b.width;source.height=overlay.height=b.height;source.getContext('2d').drawImage(b,0,0);
  const prepStart=performance.now();rect=C.pixels(C.effectiveCrop(p,q),b.width,b.height);for(const k of controls){const e=$(k);if(e.type==='checkbox')e.checked=p.settings[k];else e.value=p.settings[k]}update();const prepMs=performance.now()-prepStart;if(previewError)throw Error($('status').textContent);
  await originalRun();if(!base||!rawData)throw Error($('status').textContent||'OCR 실패');
  const diag=getDiagnostic();if(!diag?.raw)throw Error('진단 데이터 생성 실패');
  diag.metadata.timing={...diag.metadata.timing,imageDecodeMs:decode,preprocessMs:prepMs,batchWallMs:performance.now()-begin};return {text:$('result').value,diagnostic:diag};
 }
 async function run(mode){
  if(changeLocked())return;
  if(engine!=='paddle'){setMsg('일괄 OCR은 무료 로컬 PaddleOCR 전용입니다. 전체 설정에서 엔진을 선택하세요.');return}
  const jobs=p.pages.filter(q=>files.has(q.id)&&(mode==='all'?true:mode==='selected'?q.id===selected:mode==='failed'?q.status==='failed':q.status!=='failed'&&(q.status==='pending'||q.needsRerun)));
  if(!jobs.length)return;
  if(mode==='all'&&!confirm('전체 재인식: 연결된 '+jobs.length+'페이지의 기존 OCR 결과와 직접 수정한 텍스트가 성공 시 교체됩니다. 미연결 페이지는 제외합니다. 먼저 백업을 권장합니다. 계속할까요?'))return;
  if(mode==='selected'&&page()?.text&&!confirm('선택 페이지를 다시 인식합니다. 성공 시 기존 수정 텍스트를 교체합니다. 계속할까요?'))return;
  if(mode!=='selected'&&mode!=='all'&&jobs.some(q=>q.text)&&!confirm('재인식 대상 페이지의 기존 텍스트는 성공 시 교체됩니다. 계속할까요?'))return;
  if((image||base||$('result').value)&&!confirm('단일 OCR의 현재 화면은 비워집니다. 필요한 결과를 먼저 저장하세요. 일괄 인식을 시작할까요?'))return;
  working=true;render();if(editTimer)await saveNow();if(mode==='all'&&!await saveNow(true)){working=false;render();setMsg('자동 저장 실패 · 기존 결과 보호를 위해 전체 재인식을 중단했습니다.');return;}stop=false;follow=true;runStart=performance.now();runDone=0;runTotal=jobs.length;releasePreview();render();wakeOn();
  const old=Object.fromEntries(controls.map(k=>[k,$(k).type==='checkbox'?$(k).checked:$(k).value]));
  try{const check=performance.now();await inspectModel();const checkMs=performance.now()-check;if(!modelReady){setMsg('전체 설정에서 OCR 모델을 먼저 설치하세요.');return}batchVerified15=true;
   for(let j=0;j<jobs.length&&!stop;j++){const q=jobs[j];q.status='running';q.error='';touch(q);await saveNow();setMsg(`인식 중 ${j+1}/${jobs.length} · ${q.name}`);render();try{const r=await recognize(q);q.text=r.text;q.diagnostic=r.diagnostic;q.status='done';q.needsRerun=false;q.sourceChanged=false;q.settingsKey=C.signature(p,q);if(j===0)q.diagnostic.metadata.timing.batchModelCheckMs=checkMs}catch(e){q.status='failed';q.error=String(e.message||e).slice(0,500)}finally{resetRuntime()}
    runDone++;touch(q);const saved=await saveNow();if(!saved&&!saveBlocked){stop=true;setMsg('자동 저장 실패 · 현재 결과를 백업하세요.');}if(follow){selected=q.id;cropSide=p.pages.indexOf(q)%2?'even':'odd';windowStart=Math.floor(p.pages.indexOf(q)/40)*40}render();await new Promise(r=>setTimeout(r,0))
   }setMsg(saveFailed?'자동 저장 실패 · 현재 결과를 수동 백업하세요.':stop?'현재 페이지 처리 후 중단했습니다. 완료 페이지는 보존됩니다.':'일괄 인식 종료 · 실패 페이지는 따로 재시도하세요.');
  }catch(e){setMsg('일괄 인식 오류: '+e.message)}finally{for(const k of controls){const e=$(k);if(e.type==='checkbox')e.checked=old[k];else e.value=old[k]}batchVerified15=false;working=false;wakeOff();fillCrop();render();showPreview()}
 }
 get('batchReAll').onclick=()=>run('all');get('batchStart').onclick=()=>run('pending');get('batchRetry').onclick=()=>run('failed');get('batchReOCR').onclick=()=>run('selected');get('batchStop').onclick=()=>{stop=true;setMsg('현재 페이지 완료 후 중단합니다.');render()};
 function warnPartial(){const count=p.pages.filter(q=>q.status!=='done'||q.needsRerun).length;if(count&&!confirm(`미완료/재인식 대상 ${count}페이지가 있습니다. 현재 확보된 텍스트만 저장할까요?`))return false;const unresolved=p.pages.filter(q=>q.diagnostic?.metadata?.rubyMode==='separate'&&q.diagnostic.metadata.unresolvedRuby?.length).length;return !unresolved||confirm(`미확정 후리가나가 분리된 ${unresolved}페이지가 있습니다. 현재 본문 그대로 저장할까요?`)}
 get('batchTXT').onclick=()=>{if(warnPartial())download(C.stem(p)+'_'+p.pages.length+'p_원문.txt',C.joined(p),'text/plain;charset=utf-8')};
 get('batchBackup').onclick=()=>download(C.stem(p)+'_'+p.pages.length+'p_ocr_backup.json',JSON.stringify(C.backup(p),null,2),'application/json');
 get('batchReader').onclick=()=>{if(!warnPartial())return;try{download(C.stem(p)+'_'+p.pages.length+'p_원문.json',JSON.stringify(C.reader(p),null,2),'application/json')}catch(e){setMsg(e.message)}};
 get('batchDiagnostic').onclick=()=>{const q=page();if(q?.diagnostic){const m=q.diagnostic.metadata||{},prep=({original:'원본',gray:'회색조',contrast:'명암',binary:'흑백',adaptive:'적응형',background:'배경제거'})[m.preprocess]||'조건미상',name=C.stem({title:(m.sourceFile||q.name).replace(/\.[^.]+$/,''),author:'',pages:[]});download(`${name}_v${m.version||'0.14'}_${prep}_${m.requestedScale??'unknown'}x_진단.json`,JSON.stringify({...q.diagnostic,editedText:q.text},null,2),'application/json')}};
 get('batchRestore').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||changeLocked())return;adding=true;render();try{const next=C.restore(JSON.parse(await f.text()));if(p.pages.length&&!confirm('기존 작업을 이 백업으로 교체할까요? 현재 작업은 먼저 백업하세요.'))return;files.clear();checked16.clear();p=next;selected=p.pages[0]?.id||null;windowStart=0;settingsReady=true;fillSettings();setMsg('백업 복원 완료. 필요한 원본 이미지만 다시 올려 주세요.');saveNow(true)}catch(e){setMsg('복원 실패: '+e.message)}finally{adding=false;render();showPreview()}};
 fillSettings();switchSub('pages');render();
 (async()=>{try{const saved=await BatchStore15.load();if(saved){p=C.restore(saved);selected=p.pages[0]?.id||null;settingsReady=true;get('batchSaveState').textContent='이전 작업 자동 복원 · 원본 이미지 다시 연결';setMsg('이전 작업 자동 복원 완료. 필요한 원본을 다시 선택하세요.')}else get('batchSaveState').textContent='자동 저장 준비 완료'}catch(e){saveBlocked=true;get('batchSaveState').textContent='자동 저장 사용 불가: '+e.message+' · 수동 백업을 이용하세요.'}finally{booting=false;syncCropSide();fillSettings();render()}})();
})();
