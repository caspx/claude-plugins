---
name: best-practices
description: Codified best-practice rules for Claude Code environment maintenance. Use when the user asks about CLAUDE.md best practices, environment setup guidance, or wants to understand what makes a healthy Claude Code configuration. This skill is also referenced internally by the audit, prune, sync, and migrate commands.
---

# Claude Code Environment Best Practices

This skill contains the codified rules for maintaining a healthy Claude Code environment. The rules are derived from Anthropic's official documentation, community research, and practitioner experience.

## How to use this skill

When invoked directly, educate the user on best practices organized by topic. Draw from [references/reference.md](references/reference.md) for detailed rules, thresholds, and examples.

### Topics you can advise on:

1. **CLAUDE.md quality** — structure, length, content, anti-patterns
2. **Token budget** — how to estimate and manage context cost
3. **Instruction design** — positive framing, specificity, failure-driven rules
4. **Environment architecture** — hooks vs prose, modular rules, nested CLAUDE.md
5. **Extension quality** — commands, skills, agents, plugin hygiene
6. **Model upgrade strategy** — when and how to prune guardrails
7. **Staying current** — how to track evolving best practices

### When advising:

- Be specific and actionable — give concrete examples, not vague principles
- Reference the user's actual environment when possible (read their files)
- Prioritize high-leverage changes over exhaustive lists
- Cite the rule source (official docs, community, practitioner) so the user can evaluate credibility
