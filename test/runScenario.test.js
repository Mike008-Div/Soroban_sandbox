import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { validateScenarioReferences, matchesExpectation, runScenario } from "../src/lib/runScenario.js";

const accounts = { alice: { publicKey: "GALICE" }, bob: { publicKey: "GBOB" } };
const contracts = { token: { contractId: "CTOKEN" } };

test("validateScenarioReferences passes when everything referenced exists", () => {
  const steps = [
    { label: "s1", contract: "token", as: "alice", args: [{ name: "to", value: { account: "bob" } }] },
  ];
  assert.deepEqual(validateScenarioReferences(steps, accounts, contracts), { valid: true, errors: [] });
});

test("validateScenarioReferences reports an unknown contract", () => {
  const steps = [{ label: "s1", contract: "nope", as: "alice" }];
  const result = validateScenarioReferences(steps, accounts, contracts);
  assert.equal(result.valid, false);
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0], /unknown contract "nope"/);
});

test("validateScenarioReferences reports an unknown 'as' account", () => {
  const steps = [{ label: "s1", contract: "token", as: "carol" }];
  const result = validateScenarioReferences(steps, accounts, contracts);
  assert.equal(result.valid, false);
  assert.match(result.errors[0], /unknown account "carol"/);
});

test("validateScenarioReferences reports an unknown account referenced in an arg", () => {
  const steps = [{ label: "s1", contract: "token", as: "alice", args: [{ name: "to", value: { account: "dave" } }] }];
  const result = validateScenarioReferences(steps, accounts, contracts);
  assert.equal(result.valid, false);
  assert.match(result.errors[0], /arg "to": unknown account "dave"/);
});

test("validateScenarioReferences reports every missing reference across every step, not just the first", () => {
  const steps = [
    { label: "s1", contract: "nope1", as: "alice" },
    { label: "s2", contract: "token", as: "nope2" },
    { label: "s3", contract: "token", as: "alice", args: [{ name: "to", value: { account: "nope3" } }] },
  ];
  const result = validateScenarioReferences(steps, accounts, contracts);
  assert.equal(result.valid, false);
  assert.equal(result.errors.length, 3);
});

test("validateScenarioReferences ignores non-account-ref arg values", () => {
  const steps = [{ label: "s1", contract: "token", as: "alice", args: [{ name: "amount", value: 100 }] }];
  assert.deepEqual(validateScenarioReferences(steps, accounts, contracts), { valid: true, errors: [] });
});

test("matchesExpectation unwraps a JSON-quoted string before comparing (the CLI's actual output shape for i128 balances)", () => {
  assert.equal(matchesExpectation('"100"', "100"), true);
  assert.equal(matchesExpectation('"100"', 100), true);
});

test("matchesExpectation matches a bare JSON number too", () => {
  assert.equal(matchesExpectation("100", "100"), true);
});

test("matchesExpectation falls back to a plain string compare for non-JSON output", () => {
  assert.equal(matchesExpectation("hello world", "hello world"), true);
  assert.equal(matchesExpectation("hello world", "goodbye"), false);
});

test("matchesExpectation rejects an actually wrong value", () => {
  assert.equal(matchesExpectation('"100"', "200"), false);
});

test(
  "runScenario returns durationMs for passing, mismatched and failing steps",
  { skip: process.platform === "win32" && "the fake soroban is a shell script" },
  async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "soroban-duration-test-"));
    const originalCwd = process.cwd();
    const originalPath = process.env.PATH;
    const write = (name, data) => fs.writeFileSync(path.join(dir, name), JSON.stringify(data));
    try {
      fs.mkdirSync(path.join(dir, ".sandbox"));
      write(".sandbox/state.json", { running: true, rpcUrl: "http://localhost:8000", networkPassphrase: "Test" });
      write(".sandbox/accounts.json", { alice: { publicKey: "GALICE", secret: "SALICESECRET" } });
      write(".sandbox/contracts.json", contracts);
      const step = { contract: "token", as: "alice", method: "balance" };
      write("scenario.json", {
        steps: [
          { ...step, label: "passes", expect: "100" },
          { ...step, label: "mismatch", expect: "200" },
          { ...step, label: "fails", method: "boom" },
        ],
      });
      // Takes at least 50 ms, and fails when the method is `boom`.
      const script = '#!/bin/sh\nsleep 0.05\ncase "$*" in *boom*) exit 1 ;; esac\necho 100\n';
      fs.writeFileSync(path.join(dir, "soroban"), script, { mode: 0o755 });
      process.env.PATH = `${dir}${path.delimiter}${originalPath}`;
      process.chdir(dir);

      const { results } = await runScenario("scenario.json");

      assert.deepEqual(results.map((r) => r.ok), [true, false, false]);
      for (const r of results) {
        assert.equal(typeof r.durationMs, "number", r.label);
        // Allow for timer rounding, but catch a value that is never measured.
        assert.ok(r.durationMs >= 40, `${r.label}: ${r.durationMs}`);
      }
    } finally {
      process.env.PATH = originalPath;
      process.chdir(originalCwd);
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
);

test("matchesExpectation matches boolean expectations, including false", () => {
  assert.equal(matchesExpectation("false", false), true);
  assert.equal(matchesExpectation("true", true), true);
  assert.equal(matchesExpectation("true", false), false);
  assert.equal(matchesExpectation("false", true), false);
});

test("matchesExpectation matches a numeric 0 expectation", () => {
  assert.equal(matchesExpectation("0", 0), true);
  assert.equal(matchesExpectation('"0"', 0), true);
  assert.equal(matchesExpectation("0", "0"), true);
});

test("matchesExpectation does not treat 0, false and other values as equal", () => {
  assert.equal(matchesExpectation("1", 0), false);
  assert.equal(matchesExpectation("0", 1), false);
  assert.equal(matchesExpectation("0", false), false);
  assert.equal(matchesExpectation("false", 0), false);
  assert.equal(matchesExpectation('""', 0), false);
});

test("matchesExpectation matches negative numbers by sign", () => {
  assert.equal(matchesExpectation("-5", -5), true);
  assert.equal(matchesExpectation('"-5"', "-5"), true);
  assert.equal(matchesExpectation("-5", 5), false);
  assert.equal(matchesExpectation("5", -5), false);
});

test("matchesExpectation compares large unquoted integers without losing precision", () => {
  // Above 2^53: JSON.parse alone would round both to 12345678901234567000.
  assert.equal(matchesExpectation("12345678901234567890", "12345678901234567890"), true);
  assert.equal(matchesExpectation("12345678901234567890", "12345678901234567891"), false);
  assert.equal(matchesExpectation("-170141183460469231731687303715884105728", "-170141183460469231731687303715884105728"), true);
});

test("matchesExpectation still matches quoted large integers and -0", () => {
  assert.equal(matchesExpectation('"12345678901234567890"', "12345678901234567890"), true);
  assert.equal(matchesExpectation("-0", 0), true);
});

test("matchesExpectation matches a null expectation against void output", () => {
  assert.equal(matchesExpectation("null", null), true);
  assert.equal(matchesExpectation("0", null), false);
});
