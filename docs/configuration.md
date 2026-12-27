# Configuration Reference

Soroban Sandbox is configured through CLI flags, JSON configuration/scenario files, and local `.sandbox/` state files.

## CLI Options Summary

| Command | Flag | Default | Description |
|---|---|---|---|
| `init` | `--network <name>` | `standalone` | `standalone` (Docker `stellar/quickstart:latest`), `testnet`, or `futurenet` |
| `init` | `--port <port>` | `8000` | Host port mapped to container port `8000` for standalone RPC/Friendbot |
| `init` | `--health-retries <n>` | `30` | Maximum `getHealth` JSON-RPC polling attempts |
| `init` | `--health-delay <ms>` | `2000` | Delay in milliseconds between `getHealth` attempts |
| `init` | `-q, --quiet` | `false` | Suppress non-error output |
| `seed` | `-c, --config <path>` | `sandbox.config.json` | Path to account seed JSON config |
| `seed` | `--retries <n>` | `3` | Retry count with exponential backoff (`500ms * 2^attempt`) for Friendbot |
| `seed` | `-q, --quiet` | `false` | Suppress non-error output |
| `deploy` | `--as <accountName>` | First seeded account | Seeded account name used to sign deployment |
| `deploy` | `--name <contractName>` | WASM filename stem | Contract alias recorded in `.sandbox/contracts.json` |
| `deploy` | `--json` / `-q, --quiet` | `false` | Emit JSON result or suppress progress output |
| `run` | `--json` / `-q, --quiet` | `false` | Emit JSON outcome or suppress `[PASS]` lines |
| `status` | `--json` | `false` | Emit status JSON (secrets are always stripped) |
| `contracts` | `--json` | `false` | Emit contract list or inspection result as JSON |
| `ui` | `-p, --port <port>` | `4545` | Port for the Express server and built React dashboard |
| `logs` | `--no-follow` / `--tail <lines>` | Follow enabled | Print current Docker logs or limit tail lines |
| `reset` | `--dry-run` | `false` | Show container stop and `.sandbox/` deletion without modifying state |
| `reset` | `--json` | `false` | Emit `{ reset, dryRun, stoppedContainer }`; `stoppedContainer` is `null` when no container was stopped, and with `--dry-run` names the one that would be |

## Remote Network Endpoints (`src/commands/init.js`)

| Network | RPC URL | Network Passphrase |
|---|---|---|
| `standalone` | `http://localhost:<port>/soroban/rpc` | `Standalone Network ; February 2017` |
| `testnet` | `https://soroban-testnet.stellar.org` | `Test SDF Network ; September 2015` |
| `futurenet` | `https://rpc-futurenet.stellar.org` | `Test SDF Future Network ; October 2022` |

## Seed Config Schema (`CONFIG_SCHEMA` in `src/lib/schemas.js`)

Example ([`examples/sandbox.config.json`](../examples/sandbox.config.json)):

```json
{
  "accounts": [
    { "name": "alice", "startingBalance": 10000 },
    { "name": "bob", "startingBalance": 10000 }
  ]
}
```

- `accounts`: required non-empty array of `{ name: string, startingBalance?: number > 0 }`.
- `additionalProperties: false` at top level and item level.

## Scenario Schema (`SCENARIO_SCHEMA` in `src/lib/schemas.js`)

Example ([`examples/token.scenario.json`](../examples/token.scenario.json)):

- `steps`: required non-empty array of step objects:
  - `label` (optional `string`)
  - `contract` (required `string`, must exist in `.sandbox/contracts.json`)
  - `as` (required `string`, must exist in `.sandbox/accounts.json`)
  - `method` (required `string`)
  - `args` (optional array of `{ name: string, value: string | number | boolean | { account: string } }`)
  - `expect` (optional `string | number | boolean`)

## Runtime State Directory (`.sandbox/`)

- `.sandbox/state.json`: `{ running, network, containerName, rpcUrl, networkPassphrase, startedAt }`
- `.sandbox/accounts.json`: `{ [name]: { publicKey, secret, startingBalance } }` (**gitignored — never commit**)
- `.sandbox/contracts.json`: `{ [name]: { contractId, wasmPath, deployedBy, deployedAt } }`
