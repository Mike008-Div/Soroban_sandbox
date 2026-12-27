# Changelog

All notable changes to Soroban Sandbox are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Five-module project structure (`module:cli-core`, `module:seed-deploy`, `module:scenarios`, `module:dashboard`, `module:contracts-dx`) with GitHub issue/PR auto-labeling.
- Contributor tooling: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/`, `.github/PULL_REQUEST_TEMPLATE.md`, `.devcontainer/devcontainer.json`.
- Documentation suite under `docs/` covering installation, configuration, architecture, troubleshooting, and per-module references, validated via `scripts/check-doc-links.mjs`.
- CI hardening: `lint`, `dashboard` build, Rust `fmt`/`clippy`, `docs.yml`, `security.yml` (`npm audit`, `cargo-audit`, CodeQL), `dependabot.yml`, and `malware-guard.yml` for PR supply-chain protection.
- `sandbox reset --json` prints `{ reset, dryRun, stoppedContainer }`. ([#44](https://github.com/Mike008-Div/Soroban_sandbox/issues/44))
- Dashboard contracts list shows who deployed each contract and when. ([#92](https://github.com/Mike008-Div/Soroban_sandbox/issues/92))
- Scoped Stellar Wave issue catalog in `ISSUES.md` synced with GitHub issues.

### Changed
- Config and scenario validation errors show the step index, field path and failing parameters. ([#75](https://github.com/Mike008-Div/Soroban_sandbox/issues/75))

### Fixed
- `sandbox deploy` rejects `.wasm` files without the WASM magic header. ([#60](https://github.com/Mike008-Div/Soroban_sandbox/issues/60))

## [0.1.0] - 2026-10-22

### Added
- Core CLI commands: `init`, `seed`, `deploy`, `run`, `status`, `ui`, `contracts`, `logs`, `reset`, and `completion`.
- Remote network support (`--network testnet|futurenet`) alongside local `stellar/quickstart` standalone containers.
- JSON Schema validation (`ajv`) and preflight reference checks for `sandbox.config.json` and scenario files.
- Secret redaction in CLI output (`redactArgs`, `redactText`), graceful `SIGINT`/`SIGTERM` cleanup, and `.gitignore` warnings for `.sandbox/`.
- Local Express API (`src/server.js`) and React dashboard (`web/`) for inspecting status, accounts, contracts, and running scenarios.
- Example Address- and auth-aware `SandboxToken` Soroban contract under `examples/contracts/token` and full Docker lifecycle test (`integration/lifecycle.js`).
