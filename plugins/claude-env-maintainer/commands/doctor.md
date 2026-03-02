---
description: Check Claude Code environment structural integrity
allowed-tools: Read, Glob, Grep, Bash(wc *), Bash(ls *), Bash(which *), Bash(command -v *)
---

# Environment Doctor

Run a structural integrity check on the Claude Code environment. This checks that the plumbing works — not content quality (use `/claude-env-maintainer:audit` for that).

## Process

### 1. Settings Validation

Read `~/.claude/settings.json`:
- Verify it is valid JSON
- Check `model` is a recognized model name (opus, sonnet, haiku, or full model IDs like claude-opus-4-6, claude-sonnet-4-6, claude-haiku-4-5-20251001)
- Check `alwaysThinkingEnabled` is set (recommended for Opus)
- Flag any unrecognized top-level keys

### 2. Hook Integrity

For each hook in `settings.json` under the `hooks` key:
- Extract the command binary (first word of the `command` string)
- Verify it exists on PATH using `which` or `command -v`
- Report the hook trigger, matcher, and binary status

Also check project-level hooks in `.claude/settings.json` if running inside a project.

### 3. MCP Server Health

Read `~/.claude/mcp_servers.json`:
- For each server, verify the binary path exists
- Check for `command` entries and validate the executable exists
- Flag servers with non-existent binaries

### 4. Plugin Status

Read `~/.claude/plugins/installed_plugins.json`:
- List each installed plugin with version
- Cross-reference with `enabledPlugins` in `~/.claude/settings.json`
- Flag plugins that are installed but disabled (ask: intentional?)
- Flag plugins in the blocklist

### 5. Command & Skill Integrity

Scan `~/.claude/commands/**/*.md` for all custom commands:
- Check if each file has valid YAML frontmatter (between `---` markers)
- Check if `description` is present in frontmatter
- Flag commands missing descriptions

Scan installed plugin skills (in `~/.claude/plugins/cache/`):
- Check each SKILL.md has `name` and `description` in frontmatter
- Flag skills missing reference docs

### 6. Project Health Matrix

Scan `~/.claude/projects/` for all known projects:
- For each project directory, derive the original project path from the directory name (replace leading `-` and internal `-` with `/`)
- Check if that project path exists and contains:
  - CLAUDE.md or .claude/CLAUDE.md
  - .claude/commands/ directory
  - .claude/settings.json
- Report a matrix of project health

## Output Format

Present results as a structured report. Use these severity markers:
- `[OK]` — check passed
- `[INFO]` — informational finding, no action needed
- `[WARN]` — potential issue, should review
- `[FAIL]` — broken configuration, needs fixing

Group findings by category (Settings, Hooks, MCP, Plugins, Commands, Projects).

End with a summary: total checks run, counts by severity.
