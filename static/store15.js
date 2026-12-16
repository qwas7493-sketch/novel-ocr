'use strict';
// Single project, incremental records. Commit metadata and affected pages atomically.
const BatchStore15=(()=>{
 const DB='novel-ocr-work-v015', clone=x=>JSON.parse(JSON.stringify(x));
 let dbPromise,revision=0,queue=Promise.resolve(),needsRepair=false;
 function open(){if(!globalThis.indexedDB)return Promise.reject(Error('IndexedDB 미지원'));return dbPromise??=new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{r.result.createObjectStore('meta');r.result.createObjectStore('pages',{keyPath:'id'})};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('다른 탭에서 저장소 사용 중'))})}
 async function load(){const db=await open();return new Promise((resolve,reject)=>{const t=db.transaction(['meta','pages'],'readonly'),m=t.objectStore('meta').get('project'),a=t.objectStore('pages').getAll();t.oncomplete=()=>{if(!m.result){revision=0;resolve(null);return}const {rev,ids,project}=m.result,map=new Map(a.result.map(q=>[q.id,q]));revision=rev;const pages=ids.map(id=>map.get(id));if(pages.some(q=>!q)){reject(Error('자동 저장 페이지 누락'));return}resolve({...project,pages})};t.onabort=t.onerror=()=>reject(t.error||Error('복원 실패'))})}
 function save(p,dirty=[],deleted=[],replace=false){
  const {pages,...project}=p,meta=clone(project),ids=pages.map(q=>q.id),wanted=new Set(dirty),rows=clone(replace?pages:pages.filter(q=>wanted.has(q.id))),removed=[...deleted];
  const job=async()=>{if(needsRepair&&!replace)throw Error("이전 저장 실패 · 전체 저장 재시도 필요");const db=await open();return new Promise((resolve,reject)=>{const t=db.transaction(['meta','pages'],'readwrite'),m=t.objectStore('meta'),ps=t.objectStore('pages'),r=m.get('project');let conflict=false;r.onsuccess=()=>{if((r.result?.rev||0)!==revision){conflict=true;t.abort();return}if(replace)ps.clear();for(const id of removed)ps.delete(id);for(const q of rows)ps.put(q);m.put({rev:revision+1,ids,project:meta},'project')};t.oncomplete=()=>{revision++;needsRepair=false;resolve(revision)};t.onabort=t.onerror=()=>reject(conflict?Error('다른 탭에서 작업이 변경되었습니다. 새로고침 후 다시 시도하세요.'):t.error||Error('자동 저장 실패'))})};
  const next=queue.then(job);queue=next.catch(()=>{needsRepair=true});return next;
 }
 return {load,save};
})();
