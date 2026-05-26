import type { ToolsDiff } from "./types.js";

const bullets = (items: string[]): string =>
  items.length ? items.map((s) => `- ${s}`).join("\n") : "_(none)_";

/** Human-readable summary (one line per section). */
export function toSummary(diff: ToolsDiff): string {
  const counts = `${diff.added.length} added · ${diff.removed.length} removed · ${diff.modified.length} modified · ${diff.unchanged.length} unchanged`;
  const breakLine = diff.breaking ? "  BREAKING" : "  non-breaking";
  return `mcp tools diff (${diff.previousLabel} → ${diff.nextLabel}): ${counts}${breakLine}`;
}

/** Markdown changelog suitable for a release notes section. */
export function toMarkdown(diff: ToolsDiff): string {
  const lines: string[] = [
    `# MCP tools changelog — ${diff.previousLabel} → ${diff.nextLabel}`,
    "",
    diff.breaking ? "**Breaking change.**" : "Non-breaking change.",
    "",
    `## Added (${diff.added.length})`,
    bullets(diff.added.map((t) => `\`${t.name}\`${t.description ? ` — ${t.description}` : ""}`)),
    "",
    `## Removed (${diff.removed.length})`,
    bullets(diff.removed.map((t) => `\`${t.name}\`${t.description ? ` — ${t.description}` : ""}`)),
    "",
    `## Modified (${diff.modified.length})`,
    diff.modified.length
      ? diff.modified
          .map(
            (m) =>
              `- \`${m.name}\`${m.breaking ? " **(breaking)**" : ""}\n  - ${m.changes.join("\n  - ")}`
          )
          .join("\n")
      : "_(none)_",
    "",
    `## Unchanged: ${diff.unchanged.length}`
  ];
  return lines.join("\n");
}
