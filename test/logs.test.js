import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { buildLogsArgs, logsCommand } from "../src/commands/logs.js";

test("buildLogsArgs follows by default", () => {
  assert.deepEqual(buildLogsArgs("my-container"), ["logs", "-f", "my-container"]);
});

test("buildLogsArgs omits -f when follow is false", () => {
  assert.deepEqual(buildLogsArgs("my-container", { follow: false }), ["logs", "my-container"]);
});

test("buildLogsArgs adds --tail when given", () => {
  assert.deepEqual(buildLogsArgs("my-container", { tail: 50 }), ["logs", "-f", "--tail", "50", "my-container"]);
});

test("buildLogsArgs combines --no-follow and --tail", () => {
  assert.deepEqual(buildLogsArgs("my-container", { follow: false, tail: 10 }), [
    "logs",
    "--tail",
    "10",
    "my-container",
  ]);
});

/** Runs `logsCommand` in a temp directory holding `state` (if any), returning its errors and exit code. */
async function runLogs(t, state) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "soroban-logs-test-"));
  const originalCwd = process.cwd();
  const errors = [];
  const errorMock = t.mock.method(console, "error", (msg) => errors.push(msg));
  try {
    if (state) {
      fs.mkdirSync(path.join(dir, ".sandbox"));
      fs.writeFileSync(path.join(dir, ".sandbox", "state.json"), JSON.stringify(state));
    }
    process.chdir(dir); // logsCommand reads .sandbox/ from the working directory
    process.exitCode = 0;

    await logsCommand({ follow: false });

    return { errors, exitCode: process.exitCode };
  } finally {
    errorMock.mock.restore();
    process.exitCode = 0;
    process.chdir(originalCwd);
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("logsCommand exits 1 when no sandbox state exists", async (t) => {
  const { errors, exitCode } = await runLogs(t);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /No running sandbox found/);
  assert.equal(exitCode, 1);
});

test("logsCommand exits 1 with a clear message on a remote network with no container", async (t) => {
  const { errors, exitCode } = await runLogs(t, { running: true, network: "testnet", containerName: null });
  assert.equal(errors.length, 1);
  assert.match(errors[0], /No local container for network "testnet"/);
  assert.equal(exitCode, 1);
});
