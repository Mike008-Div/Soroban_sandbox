import fs from "fs";
import path from "path";
import { run } from "../lib/shell.js";
import { readJson, writeJson, STATE_FILE, ACCOUNTS_FILE, CONTRACTS_FILE } from "../lib/state.js";
import { createLogger } from "../lib/logger.js";

// Every WebAssembly binary starts with "\0asm".
const WASM_MAGIC = Buffer.from([0x00, 0x61, 0x73, 0x6d]);

function hasWasmHeader(file) {
  const header = Buffer.alloc(WASM_MAGIC.length);
  const fd = fs.openSync(file, "r");
  try {
    const bytesRead = fs.readSync(fd, header, 0, header.length, 0);
    return bytesRead === header.length && header.equals(WASM_MAGIC);
  } finally {
    fs.closeSync(fd);
  }
}

export function validateWasmPath(wasmPath) {
  if (!wasmPath || typeof wasmPath !== "string") {
    return { valid: false, error: "A path to a .wasm file is required." };
  }

  if (path.extname(wasmPath).toLowerCase() !== ".wasm") {
    return {
      valid: false,
      error: `Invalid file extension for "${wasmPath}". Expected a .wasm file.`,
    };
  }

  const resolved = path.resolve(wasmPath);
  if (!fs.existsSync(resolved)) {
    return {
      valid: false,
      error: `WASM file does not exist at "${wasmPath}".`,
    };
  }

  const stat = fs.statSync(resolved);
  if (!stat.isFile()) {
    return {
      valid: false,
      error: `Specified path "${wasmPath}" is not a file.`,
    };
  }

  let isWasm;
  try {
    isWasm = hasWasmHeader(resolved);
  } catch (err) {
    return { valid: false, error: `Could not read "${wasmPath}": ${err.message}` };
  }
  if (!isWasm) {
    return {
      valid: false,
      error: `"${wasmPath}" is not a WebAssembly binary (missing the \\0asm header). Rebuild the contract and try again.`,
    };
  }

  return { valid: true, resolvedPath: resolved };
}

// Stellar StrKey contract address: "C" + 55 base32 characters.
const CONTRACT_ID_PATTERN = /^C[A-Z2-7]{55}$/;

/** Pulls the contract id out of `soroban contract deploy`'s stdout, or returns null if it doesn't look like one. */
export function extractContractId(stdout) {
  const lastLine = stdout.trim().split("\n").pop() || "";
  return CONTRACT_ID_PATTERN.test(lastLine) ? lastLine : null;
}

export async function deployCommand(wasmPath, options = {}) {
  // --json implies quiet: the JSON result is the only thing that should hit stdout.
  const log = createLogger({ quiet: options.quiet || options.json });

  function fail(message) {
    if (options.json) {
      console.log(JSON.stringify({ success: false, error: message }, null, 2));
    } else {
      log.error(message);
    }
    process.exitCode = 1;
  }

  const validation = validateWasmPath(wasmPath);
  if (!validation.valid) {
    fail(validation.error);
    return;
  }

  const state = await readJson(STATE_FILE, null, options.cwd);
  if (!state?.running) {
    fail("No running sandbox found. Run `sandbox init` first.");
    return;
  }

  const accounts = await readJson(ACCOUNTS_FILE, {}, options.cwd);
  const deployerName = options.as || Object.keys(accounts)[0];
  const deployer = accounts[deployerName];

  if (!deployer) {
    fail(`No account named "${deployerName}" found. Run \`sandbox seed\` first, or pass --as <name>.`);
    return;
  }

  log.info(`Deploying ${wasmPath} as ${deployerName}...`);

  let stdout;
  try {
    ({ stdout } = await run(
      "soroban",
      [
        "contract", "deploy",
        "--wasm", path.resolve(wasmPath),
        "--source", deployer.secret,
        "--rpc-url", state.rpcUrl,
        "--network-passphrase", state.networkPassphrase,
      ],
      { silent: true }
    ));
  } catch (err) {
    // Nothing written to contracts.json -- state is unchanged.
    fail(`Deploy failed:\n${err.message}`);
    return;
  }

  const contractId = extractContractId(stdout);
  if (!contractId) {
    // The CLI exited 0 but didn't print something that looks like a
    // contract id -- don't guess, and don't record a bad entry.
    fail(`Deploy did not produce a recognizable contract ID. Raw output:\n${stdout.trim()}`);
    return;
  }

  const contracts = await readJson(CONTRACTS_FILE, {}, options.cwd);
  const name = options.name || path.basename(wasmPath, ".wasm");
  const entry = {
    contractId,
    wasmPath,
    deployedBy: deployerName,
    deployedAt: new Date().toISOString(),
  };
  contracts[name] = entry;
  await writeJson(CONTRACTS_FILE, contracts, options.cwd);

  if (options.json) {
    console.log(JSON.stringify({ success: true, name, ...entry }, null, 2));
  } else {
    log.info(`Deployed. Contract "${name}" -> ${contractId}`);
  }
}
