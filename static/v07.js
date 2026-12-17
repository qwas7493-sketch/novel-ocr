'use strict';
let retryCandidate=null;
const editHistory=[];
function editRegion(i,text){editHistory.push({base,id:i.id,old:i.text,next:text});i.text=text;$('undoRegionEdit').disabled=false;}
$('undoRegionEdit').onclick=()=>{const e=editHistory.at(-1),i=e&&lines.find(x=>x.id===e.id);if(busy||!e||e.base!==base||!i||i.text!==e.next||!preserve())return;editHistory.pop();i.text=e.old;$('undoRegionEdit').disabled=!editHistory.some(x=>x.base===base);refresh(true)};
const restore07=restore, refresh07=refresh;
// Paragraph boundaries are inferred from geometry, not invented punctuation.
function paragraphGroup(g,dir,unit,indent){
 const v=dir==='vertical', start=Math.min(...g.map(i=>v?i.y:i.x));
 const end=Math.max(...g.map(i=>v?i.y+i.h:i.x+i.w));
 let out='',prev=null;
 for(const i of g){
  const pos=v?i.y:i.x, prevEnd=prev?(v?prev.y+prev.h:prev.x+prev.w):0;
  const same=prev&&Math.abs((v?i.x+i.w/2:i.y+i.h/2)-(v?prev.x+prev.w/2:prev.y+prev.h/2))<unit*.45;
  const ind=pos-start, short=prev&&end-prevEnd>unit*1.5;
  const dialogue=/^[「『]/.test(i.text), closed=prev&&/[」』]$/.test(prev.text);
  const wrap=!v&&prev&&!same&&prevEnd>=end-unit*1.5&&ind<unit*.65&&!dialogue&&!/[。！？!?」』]$/.test(prev.text);
  const para=prev&&!same&&(dialogue||closed||(indent&&ind>unit*.65&&ind<unit*3)||(v&&short));
  out+=(prev&&!same&&!wrap?(para?'\n\n':v?'':'\n'):'')+i.text;prev=i;
 }return out;
}
restore=function(items,dir,indent){if(!base||!items.length)return restore07(items,dir,indent);const a=arrangeV06(items,dir);if(dir==='vertical'&&$('rubyMode').value==='keep'&&a.ruby.size)return restore07(items,dir,indent);const mode=$('layoutMode').value;if(dir!=='vertical'||!['tier','auto','spread-tier'].includes(mode))return a.groups.map(g=>paragraphGroup(g,dir,a.unit,indent)).filter(Boolean).join('\n\n');let result='',previous=null;for(const g of a.groups){const text=paragraphGroup(g,dir,a.unit,indent);if(!text)continue;const body=g.filter(i=>!a.ruby.has(i.id)),samePage=!a.pageCut||previous&&body.length&&previous.every(i=>((i.x+i.w/2)>=a.pageCut)===((body[0].x+body[0].w/2)>=a.pageCut));const joins=previous&&samePage&&Quality16.joinTier(previous,body,a.unit);result+=(result&&!joins?'\n\n':'')+text;previous=body;}return result};
function rankLabels(){const a=arrangeV06(active(),$('direction').value);const ranks=new Map(a.groups.flat().map((i,j)=>[i.id,String(j+1)]));for(const o of $('retryRegion').options){const i=lines.find(x=>x.id===Number(o.value));if(i)o.textContent=`${ranks.get(i.id)||'R'} · ID ${i.id+1} · ${i.text.slice(0,35)}`}}
refresh=function(force=false){refresh07(force);if(base&&localMode)rankLabels();if(editHistory.length&&editHistory.at(-1).base!==base){editHistory.length=0;$('undoRegionEdit').disabled=true;}if(retryCandidate&&retryCandidate.base!==base){retryCandidate=null;$('retryApply').disabled=true;}$('quoteList').replaceChildren();};
$('retryRegion').addEventListener('change',()=>{retryCandidate=null;$('retryApply').disabled=true});
$('retryApply').onclick=()=>{const c=retryCandidate,i=c&&lines.find(x=>x.id===c.id);if(busy||!c||c.base!==base||!i||i.text!==c.old||!preserve())return;editRegion(i,c.text);retryCandidate=null;$('retryApply').disabled=true;refresh(true)};
// Look for sparse right-angle strokes at the ends of vertical text boxes.
// This intentionally yields review candidates, not an OCR replacement.
function cornerCandidates(data,w,h){
 const ink=(x,y)=>{const j=(y*w+x)*4;return data[j+3]>100&&(data[j]*.299+data[j+1]*.587+data[j+2]*.114)<135};
 const seen=new Uint8Array(w*h), comps=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let k=y*w+x;if(seen[k]||!ink(x,y))continue;seen[k]=1;const q=[k];let l=x,r=x,t=y,b=y;for(let n=0;n<q.length;n++){let a=q[n],xx=a%w,yy=Math.floor(a/w);l=Math.min(l,xx);r=Math.max(r,xx);t=Math.min(t,yy);b=Math.max(b,yy);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let X=xx+dx,Y=yy+dy,j=Y*w+X;if(X>=0&&X<w&&Y>=0&&Y<h&&!seen[j]&&ink(X,Y)){seen[j]=1;q.push(j)}}}const cw=r-l+1,ch=b-t+1;if(cw<3||ch<3||cw>w*.95||ch>h*.85||cw/ch<.22||cw/ch>4)continue;const density=q.length/(cw*ch);if(density>.65||density<.06)continue;const count=(side)=>q.filter(a=>{const X=a%w,Y=Math.floor(a/w);return side===0?Y<=t+Math.max(1,ch*.2):side===1?Y>=b-Math.max(1,ch*.2):side===2?X<=l+Math.max(1,cw*.2):X>=r-Math.max(1,cw*.2)}).length/q.length;const a=[0,1,2,3].map(count);if(Math.max(a[0],a[1])>.36&&Math.max(a[2],a[3])>.36)comps.push({x:l,y:t,w:cw,h:ch});}
 return comps;
}
$('quoteScan').onclick=()=>{const list=$('quoteList');list.replaceChildren();if(!base||!runImage||!localMode||$('direction').value!=='vertical'){list.textContent='세로쓰기 OCR 이미지가 필요합니다.';return}const a=arrangeV06(active(),'vertical'),ctx=runImage.getContext?.('2d',{willReadFrequently:true});if(!ctx){list.textContent='인식 이미지에 접근할 수 없습니다.';return}let count=0;for(const i of a.groups.flat().filter(i=>!a.ruby.has(i.id))){for(const side of ['start','end']){if(side==='start'&&/^[「『]/.test(i.text)||side==='end'&&/[」』]$/.test(i.text))continue;const u=Math.max(8,i.w),x=Math.max(0,Math.floor(i.x-u*.1)),y=Math.max(0,Math.floor(side==='start'?i.y-u*.9:i.y+i.h-u*.8)),w=Math.min(runImage.width-x,Math.ceil(i.w+u*.2)),h=Math.min(runImage.height-y,Math.ceil(u*1.8));if(w<4||h<4)continue;const pixels=ctx.getImageData(x,y,w,h);if(!cornerCandidates(pixels.data,w,h).length)continue;count++;const row=document.createElement('div'),c=document.createElement('canvas');c.width=w;c.height=h;c.style.cssText='width:90px;max-height:160px;object-fit:contain';c.getContext('2d').putImageData(pixels,0,0);const label=document.createElement('p');label.textContent=`ID ${i.id+1} · ${side==='start'?'시작':'끝'} · ${i.text.slice(0,45)} · 모양 후보 (원본 확인)`;row.append(label,c);for(const mark of side==='start'?['「','『']:['」','』']){const b=document.createElement('button');b.textContent=mark+' 삽입';b.onclick=()=>{if(busy||!lines.includes(i)||!preserve())return;editRegion(i,side==='start'?mark+i.text:i.text+mark);refresh(true);$('quoteScan').click()};row.append(b)}const skip=document.createElement('button');skip.textContent='무시';skip.onclick=()=>row.remove();row.append(skip);list.append(row)}}if(!count)list.textContent='후보 없음. 인용부호가 없다는 뜻은 아닙니다.'};
