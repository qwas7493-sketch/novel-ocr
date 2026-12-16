'use strict';
// v0.13: page-relative local pixel matching, no image mutation or model requests.
const Kana13=(()=>{
 const small='っゃゅょぁぃぅぇぉッャュョァィゥェォゎヮゕゖヵヶ',big='つやゆよあいうえおツヤユヨアイウエオわワかけカケ';
 const median=a=>{a=[...a].sort((a,b)=>a-b);return a.length?a[Math.floor(a.length/2)]:0};
 const pitchMedian=a=>{a=[...a].sort((a,b)=>a-b);const k=Math.floor(a.length/2);return a.length?(a.length%2?a[k]:(a[k-1]+a[k])/2):0};
 const score=(q,c)=>Math.max(Position10.similarity(q.mask,Position10.glyph(c,0)),Position10.similarity(q.mask,Position10.glyph(c,1)));
 const ink=(p,k)=>p[k+3]>100&&(.299*p[k]+.587*p[k+1]+.114*p[k+2])<180;
 const kata=c=>!!c&&/^[ァ-ヺ]$/u.test(c);
 function profile(ctx,items){
  const regions=[];let pixels=0;
  for(const i of items){
   const x=Math.max(0,Math.floor(i.x)),X=Math.min(ctx.canvas.width,Math.ceil(i.x+i.w)+1),y=Math.max(0,Math.floor(i.y)),Y=Math.min(ctx.canvas.height,Math.ceil(i.y+i.h)+1),w=X-x,h=Y-y;
   // Bound per-page work; fail closed for unusual detector boxes.
   if(w<3||h<3||w*h>1e6||pixels+w*h>12e6||Array.from(i.text).length>220)continue;
   pixels+=w*h;const raw=ctx.getImageData(x,y,w,h).data,bands=[];let start=-1;
   for(let j=0;j<=h;j++){let any=false;if(j<h)for(let k=0;k<w;k++)if(ink(raw,(j*w+k)*4)){any=true;break;}if(any&&start<0)start=j;if(!any&&start>=0){bands.push([start,j]);start=-1}}
   if(bands.length>220)continue;
   const cells=bands.map(([a,b])=>({...Position10.cell(raw,w,h,a,b),a,b,mid:y+(a+b-1)/2})).filter(q=>q.mask);
   for(const q of cells){if(q.h<2.5*q.w)continue;const rw=q.h,rh=q.w,rot=new Uint8ClampedArray(rw*rh*4);
    for(let yy=0;yy<q.h;yy++)for(let xx=0;xx<q.w;xx++){const a=((q.a+q.t+yy)*w+q.l+xx)*4,b=(xx*rw+rw-1-yy)*4;rot.set(raw.subarray(a,a+4),b);}
    q.barScore=score(Position10.cell(rot,rw,rh,0,rh),'ー');
   }
   const ref=cells.filter(q=>q.w>=w*.5&&q.h>=w*.5&&q.h<=w*1.25);regions.push({id:i.id,w,x,y,cells,ref});
  }
  const pageMed=median(regions.flatMap(r=>r.ref.map(q=>q.w*q.h))),scale=Math.sqrt(pageMed),ds=[];
  for(const r of regions)for(let j=1;j<r.cells.length;j++){const delta=r.cells[j].mid-r.cells[j-1].mid;if(.8*scale<=delta&&delta<=1.6*scale)ds.push(delta);}
  const pitch=pitchMedian(ds);
  for(const r of regions){const center=r.ref.length?median(r.ref.map(q=>q.l+q.w/2)):r.w/2;
   for(const q of r.cells){q.ratio=pageMed?q.w*q.h/pageMed:Infinity;q.right=scale?(q.l+q.w/2-center)/scale:0;
    const area=pageMed&&q.ratio<=.65,right=pageMed&&q.ratio<=.90&&q.right>=.12;
    if((area||right)&&q.right>=.04){const rank=[...small].map(c=>({c,s:score(q,c)})).sort((a,b)=>b.s-a.s);if(rank[0].s>=.90&&rank[0].s-rank[1].s>=.08)q.kana={c:rank[0].c,s:rank[0].s,margin:rank[0].s-rank[1].s};}
    if(pageMed&&q.w/q.h<=.33&&q.h/scale>=.60&&q.h/scale<=1.30&&Math.abs(q.right)<=.18&&q.barScore>=.58)q.bar={c:'ー',s:q.barScore,margin:null};
   }
  }
  return {regions,pageMed,pitch};
 }
 function candidates(r,text,kind){
  const a=[...text],rows=[],edits=[],cells=r.cells,w=r.w; if(a.length>220)return {rows,edits};
  for(let j=0;j<cells.length;j++){
   if(!cells[j][kind])continue;let end=j;while(cells[end+1]?.[kind]&&cells[end+1].mid-cells[end].mid<=w*1.6)end++;
   const group=cells.slice(j,end+1),str=group.map(q=>q[kind].c).join(''),prev=cells[j-1],next=cells[end+1],opts=[];
   if(prev&&next&&group[0].mid-prev.mid<=w*1.7&&next.mid-group.at(-1).mid<=w*1.7){
    const l=a.map(c=>score(prev,c)),rr=a.map(c=>score(next,c));
    for(let k=1;k<a.length;k++)for(let len=0;len<=group.length&&k+len<a.length;len++){
     const mid=a.slice(k,k+len);let idx=0;for(const c of str)if(idx<mid.length&&(mid[idx]===c||(small.includes(c)&&mid[idx]===big[small.indexOf(c)])))idx++;
     if(idx!==len)continue;
     if(kind==='bar'&&(!(kata(a[k-1])||a[k-1]==='ー')||!/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(a[k+len])))continue;
     opts.push({k,len,l:l[k-1],r:rr[k+len],s:(l[k-1]+rr[k+len])/2,old:mid.join(''),str});
    }
    opts.sort((a,b)=>b.s-a.s);
   }
   const best=opts[0],margin=best?best.s-(opts[1]?.s??0):0,ok=!!best&&Math.min(best.l,best.r)>=.79&&margin>=.07;
   const row={kind,mark:str,x:r.x+Math.min(...group.map(q=>q.l)),y:r.y+group[0].a,w:Math.max(...group.map(q=>q.w)),h:group.at(-1).b-group[0].a,score:Math.min(...group.map(q=>q[kind].s)),anchor:best??null,anchorMargin:margin,action:ok?(best.old===str?'keep':'edit'):'abstain',barHeight:kind==='bar'&&group.length===1?group[0].h:null};
   rows.push(row);if(row.action==='edit')edits.push({...best,kind,row});j=end;
  }
  return {rows,edits};
 }
 function conflict(a,b,pad=0){return a.k<=b.k+b.len+pad&&b.k<=a.k+a.len+pad;}
 function apply(text,edits){const a=[...text];for(const e of [...edits].sort((a,b)=>b.k-a.k))a.splice(e.k,e.len,...e.str);return a.join('');}
 function analyze(profile,i){
  const r=profile.regions.find(r=>r.id===i.id);if(!r)return {rows:[],edits:[]};
  const k=candidates(r,i.text,'kana'),b=candidates(r,i.text,'bar'),a=[...i.text],edits=[];
  // Reject overlapping kana plans rather than silently choosing one.
  for(const e of k.edits){if(k.edits.some(o=>o!==e&&conflict(o,e))){e.row.action='review';continue;}edits.push(e);}
  for(const e of b.edits){const q=e.row;q.lengthRatio=profile.pitch?q.barHeight/profile.pitch:null;
   if(e.str==='ー'&&e.len===0&&!i.text.includes('ー')&&r.cells.filter(q=>q.bar).length===1&&kata(a[e.k-1])&&kata(a[e.k])&&q.lengthRatio>0&&q.lengthRatio<=.84&&!edits.some(t=>conflict(t,e,1)))edits.push(e);else q.action='review';
  }
  return {rows:[...k.rows,...b.rows],edits};
 }
 return {profile,analyze,apply,conflict};
})();
