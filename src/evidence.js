import {MEMO, PROGRAM, PREFIX, validate} from './rule.js';
async function rpc(method, params) {
  const response = await fetch('https://api.devnet.solana.com', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0', id:1, method, params}), signal:AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error('Devnet RPC returned HTTP ' + response.status + '. Retry shortly.');
  const payload = await response.json();
  if (payload.error) throw new Error(payload.error.message);
  return payload.result;
}
export async function loadEvidence(signature) {
  if (!/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(signature)) throw new Error('Enter a devnet transaction signature.');
  const tx = await rpc('getTransaction',[signature,{encoding:'jsonParsed',commitment:'finalized',maxSupportedTransactionVersion:0}]);
  if (!tx?.meta || tx.meta.err) throw new Error('Successful finalized publication unavailable.');
  const message = tx.transaction.message;
  const memos = message.instructions.filter(i => i.programId === MEMO && typeof i.parsed === 'string' && i.parsed.startsWith(PREFIX));
  if (memos.length !== 1) throw new Error('Expected one ResolveKit settlement rule.');
  const rule = validate(JSON.parse(memos[0].parsed.slice(PREFIX.length)));
  const index = message.accountKeys.findIndex(key => key.pubkey === rule.market);
  const account = await rpc('getAccountInfo',[rule.market,{encoding:'base64',commitment:'finalized',dataSlice:{offset:0,length:8}}]);
  const discriminator = new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('account:Market'))).slice(0,8);
  if (index < 0 || tx.meta.preBalances[index] !== 0 || tx.meta.postBalances[index] <= 0 ||
      account.value?.owner !== PROGRAM || account.value.data[0] !== btoa(String.fromCharCode(...discriminator)) ||
      !message.instructions.some(i => i.programId === PROGRAM && i.accounts?.includes(rule.market)))
    throw new Error('Publication must create the referenced PREDICT binary market in the same transaction.');
  let block = null, note = '';
  if (await rpc('getSlot',[{commitment:'finalized'}]) < rule.slot) note = 'Awaiting target slot';
  else {
    try { block = await rpc('getBlock',[rule.slot,{commitment:'finalized',transactionDetails:'none',rewards:false}]); }
    catch (error) { note = 'Evidence unavailable: ' + error.message; }
  }
  return {rule, publicationSlot:tx.slot, block, note, signature,retrievedAt:new Date().toISOString()};
}
