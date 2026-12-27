import { run } from "../lib/shell.js";
import { createLogger } from "../lib/logger.js";
import { clearState, sandboxDirExists, readJson, STATE_FILE } from "../lib/state.js";

// Falls back to the standard local container name for the dry-run preview
// and when there's no recorded state to read (e.g. state.json got deleted
// by hand); a running remote-network sandbox records containerName: null
// and nothing docker-related is attempted for it.
const DEFAULT_CONTAINER_NAME = "soroban-sandbox-node";

/**
 * With --json, prints only { reset, dryRun, stoppedContainer }. stoppedContainer
 * is the container that was stopped (in a dry run, the one that would be), or
 * null when there was none to stop.
 */
export async function resetCommand(options = {}) {
  const log = createLogger({ quiet: options.json });
  const printJson = (dryRun, stoppedContainer) => {
    if (options.json) console.log(JSON.stringify({ reset: true, dryRun, stoppedContainer }, null, 2));
  };

  const state = await readJson(STATE_FILE, null, options.cwd);
  const containerName = state ? state.containerName : DEFAULT_CONTAINER_NAME;

  if (options.dryRun) {
    const hasState = await sandboxDirExists(options.cwd);
    log.info("Dry run -- would perform:");
    log.info(containerName ? `  docker stop ${containerName}` : "  (no local container to stop)");
    log.info(hasState ? "  rm -rf .sandbox/ (state, accounts, contract records)" : "  (no .sandbox/ to remove)");
    log.info("Nothing was changed.");
    printJson(true, containerName || null);
    return;
  }

  let stoppedContainer = null;
  if (containerName) {
    log.info("Stopping sandbox container (if running)...");
    const { code } = await run("docker", ["stop", containerName], { allowFailure: true, silent: true });
    if (code === 0) stoppedContainer = containerName;
  }
  await clearState(options.cwd);
  log.info("Sandbox reset. Run `sandbox init` to start fresh.");
  printJson(false, stoppedContainer);
}
