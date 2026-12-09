# My Claude Code Plugins

A personal marketplace of Claude Code plugins.

## Structure

- **`/plugins`** - Plugins developed and maintained by me

## Installation

To add this marketplace to Claude Code:

```text
/plugins marketplace add <github-username>/my-claude-plugins
```

To install a plugin:

```text
/plugins install <plugin-name>@my-claude-plugins
```

## Plugins

| Plugin | Description |
|--------|-------------|
| `claude-env-maintainer` | Environment health auditing, CLAUDE.md quality analysis, and guided maintenance |
| `prompt-optimizer` | A mod: offers to optimize a long prompt before you send it — Sonnet rewrites it against `~/.claude/commands/optimize-prompt.md` and shows the change as a diff you accept (`ctrl+x a`), reject (`ctrl+x r`) or undo. `ctrl+x o` starts it. |
