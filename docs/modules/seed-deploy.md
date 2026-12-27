# Module 2: Seeding, Deploy & State (`module:seed-deploy`)

## Owned Files

- `src/commands/seed.js` — `fundAccount`, `seedCommand`
- `src/commands/deploy.js` — `validateWasmPath`, `extractContractId`, `deployCommand`
- `src/commands/contracts.js` — `inspectOnChain`, `contractsCommand`
- `src/lib/retry.js` — `withRetry(fn, { retries, delayMs, factor, sleep })`
- `src/lib/state.js` — `STATE_FILE`, `ACCOUNTS_FILE`, `CONTRACTS_FILE`, `readJson`, `writeJson`, `clearState`, `sandboxDirExists`

## Key Behaviors

- **Friendbot seeding**: `seedCommand` validates the config with `validateConfig`, generates random `@stellar/stellar-sdk` `Keypair` instances, and derives the Friendbot endpoint by replacing `/soroban/rpc` with `/friendbot` on `state.rpcUrl`. Transient HTTP failures are retried with exponential backoff via `withRetry`.
- **WASM validation**: `validateWasmPath` verifies the target exists, is a regular file (not a directory), ends with `.wasm`, and starts with the WASM magic header (`\0asm`) before spawning `soroban contract deploy`.
- **Atomic contract state**: `deployCommand` only writes `.sandbox/contracts.json` when `soroban contract deploy` succeeds and `extractContractId` matches `/^C[A-Z2-7]{55}$/`.
- **Contract inspection**: `contractsCommand [name]` lists recorded aliases or calls `soroban contract info hash` and `soroban contract info interface` via `inspectOnChain`.

## Testing

```bash
node --test test/seed.test.js test/deploy.test.js test/deployCommand.test.js test/contracts.test.js test/retry.test.js test/state.test.js
```
