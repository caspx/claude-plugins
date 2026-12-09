import type { ModelCompleteRequest } from 'claude-code'

export const RUBRIC_PATH = '.claude/commands/optimize-prompt.md' // under HOME
const KEPT_SECTIONS = ['Rubric', 'Constraints']
const MAX_CONTEXT = 30000

const SYSTEM =
  "Rewrite the user's draft prompt for Claude Code using the rubric below. Keep its intent and every concrete reference; resolve vague references from the recent conversation. Answer in the JSON schema only: `optimized` is the rewritten prompt, `changes` is up to 4 short phrases naming what you changed."

// Structured outputs want every object closed and take no array bounds; the
// four-change limit is in the system prompt and parseReply.
const SCHEMA = {
  type: 'object',
  properties: {
    optimized: { type: 'string' },
    changes: { type: 'array', items: { type: 'string' } },
  },
  required: ['optimized', 'changes'],
  additionalProperties: false,
}
const MAX_CHANGES = 4

// The command file's Rubric and Constraints sections: its Input, Output format
// and Reference sections are about the slash command's own flow.
export function rubricOf(markdown: string): string {
  return markdown
    .split(/^## /m)
    .slice(1)
    .filter(section => KEPT_SECTIONS.includes(section.split('\n', 1)[0]?.trim() ?? ''))
    .map(section => `## ${section.trim()}`)
    .join('\n\n')
}

export function buildRequest(draft: string, rubric: string, context: string): ModelCompleteRequest {
  return {
    model: 'sonnet',
    effort: 'low',
    maxTokens: 4000,
    system: `${SYSTEM}\n\n${rubric}`,
    prompt: `<recent_conversation>\n${context}\n</recent_conversation>\n<draft>\n${draft}\n</draft>`,
    schema: SCHEMA,
  }
}

export function parseReply(text: string): { optimized: string; changes: string[] } | { error: string } {
  // Where the provider applies no schema the reply may come fenced.
  const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)
  try {
    const v = JSON.parse(json) as { optimized?: unknown; changes?: unknown }
    if (typeof v.optimized !== 'string' || v.optimized.trim() === '') return { error: 'no optimized text' }
    const changes = Array.isArray(v.changes) ? v.changes.filter((c): c is string => typeof c === 'string').slice(0, MAX_CHANGES) : []

    return { optimized: v.optimized, changes }
  } catch {
    return { error: 'not JSON' }
  }
}

export function recentContext(rows: readonly { role: string; text: string }[]): string {
  const kept: string[] = []
  let size = 0
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i]
    if (!row || row.text.trim() === '') continue
    const room = MAX_CONTEXT - size - 1
    if (room <= 0) break
    const line = `${row.role}: ${row.text}`.slice(0, room)
    kept.unshift(line)
    size += line.length + 1
  }

  return kept.join('\n')
}
