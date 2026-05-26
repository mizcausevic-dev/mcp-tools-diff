# Security Policy

`mcp-tools-diff` is an offline transformer. It reads two MCP `tools/list` JSON
files you provide and emits a diff. It performs no network calls and does not
invoke any LLM or MCP server.

It reads only tool names, descriptions, and input schemas — never executes a
tool.

## Supported versions

Only the latest tagged release is supported.

## Reporting a vulnerability

Please use GitHub Security Advisories for private disclosure:

- [Open a security advisory](https://github.com/mizcausevic-dev/mcp-tools-diff/security/advisories/new)

Do not file public issues for security reports.
