import {hero} from '../art.ts';
import {arrows, overlap, type Point} from '../math.ts';
import type {StageFactory,StageContext} from '../stage';
import {MonitorTrail} from './trail.ts';

const cols=19, rows=11, size=15, left=17, top=43;
const start={x:1,y:5};
const racks = [
  [2,2,3,1],[6,2,3,1],[10,2,3,1],[14,2,3,1],
  [2,4,1,3],[4,4,3,1],[8,4,3,1],[12,4,3,1],[16,4,1,3],
  [4,6,3,1],[8,6,3,1],[12,6,3,1],
  [2,8,3,1],[6,8,3,1],[10,8,3,1],[14,8,3,1]
];
const patrols:Point[][]=[
  [{x:17,y:3},{x:15,y:3},{x:15,y:7},{x:17,y:7}],
  [{x:7,y:1},{x:7,y:3},{x:3,y:3},{x:3,y:1}],
  [{x:13,y:9},{x:13,y:7},{x:9,y:7},{x:9,y:9}],
  [{x:1,y:7},{x:1,y:9},{x:5,y:9},{x:5,y:7}]
];
const keys=['up','left','down','right'];
const blocked = (x:number,y:number) => x<=0 || x>=cols-1 || y<=0 || y>=rows-1 ||
  racks.some(([rx,ry,w,h])=>x>=rx && x<rx+w && y>=ry && y<ry+h);
const px=(x:number)=>left+x*size+size/2;
const py=(y:number)=>top+y*size+size/2;

const corridorTiles:Point[]=[];
for(let y=1;y<rows-1;y++) for(let x=1;x<cols-1;x++) {
  if(!blocked(x,y)&&(x!==start.x||y!==start.y)) corridorTiles.push({x,y});
}

export const create:StageFactory = initial => {
  let ctx=initial, elapsed=0, motion=0;
  let tailCollected=0, tile={...start}, target={...start}, amount=0, direction=-1, preferred=-1;
  const items=new Map(corridorTiles.map(point=>[point.y*cols+point.x,point]));
  const trail=new MonitorTrail();
  const enemies=patrols.slice(0,1+ctx.tuning.extra).map((path,i)=>({path,i:0,x:path[0].x,y:path[0].y,offset:i*.45}));
  const location=()=>({x:tile.x+(target.x-tile.x)*amount,y:tile.y+(target.y-tile.y)*amount});
  const reset=()=>{
    tile={...start}; target={...start}; amount=0; direction=-1; preferred=-1; trail.clear();
  };
  const walk = (dt:number) => {
    const wanted=ctx.input.direction();
    if(wanted) preferred=keys.indexOf(wanted);
    if(amount===0 && tile.x===target.x && tile.y===target.y) {
      const open=(i:number)=>i>=0 && !blocked(tile.x+arrows[i].x,tile.y+arrows[i].y);
      if (open(preferred) && (preferred!==direction || wanted)) {
        direction=preferred;
        preferred=-1;
      }
      if (!open(direction)) return;
      const v=arrows[direction];
      target={x:tile.x+v.x,y:tile.y+v.y};
    }
    motion+=dt;
    amount+=dt*ctx.tuning.maze.player/size;
    if(amount<1) return;
    trail.record(tile,ctx.tuning.maze.maxLinks);
    tile=target;
    amount=0;
    if(items.delete(tile.y*cols+tile.x)) {
      if(trail.active) tailCollected++;
      ctx.points(40,'collect');
      if(items.size===(trail.active?0:ctx.tuning.maze.tailRemaining)) ctx.finish();
    }
  };
  const stage = {
    continueWith(context:StageContext) {
      ctx=context; trail.enable();
      return stage;
    },
    step(dt:number) {
      elapsed+=dt;
      trail.update(dt);
      walk(dt);
      const pos=location();
      for(const enemy of enemies) {
        const to=enemy.path[(enemy.i+1)%enemy.path.length];
        const distance=Math.hypot(to.x-enemy.x,to.y-enemy.y);
        const delta=dt*ctx.tuning.maze.patrol*ctx.tuning.speed/size;
        if(distance<=delta) {enemy.x=to.x;enemy.y=to.y;enemy.i=(enemy.i+1)%enemy.path.length;}
        else {enemy.x+=(to.x-enemy.x)*delta/distance;enemy.y+=(to.y-enemy.y)*delta/distance;}
        if(overlap(pos,enemy,.57) && ctx.hurt('Contatto con un drone',reset)) return;
      }
      if(trail.touches(pos,tailCollected,ctx)) ctx.hurt('Hai incrociato la coda dei CRT',reset);
    },
    draw(p:Parameters<ReturnType<StageFactory>['draw']>[0]) {
      const a=ctx.art;
      p.rect(0,0,320,240,a.sky);
      p.stars(elapsed,a,25,204);
      p.rect(left-2,top-2,cols*size+4,rows*size+4,a.dark);
      p.outline(left-3,top-3,cols*size+5,rows*size+5,a.line);
      for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) {
        const fx=left+x*size,fy=top+y*size;
        if(blocked(x,y)) {
          p.rect(fx,fy,size,size,a.line,.45);
          p.rect(fx+1,fy+1,size-2,size-2,a.sky);
          p.rect(fx+2,fy+2,size-4,2,a.line,.72);
          p.rect(fx+6,fy+9,3,1,a.line,.6);
        } else {
          p.rect(fx+1,fy+1,size-2,size-2,a.sky,.72);
          p.rect(fx+7,fy+7,1,1,a.line,.6);
        }
      }
      for(const item of items.values()) {
        p.dot(px(item.x),py(item.y),5,a.glow,.11+.04*Math.sin(elapsed*6+item.x));
        p.sprite('crt',px(item.x),py(item.y));
      }
      trail.draw(p,tailCollected,ctx,point=>({x:px(point.x),y:py(point.y)}));
      for(const enemy of enemies) p.sprite('drone',px(enemy.x),py(enemy.y)+Math.sin(elapsed*8+enemy.offset),1);
      const pos=location();
      hero(p,px(pos.x),py(pos.y),motion,amount>0,direction===1,ctx.opacity);
      p.text(trail.active ? (trail.dangerous(ctx)?'CODA ATTIVA':'CODA IN FORMAZIONE') : 'SALA GETTONI',18,218,a.accent);
      p.text('CRT '+items.size+' RIMASTI',265,218,a.glow,8,true);
    }
  };
  return stage;
};
