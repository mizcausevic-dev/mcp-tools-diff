#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { pathToFileURL } from "node:url";

import { diffTools } from "./diff.js";
import { toMarkdown, toSummary } from "./render.js";
import type { ToolsListResult } from "./types.js";

type Format = "summary" | "json" | "markdown";
const FORMATS: Format[] = ["summary", "json", "markdown"];

interface Args {
  previous?: string;
  next?: string;
  format: Format;
  out?: string;
  strict: boolean;
  help: boolean;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { format: "summary", strict: false, help: false };
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") args.help = true;
    else if (a === "--format") {
      const v = argv[++i] as Format;
      if (!FORMATS.includes(v)) throw new Error(`--format must be one of: ${FORMATS.join(", ")}`);
      args.format = v;
    } else if (a === "--out") args.out = argv[++i];
    else if (a === "--strict") args.strict = true;
    else if (!a.startsWith("-")) positional.push(a);
    else throw new Error(`Unknown option: ${a}`);
  }
  args.previous = positional[0];
  args.next = positional[1];
  return args;
}

const HELP = `mcp-tools-diff — diff two MCP tools/list snapshots

Usage:
  mcp-tools-diff <previous.json> <next.json> [--format <fmt>] [--out <file>] [--strict]

Each input is an MCP "tools/list" result ({ "tools": [...] }).

Options:
  --format <fmt>   summary | json | markdown   (default summary)
  --out <file>     Write output to a file (default: stdout).
  --strict         Exit 1 if the diff is a breaking change.
  -h, --help       Show this help.

Exit codes: 0 ok, 1 (with --strict) breaking change, 2 usage/IO error.`;

export function run(argv: string[]): number {
  let args: Args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\n`);
    return 2;
  }
  if (args.help || !args.previous || !args.next) {
    process.stdout.write(`${HELP}\n`);
    return args.help ? 0 : 2;
  }
  let output: string;
  let diff;
  try {
    const previous = JSON.parse(readFileSync(args.previous, "utf8")) as ToolsListResult;
    const next = JSON.parse(readFileSync(args.next, "utf8")) as ToolsListResult;
    diff = diffTools(previous, next, {
      previousLabel: basename(args.previous),
      nextLabel: basename(args.next)
    });
    output =
      args.format === "json"
        ? JSON.stringify(diff, null, 2)
        : args.format === "markdown"
          ? toMarkdown(diff)
          : toSummary(diff);
  } catch (e) {
    process.stderr.write(`error: ${(e as Error).message}\n`);
    return 2;
  }
  if (args.out) {
    writeFileSync(args.out, `${output}\n`, "utf8");
    process.stdout.write(`wrote ${args.format} to ${args.out}\n`);
  } else {
    process.stdout.write(`${output}\n`);
  }
  return args.strict && diff.breaking ? 1 : 0;
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  process.exit(run(process.argv.slice(2)));
}
