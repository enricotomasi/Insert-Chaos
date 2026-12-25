import assert from 'node:assert/strict';
import test from 'node:test';
import {difficulty} from '../src/config.ts';
import {MonitorTrail} from '../src/stages/trail.ts';
import type {Painter} from '../src/art.ts';
import type {StageContext} from '../src/stage.ts';

test('only the Coda displays one link on its first pickup and grows on later pickups',()=>{
  const trail=new MonitorTrail();
  const context={tuning:difficulty(1)} as StageContext;
  const links:number[]=[];
  const painter={sprite:(_key:string,x:number)=>links.push(x),dot:()=>{}} as unknown as Painter;
  for(let x=0;x<12;x++) trail.record({x,y:5},11);
  trail.draw(painter,23,context,point=>point);
  assert.deepEqual(links,[]);
  trail.enable();
  for(let x=0;x<12;x++) trail.record({x,y:5},11);
  trail.draw(painter,1,context,point=>point);
  assert.deepEqual(links,[10]);
  links.length=0;
  trail.draw(painter,7,context,point=>point);
  assert.deepEqual(links,[10,9,8,7]);
  assert.equal(trail.touches({x:7,y:5},7,context),false);
});

test('the coda warning is followed by one active link at a time',()=>{
  const trail=new MonitorTrail();
  const context={tuning:difficulty(1)} as StageContext;
  const {trailGrace,activationStep}=context.tuning.maze;
  trail.enable();
  for(let x=0;x<12;x++) trail.record({x,y:5},11);
  trail.update(trailGrace/2);
  assert.equal(trail.touches({x:0,y:5},110,context),false);
  trail.update(trailGrace/2);
  assert.equal(trail.touches({x:0,y:5},110,context),true);
  assert.equal(trail.touches({x:1,y:5},110,context),false);
  trail.update(activationStep+.01);
  assert.equal(trail.touches({x:1,y:5},110,context),true);
  assert.equal(trail.touches({x:10,y:5},110,context),false);
  trail.clear();
  assert.equal(trail.touches({x:0,y:5},110,context),false);
});
