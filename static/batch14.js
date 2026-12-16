'use strict';
(()=>{
 const C=BatchCore14, get=id=>document.getElementById(id), files=new Map();let p=C.project(),selected=null,working=false,stop=false,adding=false,viewToken=0,loaded=null,follow=true,windowStart=0,settingsReady=false;
 const originalRun=$('run').onclick, originalTab=tab;
 const batch=get('batch14'), panel=get('batchPageList'), cv=get('batchPreview'), ctx=cv.getContext('2d');
 const controls=['prep','hint','zoom','direction','layoutMode','rubyMode','indent','autoSymbols09','autoRuby10'];
 const changeLocked=()=>working||adding||busy||modelBusy;
 const page=()=>p.pages.find(q=>q.id===selected);
 const setMsg=s=>get('batchMsg').textContent=s;
 function view(which){if(changeLocked())return;originalTab(which==='settings');batch.classList.toggle('hidden',which!=='batch');if(which==='batch'){$('work').classList.add('hidden');$('workTab').classList.remove('primary');$('settingsTab').classList.remove('primary');get('batchTab').classList.add('primary');if(!settingsReady){readSingleSettings();fillSettings();settingsReady=true}render();showPreview()}else{get('batchTab').classList.remove('primary');releasePreview()}}
 $('workTab').onclick=()=>view('single');$('settingsTab').onclick=()=>view('settings');get('batchTab').onclick=()=>view('batch');
 // The original model-install warning may switch tabs itself; batch calls the installed model only.
 function readSingleSettings(){for(const k of controls){let e=$(k);p.settings[k]=e.type==='checkbox'?e.checked:e.value}}
 for(const k of controls){const old=$(k),e=old.cloneNode(true);e.id='batch_'+k;e.removeAttribute('name');const label=document.createElement('label');label.textContent=({prep:'전처리',hint:'언어',zoom:'확대',direction:'쓰기 방향',layoutMode:'페이지 구조',rubyMode:'후리가나',indent:'문단 추정',autoSymbols09:'기호·작은 가나·장음 자동 복원',autoRuby10:'일반 후리가나 자동 분리'})[k];label.append(e);get('batchSettings').append(label);e.onchange=()=>{p.settings[k]=e.type==='checkbox'?e.checked:e.value}}
 function fillSettings(){for(const k of controls){const e=get('batch_'+k);if(e.type==='checkbox')e.checked=p.settings[k];else e.value=p.settings[k]}get('batchTitle').value=p.title;get('batchAuthor').value=p.author;get('batchJoin').value=p.join;get('batchSort').value=p.sort;fillCrop()}
 function fillCrop(){for(const k of ['x','y','w','h'])get('batchCrop'+k).value=Number((p.crop[k]*100).toFixed(4))}
 function cropFromFields(){const c=Object.fromEntries(['x','y','w','h'].map(k=>[k,Number(get('batchCrop'+k).value)/100]));if(!C.validCrop(c)){setMsg('영역은 0~100% 안에 있어야 합니다.');fillCrop();return}p.crop=c;fillCrop();drawPreview()}
 get('batchCropApply').onclick=cropFromFields;get('batchCropReset').onclick=()=>{p.crop=C.full();fillCrop();drawPreview()};
 function releasePreview(){viewToken++;loaded?.close();loaded=null;cv.width=cv.height=1;get('batchPreviewLabel').textContent='이미지를 연결한 페이지를 선택하세요.'}
 function drawPreview(){if(!loaded||working||adding)return;const w=cv.width,h=cv.height;ctx.drawImage(loaded,0,0,w,h);const c=p.crop;ctx.fillStyle='rgba(20,25,35,.45)';ctx.fillRect(0,0,w,h);ctx.drawImage(loaded,c.x*loaded.width,c.y*loaded.height,c.w*loaded.width,c.h*loaded.height,c.x*w,c.y*h,c.w*w,c.h*h);ctx.strokeStyle='#3895ff';ctx.lineWidth=2;ctx.strokeRect(c.x*w,c.y*h,c.w*w,c.h*h)}
 async function showPreview(){releasePreview();const q=page(),f=q&&files.get(q.id);if(!f||working||adding)return;const t=viewToken;try{const b=await createImageBitmap(f);if(t!==viewToken){b.close();return}if(b.width*b.height>25e6){b.close();throw Error('2500만 픽셀 초과')};loaded=b;const s=Math.min(1,700/b.width,500/b.height);cv.width=Math.max(1,Math.round(b.width*s));cv.height=Math.max(1,Math.round(b.height*s));get('batchPreviewLabel').textContent=q.name+' · '+b.width+'×'+b.height+' · 드래그로 공통 영역 지정';drawPreview()}catch(e){if(t===viewToken)get('batchPreviewLabel').textContent='미리보기 실패: '+e.message}}
 let dragStart=null;function point(e){const r=cv.getBoundingClientRect();return {x:Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y:Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))}}
 cv.onpointerdown=e=>{if(!loaded||changeLocked())return;dragStart=point(e);cv.setPointerCapture(e.pointerId)};cv.onpointercancel=()=>{dragStart=null};cv.onpointerup=e=>{if(!dragStart||!loaded||changeLocked()){dragStart=null;return}const a=dragStart,b=point(e);dragStart=null;const c={x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)};if(c.w>=.005&&c.h>=.005&&C.validCrop(c)){p.crop=c;fillCrop();drawPreview()}};
 const statusLabel=q=>({pending:'대기',running:'인식 중',done:'완료',failed:'실패'})[q.status]+(q.needsRerun?' · 재인식 필요':'')+(files.has(q.id)?'':' · 이미지 미연결');
 function choose(id,user=true){selected=id;if(user)follow=false;const ix=p.pages.findIndex(q=>q.id===id);if(ix>=0)windowStart=Math.floor(ix/40)*40;render();if(!working)showPreview()}
 function render(){
  const q=page(),count=p.pages.length,done=p.pages.filter(x=>x.status==='done').length,failed=p.pages.filter(x=>x.status==='failed').length,n=files.size;
  get('batchProgress').max=Math.max(count,1);get('batchProgress').value=done;get('batchStats').textContent=`완료 ${done}/${count} · 실패 ${failed} · 이미지 연결 ${n}/${count}`;
  get('batchSort').value=p.sort;windowStart=Math.max(0,Math.min(windowStart,Math.floor(Math.max(count-1,0)/40)*40));
  panel.replaceChildren();p.pages.slice(windowStart,windowStart+40).forEach((x,j)=>{const b=document.createElement('button');b.type='button';b.className='batchPage14'+(x.id===selected?' current14':'');const a=document.createElement('strong');a.textContent=(windowStart+j+1)+'. '+x.name;const s=document.createElement('small');s.textContent=statusLabel(x);b.append(a,s);b.onclick=()=>choose(x.id);panel.append(b)});
  get('batchListRange').textContent=count?`${windowStart+1}–${Math.min(count,windowStart+40)} / ${count}`:'이미지 없음';get('batchPrevList').disabled=windowStart===0;get('batchNextList').disabled=windowStart+40>=count;
  const editor=get('batchText');if(editor.dataset.page!==q?.id||document.activeElement!==editor){editor.value=q?.text||'';editor.dataset.page=q?.id||''}editor.disabled=!q||q.status==='running'||(q.status!=='done'&&!q.diagnostic);
  get('batchPageName').textContent=q?`${p.pages.indexOf(q)+1}. ${q.name} · ${statusLabel(q)}`:'페이지 선택';get('batchPageError').textContent=q?.error||'';
  const locked=changeLocked();for(const id of ['batchFiles','batchReplace','batchDelete','batchMove','batchCropApply','batchCropReset','batchSort','batchRestore','batchNew','batchInsert','batchStart','batchRetry','batchReOCR','batchTab','workTab','settingsTab','batchUseSingle',...controls.map(k=>'batch_'+k),...['x','y','w','h'].map(k=>'batchCrop'+k)])get(id).disabled=locked;
  for(const id of ['batchReplace','batchDelete','batchMove','batchReOCR'])get(id).disabled=locked||!q;
  get('batchReOCR').disabled=locked||!q||!files.has(q.id);
  get('batchStart').disabled=locked||!p.pages.some(x=>files.has(x.id)&&(x.status==='pending'||x.needsRerun&&x.status!=='failed'));
  get('batchRetry').disabled=locked||!p.pages.some(x=>x.status==='failed'&&files.has(x.id));get('batchStop').disabled=!working||stop;
  get('batchDiagnostic').disabled=!q?.diagnostic;get('batchTXT').disabled=get('batchReader').disabled=!p.pages.some(x=>(x.status==='done'||x.diagnostic)&&x.text.trim());get('batchBackup').disabled=!count;
 }
 get('batchText').oninput=e=>{const q=page();if(q&&q.status!=='running'){q.text=e.target.value;follow=false;get('batchTXT').disabled=get('batchReader').disabled=!p.pages.some(x=>(x.status==='done'||x.diagnostic)&&x.text.trim())}};
 get('batchTitle').oninput=e=>p.title=e.target.value;get('batchAuthor').oninput=e=>p.author=e.target.value;get('batchJoin').onchange=e=>p.join=e.target.value;
 get('batchSort').onchange=e=>{C.sort(p,e.target.value);render()};get('batchPrevList').onclick=()=>{windowStart-=40;render()};get('batchNextList').onclick=()=>{windowStart+=40;render()};
 get('batchGo').onclick=()=>{const q=p.pages[Number(get('batchNumber').value)-1];if(q)choose(q.id)};
 get('batchMove').onclick=()=>{const q=page(),n=Number(get('batchNumber').value);if(q&&Number.isInteger(n)&&n>=1&&n<=p.pages.length){C.move(p,q.id,n-1);choose(q.id)}else setMsg('이동할 페이지 번호를 입력하세요.')};
 get('batchDelete').onclick=()=>{const q=page();if(!q||!confirm(q.name+' 페이지를 삭제할까요? 인식 결과도 제거됩니다.'))return;const i=p.pages.indexOf(q);files.delete(q.id);p.pages.splice(i,1);choose(p.pages[Math.min(i,p.pages.length-1)]?.id||null)};
 get('batchUseSingle').onclick=()=>{readSingleSettings();fillSettings();setMsg('단일 OCR 설정을 가져왔습니다.')};
 get('batchNew').onclick=()=>{if(p.pages.length&&!confirm('현재 작업을 비우시겠습니까? 먼저 JSON으로 백업하세요.'))return;files.clear();p=C.project();selected=null;windowStart=0;fillSettings();render();showPreview()};
 async function add(list,insert=false,replaceId=null){
  if(changeLocked()||!list.length)return;adding=true;releasePreview();render();let linked=0,created=0,skipped=0,errs=0;let order=p.pages.reduce((n,q)=>Math.max(n,q.order),-1)+1,insertAt=p.pages.findIndex(q=>q.id===selected)+1;
  try{for(const f of list){try{if(!/\.(png|jpe?g|webp)$/i.test(f.name)&&!/^image\/(png|jpeg|webp)$/.test(f.type))throw Error('지원하지 않는 이미지');setMsg(`이미지 확인 중 · ${linked+created+skipped+errs+1}/${list.length}`);const h=await C.hash(f);
   if(replaceId){const q=p.pages.find(x=>x.id===replaceId);if(!q)break;if(q.hash!==h&&!confirm('이미지 내용이 다릅니다. 기존 텍스트는 유지하고 재인식 대상으로 지정할까요?'))break;const changed=q.hash!==h;Object.assign(q,{name:f.name,size:f.size,hash:h});if(changed)q.needsRerun=true;files.set(q.id,f);linked++;break}
   const match=C.match(p,f,h,files);if(match){files.set(match.id,f);linked++;continue}
   if(!insert&&p.pages.some(q=>q.hash===h&&q.size===f.size)){skipped++;continue}
   const same=p.pages.filter(q=>q.name===f.name&&q.hash!==h);
   if(!insert&&same.length===1&&confirm(f.name+' 파일명이 같지만 내용이 다릅니다. 기존 페이지 이미지를 교체할까요? (취소: 신규 페이지 추가)')){const q=same[0];Object.assign(q,{name:f.name,size:f.size,hash:h,needsRerun:true});files.set(q.id,f);linked++;continue}
   const q=C.newPage(f,h,order++);files.set(q.id,f);if(insert){p.pages.splice(insertAt++,0,q);p.sort='manual'}else p.pages.push(q);created++;
  }catch(e){errs++;setMsg(e.message)}}
  if(!insert&&!replaceId)C.sort(p);
  if(!page())selected=p.pages[0]?.id||null;setMsg(`연결 ${linked} · 추가 ${created} · 중복 건너뜀 ${skipped} · 오류 ${errs}`);
  }finally{adding=false;render();showPreview()}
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
  resetRuntime();const b=await createImageBitmap(f);image=b;if(b.width*b.height>25e6)throw Error('2500만 픽셀 초과');
  imageName10=q.name;source.width=overlay.width=b.width;source.height=overlay.height=b.height;source.getContext('2d').drawImage(b,0,0);
  rect=C.pixels(p.crop,b.width,b.height);for(const k of controls){const e=$(k);if(e.type==='checkbox')e.checked=p.settings[k];else e.value=p.settings[k]}update();if(previewError)throw Error($('status').textContent);
  await originalRun();if(!base||!rawData)throw Error($('status').textContent||'OCR 실패');
  const diag=getDiagnostic();if(!diag?.raw)throw Error('진단 데이터 생성 실패');
  return {text:$('result').value,diagnostic:diag};
 }
 async function run(mode){
  if(changeLocked())return;
  if(engine!=='paddle'){setMsg('일괄 OCR은 무료 로컬 PaddleOCR 전용입니다. 전체 설정에서 엔진을 선택하세요.');return}
  const jobs=p.pages.filter(q=>files.has(q.id)&&(mode==='selected'?q.id===selected:mode==='failed'?q.status==='failed':q.status!=='failed'&&(q.status==='pending'||q.needsRerun)));
  if(!jobs.length)return;
  if(mode==='selected'&&page()?.text&&!confirm('선택 페이지를 다시 인식합니다. 성공 시 기존 수정 텍스트를 교체합니다. 계속할까요?'))return;
  if(mode!=='selected'&&jobs.some(q=>q.text)&&!confirm('재인식 대상 페이지의 기존 텍스트는 성공 시 교체됩니다. 계속할까요?'))return;
  if((image||base||$('result').value)&&!confirm('단일 OCR의 현재 화면은 비워집니다. 필요한 결과를 먼저 저장하세요. 일괄 인식을 시작할까요?'))return;
  working=true;stop=false;follow=true;releasePreview();render();
  const old=Object.fromEntries(controls.map(k=>[k,$(k).type==='checkbox'?$(k).checked:$(k).value]));
  try{await inspectModel();if(!modelReady){setMsg('전체 설정에서 OCR 모델을 먼저 설치하세요.');return}
   for(let j=0;j<jobs.length&&!stop;j++){const q=jobs[j];q.status='running';q.error='';setMsg(`인식 중 ${j+1}/${jobs.length} · ${q.name}`);render();try{const r=await recognize(q);q.text=r.text;q.diagnostic=r.diagnostic;q.status='done';q.needsRerun=false}catch(e){q.status='failed';q.error=String(e.message||e).slice(0,500)}finally{resetRuntime()}
    if(follow){selected=q.id;windowStart=Math.floor(p.pages.indexOf(q)/40)*40}render();await new Promise(r=>setTimeout(r,0))
   }setMsg(stop?'현재 페이지 처리 후 중단했습니다. 완료 페이지는 보존됩니다.':'일괄 인식 종료 · 실패 페이지는 따로 재시도하세요.');
  }catch(e){setMsg('일괄 인식 오류: '+e.message)}finally{for(const k of controls){const e=$(k);if(e.type==='checkbox')e.checked=old[k];else e.value=old[k]}working=false;render();showPreview()}
 }
 get('batchStart').onclick=()=>run('pending');get('batchRetry').onclick=()=>run('failed');get('batchReOCR').onclick=()=>run('selected');get('batchStop').onclick=()=>{stop=true;setMsg('현재 페이지 완료 후 중단합니다.');render()};
 function warnPartial(){const count=p.pages.filter(q=>q.status!=='done'||q.needsRerun).length;if(count&&!confirm(`미완료/재인식 대상 ${count}페이지가 있습니다. 현재 확보된 텍스트만 저장할까요?`))return false;const unresolved=p.pages.filter(q=>q.diagnostic?.metadata?.rubyMode==='separate'&&q.diagnostic.metadata.unresolvedRuby?.length).length;return !unresolved||confirm(`미확정 후리가나가 분리된 ${unresolved}페이지가 있습니다. 현재 본문 그대로 저장할까요?`)}
 get('batchTXT').onclick=()=>{if(warnPartial())download(C.stem(p)+'_원문.txt',C.joined(p),'text/plain;charset=utf-8')};
 get('batchBackup').onclick=()=>download(C.stem(p)+'_ocr_backup_'+C.timestamp()+'.json',JSON.stringify(C.backup(p),null,2),'application/json');
 get('batchReader').onclick=()=>{if(!warnPartial())return;try{download(C.stem(p)+'_원문.json',JSON.stringify(C.reader(p),null,2),'application/json')}catch(e){setMsg(e.message)}};
 get('batchDiagnostic').onclick=()=>{const q=page();if(q?.diagnostic){const m=q.diagnostic.metadata||{},prep=({original:'원본',gray:'회색조',contrast:'명암',binary:'흑백',adaptive:'적응형',background:'배경제거'})[m.preprocess]||'조건미상',name=C.stem({title:(m.sourceFile||q.name).replace(/\.[^.]+$/,''),author:'',pages:[]});download(`${name}_v${m.version||'0.14'}_${prep}_${m.requestedScale??'unknown'}x_진단.json`,JSON.stringify({...q.diagnostic,editedText:q.text},null,2),'application/json')}};
 get('batchRestore').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||changeLocked())return;adding=true;render();try{const next=C.restore(JSON.parse(await f.text()));if(p.pages.length&&!confirm('기존 작업을 이 백업으로 교체할까요? 현재 작업은 먼저 백업하세요.'))return;files.clear();p=next;selected=p.pages[0]?.id||null;windowStart=0;settingsReady=true;fillSettings();setMsg('백업 복원 완료. 필요한 원본 이미지만 다시 올려 주세요.')}catch(e){setMsg('복원 실패: '+e.message)}finally{adding=false;render();showPreview()}};
 fillSettings();render();
})();
