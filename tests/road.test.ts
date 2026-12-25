import assert from 'node:assert/strict';
import test from 'node:test';
import {difficulty,STEP} from '../src/config.ts';
import {bridgeStarts,create} from '../src/stages/road.ts';
import type {StageContext} from '../src/stage.ts';

for(const lead of [66,35,0]) {
  test('all six first-cycle bridges are clear with a jump '+lead+' pixels before the edge',()=>{
    const tuning=difficulty(1);
    let next=0, jumps=0, pressed=false, finished=false;
    const context={
      tuning,
      input:{x:-1,tap:()=>pressed},
      sound:()=>{jumps++;},
      hurt:(reason:string)=>assert.fail(reason),
      finish:()=>{finished=true;}
    } as unknown as StageContext;
    const road=create(context);
    const frames=Math.ceil(tuning.road.length/(tuning.road.scroll*STEP))+1;
    for(let frame=1;frame<=frames&&!finished;frame++) {
      const progress=frame*tuning.road.scroll*STEP;
      pressed=next<bridgeStarts.length&&progress>=bridgeStarts[next]-lead;
      if(pressed) next++;
      road.step(STEP);
    }
    assert.equal(jumps,bridgeStarts.length);
    assert.ok(finished);
  });
}

test('driving into the first bridge gap still costs a life',()=>{
  let reason='';
  const context={
    tuning:difficulty(1),input:{x:-1,tap:()=>false},
    hurt:(value:string)=>{reason=value;return true;},finish:()=>assert.fail('Expected to fall')
  } as unknown as StageContext;
  const road=create(context);
  for(let frame=0;frame<900&&!reason;frame++) road.step(STEP);
  assert.equal(reason,'Auto caduta nel ponte interrotto');
});
