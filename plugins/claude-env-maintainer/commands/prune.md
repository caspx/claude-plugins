---
description: Interactively prune and optimize a CLAUDE.md file
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(wc *), Bash(git diff *), Bash(git log *)
argument-hint: path/to/CLAUDE.md (optional, auto-detects)
---

# CLAUDE.md Pruning Assistant

Interactively analyze and trim a CLAUDE.md file to improve signal-to-noise ratio and reduce token cost.

## Target Selection

If `$ARGUMENTS` is provided, use it as the path to the CLAUDE.md file to prune.

Otherwise auto-detect:
1. Check for `./CLAUDE.md` or `./.claude/CLAUDE.md` in the current project
2. Fall back to `~/.claude/CLAUDE.md`

Read the target file completely before proceeding.

## Reference

Read the anti-pattern rules from `skills/best-practices/references/reference.md` (section 3: Anti-Pattern Detection) for classification criteria.

## Step 1: Measure Current State

Count the file's lines and bytes. Estimate token cost (bytes / 4). Report:

```text
TARGET: path/to/CLAUDE.md
CURRENT: X lines, ~Y tokens (Z bytes)
```

## Step 2: Classify Every Instruction Block

Read through the file and classify each instruction block (a heading + its content, or a standalone rule) into one of these categories:

### Essential (keep)
- Project-specific commands Claude cannot guess
- Build/test/lint/deploy instructions unique to this project
- Architectural decisions that aren't obvious from the code
- Gotchas that have caused repeated failures
- Non-standard tool configurations

### Redundant (safe to remove)
- Standard language conventions Claude already knows
- Generic best practices ("write clean code", "use meaningful names")
- Things obvious from reading the code itself
- Common design patterns that don't need restating

### Stale (likely outdated)
- References to files/paths that no longer exist (cross-reference with filesystem)
- Instructions about deprecated APIs or old tool versions
- Workarounds for issues that may be fixed
- Instructions referencing old model names

### Over-specified (constrains unnecessarily)
- Detailed step-by-step procedures for standard tasks (>10 steps)
- Rigid ordering requirements where Claude can reason about order
- Excessive constraints that prevent model from using better approaches

### Misplaced (belongs elsewhere)
- Prohibitions that should be hooks (AP-1 negation rules)
- Folder-specific instructions that should be in nested CLAUDE.md
- Topic-specific blocks that should be in `.claude/rules/`
- Large reference material that should be in separate files

## Step 3: Present Pruning Plan

Present findings grouped by category with line references:

```text
PRUNE ANALYSIS: path/to/CLAUDE.md (X lines, ~Y tokens)

REDUNDANT (safe to remove):
  - Lines 8-9: "Write clean, readable code" -> Claude knows this
  - Lines 15-16: "Use modern syntax" -> default behavior

STALE (likely outdated):
  - Line 45: References "Swift 5.0+" -> check if still relevant
  - Line 92: "Use ObservableObject" -> @Observable is preferred now

OVER-SPECIFIED (constrains unnecessarily):
  - Lines 60-75: Detailed naming conventions -> Claude follows language conventions

MISPLACED (belongs elsewhere):
  - Lines 93-101: "DO NOT" section -> convert to hooks
  - Lines 44-50: Concurrency rules -> move to .claude/rules/swift-concurrency.md

ESSENTIAL (keeping):
  - Lines 1-6: Quick reference table
  - Lines 22-32: XcodeBuildMCP integration
  - Lines 36-42: XcodeGen workflow
```

## Step 4: Get Approval

Ask the user which categories they want to apply:
- Remove redundant?
- Remove stale?
- Simplify over-specified?
- Relocate misplaced? (offer to create the destination files)

Do NOT apply any changes without explicit user approval for each category.

## Step 5: Apply Changes

For approved categories:
- Use Edit tool to remove or relocate content
- If relocating to `.claude/rules/`, create the new rule file
- If converting to hooks, show the hook configuration the user should add to settings.json (but don't modify settings.json directly — suggest the change)
- Preserve the file's overall structure and heading hierarchy

## Step 6: Report Results

Show before/after comparison:

```text
BEFORE: X lines, ~Y tokens
AFTER:  Z lines, ~W tokens
SAVED:  N lines, ~M tokens (P% reduction)

Changes applied:
  - Removed 3 redundant blocks
  - Removed 2 stale references
  - Simplified 1 over-specified section
  - Relocated 2 blocks to .claude/rules/
```

## Step 7: Track as Hypothesis

If the project is a git repo, suggest committing the changes:

```text
Suggested commit: "claude: prune CLAUDE.md — remove N redundant/stale rules (hypothesis)"
```

Remind the user: this is a hypothesis. If Claude's performance degrades after pruning, they can revert specific lines via git.
