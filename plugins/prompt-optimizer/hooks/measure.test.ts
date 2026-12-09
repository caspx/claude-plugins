import { expect, test } from 'claude-code/testing'

import { isDismissed, measure } from './measure'

const SAMPLE =
  'i want to understand why the policy waits forever when a builder has no pod, also check if the 1h deadline we said covers the case where the discovery pod never returns and what happens to the condition, and also can we make sure the spec reflects decision 19 and 20 and write it down'

test('an empty draft has no asks and is not long', async () => {
  expect(measure('   ')).toEqual({ chars: 0, asks: 0, isLong: false })
})

test('a 450-char single ask is long by length', async () => {
  const draft = 'x'.repeat(450)
  expect(measure(draft)).toEqual({ chars: 450, asks: 1, isLong: true })
})

test('the sample draft counts three asks and is long', async () => {
  expect(measure(SAMPLE)).toMatchObject({ asks: 3, isLong: true })
})

test('questions beyond the first and list items each count as an ask', async () => {
  expect(measure('why? how? where?').asks).toBe(3)
  expect(measure('do these:\n1. a\n2. b\n- c').asks).toBe(4)
})

test('a dismissed band stays hidden until the draft grows by 30% or is cleared', async () => {
  expect(isDismissed(500, 450)).toBe(true)
  expect(isDismissed(600, 450)).toBe(false)
  expect(isDismissed(0, 450)).toBe(false)
  expect(isDismissed(500, null)).toBe(false)
})
