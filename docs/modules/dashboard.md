# Module 4: Express API & Dashboard (`module:dashboard`)

## Owned Files

- `src/commands/ui.js` — `uiCommand` (starts Express server and registers shutdown cleanup)
- `src/server.js` — `createServer()` HTTP API + static serving of `web/dist/`
- `web/src/App.jsx` — Polling coordinator (`GET /api/status`, `/api/accounts`, `/api/contracts` every 4s) and retry UI
- `web/src/components/StatusHeader.jsx` — Running/stopped badge, RPC URL, passphrase, timestamp
- `web/src/components/AccountsPanel.jsx` — Seeded account names and public keys
- `web/src/components/ContractsPanel.jsx` — Deployed contract aliases, `C...` IDs, deployer aliases and deployment times
- `web/src/components/ScenarioRunner.jsx` — Interactive form posting `{ scenarioPath }` to `POST /api/run`
- `web/src/index.css`, `web/vite.config.js`

## API Routes (`src/server.js`)

| Method & Path | Response / Behavior |
|---|---|
| `GET /api/status` | Contents of `.sandbox/state.json`, or `{ running: false }` |
| `GET /api/accounts` | Seeded accounts mapped to `{ publicKey, startingBalance }` (secrets stripped) |
| `GET /api/contracts` | Contents of `.sandbox/contracts.json` |
| `POST /api/run` | Accepts `{ scenarioPath }`, calls `runScenario(scenarioPath)`, returns `{ results, passed, failed }` |

## Development & Build

```bash
# Production build served by `sandbox ui`
npm run dashboard:build
node src/index.js ui --port 4545

# Hot reload development (two terminals)
node src/index.js ui
cd web && npm run dev   # Vite proxies /api to http://localhost:4545
```
