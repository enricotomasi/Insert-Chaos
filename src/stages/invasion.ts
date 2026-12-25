import {hero} from '../art.ts';
import {clamp,overlap,type Point} from '../math.ts';
import type {StageFactory} from '../stage';

const ground=207;
export const create:StageFactory=ctx=>{
  const d=ctx.tuning.invasion, columns=d.columns;
  let x=160,offset=0,yOffset=0,dir=1,t=0,fire=0,enemyFire=1.1,serial=0;
  let shots:Point[]=[], danger:Point[]=[];
  const enemies=Array.from({length:columns*(d.rows+(ctx.tuning.extra>=2?1:0))},(_,i)=>({
    x:69+i%columns*24,y:54+Math.floor(i/columns)*19,alive:true
  }));
  let alive=enemies.length;
  const recover=()=>{x=160;danger=[];enemyFire=1.1;};
  return {
    step(dt) {
      t+=dt;fire=Math.max(0,fire-dt);
      x=clamp(x+ctx.input.x*d.player*dt,15,305);
      if(!fire&&(ctx.input.tap('action')||ctx.input.down('action'))) {
        shots.push({x,y:ground-8});fire=.16;ctx.sound('score');
      }
      offset+=dir*dt*d.alien*ctx.tuning.speed*(1+(1-alive/enemies.length)*.48);
      if(offset>39||offset< -39) {
        offset=clamp(offset,-39,39);dir*=-1;yOffset+=8;
      }
      if(yOffset>91 && ctx.hurt('La formazione ha raggiunto il tetto',()=>{yOffset=0;recover();})) return;
      enemyFire-=dt;
      if(enemyFire<=0) {
        const front=new Map<number,typeof enemies[number]>();
        for(const enemy of enemies) if(enemy.alive) front.set(enemy.x,enemy);
        const row=Array.from(front.values());
        if(row.length) {
          const enemy=row[(serial++*5)%row.length];
          danger.push({x:enemy.x+offset,y:enemy.y+yOffset+7});
          if(ctx.tuning.mix&&row.length>2){const other=row[(serial+2)%row.length];danger.push({x:other.x+offset,y:other.y+yOffset+7});}
        }
        enemyFire=d.shot/ctx.tuning.speed;
      }
      for(let i=shots.length-1;i>=0;i--) {
        const shot=shots[i];shot.y-=dt*190;
        const enemy=enemies.find(unit=>unit.alive&&overlap(shot,{x:unit.x+offset,y:unit.y+yOffset},8,6));
        if(enemy) {enemy.alive=false;alive--;shots.splice(i,1);ctx.points(35,'collect');}
        else if(shot.y<25) shots.splice(i,1);
      }
      if(alive===0) {ctx.finish();return;}
      for(let i=danger.length-1;i>=0;i--) {
        const shot=danger[i];shot.y+=dt*74*ctx.tuning.speed;
        if(overlap(shot,{x,y:ground},7,7)&&ctx.hurt('Colpito da un raggio alieno',recover)) return;
        if(shot.y>216) danger.splice(i,1);
      }
    },
    draw(p) {
      const a=ctx.art;
      p.rect(0,0,320,240,a.sky);
      p.stars(t,a,23,195);
      p.skyline(a,217,27);
      p.sprite('ufo',160+Math.sin(t*.8)*25,35,2.4,false,.75);
      for(const enemy of enemies) if(enemy.alive) {
        p.sprite('alien',enemy.x+offset,enemy.y+yOffset,1.1,Math.floor(t*4)%2===0);
      }
      for(const shot of shots) p.rect(shot.x-1,shot.y,2,6,a.glow);
      for(const shot of danger) {p.rect(shot.x-1,shot.y,3,6,a.accent);p.rect(shot.x,shot.y+4,1,2,'#ffecb3');}
      p.rect(10,214,300,3,a.line);
      p.rect(x-7,ground+3,14,4,a.glow);
      hero(p,x,ground-1,t,Boolean(ctx.input.x),ctx.input.x<0,ctx.opacity);
      p.text('FORMAZIONE '+alive+' / '+enemies.length,160,222,a.glow,8,true);
    }
  };
};
