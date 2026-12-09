import { expect, test } from 'claude-code/testing'

import { buildRequest, parseReply, recentContext, rubricOf } from './optimize'

const RUBRIC = `---
description: x
---

# Optimize inline prompt

## Input

Prompt to optimize: $ARGUMENTS

## Rubric

- **Goal clarity** — state the desired output format

## Output format

1. The optimized prompt as a copyable fenced code block

## Constraints

- Match the input's register.

## Reference

Rubric: /somewhere
`

test('parseReply takes the JSON reply and refuses anything else', async () => {
  expect(parseReply('{"optimized":"x","changes":["a"]}')).toEqual({ optimized: 'x', changes: ['a'] })
  expect(parseReply('nope')).toHaveProperty('error')
  expect(parseReply('{"optimized":""}')).toHaveProperty('error')
})

test('rubricOf keeps the Rubric and Constraints sections only', async () => {
  const r = rubricOf(RUBRIC)
  expect(r).toMatch(/Goal clarity/)
  expect(r).toMatch(/Match the input's register/)
  expect(r).not.toMatch(/Output format|\$ARGUMENTS|description: x|somewhere/)
})

test('buildRequest asks sonnet for the schema with the rubric, context and draft', async () => {
  const req = buildRequest('my draft', rubricOf(RUBRIC), 'user: hi')
  expect(req).toMatchObject({ model: 'sonnet', effort: 'low', maxTokens: 4000 })
  expect(String(req.system)).toMatch(/Goal clarity/)
  expect(String(req.system)).not.toMatch(/## Output format/)
  expect(String(req.prompt)).toMatch(/<recent_conversation>\nuser: hi\n<\/recent_conversation>/)
  expect(String(req.prompt)).toMatch(/<draft>\nmy draft\n<\/draft>/)
  expect(req.schema).toMatchObject({ required: ['optimized', 'changes'] })
})

test('recentContext keeps the newest rows within 30 000 chars', async () => {
  const rows = Array.from({ length: 100 }, (_, i) => ({ role: 'user', text: `${i}`.padEnd(1000, '.') }))
  const ctx = recentContext(rows)
  expect(ctx.length).toBeLessThanOrEqual(30000)
  expect(ctx).toEndWith(`user: 99${'.'.repeat(998)}`)
})

test('the schema is one the API accepts: closed object, no array bounds', async () => {
  const req = buildRequest('d', 'r', '')
  expect(req.schema).toMatchObject({ additionalProperties: false })
  expect((req.schema as { properties: { changes: object } }).properties.changes).not.toHaveProperty('maxItems')
})

test('parseReply reads JSON inside a fence and keeps at most 4 changes', async () => {
  const fenced = '```json\n{"optimized":"x","changes":["a","b","c","d","e"]}\n```'
  expect(parseReply(fenced)).toEqual({ optimized: 'x', changes: ['a', 'b', 'c', 'd'] })
})

test('a newest row longer than the cap is cut, not dropped', async () => {
  const ctx = recentContext([{ role: 'user', text: 'old' }, { role: 'user', text: 'x'.repeat(40000) }])
  expect(ctx.length).toBeGreaterThan(1000)
  expect(ctx.length).toBeLessThanOrEqual(30000)
  expect(ctx).toStartWith('user: xxx')
})
