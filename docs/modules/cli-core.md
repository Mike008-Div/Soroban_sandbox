# Module 1: CLI Core & Lifecycle (`module:cli-core`)

## Owned Files

- `src/index.js` — Commander program definition, 10 subcommands, global shutdown registration
- `src/commands/init.js` — `initCommand`, `buildRunArgs`, `parsePositiveInt`, `REMOTE_NETWORKS`
- `src/commands/status.js` — `getStatus`, `statusCommand`
- `src/commands/logs.js` — `buildLogsArgs`, `logsCommand`
- `src/commands/reset.js` — `resetCommand` (`--dry-run` and `--json` support)
- `src/commands/completion.js` — `COMMAND_NAMES`, `generateBashCompletion`, `generateZshCompletion`, `generatePowerShellCompletion`, `completionCommand`
- `src/lib/logger.js` — `createLogger({ quiet })`
- `src/lib/shell.js` — `run`, `commandExists`, `killActiveChildren`, `redactArgs`, `redactText`
- `src/lib/shutdown.js` — `registerShutdownHandler`, `_resetForTests`
- `src/lib/gitignore.js` — `isSandboxDirGitignored`, `warnIfSandboxDirNotGitignored`

## Key Behaviors

- **Shutdown safety**: `registerShutdownHandler` tracks `SIGINT` and `SIGTERM`, terminates active child processes (such as streaming `docker logs -f`) via `killActiveChildren`, and exits with `130` or `143` (or `1` on repeated signal).
- **Secret redaction**: `shell.js` masks `S[A-Z2-7]{55}` keys and values after `--source`, `--source-account`, and `--secret-key` flags before throwing command failure errors.
- **Remote vs local networks**: `initCommand` rejects unknown `--network` values before mutating `.sandbox/state.json`. For `testnet`/`futurenet`, it sets `containerName: null` and skips Docker.

## Testing

```bash
node --test test/init.test.js test/status.test.js test/logs.test.js test/reset.test.js test/completion.test.js test/logger.test.js test/shell.test.js test/shutdown.test.js test/gitignore.test.js
```
