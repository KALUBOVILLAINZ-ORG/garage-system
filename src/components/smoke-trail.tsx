'use client';
import { useEffect, useRef } from 'react';
/** Thin white smoke pointer trail. Desktop fine-pointer only, damped
 * wispy particles on canvas, very subtle, pauses when hidden,
 * disabled for reduced motion / touch. Pointer-events none. */
export function SmokeTrail() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    let w=0,h=0,raf=0,running=true;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const resize=()=>{w=window.innerWidth;h=window.innerHeight;canvas.width=w*dpr;canvas.height=h*dpr;canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(dpr,0,0,dpr,0,0);};
    resize(); window.addEventListener('resize',resize);
    type P={x:number;y:number;vx:number;vy:number;r:number;life:number;max:number};
    const parts:P[]=[]; let mx=-999,my=-999,px=-999,py=-999,last=0;
    const onMove=(e:PointerEvent)=>{mx=e.clientX;my=e.clientY;};
    window.addEventListener('pointermove',onMove,{passive:true});
    const tick=(now:number)=>{
      if(!running) return;
      raf=requestAnimationFrame(tick);
      if(document.hidden) return;
      const dt=Math.min(32,now-last||16); last=now;
      if(px>-900){
        const dx=mx-px,dy=my-py,dist=Math.hypot(dx,dy);
        const n=Math.min(3,Math.floor(dist/14));
        for(let i=0;i<n && parts.length<60;i++){
          parts.push({x:px+dx*(i+1)/(n+1)+(Math.random()-.5)*6,y:py+dy*(i+1)/(n+1)+(Math.random()-.5)*6,vx:dx*.012+(Math.random()-.5)*.25,vy:dy*.012-.32-Math.random()*.25,r:3.5+Math.random()*6,life:0,max:1300+Math.random()*900});
        }
      }
      px=mx;py=my;
      ctx.clearRect(0,0,w,h);
      for(let i=parts.length-1;i>=0;i--){
        const p=parts[i]; p.life+=dt;
        if(p.life>=p.max){parts.splice(i,1);continue;}
        p.x+=p.vx*dt/16; p.y+=p.vy*dt/16; p.vx*=.965; p.vy=p.vy*.985-.004; p.r+=dt*.022;
        const t=p.life/p.max, alpha=.055*Math.sin(Math.PI*t);
        const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r);
        g.addColorStop(0,`rgba(240,246,252,${alpha})`);
        g.addColorStop(.55,`rgba(210,226,242,${alpha*.45})`);
        g.addColorStop(1,'rgba(210,226,242,0)');
        ctx.fillStyle=g; ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill();
      }
    };
    raf=requestAnimationFrame(tick);
    return ()=>{running=false;cancelAnimationFrame(raf);window.removeEventListener('resize',resize);window.removeEventListener('pointermove',onMove);};
  },[]);
  return <canvas ref={ref} aria-hidden="true" style={{position:'fixed',inset:0,zIndex:40,pointerEvents:'none'}} />;
}
