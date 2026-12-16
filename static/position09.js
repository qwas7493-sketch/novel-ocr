'use strict';
// Estimate a vertical character grid from actual ink. OCR has region, not character coordinates.
// Deliberately abstain on uncertain grids and unequal/unexplained character counts.
const Position09=(()=>{
 const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)]||0;
 const chars=t=>Array.from(t).filter(c=>!/[\uFE0E\uFE0F]/.test(c));
 const marks='「」『』♥♡';
 const small=c=>/[、。！？!?…・っッゃゅょャュョぁぃぅぇぉァィゥェォー〜～「」『』♥♡]/.test(c);
 function profile(ctx,i){
  const x=Math.max(0,Math.floor(i.x+i.w*.10)),right=Math.min(ctx.canvas.width,Math.ceil(i.x+i.w*.90)), y=Math.max(0,Math.floor(i.y-i.w*.35)),end=Math.min(ctx.canvas.height,Math.ceil(i.y+i.h+i.w*.35));
  if(right<=x||end<=y)return null;
  const w=right-x,h=end-y,d=ctx.getImageData(x,y,w,h).data,rows=new Float32Array(h);
  for(let j=0;j<h;j++)for(let k=0;k<w;k++){const p=(j*w+k)*4;if(d[p+3]>100){const g=.299*d[p]+.587*d[p+1]+.114*d[p+2];rows[j]+=Math.max(0,(200-g)/200);}}
  return {rows,y,w,h,i};
 }
 function fit(profiles,unit){
  const ps=profiles.filter(p=>p&&p.h>unit*4);
  if(!ps.length||unit<7)return null;
  // Search a shared pitch; each column may start independently.
  let best=null;
  for(let pitch=unit*.72;pitch<=unit*1.38;pitch+=.25){
   let total=0,weight=0;
   const phases=[];
   for(const p of ps){
    const bins=new Float64Array(Math.max(8,Math.round(pitch*2)));let ink=0;
    for(let y=0;y<p.h;y++){const v=p.rows[y];if(!v)continue;const k=Math.floor(((y%pitch)/pitch)*bins.length);bins[Math.min(k,bins.length-1)]+=v;ink+=v;}
    if(ink<1){phases.push(null);continue;}
    let min=Infinity,phase=0;
    for(let j=0;j<bins.length;j++){let s=0;for(let k=-2;k<=2;k++)s+=bins[(j+k+bins.length)%bins.length]*(3-Math.abs(k))/3;if(s<min){min=s;phase=j/bins.length*pitch;}}
    const cost=min/ink*bins.length/3;total+=cost*Math.min(p.h/pitch,35);weight+=Math.min(p.h/pitch,35);phases.push(phase);
   }
   const score=weight?total/weight+Math.abs(pitch/unit-1)*.035:Infinity;
   if(!best||score<best.score)best={pitch,score,phases,ps};
  }
  return best&&best.score<.78?best:null;
 }
 function grid(p,fit){
  if(!p||!fit)return null;
  const pitch=fit.pitch,idx=fit.ps.indexOf(p);
  if(idx<0||fit.phases[idx]===null)return null;
  const phase=fit.phases[idx],slots=[];
  for(let y=phase-pitch;y<p.h;y+=pitch){
   const lo=Math.max(0,Math.ceil(y)),hi=Math.min(p.h,Math.ceil(y+pitch));let ink=0,peak=0;
   for(let k=lo;k<hi;k++){ink+=p.rows[k];peak=Math.max(peak,p.rows[k]);}
   if(hi>lo)slots.push({top:p.y+y,bottom:p.y+y+pitch,ink,peak});
  }
  const normal=median(slots.filter(s=>s.ink>2).map(s=>s.ink));if(normal<2)return null;
  for(const s of slots)s.strength=s.ink/normal;
  // Remove blank spaces only; keep tiny punctuation if there is enough ink.
  return {pitch,quality:fit.score,slots:slots.filter(s=>s.ink>=Math.max(1.4,normal*.025)&&s.peak>=.42)};
 }
 function slotFor(g,c){const mid=c.y+c.h/2;const hits=g.slots.map((s,k)=>({k,s,overlap:Math.max(0,Math.min(s.bottom,c.y+c.h)-Math.max(s.top,c.y))})).sort((a,b)=>b.overlap-a.overlap);return hits[0]?.overlap>=c.h*.60&&mid>=hits[0].s.top&&mid<=hits[0].s.bottom?hits[0].k:-1;}
 function alignment(g,text,shapes=[]){
  const a=chars(text),s=g?.slots;if(!s||!s.length||s.length>220||a.length>220)return null;
  const types=new Map(),conflicts=new Set();for(const c of shapes){const j=slotFor(g,c);if(j<0)continue;if(types.has(j)&&types.get(j)!==c.mark)conflicts.add(j);else types.set(j,c.mark);}for(const j of conflicts)types.delete(j);
  const n=s.length,m=a.length,inf=1e6,dp=Array.from({length:n+1},()=>new Float64Array(m+1).fill(inf)),back=Array.from({length:n+1},()=>new Float64Array(m+1).fill(inf));dp[0][0]=0;back[n][m]=0;
  const match=(j,k)=>{const c=a[k],mark=types.get(j),v=s[j].strength;if(mark)return c===mark?0:marks.includes(c)?4.0:3.0;if(c===' '||c==='　')return 4;if(marks.includes(c))return 1.5;return small(c)?(v>1.3?.8:0):v<.10?1.8:v<.32?.65:0;};
  const skip=j=>types.has(j)?.1:s[j].strength<.28?.32:s[j].strength<.50?.65:1.8;
  for(let j=0;j<=n;j++)for(let k=0;k<=m;k++){const v=dp[j][k];if(j<n)dp[j+1][k]=Math.min(dp[j+1][k],v+skip(j));if(k<m)dp[j][k+1]=Math.min(dp[j][k+1],v+2.3);if(j<n&&k<m)dp[j+1][k+1]=Math.min(dp[j+1][k+1],v+match(j,k));}
  for(let j=n;j>=0;j--)for(let k=m;k>=0;k--){if(j<n)back[j][k]=Math.min(back[j][k],skip(j)+back[j+1][k]);if(k<m)back[j][k]=Math.min(back[j][k],2.3+back[j][k+1]);if(j<n&&k<m)back[j][k]=Math.min(back[j][k],match(j,k)+back[j+1][k+1]);}
  const best=dp[n][m];
  function rank(j,omit){const r=[];for(let k=0;k<=m;k++){let cost=omit?dp[j][k]+skip(j)+back[j+1][k]:k<m?dp[j][k]+match(j,k)+back[j+1][k+1]:inf;r.push({k,cost});}return r.sort((x,y)=>x.cost-y.cost);}
  function locate(c){const j=slotFor(g,c);if(j<0||conflicts.has(j))return null;const r=rank(j,true),v=r[0],margin=r[1]?.cost-v.cost||0;return {index:v.k,margin,extra:v.cost-best,options:r.filter(x=>x.cost<v.cost+.85).map(x=>x.k),slot:j};}
  function ruby(r){const hit=s.map((v,j)=>({j,overlap:Math.max(0,Math.min(v.bottom,r.y+r.h)-Math.max(v.top,r.y))})).filter(v=>v.overlap>=g.pitch*.30);if(!hit.length)return null;const l=rank(hit[0].j,false),u=rank(hit.at(-1).j,false),start=l[0].k,end=u[0].k+1;if(start>=end||end>m)return null;return {start,end,word:a.slice(start,end).join(''),margin:Math.min(l[1].cost-l[0].cost,u[1].cost-u[0].cost),certain:l[0].cost<=best+.15&&u[0].cost<=best+.15&&l[1].cost-l[0].cost>=.9&&u[1].cost-u[0].cost>=.9};}
  return {locate,ruby,best,types,chars:a,slotCount:n,missing:n-m};
 }
 function insert(text,index,mark){const a=Array.from(text);let n=0,j=0;for(;j<a.length;j++){if(/[\uFE0E\uFE0F]/.test(a[j]))continue;if(n===index)break;n++;}a.splice(j,0,mark);return a.join('');}
 return {profile,fit,grid,alignment,slotFor,insert,chars};
})();
if(typeof module!=='undefined')module.exports=Position09;
