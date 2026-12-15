'use strict';
// Pure layout analysis. Coordinates remain in the original OCR image space.
function analyzeLayout(items,dir,mode,width,height){
 const vertical=dir==='vertical';
 const median=a=>{const s=[...a].sort((a,b)=>a-b);return s[Math.floor(s.length/2)]||20};
 const unit=median(items.filter(i=>vertical?i.h>i.w*3:i.w>i.h*3).map(i=>vertical?i.w:i.h));
 const cx=i=>i.x+i.w/2,cy=i=>i.y+i.h/2;
 const overlap=(a,b)=>Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
 const ruby=new Map();
 if(vertical)for(const a of items){if(a.w>unit*.92)continue;const candidates=items.filter(b=>b!==a&&b.w>=unit*.8&&b.h>=a.h*1.65&&cx(a)>cx(b)&&cx(a)-cx(b)<unit*1.8&&overlap(a,b)>=a.h*.65);candidates.sort((b,c)=>cx(a)-cx(b)-(cx(a)-cx(c)));if(candidates.length)ruby.set(a.id,candidates[0].id)}
 const body=items.filter(i=>!ruby.has(i.id));
 function gapSplit(arr,axis,minimum){const lo=i=>axis==='x'?i.x:i.y,hi=i=>lo(i)+(axis==='x'?i.w:i.h);const sorted=[...arr].sort((a,b)=>lo(a)-lo(b));let end=-Infinity,best=minimum,cut=null;for(const i of sorted){if(end!==-Infinity&&lo(i)-end>best){best=lo(i)-end;cut=(lo(i)+end)/2}end=Math.max(end,hi(i))}return cut;}
 let pages=[body];let pageCut=null;
 if(vertical&&(mode==='spread'||mode==='spread-tier')){pageCut=width/2;pages=[body.filter(i=>cx(i)>=pageCut),body.filter(i=>cx(i)<pageCut)]}
 const groups=[];
 for(const page of pages){if(!page.length)continue;const tier=vertical&&(mode==='tier'||mode==='spread-tier'||mode==='auto');const cut=tier?gapSplit(page,'y',unit*1.7):null;const valid=cut!==null&&page.filter(i=>cy(i)<cut).length>=2&&page.filter(i=>cy(i)>=cut).length>=2;const parts=valid?[page.filter(i=>cy(i)<cut),page.filter(i=>cy(i)>=cut)]:[page];for(const part of parts)groups.push(part)}
 return {groups,ruby,unit,pageCut};
}
if(typeof module!=='undefined')module.exports={analyzeLayout};
