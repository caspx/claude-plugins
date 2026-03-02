# Best Practices Reference — Rulebook

This is the single source of truth for environment health rules. The `audit` command checks against these rules. The `sync` command updates this file when best practices evolve.

Last synced: 2026-02-22

---

## 1. CLAUDE.md Token Budget

### Rules

| Rule ID | Rule | Threshold | Severity | Source |
|---------|------|-----------|----------|--------|
| TB-1 | Single CLAUDE.md file token estimate | <2000 tokens (~8000 chars) | WARN at >1500, FAIL at >2000 | RosMur community guide, HumanLayer |
| TB-2 | Root CLAUDE.md line count | 100-200 lines | WARN at >150, FAIL at >200 | RosMur, HumanLayer, leverage doc |
| TB-3 | Total baseline context cost (all CLAUDE.md + rules) | <20,000 tokens | WARN at >15000, FAIL at >20000 | RosMur community guide |
| TB-4 | Token estimation method | chars / 4 (heuristic) | N/A | ~15% accuracy for English prose |

### Why

- Claude Code system prompt consumes ~50 instructions
- Usable instruction capacity is ~200-300 total
- Performance degrades noticeably when context fills
- Every CLAUDE.md file is loaded into context and counted against the budget

---

## 2. CLAUDE.md Structure

### Rules

| Rule ID | Rule | Check | Severity | Source |
|---------|------|-------|----------|--------|
| ST-1 | Must have project context section | Heading containing "project", "overview", "about", or "description" | WARN | Official docs, Builder.io |
| ST-2 | Must have commands section | Heading containing "command", "build", "test", "run", or "workflow" | WARN | Official docs, all community sources |
| ST-3 | Should have code style section | Heading containing "style", "convention", or "pattern" | INFO | Builder.io, official docs |
| ST-4 | Should have gotchas section | Heading containing "gotcha", "caveat", "warning", "quirk", or "note" | INFO | Builder.io, HumanLayer |
| ST-5 | Critical directives at beginning or end | First and last 20% of file weighted more heavily by LLMs | INFO | Leverage doc section 6 |
| ST-6 | Use clear headings and bullets | Markdown structure for scannability | INFO | Builder.io, official docs |

### Recommended section order (from leverage doc)

1. Project description
2. Critical commands
3. Constraints
4. Caveats (minimal)

---

## 3. Anti-Pattern Detection

### Rules

| Rule ID | Pattern | Detection | Severity | Source |
|---------|---------|-----------|----------|--------|
| AP-1 | Negation rules | Lines starting with "Never", "Don't", "Do not", "Avoid" | WARN | RosMur, leverage doc |
| AP-2 | @-file embeds | `@path/to/file` references that pull large files | WARN | RosMur |
| AP-3 | Vague instructions | Phrases: "properly", "correctly", "as needed", "when appropriate", "ensure quality", "format code properly" | WARN | Builder.io, leverage doc |
| AP-4 | Redundant instructions | Standard conventions Claude already knows (e.g., "use encryption for passwords", "write clean code", "use meaningful variable names") | INFO | Leverage doc section 3.2 |
| AP-5 | Aspirational rules | "Always" rules without a documented failure behind them | INFO | Leverage doc section 5.2 |
| AP-6 | Log-style entries | Date-stamped entries ("Added X on Feb 1", "Changed Y on March 3") | WARN | Leverage doc section 3.1 |
| AP-7 | Code snippets in CLAUDE.md | Inline code blocks >5 lines (should use file:line references instead) | INFO | HumanLayer |
| AP-8 | Over-specified procedures | Step-by-step instructions >10 steps for standard tasks | INFO | Leverage doc section 3.3 |

### Fix guidance

- AP-1: Convert to positive framing ("Prefer X" instead of "Never Y") or enforce with hooks
- AP-2: Reference files by path only, don't embed
- AP-3: Replace with specific, measurable instructions
- AP-4: Remove entirely — Claude knows standard conventions
- AP-5: Add context about which failure prompted the rule
- AP-6: Remove — use git history instead
- AP-7: Use `file:line` references instead of inline code
- AP-8: Reduce to high-level guidance, trust model reasoning

---

## 4. Modularization

