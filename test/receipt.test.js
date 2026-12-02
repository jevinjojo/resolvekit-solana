import test from 'node:test';
import assert from 'node:assert/strict';
import {compareReceipt,readReceipt} from '../src/receipt.js';
const live = {
  signature:'1'.repeat(80),rule:{market:'1'.repeat(32),slot:100,deadline:500},
  publicationSlot:80,block:{blockTime:499,blockhash:'target',parentSlot:99,previousBlockhash:'parent',blockHeight:87}
};
const saved = {...live,format:'resolvekit-evidence-v1',cluster:'devnet',verdict:'YES'};
test('completed receipt matches independent evidence',()=>assert.deepEqual(compareReceipt(saved,live),[]));
test('one-second deadline change detected even when outcome remains YES',()=>{
  assert.deepEqual(compareReceipt({...saved,rule:{...saved.rule,deadline:501}},live),['deadline']);
});
test('changed block and verdict are both identified',()=>{
  assert.deepEqual(compareReceipt({...saved,block:{...saved.block,blockhash:'other'},verdict:'NO'},live),['blockhash','verdict']);
});
test('RPC evidence gap cannot authenticate a saved result',()=>{
  assert.throws(()=>compareReceipt(saved,{...live,block:null}),/unavailable/);
});
test('wrong network rejected',()=>assert.throws(()=>readReceipt({...saved,cluster:'mainnet'}),/devnet/));
