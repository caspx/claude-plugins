import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Accepted, Run, Stats } from '../types'
import { isDismissed, measure } from './measure'
import { RUBRIC_PATH, buildRequest, parseReply, recentContext, rubricOf } from './optimize'

const OPT = 'optimize'
const TITLE = 'Optimize prompt'
const TIMEOUT_MS = 60_000
// A run still `running` after this was orphaned (a reload mid-call): the band
// offers a retry instead of waiting on it forever.
const STALE_MS = 90_000
const ACCENT = 'magenta'

// The engine's scan lists every value a module reads and writes, so the atoms
// live in this file. Change a shape tag when that value's fields change.
const stats = atom({ plugin: 'prompt-optimizer', key: 'stats' } as const, measure(''), { shape: 'stats-1' })
const dismissedLen = atom({ plugin: 'prompt-optimizer', key: 'dismissedLen' } as const, null as number | null)
const run = atom({ plugin: 'prompt-optimizer', key: 'run' } as const, null as Run | null, { shape: 'run-2' })
const accepted = atom({ plugin: 'prompt-optimizer', key: 'accepted' } as const, null as Accepted | null, {
  shape: 'accepted-1',
})
const draft = atom({ plugin: 'prompt-optimizer', key: 'draft' } as const, '')

// The run in flight, for cancel; a reload drops it, and STALE_MS covers that.
let stop: AbortController | undefined

async function track($: EngineInterface, text: string) {
  await update($, draft, () => text)
  await update($, stats, () => measure(text))
}

async function optimizeOnce($: EngineInterface, original: string, signal: AbortSignal): Promise<Run> {
  const failed = (reason: string): Run => ({ status: 'failed', original, reason })
  let rubric: string
  try {
    rubric = rubricOf(await $.fs.read(`${(await $.env.get('HOME')) ?? ''}/${RUBRIC_PATH}`))
  } catch {
    return failed('rubric not found')
  }
  const rows = await $.session.messages({ last: 200 })
  const context = 'deny' in rows ? '' : recentContext(rows)
  const reply = await $.model.complete({ ...buildRequest(original, rubric, context), timeoutMs: TIMEOUT_MS }, { signal })
  if (!reply.isAnswered) return failed(reply.reason === 'aborted' ? 'cancelled or timed out' : reply.reason)
  const parsed = parseReply(reply.text)
  if ('error' in parsed) return failed('unreadable reply')

  return { status: 'ready', original, ...parsed }
}

export async function startOptimize($: EngineInterface): Promise<void> {
  const now = await $.clock.now()
  const { text: original } = await $.prompt.read()
  let isMine = false
  await update($, run, r => {
    isMine = !(r?.status === 'running' && now - r.startedAt < STALE_MS)

    return isMine ? { status: 'running' as const, original, startedAt: now } : r
  })
  if (!isMine) return

  stop = new AbortController()
  let result: Run
  try {
    result = await optimizeOnce($, original, stop.signal)
  } catch (err) {
    result = { status: 'failed', original, reason: err instanceof Error ? err.message : 'error' }
  }
  // Only this run's own state is settled: a cancel or a clear may have dropped it.
  const after = await update($, run, r => (r?.status === 'running' && r.startedAt === now ? result : r))
  if (after === result && result.status === 'ready') await $.ui.open({ id: OPT, title: TITLE })
}

async function cancel($: EngineInterface) {
  stop?.abort()
  await update($, run, () => null)
}

async function accept($: EngineInterface) {
  const r = await read($, run)
  if (r?.status !== 'ready') return
  const { text: current } = await $.prompt.read()
  const filled = await $.prompt.fill({ text: r.optimized, mode: 'replace' })
  if (!filled.isFilled) {
    $.ui.toast(`Could not replace the draft (${filled.refusal ?? 'refused'}): the optimized text is still in the review.`)

    return
  }
  await update($, accepted, () => ({ original: current, optimized: r.optimized }))
  await update($, dismissedLen, () => r.optimized.trim().length)
  await update($, run, () => null)
  await $.ui.close({ id: OPT })
}

async function reject($: EngineInterface) {
  await update($, run, () => null)
  await $.ui.close({ id: OPT })
}

async function undo($: EngineInterface) {
  const a = await read($, accepted)
  if (a === null) return
  await $.prompt.fill({ text: a.original, mode: 'replace' })
  await update($, accepted, () => null)
}

