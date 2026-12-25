import {hero} from '../art.ts';
import {mix} from '../math.ts';
import type {StageFactory} from '../stage';

interface Tile { r:number;c:number }
const coord=(tile:Tile)=>({x:160+(tile.c-tile.r/2)*39,y:43+tile.r*25});
const id=(tile:Tile)=>tile.r*(tile.r+1)/2+tile.c;
const offsets={up:[-1,0],left:[-1,-1],right:[1,1],down:[1,0]} as const;
const routes=[
  [{r:5,c:0},{r:6,c:0},{r:5,c:0},{r:6,c:1},{r:5,c:1},{r:6,c:2},{r:5,c:2},{r:4,c:1}],
  [{r:5,c:4},{r:6,c:5},{r:5,c:5},{r:6,c:6},{r:5,c:5},{r:6,c:5},{r:5,c:4},{r:4,c:4}]
];
export const create:StageFactory=ctx=>{
  const d=ctx.tuning.pyramid;
  const tiles=Array.from({length:d.rows},(_,r)=>Array.from({length:r+1},(_,c)=>({r,c}))).flat();
  const active=new Set([0]);
  let tile={r:0,c:0}, time=0, jump=0, t=0;
  let next:Tile|undefined, edge=.0;
  const count=ctx.tuning.extra?2:1;
  return {
    step(dt) {
      t+=dt;edge=Math.max(0,edge-dt);
      if(!next) {
        const dir=ctx.input.direction();
        if(dir && dir!=='action') {
          const [dr,dc]=offsets[dir], r=tile.r+dr,c=tile.c+dc;
          if(r>=0&&r<d.rows&&c>=0&&c<=r){next={r,c};jump=0;ctx.sound('jump');}
          else if(ctx.input.tap(dir)) edge=.48;
        }
      }
      if(next) {
        jump+=dt;
        if(jump>=d.hop) {
          tile=next;next=undefined;
          if(!active.has(id(tile))) {active.add(id(tile));ctx.points(20);}
          if(active.size===tiles.length) ctx.finish();
        }
      }
      time+=dt*ctx.tuning.speed/d.enemyStep;
      if(!next && routes.slice(0,count).some((route,i)=>id(route[Math.floor(time+i*3)%route.length])===id(tile)))
        ctx.hurt('Un drone ha occupato il tuo gradone',()=>{tile={r:0,c:0};next=undefined;});
    },
    draw(p) {
      const a=ctx.art;
      p.rect(0,0,320,240,a.sky);
      p.stars(t,a,24,189);
      p.skyline(a,219,23);
      for(const item of tiles) {
        const {x,y}=coord(item), lit=active.has(id(item));
        p.diamond(x,y+8,18,8,a.dark);
        p.rect(x-18,y,36,7,a.dark);
        p.diamond(x,y,18,8,lit?a.glow:a.line);
        p.diamond(x,y-1,14,5,lit?'#258f84':'#392755');
        p.rect(x-2,y-1,4,2,lit?'#e4ffbd':a.accent,.8);
      }
      for(const [i,route] of routes.slice(0,count).entries()) {
        const clock=time+i*3, index=Math.floor(clock), phase=clock%1;
        const from=coord(route[index%route.length]), to=coord(route[(index+1)%route.length]);
        const move=Math.max(0,(phase-.74)/.26);
        p.sprite('drone',mix(from.x,to.x,move),mix(from.y,to.y,move)-7-Math.sin(move*Math.PI)*8,1,false,phase>.55&&phase<.74?.55:1);
      }
      const from=coord(tile), to=coord(next??tile), f=next?Math.min(1,jump/d.hop):0;
      hero(p,mix(from.x,to.x,f),mix(from.y,to.y,f)-7-Math.sin(f*Math.PI)*13,t,Boolean(next),to.x<from.x,ctx.opacity);
      p.text(edge>0?'BORDO / CAMBIA DIREZIONE':'CASSELLE '+active.size+' / '+tiles.length,160,222,edge>0?a.accent:a.glow,8,true);
    }
  };
};
