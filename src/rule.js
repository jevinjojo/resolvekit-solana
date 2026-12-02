export const MEMO = 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
export const PROGRAM = 'GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y';
export const PREFIX = 'ResolveKit/1 ';

// Version 1 always compares the exact finalized slot's blockTime, inclusively.
// Skipped slots, unavailable blocks and null timestamps require manual review.
export function validate(rule) {
  if (!rule || !Number.isSafeInteger(rule.slot) || rule.slot <= 0 ||
      !Number.isSafeInteger(rule.deadline) || rule.deadline <= 0 ||
      rule.deadline > 253402300799 || typeof rule.market !== 'string' ||
      !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(rule.market))
    throw new Error('Invalid version 1 rule.');
  return rule;
}

export function evaluate(rule, publicationSlot, block) {
  validate(rule);
  if (!Number.isSafeInteger(publicationSlot) || publicationSlot >= rule.slot)
    return 'Late commitment';
  if (!Number.isSafeInteger(block?.blockTime)) return 'Needs review';
  return block.blockTime <= rule.deadline ? 'YES' : 'NO';
}
