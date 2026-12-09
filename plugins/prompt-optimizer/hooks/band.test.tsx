import { expect, test } from 'claude-code/testing'

import { BAND, SAMPLE, engine, raise, type } from './testkit'

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: a long draft shows the band with its size and asks`, async ($, on) => {
    engine(on)
    await type($, SAMPLE)
    const ui = await $.ui.mount({ ...BAND, surface })

    expect((await ui.find({ type: 'Text', text: /long prompt/ }))?.text).toMatch(/long prompt · \d+ chars · 3 asks/)
    expect((await ui.find({ key: 'optimize' }))?.props).toMatchObject({ hotkey: 'o' })
    expect((await ui.find({ key: 'dismiss' }))?.props).toMatchObject({ hotkey: 'x' })
    await ui.unmount()
  })

  test(`${surface}: dismiss hides the band until the draft grows by 30%`, async ($, on) => {
    engine(on)
    await type($, SAMPLE)
    const ui = await $.ui.mount({ ...BAND, surface })

    await ui.press({ key: 'dismiss' })
    expect(await ui.find({ type: 'Text', text: /long prompt/ })).toBeUndefined()
    await type($, `${SAMPLE} ${'more words '.repeat(10)}`)
    expect(await ui.find({ type: 'Text', text: /long prompt/ })).toBeDefined()
    await ui.unmount()
  })

  test(`${surface}: a short draft shows no band`, async ($, on) => {
    engine(on)
    await type($, 'fix the typo in README')
    const ui = await $.ui.mount({ ...BAND, surface })

    expect(await ui.find({ type: 'Text', text: /long prompt/ })).toBeUndefined()
    await ui.unmount()
  })

  test(`${surface}: typing in the box updates the band`, async ($, on) => {
    engine(on)
    await raise($).edit({ origin: { kind: 'composer' }, text: '', cursor: 0, start: 0, end: 0, inputText: SAMPLE })
    const ui = await $.ui.mount({ ...BAND, surface })

    expect(await ui.find({ type: 'Text', text: /long prompt/ })).toBeDefined()
    await ui.unmount()
  })
}
