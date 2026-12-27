import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { resetCommand } from "../src/commands/reset.js";

// Uses an explicit cwd rather than process.chdir(), since chdir mutates
// process-global state that other test files running concurrently also
// depend on (this caused real, intermittent cross-file failures).

test("reset --dry-run does not remove .sandbox", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "soroban-reset-test-"));
  try {
    fs.mkdirSync(path.join(dir, ".sandbox"));
    fs.writeFileSync(path.join(dir, ".sandbox", "state.json"), "{}");

    await resetCommand({ dryRun: true, cwd: dir });

    assert.equal(fs.existsSync(path.join(dir, ".sandbox")), true, "dry-run must not remove .sandbox");
    assert.equal(fs.existsSync(path.join(dir, ".sandbox", "state.json")), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("reset --dry-run reports correctly when there is no .sandbox yet", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "soroban-reset-test-"));
  try {
    // Should not throw even with nothing to report on.
    await resetCommand({ dryRun: true, cwd: dir });
    assert.equal(fs.existsSync(path.join(dir, ".sandbox")), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/** Runs resetCommand in a temp sandbox with a fake `docker` that exits `dockerExit`, and returns what it printed. */
async function resetWithFakeDocker({ state, dockerExit = 0, options }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "soroban-reset-test-"));
  const binDir = fs.mkdtempSync(path.join(os.tmpdir(), "soroban-fakebin-"));
  fs.writeFileSync(path.join(binDir, "docker"), `#!/bin/sh\nexit ${dockerExit}\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(binDir, "docker.cmd"), `@exit /b ${dockerExit}\r\n`);
  fs.mkdirSync(path.join(dir, ".sandbox"));
  fs.writeFileSync(path.join(dir, ".sandbox", "state.json"), JSON.stringify(state));

  const logs = [];
  const originalLog = console.log;
  const originalPath = process.env.PATH;
  console.log = (...args) => logs.push(args.join(" "));
  process.env.PATH = `${binDir}${path.delimiter}${originalPath}`;
  try {
    await resetCommand({ ...options, cwd: dir });
    return { logs, sandboxExists: fs.existsSync(path.join(dir, ".sandbox")) };
  } finally {
    console.log = originalLog;
    process.env.PATH = originalPath;
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(binDir, { recursive: true, force: true });
  }
}

const LOCAL_STATE = { running: true, containerName: "my-sandbox" };

test("reset --dry-run --json prints only the JSON result and changes nothing", async () => {
  const { logs, sandboxExists } = await resetWithFakeDocker({
    state: LOCAL_STATE,
    options: { dryRun: true, json: true },
  });
  assert.equal(logs.length, 1);
  assert.deepEqual(JSON.parse(logs[0]), { reset: true, dryRun: true, stoppedContainer: "my-sandbox" });
  assert.equal(sandboxExists, true);
});

test("reset --json stops the container, clears state and prints only the JSON result", async () => {
  const { logs, sandboxExists } = await resetWithFakeDocker({ state: LOCAL_STATE, options: { json: true } });
  assert.equal(logs.length, 1);
  assert.deepEqual(JSON.parse(logs[0]), { reset: true, dryRun: false, stoppedContainer: "my-sandbox" });
  assert.equal(sandboxExists, false);
});

test("reset --json reports null when no container was stopped", async () => {
  const cases = [
    { state: LOCAL_STATE, dockerExit: 1 },
    { state: { running: true, containerName: null } },
  ];
  for (const c of cases) {
    const { logs, sandboxExists } = await resetWithFakeDocker({ ...c, options: { json: true } });
    assert.deepEqual(JSON.parse(logs[0]), { reset: true, dryRun: false, stoppedContainer: null });
    assert.equal(sandboxExists, false);
  }
});

test("reset without --json keeps the plain output", async () => {
  const { logs } = await resetWithFakeDocker({ state: LOCAL_STATE, options: {} });
  assert.deepEqual(logs, [
    "Stopping sandbox container (if running)...",
    "Sandbox reset. Run `sandbox init` to start fresh.",
  ]);
});
