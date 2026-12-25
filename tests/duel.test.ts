import assert from 'node:assert/strict';
import test from 'node:test';
import {create} from '../src/stages/duel.ts';
import {difficulty,STEP} from '../src/config.ts';
import {mazeArt,type Painter} from '../src/art.ts';
import type {StageContext} from '../src/stage.ts';

function playDuel(cycle:number) {
  let fired=false, adjustPower=0, loss=0, hits=0, throws=0;
  const input={get x(){return adjustPower;}, y:0, tap:()=>fired, down:()=>true};
  const context={
    art:mazeArt, tuning:difficulty(cycle), input, opacity:1,
    points:()=>{hits++;},sound:()=>{throws++;},
    hurt:(_reason:string,recover:()=>void)=>{loss++;recover();return true;},finish:()=>{}
  } as unknown as StageContext;
  const duel=create(context);
  const simulate=(seconds:number)=>{
    for(let i=0;i<Math.ceil(seconds/STEP);i++)duel.step(STEP);
  };
  return {
    fire:()=>{
      fired=true;duel.step(STEP);fired=false;
      simulate(6);
    },
    adjust:(seconds:number,direction:number)=>{
      adjustPower=direction;
      simulate(seconds);
      adjustPower=0;
    },
    get losses(){return loss;},
    get hits(){return hits;},
    get throws(){return throws;},
    draw:(painter:Painter)=>duel.draw(painter)
  };
}

for(const [cycle,misses] of [[1,10],[2,9],[3,8],[10,1],[15,1]]) {
  test('duel cycle '+cycle+' costs a life on miss '+misses,()=>{
    const duel=playDuel(cycle);
    for(let i=1;i<misses;i++) {
      duel.fire();
      assert.equal(duel.losses,0);
    }
    duel.fire();
    assert.equal(duel.hits,0);
    assert.equal(duel.losses,1);
    assert.equal(duel.throws,misses);
    for(let i=1;i<misses;i++)duel.fire();
    assert.equal(duel.losses,1);
    duel.fire();
    assert.equal(duel.losses,2);
  });
}

test('errors remain on the counter after a successful throw',()=>{
  const duel=playDuel(1);
  duel.fire();
  duel.adjust(.625,1);
  duel.fire();
  assert.equal(duel.hits,1);
  duel.adjust(.625,-1);
  for(let i=0;i<8;i++)duel.fire();
  assert.equal(duel.losses,0);
  duel.fire();
  assert.equal(duel.hits,1);
  assert.equal(duel.losses,1);
});

test('the idle view shows the angle selector with no predicted impact markers',()=>{
  const duel=playDuel(1);
  const labels:string[]=[];
  const dots:number[]=[];
  const noOp=()=>{};
  duel.draw({
    stars:noOp,dot:noOp,skyline:noOp,line:noOp,
    rect:(_x:number,_y:number,w:number,h:number)=>{if(w===2&&h===2)dots.push(w);},
    sprite:noOp,text:(value:string)=>labels.push(value)
  } as unknown as Painter);
  assert.ok(labels.includes('ANG 53°'));
  assert.ok(labels.includes('ERRORI 0/10'));
  assert.deepEqual(dots,[]);
});
