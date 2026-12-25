import assert from 'node:assert/strict';
import test from 'node:test';
import {resolveStick} from '../src/joystick.ts';

test('the joystick is centered in its dead zone and clamps the visible thumb',()=>{
  const inner=resolveStick(4,-4,30,false);
  assert.deepEqual(inner,{x:0,y:0,thumbX:0,thumbY:0});
  const outer=resolveStick(90,120,30,false);
  assert.deepEqual([outer.x,outer.y,outer.direction],[0,1,'down']);
  assert.ok(Math.abs(Math.hypot(outer.thumbX,outer.thumbY)-30)<.001);
});

test('the grid uses one axis, keeping a stable direction near the boundary',()=>{
  const ambiguous=resolveStick(-21,-22,30,false,'left');
  assert.deepEqual([ambiguous.x,ambiguous.y,ambiguous.direction],[-1,0,'left']);
  const turned=resolveStick(-14,-26,30,false,ambiguous.direction);
  assert.deepEqual([turned.x,turned.y,turned.direction],[0,-1,'up']);
  const reversed=resolveStick(29,-5,30,false,turned.direction);
  assert.deepEqual([reversed.x,reversed.y,reversed.direction],[1,0,'right']);
});

test('the aiming mode admits a diagonal and still snaps shallow angles to an axis',()=>{
  const diagonal=resolveStick(20,-19,30,true);
  assert.deepEqual([diagonal.x,diagonal.y],[1,-1]);
  const shallow=resolveStick(27,-5,30,true);
  assert.deepEqual([shallow.x,shallow.y],[1,0]);
});
