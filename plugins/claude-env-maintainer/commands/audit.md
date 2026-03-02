---
description: Comprehensive Claude Code environment health audit
allowed-tools: Read, Glob, Grep, Bash(wc *), Bash(ls *)
argument-hint: [project-path] (optional, defaults to cwd)
---

# Environment Health Audit

Run a comprehensive content-quality analysis of the Claude Code environment. Checks CLAUDE.md files, anti-patterns, token budget, modularization, hook coverage, and extension quality.

If `$ARGUMENTS` is provided, use it as the project path. Otherwise use the current working directory for project-specific checks.

## Reference

Read the best-practices rulebook at the plugin's `skills/best-practices/references/reference.md` for the complete rule set, thresholds, and severity levels. All checks below reference rule IDs from that file.

## Checks

### A. Token Budget Analysis (Rules TB-1 through TB-4)

1. Read `~/.claude/CLAUDE.md` (global). Count bytes with `wc -c`, estimate tokens as `bytes / 4`.
2. If in a project directory, read the project CLAUDE.md. Count similarly.
3. Scan for `.claude/rules/*.md` files. Count their combined size.
4. Sum total estimated baseline tokens.
5. Report each file's token estimate against thresholds:
   - Green: <1500 tokens per file
   - Yellow: 1500-2000 tokens
   - Red: >2000 tokens
6. Report total baseline against 20k target.

### B. CLAUDE.md Structure (Rules ST-1 through ST-6)

For each CLAUDE.md file found:
1. Count total lines (flag against 100-200 line recommendation).
2. Scan for section headings. Check presence of:
   - Project context (ST-1): heading with "project", "overview", "about", "description"
   - Commands (ST-2): heading with "command", "build", "test", "run", "workflow"
   - Code style (ST-3): heading with "style", "convention", "pattern"
   - Gotchas (ST-4): heading with "gotcha", "caveat", "warning", "quirk", "note"
3. Check positioning: are the most critical sections in the first or last 20% of the file? (ST-5)
4. Flag missing sections with severity from the rulebook.

### C. Anti-Pattern Detection (Rules AP-1 through AP-8)

Scan each CLAUDE.md file for:
1. **AP-1 Negation rules**: Lines starting with "Never", "Don't", "Do not", "Avoid" (case-insensitive).
2. **AP-2 @-file embeds**: `@path/to/file` references. Check if referenced files are large (>100 lines).
3. **AP-3 Vague instructions**: Phrases "properly", "correctly", "as needed", "when appropriate", "ensure quality", "format code properly".
4. **AP-4 Redundant instructions**: Generic best practices Claude already knows ("write clean code", "use meaningful variable names", "handle errors", "use encryption").
5. **AP-5 Aspirational rules**: Lines with "Always" not followed by a specific rationale or failure context.
6. **AP-6 Log-style entries**: Date-stamped lines matching patterns like "Added X on", "Changed Y on", date formats.
7. **AP-7 Code snippets**: Fenced code blocks >5 lines inside CLAUDE.md.
8. **AP-8 Over-specified procedures**: Numbered step lists >10 steps.

For each finding, report: rule ID, line number(s), the offending text, and the fix guidance from the rulebook.

### D. Modularization Analysis (Rules MD-1 through MD-4)

1. **MD-1**: If any CLAUDE.md >150 lines, suggest splitting into `.claude/rules/*.md`.
2. **MD-2**: Scan root CLAUDE.md for mentions of specific subdirectory paths — these should be in nested CLAUDE.md files.
3. **MD-3**: Check if `.claude/rules/` directory exists. If not and CLAUDE.md has multiple distinct topics, suggest creating it.
4. **MD-4**: Check for inline reference documentation that should be in separate files.

### E. Hook Coverage (Rules HC-1 through HC-3)

1. Collect all negation rules from CLAUDE.md (AP-1 findings).
2. Read hooks from `~/.claude/settings.json` and project `.claude/settings.json`.
3. For each negation rule, check if there's a corresponding hook that enforces it.
4. Flag unprotected prohibitions: "You say 'never do X' but no hook blocks X."
5. Verify all hook binaries exist (HC-3 — also checked by doctor, but included here for completeness).

### F. Project-Specific Checks

When running inside a project directory:
1. Does the project have a CLAUDE.md? (If not, flag as WARN)
2. Does the project have `.claude/commands/`?
3. Does the CLAUDE.md reference verification infrastructure? Look for test commands, lint commands, build commands.
4. Boris Cherny pattern: is CLAUDE.md checked into git? (`git ls-files CLAUDE.md`)

### G. Extension Quality (Rules EQ-1 through EQ-7)

1. **EQ-1**: Read all custom commands in `~/.claude/commands/` and project `.claude/commands/`. Flag those missing `description` in frontmatter.
2. **EQ-2**: Flag command files >200 lines.
3. **EQ-3**: Read all command descriptions. Flag pairs with highly similar purposes (use your judgment on semantic overlap).
4. **EQ-4**: Check for installed-but-disabled plugins.
5. **EQ-5**: For installed plugins, check if skills have reference docs.
6. **EQ-6**: For installed plugin agents, check if they request excessive tool access (all tools vs minimum needed).
7. **EQ-7**: Note total number of MCP servers and estimate their context contribution.

## Output Format

Present results as a scored report:

```text
CLAUDE CODE ENVIRONMENT AUDIT
==============================

Overall Score: X/10

[Category sections with findings grouped by severity]

RECOMMENDATIONS (prioritized by impact)
  1. [HIGH] ...
  2. [MED] ...
  3. [LOW] ...
```

Scoring guide:
- Start at 10, deduct for findings:
  - Each FAIL: -2
  - Each WARN: -1
  - INFO findings don't reduce score
- Minimum score: 0

Use severity markers: `[OK]`, `[INFO]`, `[WARN]`, `[FAIL]`

End with a prioritized list of concrete recommendations, ordered by impact. Each recommendation should reference the rule ID and suggest a specific action.
