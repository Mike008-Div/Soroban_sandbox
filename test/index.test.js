import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

test("CLI --version output matches package.json version", () => {
  const pkg = JSON.parse(
    fs.readFileSync(new URL("../package.json", import.meta.url), "utf-8"),
  );
  const cliPath = fileURLToPath(new URL("../src/index.js", import.meta.url));
  const output = execFileSync(process.execPath, [cliPath, "--version"], {
    encoding: "utf-8",
  });
  assert.equal(output.trim(), pkg.version);
});
