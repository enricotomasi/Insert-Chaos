import assert from 'node:assert/strict';
import test from 'node:test';
import {chapters, difficulty} from '../src/config.ts';
import {addScore, advance, loseLife, newGame, STAGE_COUNT, START_LIVES} from '../src/state.ts';

test('a fresh game preserves the record and resets progression', () => {
  const state=newGame(250);
  assert.deepEqual(state,{score:0,record:250,lives:START_LIVES,infiniteLives:false,stage:0,cycle:1});
  addScore(state,300);
  assert.equal(state.record,300);
  assert.equal(newGame(state.record).record,300);
  assert.equal(newGame(state.record).score,0);
});

test('each transition awards points and preserves lives, including the return to the maze', () => {
  const state=newGame();
  loseLife(state);
  addScore(state,75);
  assert.equal(chapters.length,STAGE_COUNT);
  for(let i=1;i<=STAGE_COUNT;i++) {
    advance(state);
    assert.equal(state.stage,i%STAGE_COUNT);
    assert.equal(state.cycle,i===STAGE_COUNT?2:1);
    assert.equal(state.score,75+i*150);
    assert.equal(state.record,state.score);
    assert.equal(state.lives,START_LIVES-1);
  }
  assert.ok(difficulty(state.cycle).speed>difficulty(1).speed);
});

test('the last hit ends the run and lives cannot become negative', () => {
  const state=newGame();
  for(let i=1;i<START_LIVES;i++) assert.equal(loseLife(state),false);
  assert.equal(loseLife(state),true);
  assert.equal(loseLife(state),true);
  assert.equal(state.lives,0);
  assert.equal(newGame().lives,START_LIVES);
});

test('difficulty increases gradually, combines mechanics, and caps its scaling', () => {
  const first=difficulty(1),second=difficulty(2),third=difficulty(3);
  assert.deepEqual([first.extra,first.speed,first.mix],[0,1,false]);
  assert.ok(second.speed>first.speed&&second.extra>first.extra);
  assert.ok(third.speed>second.speed&&third.mix);
  for(let cycle=2;cycle<30;cycle++) {
    assert.ok(difficulty(cycle).speed>=difficulty(cycle-1).speed);
    assert.ok(difficulty(cycle).extra>=difficulty(cycle-1).extra);
  }
  const capped=difficulty(8);
  capped.duel.missLimit=1;
  assert.deepEqual(difficulty(99),capped);
});

test('practice protects lives across stages without recording its score', () => {
  const state=newGame(120,true);
  for(let i=0;i<10;i++) {
    assert.equal(loseLife(state),false);
    advance(state);
  }
  assert.equal(state.lives,START_LIVES);
  assert.equal(state.score,1500);
  assert.equal(state.record,120);
  assert.equal(state.cycle,2);
  assert.equal(newGame(state.record).infiniteLives,false);
});
