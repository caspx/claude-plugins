import type { On } from 'claude-code'
import { expect, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { BAND, SAMPLE, engine, raise, type } from './testkit'
const OPTIMIZED =
  'Three things about builders that never get a pod (op-312):\n1. Trace why the DriversPolicy waits forever when ensurePod is blocked. Read funcs_pod_ensure.go first.\n2. Check whether the 1h report deadline covers a discovery pod that never returns.\n3. Update the spec with decisions 19 and 20.'

const REVIEW = {
  plugin: 'prompt-optimizer',
  component: 'Pane',
  requestId: 'optimize',
  props: {
    title: 'Optimize prompt',
    isFocused: true,
    bodyColumns: 100,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

type Reply = { isAnswered: true; text: string } | { isAnswered: false; reason: string }

type Options = { isFillRefused?: boolean; isModelRefused?: boolean }

function world(on: On, reply: Reply = { isAnswered: true, text: JSON.stringify({ optimized: OPTIMIZED, changes: ['split into 3 asks', 'added read first'] }) }, opts: Options = {}) {
  const seen = {
    fills: [] as { text: string; mode?: string }[],
    closed: [] as string[],
    opened: [] as string[],
    focus: [] as (boolean | undefined)[],
    models: 0,
    reads: [] as string[],
  }
  let current = ''
  engine(on, text => {
    current = text
  })
  on('prompt.read', () => ({ value: { text: current, cursor: current.length } }))
  on('prompt.fill', (_, e) => {
    if (opts.isFillRefused) return { isFilled: false, refusal: 'dialog' as const, text: current, cursor: 0 }
    seen.fills.push({ text: e.text, mode: e.mode })

    return { isFilled: true, text: e.text, cursor: e.text.length }
  })
  on('env.get', (_, e) => ({ value: e.name === 'HOME' ? '/h/me' : undefined }))
  on('fs.read', (_, e) => {
    seen.reads.push(e.path)

    return { value: '## Rubric\n\n- **Goal clarity** — x\n' }
  })
  on('session.messages', () => ({ value: [{ role: 'user', text: 'decision 20 is the 1h deadline', toolUses: [] }] }) as never)
  on('model.complete', () => {
    seen.models += 1
    if (opts.isModelRefused) return { deny: 'model blocked' }

    return { value: { ...reply, usage: {} } } as never
  })
  on('ui.open', (_, e) => {
    seen.opened.push(e.id)
    seen.focus.push(e.focus)

    return { value: { isPlaced: true as const } }
  })
  on('ui.close', (_, e) => {
    seen.closed.push(e.id)

    return { value: undefined }
  })
  on('ui.key', () => ({}))
  on('ui.toast', () => ({ value: undefined }))
  on('clock.now', () => ({ value: Date.now() }))

  return seen
}

async function optimize($: Engine, surface: 'terminal' | 'desktop') {
  await type($, SAMPLE)
  const band = await $.ui.mount({ ...BAND, surface })
  await band.press({ key: 'optimize' })

  return band
}

test('the rubric is read from the optimize-prompt command in the home folder', async ($, on) => {
  const seen = world(on)
  await optimize($, 'terminal')

  expect(seen.reads).toEqual(['/h/me/.claude/commands/optimize-prompt.md'])
})

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: optimize opens the review with the original struck and the new lines`, async ($, on) => {
    const seen = world(on)
    await optimize($, surface)
    expect(seen.opened).toContain('optimize')
    const ui = await $.ui.mount({ ...REVIEW, surface })

    expect((await ui.find({ type: 'Text', text: /what changed: split into 3 asks · added read first/ }))).toBeDefined()
    expect((await ui.find({ type: 'Text', text: /^i want to understand/ }))?.props).toMatchObject({ strikethrough: true })
    expect((await ui.find({ type: 'Text', text: /^Three things/ }))?.props).toMatchObject({ color: 'green' })
    expect(await ui.find({ type: 'Text', text: /your draft changed/ })).toBeUndefined()
    await ui.unmount()
  })

  test(`${surface}: accept replaces the draft and closes the review`, async ($, on) => {
    const seen = world(on)
    await optimize($, surface)
    const ui = await $.ui.mount({ ...REVIEW, surface })
    await ui.press({ key: 'accept' })

    expect(seen.fills).toEqual([{ text: OPTIMIZED, mode: 'replace' }])
    expect(seen.closed).toContain('optimize')
  })

  test(`${surface}: reject closes the review and leaves the draft`, async ($, on) => {
    const seen = world(on)
    await optimize($, surface)
    const ui = await $.ui.mount({ ...REVIEW, surface })
    await ui.press({ key: 'reject' })

    expect(seen.fills).toEqual([])
    expect(seen.closed).toContain('optimize')
  })

  test(`${surface}: a draft edited during the run is flagged in the review`, async ($, on) => {
    world(on)
    await optimize($, surface)
    await type($, `${SAMPLE} and one more thing`)
    const ui = await $.ui.mount({ ...REVIEW, surface })

    expect(await ui.find({ type: 'Text', text: /your draft changed since — accept replaces it/ })).toBeDefined()
    await ui.unmount()
  })

  test(`${surface}: a failed model call shows on the band and leaves the draft`, async ($, on) => {
    const seen = world(on, { isAnswered: false, reason: 'api-error' })
    const band = await optimize($, surface)

    expect((await band.find({ type: 'Text', text: /optimize failed/ }))?.text).toMatch(/api-error/)
    expect(seen.fills).toEqual([])
    expect(seen.opened).not.toContain('optimize')
  })

  test(`${surface}: an unreadable reply shows on the band`, async ($, on) => {
    world(on, { isAnswered: true, text: 'not json' })
    const band = await optimize($, surface)

    expect((await band.find({ type: 'Text', text: /optimize failed/ }))?.text).toMatch(/unreadable reply/)
  })

  test(`${surface}: a model call that throws shows on the band with a retry`, async ($, on) => {
    world(on, undefined, { isModelRefused: true })
    const band = await optimize($, surface)

    expect(await band.find({ type: 'Text', text: /optimize failed/ })).toBeDefined()
    expect((await band.find({ key: 'optimize' }))?.props).toMatchObject({ label: 'retry' })
  })

  test(`${surface}: a ready result shows on the band with accept, reject and view`, async ($, on) => {
    const seen = world(on)
    const band = await optimize($, surface)

    expect(await band.find({ type: 'Text', text: /optimized draft ready/ })).toBeDefined()
    expect(seen.focus).toEqual([undefined])
    await band.press({ key: 'accept' })
    expect(seen.fills).toEqual([{ text: OPTIMIZED, mode: 'replace' }])
  })

  test(`${surface}: undo after an edit made during the run gives back the edited draft`, async ($, on) => {
    const seen = world(on)
    const band = await optimize($, surface)
    await type($, `${SAMPLE} and one more thing`)
    await band.press({ key: 'accept' })
    await type($, OPTIMIZED)
    await band.press({ key: 'undo' })

    expect(seen.fills.at(-1)).toEqual({ text: `${SAMPLE} and one more thing`, mode: 'replace' })
  })

  test(`${surface}: a refused fill keeps the result and the review open`, async ($, on) => {
    const seen = world(on, undefined, { isFillRefused: true })
    const band = await optimize($, surface)
    await band.press({ key: 'accept' })

    expect(seen.closed).not.toContain('optimize')
    expect(await band.find({ type: 'Text', text: /optimized draft ready/ })).toBeDefined()
  })

  test(`${surface}: after accept, a small edit does not bring the band back`, async ($, on) => {
    world(on)
    const band = await optimize($, surface)
    await band.press({ key: 'accept' })
    await type($, `${OPTIMIZED} x`)

    expect(await band.find({ type: 'Text', text: /long prompt/ })).toBeUndefined()
  })

  test(`${surface}: clearing the box drops a ready result and closes the review`, async ($, on) => {
    const seen = world(on)
    const band = await optimize($, surface)
    await raise($).change({ text: '', cursor: 0, origin: { kind: 'clear' } })

    expect(seen.closed).toContain('optimize')
    expect(await band.find({ type: 'Text', text: /optimized draft ready/ })).toBeUndefined()
  })

  test(`${surface}: undo on the band puts the original back`, async ($, on) => {
    const seen = world(on)
    const band = await optimize($, surface)
    const ui = await $.ui.mount({ ...REVIEW, surface })
    await ui.press({ key: 'accept' })
    await type($, OPTIMIZED)
    await band.press({ key: 'undo' })

    expect(seen.fills.at(-1)).toEqual({ text: SAMPLE, mode: 'replace' })
  })
}

// A run left `running` (a reload mid-call, a hung request) must not wedge the band.
function seedRunning(on: On, startedAt: number) {
  on('state.get', (_, e, next) =>
    e.key === 'run'
      ? { value: { value: { shape: 'run-2', value: { status: 'running', original: SAMPLE, startedAt } }, version: 99 } }
      : next(e),
  )
}

test('a run older than the timeout shows as timed out with a retry', async ($, on) => {
  seedRunning(on, 0)
  world(on)
  const band = await $.ui.mount({ ...BAND, surface: 'terminal' })

  expect(await band.find({ type: 'Text', text: /timed out/ })).toBeDefined()
  expect((await band.find({ key: 'optimize' }))?.props).toMatchObject({ label: 'retry' })
})

test('a run in flight can be cancelled from the band', async ($, on) => {
  seedRunning(on, Date.now())
  world(on)
  const band = await $.ui.mount({ ...BAND, surface: 'terminal' })

  expect(await band.find({ type: 'Text', text: /optimizing/ })).toBeDefined()
  expect((await band.find({ key: 'cancel' }))?.props).toMatchObject({ hotkey: 'x' })
})
