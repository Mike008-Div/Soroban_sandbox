# Module 3: Schema & Scenarios (`module:scenarios`)

## Owned Files

- `src/commands/run.js` — `runCommand(scenarioPath, options)`
- `src/lib/runScenario.js` — `validateScenarioReferences`, `matchesExpectation`, `runScenario`
- `src/lib/schemas.js` — `CONFIG_SCHEMA`, `SCENARIO_SCHEMA`
- `src/lib/validate.js` — `validateConfig`, `validateScenario`
- `examples/*.json` — `sandbox.config.json`, `token.scenario.json`, `scenario.example.json`

## Key Behaviors

- **Schema validation**: `Ajv({ allErrors: true, allowUnionTypes: true })` validates configs and scenarios before any network or CLI invocation.
- **Preflight reference checks**: `validateScenarioReferences` scans every step before executing step 1, reporting all unknown `contract` aliases, unknown `as` accounts, and unknown `{ "account": "<name>" }` argument references at once.
- **Invocation & assertions**: Each step resolves `{ account }` values to the seeded `publicKey`, invokes `soroban contract invoke --id ... --source <secret> --rpc-url ... --network-passphrase ... -- <method> [--arg value]`, and checks `expect` using `matchesExpectation` (which unwraps JSON-quoted return values such as `"100"`).
- **Step timing**: each result has a numeric `durationMs`, the time its `soroban contract invoke` took. `sandbox run` prints it next to the step, and `--json` includes it.

- **Invocation & assertions**: Each step resolves `{ account }` values to the seeded `publicKey`, invokes `soroban contract invoke --id ... --source <secret> --rpc-url ... --network-passphrase ... -- <method> [--arg value]`, and checks `expect` using `matchesExpectation` (which unwraps JSON-quoted return values such as `"100"`). `false`, `0` and negative numbers are compared like any other value (`expect: false` matches `false`, `expect: 0` matches `0`, and `"1"` does not match `0`), and integers are compared exactly, so u64 and i128 results above 2^53 match their own value.
- **CI exit code**: `runCommand` sets `process.exitCode = 1` if any step fails or throws.

## Testing

```bash
node --test test/validate.test.js test/runScenario.test.js
```
