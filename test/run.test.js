import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { runCommand } from "../src/commands/run.js";

const PASSING_STEP = { label: "balance is 100", contract: "token", as: "alice", method: "balance", expect: "100" };
const FAILING_STEP = { label: "balance is 200", contract: "token", as: "alice", method: "balance", expect: "200" };

/** Writes a fake `soroban` into `dir` that always prints 100, so each step's `expect` decides its outcome. */
function writeFakeSoroban(dir) {
  fs.writeFileSync(path.join(dir, "soroban"), "#!/bin/sh\necho 100\n", { mode: 0o755 });
  if (process.platform === "win32") {
    fs.writeFileSync(path.join(dir, "soroban.cmd"), "@echo off\r\necho 100\r\n");
  }
}

function setupSandbox(dir) {
  const write = (name, data) => fs.writeFileSync(path.join(dir, ".sandbox", name), JSON.stringify(data));
  fs.mkdirSync(path.join(dir, ".sandbox"));
  write("state.json", { running: true, rpcUrl: "http://localhost:8000/soroban/rpc", networkPassphrase: "Test" });
  write("accounts.json", { alice: { publicKey: "GALICE", secret: "SALICESECRET" } });
  write("contracts.json", { token: { contractId: "CTOKEN" } });
}

/** Runs `runCommand` on `steps` in a temp sandbox, returning what it printed and the exit code it set. */
async function runSteps(t, steps, options, { running = true } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "soroban-run-test-"));
  const originalCwd = process.cwd();
  const originalPath = process.env.PATH;
  const stdout = [];
  const stderr = [];
  const logMock = t.mock.method(console, "log", (msg) => stdout.push(msg));
  const errorMock = t.mock.method(console, "error", (msg) => stderr.push(msg));
  try {
    if (running) setupSandbox(dir);
    writeFakeSoroban(dir);
    fs.writeFileSync(path.join(dir, "scenario.json"), JSON.stringify({ steps }));
    process.env.PATH = `${dir}${path.delimiter}${originalPath}`;
    process.chdir(dir); // runScenario reads .sandbox/ from the working directory
    process.exitCode = 0;

    await runCommand("scenario.json", options);

    return { stdout, stderr, exitCode: process.exitCode };
  } finally {
    logMock.mock.restore();
    errorMock.mock.restore();
    process.exitCode = 0;
    process.env.PATH = originalPath;
    process.chdir(originalCwd);
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("runCommand prints [PASS] lines and a summary, leaving the exit code alone when every step passes", async (t) => {
  const { stdout, stderr, exitCode } = await runSteps(t, [PASSING_STEP]);
  assert.deepEqual(stdout, ["[PASS] balance is 100", "\n1 tests passed, 0 tests failed"]);
  assert.deepEqual(stderr, []);
  assert.equal(exitCode, 0);
});

test("runCommand prints [FAIL] with the reason and exits 1 when a step fails", async (t) => {
  const { stdout, stderr, exitCode } = await runSteps(t, [PASSING_STEP, FAILING_STEP]);
  assert.deepEqual(stdout, ["[PASS] balance is 100", "\n1 tests passed, 1 tests failed"]);
  assert.deepEqual(stderr, ['[FAIL] balance is 200: expected "200", got "100"']);
  assert.equal(exitCode, 1);
});

test("runCommand --quiet prints only [FAIL] lines", async (t) => {
  const { stdout, stderr, exitCode } = await runSteps(t, [PASSING_STEP, FAILING_STEP], { quiet: true });
  assert.deepEqual(stdout, []);
  assert.deepEqual(stderr, ['[FAIL] balance is 200: expected "200", got "100"']);
  assert.equal(exitCode, 1);
});

test("runCommand --json prints one JSON document and exits 0 when every step passes", async (t) => {
  const { stdout, stderr, exitCode } = await runSteps(t, [PASSING_STEP], { json: true });
  assert.equal(stdout.length, 1);
  assert.deepEqual(JSON.parse(stdout[0]), {
    results: [{ label: "balance is 100", ok: true, output: "100" }],
    passed: 1,
    failed: 0,
  });
  assert.deepEqual(stderr, []);
  assert.equal(exitCode, 0);
});

test("runCommand --json still prints valid JSON and exits 1 when a step fails", async (t) => {
  const { stdout, stderr, exitCode } = await runSteps(t, [FAILING_STEP], { json: true });
  assert.equal(stdout.length, 1);
  const outcome = JSON.parse(stdout[0]);
  assert.equal(outcome.failed, 1);
  assert.equal(outcome.results[0].ok, false);
  assert.deepEqual(stderr, []);
  assert.equal(exitCode, 1);
});

test("runCommand reports a thrown error and exits 1", async (t) => {
  const { stdout, stderr, exitCode } = await runSteps(t, [PASSING_STEP], {}, { running: false });
  assert.deepEqual(stdout, []);
  assert.equal(stderr.length, 1);
  assert.match(stderr[0], /No running sandbox found/);
  assert.equal(exitCode, 1);
});

test("runCommand --json reports a thrown error as JSON and exits 1", async (t) => {
  const { stdout, stderr, exitCode } = await runSteps(t, [PASSING_STEP], { json: true }, { running: false });
  assert.equal(stdout.length, 1);
  assert.match(JSON.parse(stdout[0]).error, /No running sandbox found/);
  assert.deepEqual(stderr, []);
  assert.equal(exitCode, 1);
});
