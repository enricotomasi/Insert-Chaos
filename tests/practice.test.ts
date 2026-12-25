import assert from 'node:assert/strict';
import test from 'node:test';
import {PracticeCode} from '../src/practice.ts';

test('practice code activates only when the connected word is typed',()=>{
  const keys=new PracticeCode();
  assert.ok(Array.from('raccatta monitor',key=>keys.press(key)).every(value=>!value));
  const result=Array.from('RACCATTAMONITOR',key=>keys.press(key));
  assert.ok(result.slice(0,-1).every(value=>!value));
  assert.equal(result.at(-1),true);
  assert.equal(keys.press('r'),false);
});