### Rules

| Rule ID | Rule | Check | Severity | Source |
|---------|------|-------|----------|--------|
| MD-1 | Split large CLAUDE.md into rules | File >150 lines should use `.claude/rules/*.md` | INFO | Official docs, leverage doc section 7 |
| MD-2 | Folder-specific rules in root | Instructions mentioning specific subdirectories | WARN | Leverage doc section 7 |
| MD-3 | Use nested CLAUDE.md for subdirectories | Context-specific instructions loaded only when needed | INFO | Official docs |
| MD-4 | Progressive disclosure | Large reference docs should be in separate files, not inline | INFO | HumanLayer, RosMur |

### Why

- Root CLAUDE.md is always loaded (high cost)
- Nested CLAUDE.md files load only when relevant files are accessed
- `.claude/rules/*.md` files support path-specific activation via frontmatter globs
- Reduces instruction overhead and preserves relevance

---

## 5. Hook Coverage

### Rules

| Rule ID | Rule | Check | Severity | Source |
|---------|------|-------|----------|--------|
| HC-1 | Prohibitions need hooks | "Never do X" in CLAUDE.md without a PreToolUse hook blocking X | WARN | Leverage doc section 8 |
| HC-2 | Hooks over prose for enforcement | If something must never happen, enforce deterministically | INFO | Leverage doc section 8 |
| HC-3 | Hook binaries must exist | Every hook command references a binary that exists on PATH | FAIL | Structural integrity |

### Why

- Even with clear instructions, session drift causes occasional violations
- Hooks enforce behavior deterministically
- Hooks free instruction budget by replacing prose rules

---

## 6. Extension Quality

### Rules

| Rule ID | Rule | Check | Severity | Source |
|---------|------|-------|----------|--------|
| EQ-1 | Commands should have descriptions | Missing `description` in frontmatter | WARN | Plugin best practices |
| EQ-2 | Commands should not be bloated | >200 lines in a single command file | WARN | Token budget principles |
| EQ-3 | No overlapping commands | Two commands with >70% similar purpose | INFO | Extension hygiene |
| EQ-4 | Disabled plugins are dead weight | Installed but disabled plugins consume no tokens but clutter | INFO | Environment hygiene |
| EQ-5 | Skills should have reference docs | SKILL.md without accompanying references | INFO | Plugin best practices |
| EQ-6 | Agents should scope tool access | Agents requesting all tools instead of minimum needed | WARN | Least-privilege principle |
| EQ-7 | Heavy MCP token cost | MCP servers contributing >20k baseline tokens | WARN | RosMur |

---

## 7. Model Upgrade Protocol

### Rules

| Rule ID | Rule | When | Source |
|---------|------|------|--------|
| MU-1 | Re-test after model upgrade | Every new model release | Leverage doc section 10 |
| MU-2 | Target 20-40% constraint reduction | During migration | Leverage doc section 10 |
| MU-3 | Track removals as git hypotheses | Each removal is a commit | Leverage doc section 5.3 |
| MU-4 | Measure before/after | Token usage, task completion steps, error frequency | Leverage doc section 10 |

### Indicators a rule may be stale

- References a specific model name or version
- Workaround-style phrasing ("Claude sometimes does X, so...")
- Compensates for a known weakness that may be fixed
- Over-specifies a task newer models handle well

---

## 8. Sync Sources

URLs to fetch for best-practice updates. The `sync` command checks these.

| Source | URL | Type |
|--------|-----|------|
| Official best practices | https://code.claude.com/docs/en/best-practices | Anthropic docs |
| Memory management | https://code.claude.com/docs/en/memory | Anthropic docs |
| Hooks documentation | https://code.claude.com/docs/en/hooks | Anthropic docs |
| Common workflows | https://code.claude.com/docs/en/common-workflows | Anthropic docs |
| HumanLayer guide | https://www.humanlayer.dev/blog/writing-a-good-claude-md | Community |
| Builder.io guide | https://www.builder.io/blog/claude-md-guide | Community |
| Boris Cherny's setup | https://paddo.dev/blog/how-boris-uses-claude-code/ | Practitioner |
| RosMur guide | https://rosmur.github.io/claudecode-best-practices/ | Community |
