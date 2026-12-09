import type { On, PromptChangeInput, PromptEditInput } from 'claude-code'
import type { Engine } from 'claude-code/testing'

// Shared by the tests; nothing in the mod imports it.
export const SAMPLE =
  'i want to understand why the policy waits forever when a builder has no pod, also check if the 1h deadline we said covers the case where the discovery pod never returns and what happens to the condition, and also can we make sure the spec reflects decision 19 and 20 and write it down'

export const BAND = {
  plugin: 'prompt-optimizer',
  component: 'AbovePrompt',
  requestId: 'band',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 3,
    bodyColumns: 120,
    scroll: { offset: 0, bodyRows: 3 },
    view: {},
  },
} as const

export function engine(on: On, onText: (text: string) => void = () => {}) {
  on('prompt.change', (_, e) => {
    onText(e.text)

    return { text: e.text }
  })
  on('prompt.edit', (_, e) => ({
    text: e.text.slice(0, e.start) + e.inputText + e.text.slice(e.end),
    cursor: e.start + e.inputText.length,
  }))
}

// The engine raises these two itself; its `$` types them as events, not calls.
type Raise = { change: (e: PromptChangeInput) => Promise<unknown>; edit: (e: PromptEditInput) => Promise<unknown> }
export const raise = ($: Engine) => $.prompt as unknown as Raise

export const type = ($: Engine, text: string) =>
  raise($).change({ text, cursor: text.length, origin: { kind: 'engine' } })

