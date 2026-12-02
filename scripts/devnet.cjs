const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {randomInt} = require('node:crypto');
const {Connection, PublicKey, Keypair, Transaction, TransactionInstruction,
  sendAndConfirmTransaction, ComputeBudgetProgram} = require('@solana/web3.js');
const {PmAmmClient} = require('@pm-amm/sdk');

async function main() {
  const {MEMO, PROGRAM, PREFIX} = await import('../src/rule.js');
  const folder = path.join(os.homedir(), '.resolvekit-devnet');
  const file = path.join(folder, 'wallet.json');
  const mode = process.argv[2];
  if (mode === 'wallet' && !fs.existsSync(file)) {
    fs.mkdirSync(folder, {recursive:true, mode:0o700});
    fs.writeFileSync(file, JSON.stringify([...Keypair.generate().secretKey]), {flag:'wx', mode:0o600});
  }
  const signer = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(file, 'utf8'))));
  if (mode === 'wallet') return console.log('Devnet public address:', signer.publicKey.toBase58());
  if (mode !== 'publish') throw new Error('Use wallet or publish.');
  const connection = new Connection('https://api.devnet.solana.com', 'finalized');
  const client = PmAmmClient.readOnly(connection, new PublicKey(PROGRAM),
    new PublicKey('3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ'));
  const marketId = randomInt(1, 2 ** 46);
  const currentSlot = await connection.getSlot();
  const now = await connection.getBlockTime(currentSlot);
  if (!Number.isInteger(now)) throw new Error('Latest slot time unavailable. Retry shortly.');
  const rule = {market:client.marketPda(marketId).toBase58(), slot:currentSlot + 300, deadline:now + 125};
  const initialize = await client.ix.initializeMarket({authority:signer.publicKey, marketId,
    endTs:now + 600, name:'Slot ' + rule.slot + ' by cutoff?', initialPriceBps:5000});
  const tx = new Transaction().add(ComputeBudgetProgram.setComputeUnitLimit({units:500000}), initialize,
    new TransactionInstruction({programId:new PublicKey(MEMO),keys:[{pubkey:signer.publicKey,isSigner:true,isWritable:false}],
      data:Buffer.from(PREFIX + JSON.stringify(rule))}));
  const signature = await sendAndConfirmTransaction(connection, tx, [signer], {commitment:'finalized'});
  console.log('Verification link: http://localhost:5173/?tx=' + signature);
}
main().catch(error => {console.error(error.message); process.exitCode = 1;});
