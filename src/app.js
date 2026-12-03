import {evaluate} from './rule.js';
import {loadEvidence} from './evidence.js';
import {receiptDifferences, readReceipt} from './receipt.js';
const el = id => document.getElementById(id);
const featured = '3kg4XVSsks2g2EpBdmLtAapAvVGbr938HzNcbxgrDnYQPh8spKRwdQ6N4Vd4xJqXPdMrYyBcWtdXRgaepEUfvrDg';
el('featured').href = '?tx=' + featured;
const example = {rule:{market:'11111111111111111111111111111111',slot:42000300,deadline:1796212920},
  publicationSlot:42000000,block:{blockTime:1796212920},note:''};
const utc = seconds => new Date(seconds * 1000).toISOString().replace('T',' ').replace('.000Z',' UTC');
let record = example, edited = false, request = 0;
function draw() {
  const {rule,publicationSlot,block,note,signature} = record;
  const deadline = rule.deadline + Number(edited);
  const outcome = note === 'Awaiting target slot' ? 'Pending' : evaluate(rule,publicationSlot,block);
  el('source').textContent = signature ? 'Finalized devnet publication' : 'Example record · simulated evidence';
  el('result').textContent = outcome;
  el('result').dataset.outcome = outcome;
  el('receipt').hidden = !signature || edited;
  el('question').textContent = 'Did slot ' + rule.slot.toLocaleString() + ' land by the cutoff?';
  const facts = [['Published at slot',publicationSlot.toLocaleString()],['Committed cutoff',utc(rule.deadline)],
    ['Candidate cutoff',utc(deadline)],['Finalized block time',Number.isInteger(block?.blockTime) ? utc(block.blockTime) : 'Unavailable']];
  if (signature) facts.push(['PREDICT market',rule.market]);
  el('facts').replaceChildren(...facts.flatMap(([label,value]) => {
    const term = document.createElement('dt'), detail = document.createElement('dd');
    term.textContent = label; detail.textContent = value; return [term,detail];
  }));
  el('reason').textContent = edited ? 'Rule changed. The candidate deadline differs by one second. The market outcome above uses the published cutoff.' :
    note || ({YES:'The finalized block timestamp falls on or before the cutoff.',NO:'The finalized block timestamp falls after the cutoff.',
    'Needs review':'A finalized timestamp is required. A missing block cannot establish the outcome.',
    'Late commitment':'Publication came at or after the target slot.'})[outcome];
  el('edit').textContent = edited ? 'Restore published rule' : 'Test a one-second edit';
  el('explorer').hidden = el('blocklink').hidden = !signature;
  el('explorer').href = 'https://explorer.solana.com/tx/' + signature + '?cluster=devnet';
  el('blocklink').href = 'https://explorer.solana.com/block/' + rule.slot + '?cluster=devnet';
}
function displayReceiptCheck(saved, live) {
  const differences = receiptDifferences(saved,live);
  const rows = differences.map(({field,uploaded,published}) => {
    const row = document.createElement('tr');
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = field;
    row.append(heading);
    for (const value of [uploaded,published]) {
      const cell = document.createElement('td');
      const timestamp = field === 'deadline' || field === 'blockTime';
      cell.textContent = timestamp && Number.isSafeInteger(value) && Math.abs(value) <= 8640000000000
        ? utc(value) : JSON.stringify(value) ?? 'Missing';
      row.append(cell);
    }
    return row;
  });
  el('change-rows').replaceChildren(...rows);
  el('changes').hidden = !rows.length;
  el('check-status').textContent = rows.length ? 'Receipt mismatch. The following fields differ.' : 'Receipt verified. All settlement facts match devnet.';
  el('comparison').hidden = false;
}
async function verify(signature, savedReceipt = null) {
  const id = ++request;
  el('comparison').hidden = true;
  el('receipt').hidden = true;
  el('signature').value = signature;
  document.querySelector('article').hidden = true;
  el('message').textContent = 'Reading finalized evidence from Solana…';
  try {
    const loaded = await loadEvidence(signature);
    if (id !== request) return;
    record = loaded; edited = false;
    history.replaceState(null,'','?tx=' + signature);
    draw(); document.querySelector('article').hidden = false;
    el('message').textContent = '';
    if (savedReceipt) displayReceiptCheck(savedReceipt,loaded);
  } catch (e) {if (id === request) el('message').textContent = e.message;}
}
el('lookup').onsubmit = event => {event.preventDefault(); verify(el('signature').value.trim());};
el('receipt-file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  el('comparison').hidden = true;
  const id = ++request;
  event.target.value = '';
  document.querySelector('article').hidden = true;
  el('receipt').hidden = true;
  try {
    if (file.size > 65536) throw new Error('Choose a receipt smaller than 64 KiB.');
    const contents = await file.text();
    if (id !== request) return;
    const receipt = readReceipt(JSON.parse(contents));
    await verify(receipt.signature,receipt);
  } catch (error) {
    if (id === request) el('message').textContent = error instanceof SyntaxError ? 'This file contains invalid JSON.' : error.message;
  }
};
el('edit').onclick = () => {edited = !edited; draw();};
el('example').onclick = () => {request++; record = example; edited = false; el('comparison').hidden = true; el('message').textContent = '';
  el('signature').value = ''; history.replaceState(null,'',location.pathname); document.querySelector('article').hidden = false; draw();};
el('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    el('message').textContent = 'Verification link copied.';
  } catch {
    el('message').textContent = 'Copy the verification link from the address bar.';
  }
};
el('download').onclick = () => {
  const receipt = {
    format:'resolvekit-evidence-v1', cluster:'devnet', ...record,
    verdict:el('result').textContent, retrievedAt:record.retrievedAt,
    publicationUrl:el('explorer').href, blockUrl:el('blocklink').href
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(receipt,null,2)],{type:'application/json'}));
  const link = document.createElement('a');
  link.href = url; link.download = 'resolvekit-slot-' + record.rule.slot + '.json';
  link.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
};
verify(new URLSearchParams(location.search).get('tx') ?? featured);
