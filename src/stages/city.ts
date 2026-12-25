import {hero} from '../art.ts';
import {clamp,overlap} from '../math.ts';
import type {StageFactory} from '../stage';

const buildings=[{x:33,w:65,top:84},{x:119,w:77,top:61},{x:218,w:69,top:73}];
interface Drop { x:number;y:number; good:boolean; speed:number }
export const create:StageFactory=ctx=>{
  const d=ctx.tuning.city;
  const drops:Drop[]=[];
  let x=160,y=199,t=0,next=.3,hazard=0,count=0,serial=0,flip=false;
  const reset=()=>{y=199;x=160;drops.splice(0,drops.length);next=.4;hazard=.75;};
  return {
    step(dt) {
      t+=dt;
      x=clamp(x+ctx.input.x*d.player*dt,18,302);
      if(ctx.input.x) flip=ctx.input.x<0;
      const climbing=count>=d.drops;
      if(climbing) {
        const building=buildings.find(b=>x>b.x+4&&x<b.x+b.w-4);
        if(building) {
          y=clamp(y+ctx.input.y*d.climb*dt,building.top-4,199);
          if(y<=building.top-4) ctx.finish();
        } else y=Math.min(199,y+dt*d.climb*1.35);
      } else {
        next-=dt;
        if(next<=0) {
          const spawn=serial++%3===0?clamp(x,30,285):36+(serial*67)%249;
          drops.push({x:spawn,y:40,good:true,speed:d.fall});next=d.interval/ctx.tuning.speed;
        }
      }
      hazard-=dt;
      if(hazard<=0) {
        drops.push({x:clamp(x+(serial%2?21:-21),23,296),y:36,good:false,speed:d.fall*1.22*ctx.tuning.speed});
        if(ctx.tuning.mix) drops.push({x:30+(serial*53)%260,y:39,good:false,speed:d.fall*ctx.tuning.speed});
        hazard=climbing?1.5:Math.max(.7,1.9/ctx.tuning.speed);serial++;
      }
      for(let i=drops.length-1;i>=0;i--) {
        const drop=drops[i];drop.y+=dt*drop.speed;
        if(overlap({x,y},drop,drop.good?13:8,drop.good?11:8)) {
          drops.splice(i,1);
          if(drop.good){count=Math.min(d.drops,count+1);ctx.points(35,'collect');}
          else if(ctx.hurt('Colpito da un detrito',reset)) return;
        } else if(drop.y>217) drops.splice(i,1);
      }
    },
    draw(p) {
      const a=ctx.art;
      p.rect(0,0,320,240,a.sky);
      p.stars(t,a,23,163);
      p.skyline(a,204,73);
      for(const b of buildings) {
        p.rect(b.x,b.top,b.w,205-b.top,a.dark);
        p.rect(b.x,b.top,b.w,3,a.accent);
        p.rect(b.x, b.top+3,2,202-b.top,a.line);
        for(let wy=b.top+12;wy<195;wy+=17) for(let wx=b.x+9;wx<b.x+b.w-7;wx+=14){
          p.rect(wx,wy,5,8,a.line,.75);
          p.rect(wx,wy,4,3,(wx+wy)%3===0?a.glow:a.accent,.7);
        }
        if(count>=d.drops) {
          p.text('↑',b.x+b.w/2,b.top-15,a.glow,11,true);
          p.line(b.x+b.w/2,195,b.x+b.w/2,b.top+4,a.glow,.5);
        }
      }
      p.rect(0,205,320,13,'#392c42');
      p.rect(0,205,320,2,a.line);
      for(const drop of drops) {
        p.rect(drop.x,drop.y-10,1,7,drop.good?a.glow:a.accent,.7);
        p.sprite(drop.good?'chip':'bolt',drop.x,drop.y);
      }
      hero(p,x,y,t,Boolean(ctx.input.x||ctx.input.y&&y<199),flip,ctx.opacity);
      p.text(count>=d.drops?'FACCIATE / RAGGIUNGI UN TETTO':'CHIP '+count+' / '+d.drops,160,222,a.glow,8,true);
    }
  };
};
