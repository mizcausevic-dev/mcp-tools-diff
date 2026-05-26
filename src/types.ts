// Diff two MCP `tools/list` snapshots — added / removed / modified tools and
// breaking-change detection between versions.

export type JsonSchema = {
  type?: string;
  properties?: Record<string, unknown>;
  required?: string[];
  [key: string]: unknown;
};

export interface McpTool {
  name: string;
  description?: string;
  inputSchema?: JsonSchema;
}

export interface ToolsListResult {
  tools: McpTool[];
}

export interface ToolChange {
  name: string;
  /** Discrete reasons the tool changed, useful for changelogs and CI gates. */
  changes: ChangeReason[];
  /** True if any reason in `changes` is a breaking change. */
  breaking: boolean;
}

export type ChangeReason =
  | "description-changed"
  | "input-schema-changed"
  | "required-field-added"
  | "required-field-removed"
  | "property-added"
  | "property-removed"
  | "property-type-changed";

export interface ToolsDiff {
  /** Tools present in `next` but not `previous`. */
  added: McpTool[];
  /** Tools present in `previous` but not `next`. */
  removed: McpTool[];
  /** Tools present in both whose content changed. */
  modified: ToolChange[];
  /** Names that exist in both and are identical. */
  unchanged: string[];
  /** True when the diff is a breaking change (removed tools, or any modified tool with a breaking reason). */
  breaking: boolean;
  /** Versions captured from arg/options for display in summary/markdown. */
  previousLabel: string;
  nextLabel: string;
}

export interface DiffOptions {
  previousLabel?: string;
  nextLabel?: string;
}

/** Reasons that count as breaking changes for CI gating. */
export const BREAKING_REASONS: ReadonlySet<ChangeReason> = new Set([
  "required-field-added",
  "property-removed",
  "property-type-changed"
]);
