# Module 3: Schema & Scenarios (`module:scenarios`)

## Owned Files

- `src/commands/run.js` — `runCommand(scenarioPath, options)`
- `src/lib/runScenario.js` — `validateScenarioReferences`, `matchesExpectation`, `runScenario`
- `src/lib/schemas.js` — `CONFIG_SCHEMA`, `SCENARIO_SCHEMA`
- `src/lib/validate.js` — `validateConfig`, `validateScenario`
- `examples/*.json` — `sandbox.config.json`, `token.scenario.json`, `scenario.example.json`

## Key Behaviors

- **Schema validation**: `Ajv({ allErrors: true, allowUnionTypes: true })` validates configs and scenarios before any network or CLI invocation. `formatAjvErrors` prints each error with its field path and parameters, such as `steps[0] must have required property 'as' (missingProperty: as)`, and uses `(root)` for top-level errors.
- **Preflight reference checks**: `validateScenarioReferences` scans every step before executing step 1, reporting all unknown `contract` aliases, unknown `as` accounts, and unknown `{ "account": "<name>" }` argument references at once.
- **Invocation & assertions**: Each step resolves `{ account }` values to the seeded `publicKey`, invokes `soroban contract invoke --id ... --source <secret> --rpc-url ... --network-passphrase ... -- <method> [--arg value]`, and checks `expect` using `matchesExpectation` (which unwraps JSON-quoted return values such as `"100"`).
- **CI exit code**: `runCommand` sets `process.exitCode = 1` if any step fails or throws.

## Testing

```bash
node --test test/validate.test.js test/runScenario.test.js
```