export const register: Register = on => {
  on('prompt.edit', async ($, e, next) => {
    const box = await next(e)
    await track($, box.text)

    return box
  })

  on('prompt.change', async ($, e, next) => {
    await track($, e.text)
    if (e.origin.kind === 'clear') {
      await update($, dismissedLen, () => null)
      await update($, accepted, () => null)
      if ((await read($, run)) !== null) {
        stop?.abort()
        await update($, run, () => null)
        await $.ui.close({ id: OPT })
      }
    }

    return next(e)
  })

  // From the prompt: ctrl+x o optimizes a long draft; with a result ready,
  // ctrl+x a accepts and ctrl+x r rejects it. Unbound chords, so nothing else
  // loses its key.
  on('ui.key', { component: 'Prompt', key: ['ctrl+x o', 'ctrl+x a', 'ctrl+x r'] }, async ($, e, next) => {
    const isReady = (await read($, run))?.status === 'ready'
    if (e.key === 'ctrl+x o' && (await read($, stats)).isLong) {
      void startOptimize($)

      return {}
    }
    if (isReady && e.key === 'ctrl+x a') {
      void accept($)

      return {}
    }
    if (isReady && e.key === 'ctrl+x r') {
      void reject($)

      return {}
    }

    return next(e)
  })

  on('ui.close', async ($, e, next) => {
    if (e.id === OPT && e.origin.kind === 'person') await update($, run, () => null)

    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: OPT }, async ($, e) => {
    const r = await read($, run)
    const text = await read($, draft)
    const { Box, Text, Button } = $.ui.resolve(e)
    if (r?.status !== 'ready') {
      return (
        <Box paddingX={1} paddingY={1}>
          <Text dimColor>Nothing to review.</Text>
        </Box>
      )
    }

    return (
      <Box flexDirection="column" paddingX={1}>
        <Box flexDirection="column" marginBottom={1}>
          <Text bold color={ACCENT}>{`what changed: ${r.changes.join(' · ') || 'nothing named'}`}</Text>
          {text !== r.original && <Text color="yellow">your draft changed since — accept replaces it</Text>}
        </Box>
        <Text dimColor>yours</Text>
        <Box marginBottom={1}>
          <Text strikethrough color="red">
            {r.original}
          </Text>
        </Box>
        <Text dimColor>optimized</Text>
        <Box flexDirection="column" marginBottom={1}>
          {r.optimized.split('\n').map(line => (
            <Text color="green">{line === '' ? ' ' : line}</Text>
          ))}
        </Box>
        <Box flexDirection="row" columnGap={3}>
          <Button key="accept" plain hotkey="a" label="accept into prompt" onPress={() => accept($)} />
          <Button key="reject" plain hotkey="r" label="reject" onPress={() => reject($)} />
          <Text dimColor>from the prompt: ctrl+x a · ctrl+x r</Text>
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const s: Stats = await read($, stats)
    const r = await read($, run)
    const a = await read($, accepted)
    const text = await read($, draft)
    const { Box, Text, Button } = $.ui.resolve(e)
    const retry = (reason: string) => (
      <Box flexDirection="row" columnGap={3}>
        <Text color="red">{`✦ optimize ${reason}`}</Text>
        <Button key="optimize" plain hotkey="o" label="retry" onPress={() => startOptimize($)} />
        <Button key="dismiss" plain hotkey="x" label="dismiss" onPress={() => update($, run, () => null)} />
      </Box>
    )

    if (r?.status === 'running') {
      if ((await $.clock.now()) - r.startedAt >= STALE_MS) return retry('timed out')

      return (
        <Box flexDirection="row" columnGap={3}>
          <Text color={ACCENT}>✦ optimizing… (sonnet)</Text>
          <Button key="cancel" plain hotkey="x" label="cancel" onPress={() => cancel($)} />
        </Box>
      )
    }
    if (r?.status === 'failed') return retry(`failed: ${r.reason}`)
    if (r?.status === 'ready') {
      return (
        <Box flexDirection="row" columnGap={3}>
          <Text color={ACCENT}>{`✦ optimized draft ready · ${r.original.trim().length} → ${r.optimized.trim().length} chars`}</Text>
          <Button key="accept" plain hotkey="a" label="accept" onPress={() => accept($)} />
          <Button key="reject" plain hotkey="r" label="reject" onPress={() => reject($)} />
          <Button key="view" plain hotkey="v" label="view" onPress={() => $.ui.open({ id: OPT, title: TITLE, focus: true })} />
        </Box>
      )
    }
    if (a !== null && text === a.optimized) {
      return (
        <Box flexDirection="row" columnGap={3}>
          <Text color="green">{`✓ optimized · ${a.original.trim().length} → ${a.optimized.trim().length} chars`}</Text>
          <Button key="undo" plain hotkey="u" label="undo" onPress={() => undo($)} />
        </Box>
      )
    }
    if (!s.isLong || isDismissed(s.chars, await read($, dismissedLen))) return next(e)

    return (
      <Box flexDirection="row" columnGap={3}>
        <Text color={ACCENT}>{`✦ long prompt · ${s.chars} chars · ${s.asks} asks`}</Text>
        <Button key="optimize" plain hotkey="o" label="optimize" onPress={() => startOptimize($)} />
        <Button key="dismiss" plain hotkey="x" label="dismiss" onPress={() => update($, dismissedLen, () => s.chars)} />
        <Text dimColor>ctrl+x o from the prompt</Text>
      </Box>
    )
  })
}
