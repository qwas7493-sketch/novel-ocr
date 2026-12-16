'use strict';
(()=>{
 let mode='auto';try{mode=localStorage.getItem('novel-ocr-theme15')||'auto'}catch{}
 function theme(){if(document.documentElement){if(mode==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',mode)}$('theme15').textContent='테마: '+({auto:'자동',light:'라이트',dark:'다크'}[mode]||'자동')}
 $('theme15').onclick=()=>{mode=({auto:'light',light:'dark',dark:'auto'})[mode]||'auto';try{localStorage.setItem('novel-ocr-theme15',mode)}catch{}theme()};theme();
 // Single-page editor retains the original pixel-field workflow; handles are in image coordinates.
 let locked=false,gesture=null;
 const oldDraw=drawRect;drawRect=function(){oldDraw();if(locked||!rect)return;const c=overlay.getContext('2d'),r=source.getBoundingClientRect?.(),size=r?.width?Math.max(4,source.width/r.width*5):5;c.fillStyle='#fff';for(const x of [rect.x,rect.x+rect.w/2,rect.x+rect.w])for(const y of [rect.y,rect.y+rect.h/2,rect.y+rect.h])if(x!==rect.x+rect.w/2||y!==rect.y+rect.h/2){c.fillRect(x-size,y-size,2*size,2*size);c.strokeRect(x-size,y-size,2*size,2*size)}};
 $('singleCropLock').onclick=()=>{if(busy)return;locked=!locked;source.style.touchAction=locked?'pan-y':'none';$('singleCropLock').textContent=locked?'영역 잠금 해제':'영역 잠금';for(const k of ['reset','applyCrop','cropx','cropy','cropw','croph'])$(k).disabled=locked;if(image&&rect)drawRect()};
 source.onpointerdown=e=>{if(!image||busy||locked)return;const a=point(e),c={...rect},r=source.getBoundingClientRect(),tx=14*source.width/r.width,ty=14*source.height/r.height;let x=a.y>=c.y-ty&&a.y<=c.y+c.h+ty?(Math.abs(a.x-c.x)<=tx?-1:Math.abs(a.x-c.x-c.w)<=tx?1:0):0,y=a.x>=c.x-tx&&a.x<=c.x+c.w+tx?(Math.abs(a.y-c.y)<=ty?-1:Math.abs(a.y-c.y-c.h)<=ty?1:0):0;gesture={a,c,x,y,mode:x||y?'resize':a.x>=c.x&&a.x<=c.x+c.w&&a.y>=c.y&&a.y<=c.y+c.h?'move':'new'};source.setPointerCapture(e.pointerId)};
 function next(e){const {a,c,x,y,mode}=gesture,b=point(e),dx=b.x-a.x,dy=b.y-a.y,W=source.width,H=source.height;let l=c.x,t=c.y,r=c.x+c.w,d=c.y+c.h;if(mode==='new')return {x:Math.round(Math.min(a.x,b.x)),y:Math.round(Math.min(a.y,b.y)),w:Math.round(Math.abs(dx)),h:Math.round(Math.abs(dy))};if(mode==='move')return {...c,x:Math.round(Math.min(W-c.w,Math.max(0,c.x+dx))),y:Math.round(Math.min(H-c.h,Math.max(0,c.y+dy)))};if(x<0)l=Math.max(0,Math.min(r-5,c.x+dx));if(x>0)r=Math.min(W,Math.max(l+5,c.x+c.w+dx));if(y<0)t=Math.max(0,Math.min(d-5,c.y+dy));if(y>0)d=Math.min(H,Math.max(t+5,c.y+c.h+dy));return {x:Math.round(l),y:Math.round(t),w:Math.round(r)-Math.round(l),h:Math.round(d)-Math.round(t)}}
 source.onpointermove=e=>{if(!gesture)return;const q=next(e);if(q.w>=5&&q.h>=5){rect=q;drawRect()}};
 source.onpointerup=e=>{if(!gesture)return;const q=next(e);rect=q.w>=5&&q.h>=5?q:gesture.c;gesture=null;update()};
 source.onpointercancel=()=>{if(gesture){rect=gesture.c;gesture=null;update()}};
})();
