# Troubleshooting

## `Docker is not available` or container fails health check

- Verify Docker Desktop / daemon is running (`docker info`).
- If port `8000` is already bound, pass a custom port:
  ```bash
  node src/index.js init --port 8001
  ```
- Increase polling retries on slow first image pulls:
  ```bash
  node src/index.js init --health-retries 60 --health-delay 3000
  ```

## `'soroban' is not recognized` / `soroban: command not found`

`src/commands/deploy.js`, `src/commands/contracts.js`, and `src/lib/runScenario.js` invoke the `soroban` CLI binary. Install `stellar-cli` and symlink or alias `stellar` as `soroban` on your `PATH`.

## Warning: `".sandbox" is not in .gitignore`

`.sandbox/accounts.json` stores unencrypted Stellar test secret keys (`S...`). Add `.sandbox/` to your repository's `.gitignore` before committing.

## `Config/Scenario validation failed`

`seed` and `run` validate JSON files with Ajv (`src/lib/schemas.js`).
- Ensure `sandbox.config.json` has a non-empty `accounts` array with `{ "name": "..." }`.
- Ensure scenario steps include `contract`, `as`, and `method`, and that any `{ "account": "<name>" }` references match seeded accounts in `.sandbox/accounts.json`.

## Windows: `deployCommand.test.js` or `cargo test` fails

- **Rust `linker 'link.exe' not found`**: Install Visual Studio Build Tools with **Desktop development with C++** so Cargo can link host build scripts (`proc-macro2`, etc.).
- **`deployCommand.test.js` on Windows**: Older test shims that write a POSIX `#!/bin/sh` `soroban` binary without a `.cmd` wrapper require running in WSL/Git Bash or using a cross-platform test shim.

## Dashboard shows `Dashboard not built yet`

`sandbox ui` serves static assets from `web/dist/`. Build the dashboard once before starting the server:

```bash
npm run dashboard:build
node src/index.js ui
```

## Dashboard data looks stale

The status panel's **Last updated** time changes on every successful poll (every 4 seconds). If it shows **Last successful update** and stops moving, the dashboard can't reach `sandbox ui`: check the server is still running, then use **Retry Connection**. Click **Refresh** to fetch immediately without waiting for the next poll.
