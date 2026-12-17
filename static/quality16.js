'use strict';
// v0.16: verified insertion-only quote/long-mark pass on the virtual v0.15 result.
// No changes to model, image, raw OCR, heart or small-kana rules.
const Quality16=(()=>{
 const kata=c=>typeof c==='string'&&/^[ァ-ヺ]$/u.test(c);
 function proposals(text,i,q,k){
  const a=[...text],rows=[];
  // Match exactly the tested codepoint index scheme; do not touch variation sequences.
  if(a.some(c=>/[\uFE0E\uFE0F]/u.test(c)))return rows;
  for(const z of q?.rows||[]){
   const x=q.a?.positions.get(z.slot),y=q.b?.positions.get(z.slot),m=z.mark;
   if(!'「」『』'.includes(m)||x?.action!=='insert'||y?.action!=='insert'||!(q.quality<.45))continue;
   const strict=x.k===y.k&&Math.min(x.margin,y.margin)>=.65&&Math.max(x.extra,y.extra)<=.15;
   const terminal='」』'.includes(m)&&z.c.score>=.94&&z.c.margin>=.28&&(z.c.y+z.c.h-i.y)/i.h>=.80&&x.options.includes(a.length)&&y.options.includes(a.length);
   const pos=terminal?a.length:strict?x.k:null;
   if(pos!==null&&Number.isInteger(pos)&&pos>=0&&pos<=a.length)rows.push({k:pos,str:m,len:0,kind:'quote16'});
  }
  for(const z of k?.rows||[]){
   const v=z.anchor;
   if(z.kind==='bar'&&z.action==='review'&&v&&v.len===0&&z.lengthRatio>0&&z.lengthRatio<=.84&&v.k>0&&v.k<a.length&&kata(a[v.k-1]))rows.push({k:v.k,str:'ー',len:0,kind:'bar16'});
  }
  // Identical insertion proposals are merged; conflicting marks at the same position abstain.
  const grouped=new Map();
  for(const r of rows){if(!grouped.has(r.k))grouped.set(r.k,new Map());grouped.get(r.k).set(r.str,r)}
  return [...grouped.values()].filter(g=>g.size===1).map(g=>[...g.values()][0]);
 }
 function joinTier(a,b,unit){
  if(!a.length||!b.length||!(unit>0))return false;
  const prev=a.at(-1),next=b[0],end=Math.max(...a.map(x=>x.y+x.h)),start=Math.min(...b.map(x=>x.y));
  return end<=start+unit*.25&&(end-prev.y-prev.h)/unit<=.70&&(next.y-start)/unit<=.65&&!!prev.text&&!!next.text&&!/[。！？!?」』]$/u.test(prev.text)&&! /^[「『]/u.test(next.text);
 }
 return {proposals,joinTier};
})();
if(typeof module!=='undefined')module.exports=Quality16;
