# Changelog

## v0.1.0 — 2026-05-25

- Initial release: diff two MCP `tools/list` snapshots and detect breaking changes.
- Classifies tools as added / removed / modified / unchanged; per-modification reason list (description-changed, property-added, property-removed, property-type-changed, required-field-added, required-field-removed, input-schema-changed).
- Breaking-change flag (removed tools OR any modified tool with required-field-added / property-removed / property-type-changed).
- Library API (`diffTools`, `toMarkdown`, `toSummary`) + CLI (`mcp-tools-diff`, `--format summary|json|markdown`, `--strict`).
- Completes the lane #1 MCP-governance trio with `mcp-registry-risk-scanner` and `mcp-tool-card-generator`.
- Node 20/22 CI (lint, typecheck, coverage, build, demo, `npm audit`), AGPL-3.0-or-later, Dependabot.
