# mcp-tools-diff

Diff two **MCP `tools/list` snapshots** and tell you what actually changed — added / removed / modified tools — with **breaking-change detection** for CI gating. Lane #1 trio: this completes the MCP-governance set alongside [`mcp-registry-risk-scanner`](https://github.com/mizcausevic-dev/mcp-registry-risk-scanner) (manifest-level risk) and [`mcp-tool-card-generator`](https://github.com/mizcausevic-dev/mcp-tool-card-generator) (per-tool disclosure).

## Why

MCP servers evolve. Between releases, a tool gets renamed, a required field appears, a property's type changes — all silent breaking changes for any consumer wiring those tools into an agent. Catching that after a deploy is too late. This snapshots two `tools/list` results and tells you:

- which tools were **added** (consumers can adopt them),
- which were **removed** (consumers will break),
- which were **modified**, and for each one a discrete list of reasons (`description-changed`, `property-added`, `required-field-added`, `property-type-changed`, …),
- a single `breaking` flag suitable for `--strict` CI gates.

Pure transform, no network.

## Install

```bash
npm install -g mcp-tools-diff   # CLI
npm install mcp-tools-diff      # library
```

Requires Node ≥ 20.

## CLI

```bash
mcp-tools-diff previous.json next.json                      # human summary
mcp-tools-diff previous.json next.json --format markdown    # changelog
mcp-tools-diff previous.json next.json --strict             # exit 1 on breaking
```

Exit codes: `0` ok, `1` (with `--strict`) breaking change, `2` usage/IO error.

## Library

```ts
import { diffTools } from "mcp-tools-diff";

const diff = diffTools(previous, next, { previousLabel: "v1.4", nextLabel: "v1.5" });
if (diff.breaking) ciFail(diff);
```

## What counts as breaking

A diff is **breaking** when:
- any tool is **removed** from the server, **or**
- any modified tool has at least one of: `required-field-added`, `property-removed`, `property-type-changed`.

A description-only edit, a new optional property, or a relaxed (removed) required field are non-breaking.

## License

AGPL-3.0-or-later — see [LICENSE](LICENSE).
