import {
  BREAKING_REASONS,
  type ChangeReason,
  type DiffOptions,
  type JsonSchema,
  type McpTool,
  type ToolChange,
  type ToolsDiff,
  type ToolsListResult
} from "./types.js";

function propType(props: Record<string, unknown> | undefined, name: string): string | undefined {
  const entry = props?.[name];
  if (entry && typeof entry === "object") {
    const t = (entry as Record<string, unknown>).type;
    return typeof t === "string" ? t : undefined;
  }
  return undefined;
}

/** Diff the inputSchema of one tool. Order matters for changelog readability. */
function diffSchema(prev: JsonSchema | undefined, next: JsonSchema | undefined): ChangeReason[] {
  const reasons: ChangeReason[] = [];
  if (JSON.stringify(prev ?? null) === JSON.stringify(next ?? null)) return reasons;

  const prevProps = (prev?.properties ?? {}) as Record<string, unknown>;
  const nextProps = (next?.properties ?? {}) as Record<string, unknown>;
  const prevKeys = new Set(Object.keys(prevProps));
  const nextKeys = new Set(Object.keys(nextProps));

  for (const k of nextKeys) if (!prevKeys.has(k)) reasons.push("property-added");
  for (const k of prevKeys) if (!nextKeys.has(k)) reasons.push("property-removed");
  for (const k of nextKeys) {
    if (!prevKeys.has(k)) continue;
    const pt = propType(prevProps, k);
    const nt = propType(nextProps, k);
    if (pt && nt && pt !== nt) reasons.push("property-type-changed");
  }

  const prevReq = new Set(prev?.required ?? []);
  const nextReq = new Set(next?.required ?? []);
  for (const k of nextReq) if (!prevReq.has(k)) reasons.push("required-field-added");
  for (const k of prevReq) if (!nextReq.has(k)) reasons.push("required-field-removed");

  // If we observed structural differences but none of the more specific
  // signals, record a coarse-grained reason so the change isn't silent.
  if (reasons.length === 0) reasons.push("input-schema-changed");
  return reasons;
}

function compareTool(prev: McpTool, next: McpTool): ToolChange | undefined {
  const reasons: ChangeReason[] = [];
  if ((prev.description ?? "") !== (next.description ?? "")) {
    reasons.push("description-changed");
  }
  reasons.push(...diffSchema(prev.inputSchema, next.inputSchema));
  if (reasons.length === 0) return undefined;
  const breaking = reasons.some((r) => BREAKING_REASONS.has(r));
  return { name: next.name, changes: reasons, breaking };
}

/** Diff two MCP tools/list snapshots. */
export function diffTools(
  previous: ToolsListResult,
  next: ToolsListResult,
  opts: DiffOptions = {}
): ToolsDiff {
  if (!previous || !Array.isArray(previous.tools)) {
    throw new Error("previous must be a tools/list result with a tools array");
  }
  if (!next || !Array.isArray(next.tools)) {
    throw new Error("next must be a tools/list result with a tools array");
  }
  const prevByName = new Map(previous.tools.map((t) => [t.name, t]));
  const nextByName = new Map(next.tools.map((t) => [t.name, t]));

  const added: McpTool[] = [];
  const removed: McpTool[] = [];
  const modified: ToolChange[] = [];
  const unchanged: string[] = [];

  for (const [name, tool] of nextByName) {
    const p = prevByName.get(name);
    if (!p) {
      added.push(tool);
      continue;
    }
    const c = compareTool(p, tool);
    if (c) modified.push(c);
    else unchanged.push(name);
  }
  for (const [name, tool] of prevByName) {
    if (!nextByName.has(name)) removed.push(tool);
  }

  added.sort((a, b) => a.name.localeCompare(b.name));
  removed.sort((a, b) => a.name.localeCompare(b.name));
  modified.sort((a, b) => a.name.localeCompare(b.name));
  unchanged.sort();

  const breaking = removed.length > 0 || modified.some((m) => m.breaking);
  return {
    added,
    removed,
    modified,
    unchanged,
    breaking,
    previousLabel: opts.previousLabel ?? "previous",
    nextLabel: opts.nextLabel ?? "next"
  };
}
