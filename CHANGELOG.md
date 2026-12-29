# Changelog

All notable changes to Soroban Sandbox are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Five-module project structure (`module:cli-core`, `module:seed-deploy`, `module:scenarios`, `module:dashboard`, `module:contracts-dx`) with GitHub issue/PR auto-labeling.
- Unit tests for `warnIfSandboxDirNotGitignored`: it warns with no `.gitignore`, a `.gitignore` without `.sandbox` or a commented-out entry, stays silent for every accepted pattern, and is not silenced by `--quiet`.
- Contributor tooling: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/`, `.github/PULL_REQUEST_TEMPLATE.md`, `.devcontainer/devcontainer.json`.
- Documentation suite under `docs/` covering installation, configuration, architecture, troubleshooting, and per-module references, validated via `scripts/check-doc-links.mjs`.
- `sandbox run` shows how long each step took, and `--json` results include `durationMs` (#76).
- Dashboard **Refresh** button that fetches status, accounts and contracts immediately, and a last-updated time in the status panel that changes on each successful poll.
- CI hardening: `lint`, `dashboard` build, Rust `fmt`/`clippy`, `docs.yml`, `security.yml` (`npm audit`, `cargo-audit`, CodeQL), `dependabot.yml`, and `malware-guard.yml` for PR supply-chain protection.
- Scoped Stellar Wave issue catalog in `ISSUES.md` synced with GitHub issues.
- `sandbox completion fish` prints a fish completion script (#45).

### Fixed
- Dashboard Run button is disabled for a blank scenario path, and `POST /api/run` trims `scenarioPath` and returns `400` when it is blank (#88).
- Scenario `expect` matches unquoted integers above 2^53 (u64/i128 results) exactly instead of rounding them, and `false`, `0` and negative expectations are covered by tests (#74).

## [0.1.0] - 2026-10-22

### Added
- Core CLI commands: `init`, `seed`, `deploy`, `run`, `status`, `ui`, `contracts`, `logs`, `reset`, and `completion`.
- Remote network support (`--network testnet|futurenet`) alongside local `stellar/quickstart` standalone containers.
- JSON Schema validation (`ajv`) and preflight reference checks for `sandbox.config.json` and scenario files.
- Secret redaction in CLI output (`redactArgs`, `redactText`), graceful `SIGINT`/`SIGTERM` cleanup, and `.gitignore` warnings for `.sandbox/`.
- Local Express API (`src/server.js`) and React dashboard (`web/`) for inspecting status, accounts, contracts, and running scenarios.
- Example Address- and auth-aware `SandboxToken` Soroban contract under `examples/contracts/token` and full Docker lifecycle test (`integration/lifecycle.js`).
