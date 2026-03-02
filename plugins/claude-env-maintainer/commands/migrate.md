---
description: Run model upgrade protocol to prune outdated guardrails
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(wc *), Bash(git *)
argument-hint: <new-model-name> (e.g., "opus-4-7")
---

# Model Upgrade Migration

When a new Claude model is released, run this protocol to systematically prune outdated guardrails and constraints. Newer models need fewer guardrails — over-specification increasingly hurts performance.

Model name: $ARGUMENTS

## Reference

Read the model upgrade rules from `skills/best-practices/references/reference.md` (section 7: Model Upgrade Protocol) for the methodology and indicators.

## Step 1: Inventory All Instruction Files

Scan for every file that contains instructions Claude follows:

1. `~/.claude/CLAUDE.md` (global)
2. Project-level: `./CLAUDE.md`, `./.claude/CLAUDE.md`, `./CLAUDE.local.md`
3. Rules: `./.claude/rules/*.md`
4. Commands: `~/.claude/commands/**/*.md` and `./.claude/commands/**/*.md`
5. Plugin skills: scan installed plugins for SKILL.md files

For each file, count lines and estimate tokens. Report a summary table:

```text
INSTRUCTION INVENTORY
======================
File                              Lines   ~Tokens
~/.claude/CLAUDE.md               158     580
./CLAUDE.md                       120     440
./.claude/rules/swift.md          45      165
~/.claude/commands/debug/find-bug  72     265
...
TOTAL                             X       Y
```

## Step 2: Identify Migration Candidates

Read each instruction file and flag lines/blocks that show indicators of staleness (from rule MU-1):

### High Confidence (likely safe to remove)
- References to a specific old model name or version ("Claude 3.5 Sonnet", "Opus 4.5")
- Workaround phrasing: "Claude sometimes does X, so...", "To prevent Claude from..."
- Instructions compensating for known weaknesses in older models
- Redundant instructions that Claude already follows by default

### Medium Confidence (probably safe)
- Over-specified step-by-step procedures that newer models handle with less guidance
- Excessive constraints on reasoning ("always think step by step", "always plan before coding")
- Style instructions that match default model behavior

### Low Confidence (uncertain)
- Domain-specific rules that might still be needed
- Error-prevention rules where you're unsure if the model has improved
- Project-specific patterns that may or may not be needed

## Step 3: Propose Removals

Present candidates grouped by confidence level. Target 20-40% reduction per the protocol (MU-2).

```text
MIGRATION CANDIDATES for [model-name]
========================================
Target: 20-40% reduction of constraints

HIGH CONFIDENCE (recommended to remove):
  ~/.claude/CLAUDE.md:
    - Line 45: "Claude sometimes uses any in TypeScript..." -> likely fixed
    - Lines 60-68: Step-by-step TypeScript procedure -> model handles this now

  ./CLAUDE.md:
    - Line 12: "Always use guard statements" -> default Swift behavior
    ...

MEDIUM CONFIDENCE (likely safe):
  ...

LOW CONFIDENCE (review carefully):
  ...

SUMMARY:
  High confidence: X lines across Y files
  Medium confidence: X lines across Y files
  Low confidence: X lines across Y files
  Total potential reduction: X lines (~Y tokens, Z%)
```

## Step 4: Get Approval

Ask the user which confidence levels to apply:
- Remove all high-confidence candidates?
- Remove medium-confidence candidates? (review each)
- Remove low-confidence candidates? (review each individually)

Do NOT remove anything without explicit approval.

## Step 5: Apply Removals

For each approved removal:
- Use Edit to remove the lines
- If the file is in a git repo, stage and commit each file separately with message:
  `"claude: prune guardrails for [model-name] upgrade"`

## Step 6: Generate Verification Checklist

Produce a checklist the user can follow to verify the migration didn't cause regressions:

```text
MODEL MIGRATION CHECKLIST: [model-name]
=========================================

Files modified:
  - ~/.claude/CLAUDE.md (removed X lines)
  - ./CLAUDE.md (removed Y lines)

Removed constraints (verify these still hold without explicit rules):
  1. "Always use guard statements" — test: write Swift code, check if guards are used
  2. "Provide complete code snippets" — test: check output completeness
  ...

Verification steps:
  [ ] Run your most common workflow and compare quality
  [ ] Check token usage (should decrease)
  [ ] Check task completion steps (should decrease or hold)
  [ ] Check error frequency (should hold or decrease)
  [ ] After 5-10 sessions, evaluate if any constraint needs re-adding
  [ ] If any regression: git revert specific commits and re-add that rule
```

## Step 7: Update Settings

If the model name in `~/.claude/settings.json` should be updated to the new model, suggest the change (but don't modify settings.json directly — show the user what to change).
