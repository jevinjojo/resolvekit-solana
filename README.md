<h1><img src="assets/resolvekit-logo.png" alt="ResolveKit" width="380"></h1>

ResolveKit lets a reader reproduce a binary settlement decision from a rule published on Solana Devnet. A creator initializes a PREDICT binary market and records its exact-slot rule in a Solana Memo in the same transaction. The verifier reads the finalized publication and the target block. Anyone with the publication link can inspect the result without a wallet.

## Run the verifier

Use Node.js 22 and npm. In PowerShell, from the repository root:

```powershell
npm.cmd install
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

Open the local address printed by Vite. The verifier fetches the featured publication directly from devnet. **Open example record** switches to a labeled simulated boundary case. **Test a one-second edit** compares a candidate deadline with the published rule.

## Published settlement record

The creator published the rule at slot 528,613,628. Target slot 528,613,923 had a finalized block timestamp of 09:05:21 UTC on December 2, 2026, exactly 53 seconds before the committed cutoff. The recorded outcome was YES. [Publication](https://explorer.solana.com/tx/3kg4XVSsks2g2EpBdmLtAapAvVGbr938HzNcbxgrDnYQPh8spKRwdQ6N4Vd4xJqXPdMrYyBcWtdXRgaepEUfvrDg?cluster=devnet) · [Target block](https://explorer.solana.com/block/528613923?cluster=devnet)

Readers can download the verification receipt or share a link that retrieves fresh evidence from devnet. Historical availability depends on the RPC provider.

## Recheck a receipt

For an independent receipt check, open **Check a downloaded receipt** and select a completed evidence JSON. The browser extracts its transaction signature, requests fresh evidence and compares the settlement facts. To demonstrate a dispute, change the deadline in a copy by one second and import it. The verifier identifies the changed field even if the computed YES or NO outcome would stay the same. This checks consistency with the referenced publication. Anyone investigating a particular market should also check the market address against their expected address.

## Publish a devnet example

To design your own exact-slot rule, preview a suggested future slot and UTC cutoff:

```powershell
node scripts/devnet.cjs publish --preview
```

The preview reads the current finalized devnet slot and prints a command with concrete values. You can edit its slot and cutoff. Omit `--confirm` to preview those edits. Run with `--confirm` to publish those exact terms before the target and cutoff pass. A preview needs network access and installed dependencies only. Successful publication prints a public verification link for the reader. The no-argument publisher below retains its automatic quick-start behavior.

```powershell
npm.cmd run wallet
```

Fund the printed public address using the [Solana devnet faucet](https://faucet.solana.com). The dedicated development key stays in the user's home directory under `.resolvekit-devnet/wallet.json`. Keep this file private. Publishing consumes free devnet SOL for fees and account creation. Run the following once per new record:

```powershell
npm.cmd run publish:devnet
```

Open the printed verification link with Vite running. If Vite selected another port, use the same query string on that port. The target is 300 slots after the initial observation. After it finalizes, click **Verify record** again. If confirmation times out, check the wallet history in Devnet Explorer before retrying to avoid creating a second record. Deploy the generated `dist/` directory on a static HTTPS host to share links outside localhost.

## Evidence model

- The finalized creation transaction contains the canonical rule as versioned JSON in its memo. The verifier checks the PREDICT program, binary Market account discriminator, and creation-time balance transition. A later memo cannot replace that creation record.
- For version 1, the target is one exact finalized devnet slot. A block time at or before the UTC cutoff yields YES. A later time yields NO. Solana block time is an estimated consensus timestamp. A skipped slot or unavailable timestamp requires review.
- Publication at or after the target slot is too late. An RPC error can prevent verification. The app reads from the public devnet RPC and relies on its finalized view.
- The verdict is evidence for the resolver. Official PREDICT settlement remains with the market authority. The publisher initializes a devnet market without providing liquidity or placing trades.

## Repository

| Path | Responsibility |
| --- | --- |
| `src/rule.js` | Shared rule version, validation and outcome calculation |
| `src/evidence.js` | Finalized RPC evidence and market binding |
| `src/app.js` | Wallet-free verification and comparison interface |
| `scripts/devnet.cjs` | Local development wallet and atomic publication |
| `test/rule.test.js` | Boundary, unavailable evidence and late-publication cases |

Built with the [PREDICT SDK](https://predict-pm-amm.dev/), Solana web3.js and Vite. ResolveKit adds the publication format, evidence checks and verification interface.
