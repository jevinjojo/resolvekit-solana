const test = require('node:test');
const assert = require('node:assert/strict');
const {publicationPlan} = require('../scripts/publication-options.cjs');
const args = ['--slot','500','--cutoff','2026-12-02T09:00:00Z'];
const plan = options => publicationPlan(options,100,1000);
test('preview suggests future terms without publishing',()=>{
  assert.deepEqual(plan(['--preview']),{slot:400,deadline:1125,preview:true});
  assert.equal(plan([]).preview,false);
});
test('explicit confirmation preserves both previewed terms',()=>{
  const preview = plan(args);
  assert.equal(preview.preview,true);
  assert.deepEqual(plan([...args,'--confirm']),{...preview,preview:false});
});
test('reject incomplete, expired, normalized or ambiguous terms',()=>{
  for (const invalid of [['--slot','500'],['--confirm'],[...args,'--preview','--confirm'],
    ['--slot','100','--cutoff',args[3]],['--slot','500','--cutoff','1970-01-01T00:01:00Z'],
    ['--slot','500','--cutoff','2026-02-30T00:00:00Z']])
    assert.throws(()=>plan(invalid));
});
