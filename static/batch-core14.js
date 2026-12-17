'use strict';
const BatchCore14=(()=>{
 const FORMAT='novel-ocr-project-v1', clone=x=>JSON.parse(JSON.stringify(x)), full=()=>({x:0,y:0,w:1,h:1});
 const collator=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
 const defaults={prep:'background',hint:'ja',zoom:'1',direction:'vertical',layoutMode:'single',rubyMode:'separate',indent:true,autoSymbols09:true,autoRuby10:true};
 const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 const project=()=>({format:FORMAT,title:'',author:'',join:'auto',sort:'asc',crop:full(),cropMode:'common',oddCrop:full(),evenCrop:full(),wake:true,settings:{...defaults},pages:[]});
 function validCrop(c){return c&&['x','y','w','h'].every(k=>Number.isFinite(c[k]))&&c.x>=0&&c.y>=0&&c.w>0&&c.h>0&&c.x+c.w<=1.0000001&&c.y+c.h<=1.0000001}
 function effectiveCrop(p,q){return p.cropMode==='split'?(p.pages.indexOf(q)%2===0?p.oddCrop:p.evenCrop):p.crop}
 function signature(p,q){return JSON.stringify([effectiveCrop(p,q),p.settings])}
 function stale(p){for(const q of p.pages)if(q.diagnostic){q.needsRerun=!!q.sourceChanged||!!q.settingsKey&&q.settingsKey!==signature(p,q);}}
 function pixels(c,w,h){if(!validCrop(c)||w<5||h<5)throw Error('영역 또는 이미지 크기가 올바르지 않습니다.');let x=Math.min(w-5,Math.max(0,Math.round(c.x*w))),y=Math.min(h-5,Math.max(0,Math.round(c.y*h)));return {x,y,w:Math.max(5,Math.min(w-x,Math.round((c.x+c.w)*w)-x)),h:Math.max(5,Math.min(h-y,Math.round((c.y+c.h)*h)-y))}}
 function sort(p,mode=p.sort){p.sort=mode;if(mode==='asc'||mode==='desc')p.pages.sort((a,b)=>(mode==='asc'?1:-1)*collator.compare(a.name,b.name)||a.order-b.order);else if(mode==='upload')p.pages.sort((a,b)=>a.order-b.order)}
 function move(p,pageId,pos){const i=p.pages.findIndex(q=>q.id===pageId);if(i<0)return;const [q]=p.pages.splice(i,1);p.pages.splice(Math.max(0,Math.min(p.pages.length,pos)),0,q);p.sort='manual'}
 // Move selected pages as a contiguous block, preserving their current relative order.
 // pos is the final zero-based index of the first selected page, not an index before removal.
 function moveMany(p,ids,pos){const set=new Set(ids),block=p.pages.filter(q=>set.has(q.id)),rest=p.pages.filter(q=>!set.has(q.id));if(!block.length||!Number.isInteger(pos)||pos<0||pos>rest.length)return false;p.pages=[...rest.slice(0,pos),...block,...rest.slice(pos)];p.sort='manual';return true}
 function cropChanges(p,next){return next.pages.filter(q=>p.pages.includes(q)&&JSON.stringify(effectiveCrop(p,q))!==JSON.stringify(effectiveCrop(next,q))).length}
 function newPage(f,hash,order){return {id:id(),name:f.name,size:f.size,hash,order,status:'pending',text:'',diagnostic:null,error:'',needsRerun:false,settingsKey:null,sourceChanged:false}}
 function match(p,f,h,connected){const candidates=p.pages.filter(q=>q.hash===h&&q.size===f.size);return candidates.find(q=>!connected.has(q.id)&&q.name===f.name)||candidates.find(q=>!connected.has(q.id))||null}
 function joined(p){let text='',prev=null;for(const q of p.pages){if(q.status!=='done'&&q.diagnostic===null){prev=null;continue}const s=q.text;if(!s.trim())continue;if(!text){text=s;prev=q;continue}
  // Preserve interior newlines and leading indentation. Do not merge across missing pages.
  const left=text.replace(/[\r\n]+$/,''),right=s.replace(/^[\r\n]+/,'');
  const terminal=/[。！？!?…」』）)”’\.][」』）)”’]*$/u.test(left.trimEnd()),start=/^[\s　]*[「『]/u.test(right);
  let sep=!prev||p.join==='page'?'\n\n':p.join==='continuous'?'':terminal||start?'\n\n':/[A-Za-z0-9]$/.test(left)&&/^[A-Za-z0-9]/.test(right)?' ':'';
  text=left+sep+right;prev=q;
 }return text}
 function title(p){return p.title.trim()||p.pages[0]?.name.replace(/\.[^.]+$/,'')||'제목없음'}
 function safe(s){return s.replace(/[\\/:*?"<>|\x00-\x1f\x7f]/g,'_').trim().slice(0,160)||'제목없음'}
 function stem(p){return safe([title(p),p.author.trim()].filter(Boolean).join('_'))}
 function timestamp(d=new Date()){const pad=n=>String(n).padStart(2,'0');return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'_'+pad(d.getHours())+pad(d.getMinutes())}
 function reader(p){const text=joined(p),t=title(p);if(!text.trim())throw Error('저장할 본문이 없습니다.');if(text.length>2000000)throw Error('Reader 회차 길이 제한(200만 자) 초과');const data={format:'novel-reader-extract-v9',title:t,author:p.author.trim(),site:'Novel OCR',url:'',chapters:[{number:1,title:t,text,selected:true}]};if(new Blob([JSON.stringify(data,null,2)]).size>12000000)throw Error('Reader 파일 크기 제한 초과');return data}
 function backup(p){return {...clone(p),savedAt:new Date().toISOString(),combinedText:joined(p)}}
 function restore(d){
  if(!d||d.format!==FORMAT||!Array.isArray(d.pages)||!validCrop(d.crop))throw Error('Novel OCR 작업 백업 형식이 아닙니다.');
  if(typeof d.title!=='string'||typeof d.author!=='string'||!['auto','continuous','page'].includes(d.join)||!['asc','desc','manual','upload'].includes(d.sort))throw Error('백업 작품 정보 또는 정렬 설정 오류');
  const p=project();Object.assign(p,{title:d.title,author:d.author,join:d.join,sort:d.sort,crop:clone(d.crop),cropMode:d.cropMode==='split'?'split':'common',oddCrop:validCrop(d.oddCrop)?clone(d.oddCrop):clone(d.crop),evenCrop:validCrop(d.evenCrop)?clone(d.evenCrop):clone(d.crop),wake:d.wake!==false});
  const choices={prep:['original','gray','contrast','binary','adaptive','background'],hint:['ja','','en','ko','zh'],zoom:['1','2','3','4'],direction:['vertical','horizontal'],layoutMode:['single','tier','spread','spread-tier','auto'],rubyMode:['keep','separate']};
  for(const [k,v] of Object.entries(defaults)){const x=d.settings?.[k];if(typeof v==='boolean'){if(typeof x!=='boolean')throw Error('백업 설정 오류: '+k)}else if(!choices[k].includes(x))throw Error('백업 설정 오류: '+k);p.settings[k]=x}
  const ids=new Set();p.pages=d.pages.map((q,i)=>{if(!q||typeof q.id!=='string'||!q.id||ids.has(q.id)||typeof q.name!=='string'||!Number.isSafeInteger(q.size)||q.size<0||!/^[a-f0-9]{64}$/.test(q.hash)||typeof q.text!=='string'||!['pending','running','done','failed'].includes(q.status))throw Error('잘못된 페이지 '+(i+1));ids.add(q.id);
   if(q.diagnostic!=null&&(q.diagnostic.format!=='novel-ocr-diagnostic-v03'||typeof q.diagnostic.raw!=='object'||!q.diagnostic.raw))throw Error('잘못된 진단 데이터 '+(i+1));
   return {id:q.id,name:q.name,size:q.size,hash:q.hash,order:Number.isSafeInteger(q.order)?q.order:i,status:q.status==='running'?'pending':q.status,text:q.text,diagnostic:q.diagnostic??null,error:typeof q.error==='string'?q.error:'',needsRerun:!!q.needsRerun,settingsKey:typeof q.settingsKey==='string'?q.settingsKey:null,sourceChanged:!!q.sourceChanged||(!!q.needsRerun&&!q.settingsKey)};
  });for(const q of p.pages)if(q.diagnostic&&!q.settingsKey)q.settingsKey=signature(p,q);return p;
 }
 async function hash(f){if(!globalThis.crypto?.subtle)throw Error('HTTPS 환경에서 이미지 해시 확인이 필요합니다.');const b=await crypto.subtle.digest('SHA-256',await f.arrayBuffer());return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')}
 return {project,full,validCrop,effectiveCrop,signature,stale,pixels,sort,move,moveMany,cropChanges,newPage,match,joined,title,stem,timestamp,reader,backup,restore,hash,defaults};
})();
if(typeof module!=='undefined')module.exports=BatchCore14;
