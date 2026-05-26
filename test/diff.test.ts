import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { describe, it, expect } from "vitest";

import { diffTools } from "../src/diff.js";
import { toMarkdown, toSummary } from "../src/render.js";
import * as api from "../src/index.js";
import type { ToolsListResult } from "../src/types.js";

const here = dirname(fileURLToPath(import.meta.url));
const load = (name: string): ToolsListResult =>
  JSON.parse(readFileSync(join(here, "..", "fixtures", name), "utf8"));

describe("diffTools (sample fixtures)", () => {
  const diff = diffTools(load("previous.json"), load("next.json"));

  it("classifies added / removed / modified / unchanged", () => {
    expect(diff.added.map((t) => t.name)).toEqual(["issue_refund"]);
    expect(diff.removed.map((t) => t.name)).toEqual(["deprecated_thing"]);
    expect(diff.modified.map((m) => m.name).sort()).toEqual(["list_invoices", "lookup_invoice"]);
    expect(diff.unchanged).toEqual([]);
  });

  it("detects the breaking change (removed tool + required-field-added)", () => {
    expect(diff.breaking).toBe(true);
    const li = diff.modified.find((m) => m.name === "list_invoices")!;
    expect(li.changes).toContain("required-field-added");
    expect(li.breaking).toBe(true);
  });

  it("flags lookup_invoice as a non-breaking modification", () => {
    const lu = diff.modified.find((m) => m.name === "lookup_invoice")!;
    expect(lu.changes).toContain("description-changed");
    expect(lu.changes).toContain("property-added");
    expect(lu.breaking).toBe(false);
  });
});

describe("diffTools (edge cases)", () => {
  it("returns no diff when both inputs are identical", () => {
    const same = load("previous.json");
    const out = diffTools(same, same);
    expect(out.added).toEqual([]);
    expect(out.removed).toEqual([]);
    expect(out.modified).toEqual([]);
    expect(out.unchanged.sort()).toEqual(["deprecated_thing", "list_invoices", "lookup_invoice"]);
    expect(out.breaking).toBe(false);
  });

  it("flags property-removed and property-type-changed as breaking", () => {
    const prev: ToolsListResult = {
      tools: [
        {
          name: "x",
          inputSchema: { type: "object", properties: { a: { type: "string" }, b: { type: "integer" } } }
        }
      ]
    };
    const next: ToolsListResult = {
      tools: [{ name: "x", inputSchema: { type: "object", properties: { a: { type: "number" } } } }]
    };
    const d = diffTools(prev, next);
    const c = d.modified[0]!;
    expect(c.changes).toContain("property-removed");
    expect(c.changes).toContain("property-type-changed");
    expect(c.breaking).toBe(true);
  });

  it("records a coarse 'input-schema-changed' when no specific reason fires", () => {
    const prev: ToolsListResult = { tools: [{ name: "x", inputSchema: { type: "object", description: "old" } }] };
    const next: ToolsListResult = { tools: [{ name: "x", inputSchema: { type: "object", description: "new" } }] };
    const d = diffTools(prev, next);
    expect(d.modified[0]!.changes).toContain("input-schema-changed");
    expect(d.modified[0]!.breaking).toBe(false);
  });

  it("required-field-removed is NOT breaking by itself", () => {
    const prev: ToolsListResult = {
      tools: [{ name: "x", inputSchema: { type: "object", properties: { a: { type: "string" } }, required: ["a"] } }]
    };
    const next: ToolsListResult = {
      tools: [{ name: "x", inputSchema: { type: "object", properties: { a: { type: "string" } } } }]
    };
    const d = diffTools(prev, next);
    expect(d.modified[0]!.changes).toContain("required-field-removed");
    expect(d.modified[0]!.breaking).toBe(false);
  });

  it("description-only change is non-breaking", () => {
    const prev: ToolsListResult = { tools: [{ name: "x", description: "old" }] };
    const next: ToolsListResult = { tools: [{ name: "x", description: "new" }] };
    const d = diffTools(prev, next);
    expect(d.modified[0]!.changes).toEqual(["description-changed"]);
    expect(d.breaking).toBe(false);
  });

  it("throws on non-tools input", () => {
    expect(() => diffTools({} as ToolsListResult, { tools: [] })).toThrow(/previous/);
    expect(() => diffTools({ tools: [] }, {} as ToolsListResult)).toThrow(/next/);
  });
});

describe("render", () => {
  const diff = diffTools(load("previous.json"), load("next.json"));
  it("summary names counts and breaking", () => {
    const s = toSummary(diff);
    expect(s).toContain("1 added · 1 removed · 2 modified");
    expect(s).toContain("BREAKING");
  });
  it("markdown includes Added/Removed/Modified sections", () => {
    const md = toMarkdown(diff);
    expect(md).toContain("## Added");
    expect(md).toContain("## Removed");
    expect(md).toContain("## Modified");
    expect(md).toContain("(breaking)");
  });
});

describe("public API", () => {
  it("re-exports surface and BREAKING_REASONS", () => {
    expect(typeof api.diffTools).toBe("function");
    expect(api.BREAKING_REASONS.has("required-field-added")).toBe(true);
  });
});
