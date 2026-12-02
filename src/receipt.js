import {evaluate, validate} from './rule.js';

export function readReceipt(value) {
  if (value?.format !== 'resolvekit-evidence-v1' || value.cluster !== 'devnet' ||
      typeof value.signature !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(value.signature))
    throw new Error('Choose a ResolveKit v1 devnet evidence receipt.');
  validate(value.rule);
  if (!['YES','NO'].includes(value.verdict))
    throw new Error('Choose a completed YES or NO receipt. Use its publication signature to refresh a pending record.');
  return value;
}

// Compare settlement facts only. Retrieval times and display links can differ.
export function receiptDifferences(saved, live) {
  readReceipt(saved);
  if (!Number.isSafeInteger(live.block?.blockTime))
    throw new Error('Fresh block evidence unavailable. The saved receipt could not be checked.');
  const differences = [];
  function compare(label, a, b) {
    if (a !== b) differences.push({field:label, uploaded:a, published:b});
  }
  compare('publication signature',saved.signature,live.signature);
  compare('market address',saved.rule.market,live.rule.market);
  compare('target slot',saved.rule.slot,live.rule.slot);
  compare('deadline',saved.rule.deadline,live.rule.deadline);
  compare('publication slot',saved.publicationSlot,live.publicationSlot);
  for (const key of ['blockTime','blockhash','blockHeight','parentSlot','previousBlockhash'])
    compare(key,saved.block?.[key],live.block[key]);
  compare('verdict',saved.verdict,evaluate(live.rule,live.publicationSlot,live.block));
  return differences;
}

export function compareReceipt(saved, live) {
  return receiptDifferences(saved,live).map(item => item.field);
}
