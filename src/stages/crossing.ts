import {hero} from '../art.ts';
import {arrows,clamp,mix,mod,overlap} from '../math.ts';
import type {StageFactory} from '../stage';
import type {Direction} from '../input';

const columns=14, cell=19, left=36, base=209;
const keys=['up','left','down','right'];
const py=(row:number)=>base-row*cell;
const roadRows=[1,2,3], waterRows=[5,6,7,8];

export const create:StageFactory=ctx=>{
  const d=ctx.tuning.crossing;
  let x=160, row=0, t=0;
  let queued:Direction|undefined;
  let hop:{x:number;row:number;from:number;time:number}|undefined;
  const width=columns*cell, min=left, max=left+width-cell;
  const speed=(lane:number,river:boolean)=>(lane%2?1:-1)*(river?d.raft:d.traffic)*ctx.tuning.speed*(1+(lane%3)*.14);
  const items=(lane:number,river:boolean)=>{
    const step=river?88:86-ctx.tuning.extra*8;
    const span=step*Math.ceil((width+100)/step);
    const start=mod(t*speed(lane,river)+lane*39+(lane===6?34:0),step);
    return Array.from({length:span/step},(_,i)=>min-67+start+i*step);
  };
  const recover=()=>{x=160;row=row>=4?4:0;hop=undefined;queued=undefined;};
  return {
    step(dt) {
      t+=dt;
      const direction=ctx.input.directionTap();
      if(direction) queued=direction;
      if(!hop&&queued) {
        const vector=arrows[keys.indexOf(queued)];
        queued=undefined;
        const nextRow=clamp(row-vector.y,0,9), nextX=clamp(x+vector.x*cell,min,max);
        if(nextRow!==row||nextX!==x) {hop={x:nextX,row:nextRow,from:x,time:0};ctx.sound('jump');}
      }
      if(hop) {
        hop.time+=dt;
        x=mix(hop.from,hop.x,Math.min(1,hop.time/d.hop));
        if(hop.time>=d.hop) {row=hop.row;hop=undefined;}
      }
      if(!hop && roadRows.includes(row) && items(row,false).some(car=>overlap({x,y:0},{x:car,y:0},13)))
        ctx.hurt('Investito durante l’attraversamento',recover);
      if(!hop && waterRows.includes(row)) {
        const supported=items(row,true).some(raft=>Math.abs(x-raft)<30);
        if(supported) x+=speed(row,true)*dt;
        if(!supported || x<min-4 || x>max+4) {
          if(!ctx.hurt('Sei caduto nel fiume',recover)) recover();
        }
      }
      if(row===9) ctx.finish();
    },
    draw(p) {
      const a=ctx.art;
      p.rect(0,0,320,240,a.sky);
      p.rect(12,28,296,191,a.dark);
      for(let lane=0;lane<=9;lane++) {
        const y=py(lane)-9;
        if(roadRows.includes(lane)) {
          p.rect(13,y,294,19,'#242437');
          for(let x=15;x<300;x+=22) p.rect(x,y+17,10,1,a.line);
          for(const car of items(lane,false)) if(car>22&&car<298) p.sprite('van',car,y+9,1.65,speed(lane,false)<0);
        } else if(waterRows.includes(lane)) {
          p.rect(13,y,294,19,'#153e56');
          for(let i=0;i<15;i++) p.rect(15+mod(i*21+t*9,281),y+3+i%3*5,7,1,a.glow,.36);
          for(const raft of items(lane,true)) {
            const start=Math.max(13,raft-30),end=Math.min(307,raft+30);
            if(end<=start) continue;
            p.rect(start,y+3,end-start,13,'#936052');
            p.rect(start,y+3,end-start,2,'#ffc980');
            p.rect(start,y+12,end-start,2,'#5b3e50');
            for(let x=start+5;x<end-3;x+=12) p.rect(x,y+6,1,5,a.dark,.7);
          }
        } else {
          p.rect(13,y,294,19,'#245254');
          for(let x=19;x<299;x+=17)p.rect(x,y+4,2,8,a.glow,.47);
        }
      }
      p.text('SPONDA NORD',160,22,a.glow,8,true);
      const fraction=hop?Math.min(1,hop.time/d.hop):0;
      const y=hop?mix(py(row),py(hop.row),fraction)-Math.sin(fraction*Math.PI)*5:py(row);
      hero(p,x,y,t,Boolean(hop),ctx.input.x<0,ctx.opacity);
      p.text(row>=4?'FIUME / SALTA SULLE ZATTERE':'TRAFFICO / ASPETTA UN VARCO',160,224,a.glow,8,true);
    }
  };
};
