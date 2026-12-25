import {clamp,overlap} from '../math.ts';
import type {StageFactory} from '../stage';

export const create:StageFactory=ctx=>{
  const d=ctx.tuning.saucers;
  const goal=d.required+ctx.tuning.extra;
  let x=160,y=121,t=0,time=0,fire=0,flash=0,hit=0,miss=0,serial=0;
  let active=false,pace=.55;
  const ship=()=>({
    x:serial%2?334-time*d.speed*ctx.tuning.speed:-14+time*d.speed*ctx.tuning.speed,
    y:64+(serial*31)%105+Math.sin(time*2.7+serial)*17
  });
  const next=()=>{active=false;serial++;time=0;pace=.52;};
  return{
    step(dt) {
      t+=dt;fire=Math.max(0,fire-dt);flash=Math.max(0,flash-dt);
      x=clamp(x+ctx.input.x*d.aim*dt,12,307);y=clamp(y+ctx.input.y*d.aim*dt,33,212);
      pace-=dt;
      if(!active&&pace<=0) active=true;
      if(active) {
        time+=dt;
        const ufo=ship();
        if((serial%2?ufo.x< -16:ufo.x>336)) {
          next();
          if(++miss>=d.misses) ctx.hurt('Troppi dischi sono fuggiti',()=>{miss=0;});
        }
      }
      if(fire===0 && (ctx.input.tap('action')||ctx.input.down('action'))) {
        fire=.18;flash=.085;
        if(active&&overlap({x,y},ship(),13,9)) {next();ctx.points(70,'collect');if(++hit>=goal)ctx.finish();}
        else ctx.sound('score');
      }
    },
    draw(p) {
      const a=ctx.art;
      p.rect(0,0,320,240,a.sky);
      p.stars(t,a,23,193);
      p.skyline(a,218,58);
      p.dot(238,62,25,a.line,.48);
      p.dot(235,59,19,a.dark);
      if(active) {
        const pos=ship();
        p.dot(pos.x,pos.y,13,a.accent,.18);
        p.sprite('ufo',pos.x,pos.y,1.55,serial%2===1);
      }
      const c=flash>0?'#fff5ce':a.glow;
      if(flash>0) p.dot(x,y,10,a.accent,.28);
      p.outline(x-6,y-6,12,12,c);
      p.line(x-12,y,x-3,y,c);p.line(x+3,y,x+12,y,c);
      p.line(x,y-12,x,y-3,c);p.line(x,y+3,x,y+12,c);
      p.text('DISCHI '+hit+' / '+goal,16,222,a.glow);
      p.text('FUGGITI '+miss+' / '+d.misses,227,222,a.accent);
    }
  };
};
