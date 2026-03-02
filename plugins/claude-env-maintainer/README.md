# claude-env-maintainer

A Claude Code plugin that audits, maintains, and optimizes your Claude Code environment.

## What it does

Your Claude Code environment — CLAUDE.md files, settings, hooks, plugins, commands, MCP servers — is the highest-leverage artifact you control. This plugin helps you keep it healthy.

## Commands

| Command | Purpose |
|---------|---------|
| `/claude-env-maintainer:doctor` | Structural integrity check (settings, hooks, MCP, plugins) |
| `/claude-env-maintainer:audit` | Comprehensive environment health audit with scoring |
| `/claude-env-maintainer:prune` | Interactive CLAUDE.md trimming assistant |
| `/claude-env-maintainer:sync` | Fetch latest best practices and update rulebook |
| `/claude-env-maintainer:migrate` | Model upgrade protocol for pruning outdated guardrails |

## Skills

| Skill | Purpose |
|-------|---------|
| `best-practices` | Codified best-practice rulebook — the knowledge backbone |

## Installation

Install from your local filesystem:

```text
/plugins install claude-env-maintainer from local path
```

Or add to a GitHub-hosted marketplace for distribution.

## Philosophy

- **Audit, don't auto-fix** — findings require human judgment
- **Single source of truth** — `reference.md` is the rulebook; `audit` reads it, `sync` updates it
- **Complement, don't replace** — works alongside the official `claude-md-management` plugin
- **Stay current** — `sync` fetches latest docs so rules evolve with the ecosystem
