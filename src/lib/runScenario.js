import { promises as fs } from "fs";
import path from "path";
import { run } from "./shell.js";
import { readJson, STATE_FILE, ACCOUNTS_FILE, CONTRACTS_FILE } from "./state.js";
import { validateScenario } from "./validate.js";

/**
 * Checks every step's account/contract references against what's actually
 * seeded/deployed, without running anything. Returns every missing
 * reference at once (not just the first), labeled by which step and field
 * it came from, so a typo three steps in doesn't waste the first two
 * steps' real transactions before failing.
 */
export function validateScenarioReferences(steps, accounts, contracts) {
  const errors = [];

  function checkAccountRef(name, where) {
    if (name !== undefined && !accounts[name]) errors.push(`${where}: unknown account "${name}"`);
  }

  steps.forEach((step, i) => {
    const label = step.label || `step ${i + 1}`;
    if (step.contract !== undefined && !contracts[step.contract]) {
      errors.push(`${label}: unknown contract "${step.contract}"`);
    }
    checkAccountRef(step.as, label);
    for (const a of step.args || []) {
      if (a.value && typeof a.value === "object" && a.value.account) {
        checkAccountRef(a.value.account, `${label}, arg "${a.name}"`);
      }
    }
  });

  return { valid: errors.length === 0, errors };
}

/**
 * Compares a step's raw CLI stdout against its `expect` value. The CLI
 * prints many return types (e.g. i128) as a JSON-quoted string -- balance
 * 100 comes back as the 5-character string `"100"`, not `100` -- so a
 * literal `actual !== String(expect)` never matches even when the value is
 * right. Unwraps one layer of JSON encoding before comparing, falling back
 * to a plain string compare for output that isn't JSON at all.
 *
 * Falsy expectations are compared like any other value: `false` matches
 * `false`, `0` matches `0` (and `-0`), and neither matches the other. Integers
 * are compared exactly, so u64/i128 values above 2^53 work.
 */
export function matchesExpectation(actual, expect) {
  let normalized = actual;
  try {
    normalized = JSON.parse(actual);
  } catch {
    // Not JSON-encoded; compare the raw string as-is.
  }
  // JSON.parse turns a bare integer into a double, so u64/i128 values above
  // 2^53 would lose digits and stop matching themselves. Compare integers
  // exactly as text instead.
  const integer = /^-?\d+$/;
  if (typeof normalized === "number" && integer.test(actual.trim()) && integer.test(String(expect).trim())) {
    return BigInt(actual.trim()) === BigInt(String(expect).trim());
  }
  return String(normalized) === String(expect);
}

/**
 * Executes a scenario file's steps against the running sandbox.
 * Returns structured results instead of just printing, so both the
 * CLI command and the dashboard API can use it.
 */
export async function runScenario(scenarioPath, { baseDir = process.cwd() } = {}) {
  const rootDir = await fs.realpath(path.resolve(baseDir));
  const candidate = path.resolve(rootDir, scenarioPath);
  if (candidate !== rootDir && !candidate.startsWith(rootDir + path.sep)) {
    throw new Error(`Scenario path must be inside the workspace directory: ${scenarioPath}`);
  }
  const resolvedPath = await fs.realpath(candidate);
  if (resolvedPath !== rootDir && !resolvedPath.startsWith(rootDir + path.sep)) {
    throw new Error(`Scenario path must be inside the workspace directory: ${scenarioPath}`);
  }

  const state = await readJson(STATE_FILE);
  if (!state?.running) {
    throw new Error("No running sandbox found. Run `sandbox init` first.");
  }

  const accounts = await readJson(ACCOUNTS_FILE, {});
  const contracts = await readJson(CONTRACTS_FILE, {});

  const scenario = JSON.parse(await fs.readFile(resolvedPath, "utf-8"));

  const schemaCheck = validateScenario(scenario);
  if (!schemaCheck.valid) {
    throw new Error(`Invalid scenario at ${scenarioPath}:\n  - ${schemaCheck.errors.join("\n  - ")}`);
  }

  const steps = scenario.steps;

  const preflight = validateScenarioReferences(steps, accounts, contracts);
  if (!preflight.valid) {
    throw new Error(`Scenario references things that don't exist:\n  - ${preflight.errors.join("\n  - ")}`);
  }

  const results = [];

  function resolveArgument(value) {
    if (value && typeof value === "object" && value.account) {
      const account = accounts[value.account];
      if (!account) throw new Error(`unknown account "${value.account}"`);
      return account.publicKey;
    }
    return value;
  }

  for (const [i, step] of steps.entries()) {
    const label = step.label || `step ${i + 1}`;
    const contract = contracts[step.contract];
    const account = accounts[step.as];

    const args = [
      "contract", "invoke",
      "--id", contract.contractId,
      "--source", account.secret,
      "--rpc-url", state.rpcUrl,
      "--network-passphrase", state.networkPassphrase,
      "--", step.method,
      ...(step.args || []).flatMap((a) => [`--${a.name}`, String(resolveArgument(a.value))]),
    ];

    const startedAt = performance.now();
    const elapsedMs = () => Math.round(performance.now() - startedAt);
    try {
      const { stdout } = await run("soroban", args, { silent: true });
      const durationMs = elapsedMs();
      const actual = stdout.trim();
      if (step.expect !== undefined && !matchesExpectation(actual, step.expect)) {
        results.push({ label, ok: false, error: `expected "${step.expect}", got "${actual}"`, actual, durationMs });
      } else {
        results.push({ label, ok: true, output: actual, durationMs });
      }
    } catch (err) {
      results.push({ label, ok: false, error: err.message, durationMs: elapsedMs() });
    }
  }

  const passed = results.filter((r) => r.ok).length;
  const failed = results.length - passed;
  return { results, passed, failed };
}
