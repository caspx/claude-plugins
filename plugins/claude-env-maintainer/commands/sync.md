---
description: Fetch latest best practices and update the rulebook
allowed-tools: Read, Write, Edit, Glob, WebFetch, WebSearch
---

# Best Practices Sync

Fetch the latest Claude Code best practices from official and community sources, compare against the current rulebook, and apply approved updates.

## Step 1: Read Current Rulebook

Read `skills/best-practices/references/reference.md` to understand:
- Current rules and their IDs
- Current thresholds and severity levels
- The "Last synced" date
- The source URLs listed in section 8 (Sync Sources)

## Step 2: Fetch Latest Sources

Fetch each URL from the Sync Sources table in the reference file. For each source:
- Use WebFetch to retrieve the page content
- Extract concrete, actionable recommendations
- Note any new rules, changed thresholds, deprecated advice, or new anti-patterns
- Track which source each finding comes from

If a URL is unreachable, note it and continue with the others.

Also run a WebSearch for recent Claude Code best practices content (last 3 months) to discover new authoritative sources not yet in the list.

## Step 3: Compare Against Current Rulebook

For each finding from the fetched sources, classify it:

### New Rules
Recommendations not currently in the rulebook. For each:
- Proposed rule ID (following existing numbering scheme)
- Rule description
- Suggested threshold and severity
- Source URL

### Changed Guidance
Existing rules where the upstream source has updated its recommendation. For each:
- Current rule ID and current text
- What changed and how
- Source of the change

### Deprecated Advice
Rules in the current rulebook that upstream sources have removed or contradicted. For each:
- Rule ID
- Why it may be outdated
- Evidence from sources

### New Sources
Authoritative new sources discovered via WebSearch that should be added to the sync list.

## Step 4: Present Diff Report

Present findings in a structured format:

```text
BEST PRACTICES SYNC REPORT
============================
Last synced: [previous date]
Sources checked: X/Y reachable

NEW RULES FOUND:
  [NEW] Proposed TB-5: "..." — Source: official docs
  [NEW] Proposed AP-9: "..." — Source: community guide

CHANGED GUIDANCE:
  [CHANGED] ST-2: Was "..." -> Now "..." — Source: official docs

DEPRECATED:
  [DEPRECATED] AP-4: Upstream no longer recommends this check — Source: ...

NEW SOURCES DISCOVERED:
  [SOURCE] "Title" — URL — Why it's relevant
```

## Step 5: Get Approval

Ask the user which updates to apply:
- Accept new rules? (list each)
- Accept changed guidance? (list each)
- Remove deprecated rules? (list each)
- Add new sources to sync list? (list each)

Do NOT modify the rulebook without explicit approval.

## Step 6: Apply Updates

For approved changes:
- Edit `skills/best-practices/references/reference.md` with the new/changed/removed rules
- Update the "Last synced" date at the top of the file
- Add any new source URLs to section 8

## Step 7: Suggest Re-Audit

After updating the rulebook, suggest running `/claude-env-maintainer:audit` to check if the updated rules surface new findings in the current environment.
