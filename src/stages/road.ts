import {clamp,mod,overlap} from '../math.ts';
import type {StageFactory} from '../stage';

export const bridgeStarts=[370,780,1210,1660,2060,2490] as const;
const extraBridges=[560,1450] as const;
const carY=177;
const jumpHeight=24;
const bridgeClearance=4;
const edgeTolerance=9;

export const create:StageFactory = ctx => {
  const d=ctx.tuning.road;
  const gaps=ctx.tuning.mix?[...bridgeStarts,...extraBridges]:bridgeStarts;
  const speed=d.scroll*ctx.tuning.speed;
  let progress=0,x=160,air=0,height=0;
  const numberOfCars=28+ctx.tuning.extra*4;
  const traffic=Array.from({length:numberOfCars},(_,i)=>({
    at:120+i*(d.length-130)/(numberOfCars-1),lane:i%3,
    x:108+((i*5)%3)*52-(ctx.tuning.mix&&i%7===0?14:0)
  })).filter(car=>ctx.tuning.extra>0||gaps.every(gap=>car.at<gap-d.approach-12||car.at>gap+d.gap+22));
  const groundY=(at:number)=>carY+progress-at;
  const trafficY=(at:number)=>carY+(progress-at)*d.traffic/d.scroll;
  return {
    step(dt) {
      progress+=dt*speed;
      x=clamp(x+ctx.input.x*d.steer*dt,89,231);
      if(ctx.input.tap('action')&&air===0) {
        air=d.jump;
        ctx.sound('jump');
      }
      air=Math.max(0,air-dt);
      height=air>0?Math.sin(air/d.jump*Math.PI)*jumpHeight:0;
      for(const gap of gaps) {
        if(progress>gap+edgeTolerance&&progress<gap+d.gap-2&&height<bridgeClearance&&
          ctx.hurt('Auto caduta nel ponte interrotto',()=>{progress=gap+d.gap+18;air=0;height=0;x=160;})) return;
      }
      for(const car of traffic) {
        const cy=trafficY(car.at);
        if(height<8 && overlap({x,y:carY},{x:car.x,y:cy},12,13) &&
          ctx.hurt('Urto con un veicolo',()=>{x=160;progress+=30;})) return;
      }
      if(progress>=d.length) ctx.finish();
    },
    draw(p) {
      const a=ctx.art;
      p.rect(0,0,320,240,a.sky);
      p.rect(63,21,194,214,a.dark);
      p.rect(81,21,158,214,'#242039');
      p.rect(82,21,2,214,a.accent);
      p.rect(236,21,2,214,a.accent);
      const shift=mod(progress,20);
      for(let z=20;z<235;z+=20) {
        const yy=z+shift;
        p.rect(56,yy,7,2,a.line);
        p.rect(257,yy,7,2,a.line);
        for(const lx of [134,186]) p.rect(lx,yy,1,9,a.line);
        p.rect(35,yy,2,2,a.glow,.48);
        p.rect(282,yy+7,2,2,a.glow,.48);
      }
      for(const gap of gaps) {
        const near=groundY(gap),far=groundY(gap+d.gap);
        if(near<21 || far>225) continue;
        p.rect(64,Math.max(21,far),192,Math.min(225,near)-Math.max(21,far),a.sky);
        for(let i=0;i<3;i++) {
          const sy=far+7+i*10;
          if(sy>=21&&sy<225) p.line(66,sy,253,sy,a.glow);
        }
        for(const yy of [far,near]) if(yy>21&&yy<226) for(let xx=83;xx<236;xx+=12) p.rect(xx,yy,6,3,a.accent);
        if(near+5>26&&near+5<212) {
          const ready=gap-progress<=d.approach&&progress<gap;
          p.text(ready&&air===0?'SALTA ORA':'PONTE INTERROTTO',160,near+5,ready?a.glow:a.accent,8,true);
        }
      }
      for(const car of traffic) {
        const cy=trafficY(car.at);
        if(cy>30&&cy<216) p.sprite('van',car.x,cy,1.18,car.lane===1);
      }
      p.dot(x,carY,9,a.sky,.8);
      p.sprite('car',x,carY-height,1.65,false,ctx.opacity);
      p.rect(20,224,280,2,a.line,.5);
      p.rect(20,224,280*Math.min(1,progress/d.length),2,a.glow);
    }
  };
};
