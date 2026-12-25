import {hero} from '../art.ts';
import {clamp,overlap} from '../math.ts';
import type {StageFactory} from '../stage';

const baseY=173, from={x:51,y:163};
const targets=[{x:262,y:159},{x:278,y:147},{x:245,y:171},{x:266,y:137},{x:235,y:154}];
const roofs=[{x:12,w:66,y:baseY},{x:96,w:44,y:196},{x:162,w:37,y:183},{x:218,w:85,y:178}];
const minAngle=18,maxAngle=77,minPower=62,maxPower=175;
const radians=(angle:number)=>angle*Math.PI/180;

export const create:StageFactory=ctx=>{
  const d=ctx.tuning.duel;
  const goal=d.hits+Math.min(2,ctx.tuning.extra);
  let angle=53,power=105,hit=0,t=0,miss=0;
  let shot:{age:number;vx:number;vy:number}|undefined;
  const target=()=>targets[hit%targets.length];
  const wind=()=>ctx.tuning.mix ? (hit%2?1:-1)*d.gust*ctx.tuning.speed : 0;
  const position=(projectile:NonNullable<typeof shot>)=>{
    const {age,vx,vy}=projectile;
    return {x:from.x+vx*age+wind()*age*age/2,y:from.y+vy*age+d.gravity*age*age/2};
  };
  const chargeMisses=()=>ctx.hurt(
    d.missLimit===1?'Un lancio a vuoto':d.missLimit+' lanci a vuoto',
    ()=>{miss=0;}
  );

  return {
    step(dt) {
      t+=dt;
      if(miss>=d.missLimit) {
        chargeMisses();
        return;
      }
      angle=clamp(angle-ctx.input.y*dt*44,minAngle,maxAngle);
      power=clamp(power+ctx.input.x*dt*64,minPower,maxPower);
      if(ctx.input.tap('action')&&!shot) {
        const direction=radians(Math.round(angle));
        const strength=Math.round(power);
        shot={age:0,vx:Math.cos(direction)*strength,vy:-Math.sin(direction)*strength};
        ctx.sound('jump');
      }
      if(!shot) return;
      shot.age+=dt;
      const pos=position(shot);
      if(overlap(pos,target(),12,13)) {
        shot=undefined; hit++; ctx.points(100,'collect');
        if(hit>=goal) ctx.finish();
      } else if(pos.x>318||pos.x<0||pos.y>221||roofs.some(b=>pos.x>b.x&&pos.x<b.x+b.w&&pos.y>b.y+1)) {
        shot=undefined; miss++;
        if(miss>=d.missLimit) chargeMisses();
      }
    },
    draw(p) {
      const a=ctx.art;
      p.rect(0,0,320,240,a.sky);
      p.stars(t,a,22,174);
      p.dot(124,67,22,a.accent,.66);
      p.dot(124,67,17,a.sky,1);
      p.skyline(a,211,44);
      for(const roof of roofs) {
        p.rect(roof.x,roof.y,roof.w,211-roof.y,a.dark);
        p.rect(roof.x,roof.y,roof.w,3,a.line);
        for(let x=roof.x+7;x<roof.x+roof.w-5;x+=9)p.rect(x,roof.y+9,3,7,a.glow,.6);
      }
      const enemy=target();
      p.rect(enemy.x-1,enemy.y+4,2,178-enemy.y,a.line);
      p.rect(enemy.x-11,enemy.y+5,22,2,a.accent);
      p.sprite('drone',enemy.x,enemy.y,1.5);
      if(shot) {
        const pos=position(shot);
        if(pos.y>=22) p.sprite('rock',pos.x,pos.y);
      }
      hero(p,from.x-8,baseY-6,t,false,false,ctx.opacity);

      p.rect(0,212,320,28,a.dark);
      p.rect(0,212,320,1,a.line);
      const pivot={x:13,y:233};
      for(const tick of [20,35,50,65,77]) {
        const r=radians(tick);
        p.rect(pivot.x+Math.cos(r)*15,pivot.y-Math.sin(r)*15,1,1,a.line);
      }
      const direction=radians(Math.round(angle));
      p.line(pivot.x,pivot.y,pivot.x+Math.cos(direction)*13,pivot.y-Math.sin(direction)*13,a.glow,2);
      p.rect(pivot.x-1,pivot.y-1,3,3,a.glow);
      p.text('ANG '+Math.round(angle)+'°',36,222,a.glow);
      p.text('POT '+Math.round(power),104,217,a.accent);
      p.rect(104,230,54,3,a.sky);
      p.rect(104,230,54*(power-minPower)/(maxPower-minPower),3,a.accent);
      p.text('COLPI '+hit+'/'+goal,182,222,a.glow);
      p.text('ERRORI '+miss+'/'+d.missLimit,256,222,a.accent);
    }
  };
};
