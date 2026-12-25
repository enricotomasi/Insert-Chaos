import {hero} from '../art.ts';
import {clamp, mod, overlap} from '../math.ts';
import type {StageFactory} from '../stage';

const floors=[211,171,131,91,51];
const ladders=[[61,247],[103,268],[51,219],[84,260]];
export const create:StageFactory = ctx => {
  const d=ctx.tuning.warehouse;
  let x=27,y=floors[0],level=0,t=0,vy=0,flip=false;
  let climbing:{lower:number; upper:number}|undefined;
  const checkpoint=()=>{x=level===0?27:level===4?204:Math.min(...ladders[level]);y=floors[level];vy=0;climbing=undefined;};
  const crates=Array.from({length:5+ctx.tuning.extra},(_,i)=>({floor:i%4,offset:86+i*71,sign:i%2===0?-1:1}));
  const crateX=(item:typeof crates[number])=>-14+mod(item.offset+t*d.crate*ctx.tuning.speed*item.sign,348);
  return {
    step(dt) {
      t+=dt;
      const input=ctx.input;
      if(climbing) {
        const {lower,upper}=climbing;
        y=clamp(y+input.y*d.climb*dt,floors[upper],floors[lower]);
        if(input.y!==0&&(y===floors[upper]||y===floors[lower])) {
          level=y===floors[upper]?upper:lower;
          climbing=undefined;
        }
      } else {
        x=clamp(x+input.x*d.player*dt,21,298);
        if(input.x) flip=input.x<0;
        const to=level+(-input.y);
        const ladder=to>=0&&to<5 && input.y!==0 ? ladders[Math.min(level,to)].find(l=>Math.abs(l-x)<8) : undefined;
        if(ladder!==undefined && y===floors[level]) {x=ladder;climbing={lower:Math.min(level,to),upper:Math.max(level,to)};}
        else {
          if(input.tap('action') && y===floors[level]) {vy=-d.jump;ctx.sound('jump');}
          if(vy!==0 || y<floors[level]) {
            vy+=d.gravity*dt;y+=vy*dt;
            if(y>=floors[level]){y=floors[level];vy=0;}
          }
        }
      }
      for(const item of crates) if(overlap({x,y:y-6},{x:crateX(item),y:floors[item.floor]-5},8,9) &&
        ctx.hurt('Hai urtato una cassa',checkpoint)) return;
      if(level===4 && x>277 && y>=floors[4]-6) ctx.finish();
    },
    draw(p) {
      const a=ctx.art;
      p.rect(0,0,320,240,a.sky);
      for(let y=31;y<214;y+=10) for(let x=(y%20?0:-11);x<320;x+=24) {
        p.rect(x,y,21,8,a.dark,.68);
        p.rect(x,y,21,1,a.line,.22);
      }
      for(let i=0;i<5;i++) {
        const floor=floors[i];
        p.rect(14,floor,292,6,a.dark);
        p.rect(14,floor,292,2,a.accent);
        for(let x=14;x<301;x+=12) p.line(x,floor+5,x+6,floor+1,a.line);
      }
      ladders.forEach((lane,i)=>lane.forEach(x=>{
        const top=floors[i+1]+2,bottom=floors[i];
        p.rect(x-4,top,9,bottom-top,a.sky,.65);
        p.rect(x-4,top,1,bottom-top,a.glow);
        p.rect(x+4,top,1,bottom-top,a.glow);
        for(let y=top+3;y<bottom;y+=5)p.rect(x-3,y,7,1,a.line);
      }));
      p.rect(278,32,20,19,a.dark);
      p.outline(278,32,20,18,a.glow);
      p.text('EXIT',279,35,a.glow,7);
      crates.forEach(item=>p.sprite('crate',crateX(item),floors[item.floor]-5));
      hero(p,x,y-6,t,Boolean(climbing||ctx.input.x),flip,ctx.opacity);
      p.text('PIANO '+(level+1)+' / 5',17,222,a.glow);
      p.text('USCITA IN ALTO',226,222,a.accent);
    }
  };
};
