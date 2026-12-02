import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate} from '../src/rule.js';
const rule = {market:'11111111111111111111111111111111',slot:100,deadline:500};
test('inclusive UTC cutoff',()=>assert.equal(evaluate(rule,99,{blockTime:500}),'YES'));
test('one second late',()=>assert.equal(evaluate(rule,99,{blockTime:501}),'NO'));
test('missing evidence',()=>assert.equal(evaluate(rule,99,null),'Needs review'));
test('reject same-slot publication',()=>assert.equal(evaluate(rule,100,{blockTime:499}),'Late commitment'));
test('reject fractional slot',()=>assert.throws(()=>evaluate({...rule,slot:1.5},1,null)));
