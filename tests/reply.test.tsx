import { expect, mock, test } from 'claude-code/testing'

const BAND = {
  plugin: 'skewer',
  component: 'AbovePrompt',
  requestId: 'skewer',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

const setup = ($: any, on: any, draft: { text: string; cursor: number }) => {
  const clock = mock.clock(on)
  let selection: string | undefined
  let requestId: string | undefined
  const fills: string[] = []

  // The engine under the plugin: draws an empty bar when the mod leaves the drawing to it.
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
  on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
  on('ui.selection', () => ({ value: selection === undefined ? undefined : { text: selection, requestId } }))
  on('prompt.read', () => ({ value: draft }))
  on('prompt.fill', (_: unknown, e: { text: string }) => {
    fills.push(e.text)

    return { isFilled: true, text: draft.text + e.text, cursor: 0 }
  })

  return {
    clock,
    fills,
    select: (text: string | undefined, id?: string) => {
      selection = text
      requestId = id
    },
  }
}

for (const surface of ['desktop', 'vscode'] as const) {
  test(`Reply quotes the selection and hides the bar (${surface})`, async ($, on) => {
    const t = setup($, on, { text: '', cursor: 0 })
    await $.session.start({ cwd: '/', surface, isInteractive: true })

    const empty = await $.ui.mount({ ...BAND, surface })
    expect(await empty.find({ type: 'Button', key: 'reply' })).toBe(undefined)
    await empty.unmount()

    t.select('Option A: keep the header\nOption B: remove it')
    await t.clock.advance(400)

    const ui = await $.ui.mount({ ...BAND, surface })
    await ui.press({ key: 'reply' })
    expect(t.fills).toEqual(['> Option A: keep the header\n> Option B: remove it\n'])
    expect(await ui.find({ type: 'Button', key: 'reply' })).toBe(undefined)
    await ui.unmount()
  })
}

test('a second quote is set apart from the answer already written', async ($, on) => {
  const t = setup($, on, { text: '> first\n\nYes', cursor: 12 })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  t.select('second')
  await t.clock.advance(400)

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'reply' })
  expect(t.fills).toEqual(['\n\n> second\n'])
  await ui.unmount()
})

test('× hides the bar and a new selection shows it again', async ($, on) => {
  const t = setup($, on, { text: '', cursor: 0 })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  t.select('first')
  await t.clock.advance(400)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'dismiss' })
  expect(await ui.find({ type: 'Button', key: 'reply' })).toBe(undefined)

  t.select('other')
  await t.clock.advance(400)
  expect((await ui.find({ type: 'Button', key: 'reply' })) !== undefined).toBe(true)
  expect(t.fills).toEqual([])
  await ui.unmount()
})

test('terminal: the buttons always float above the prompt and the bar stays empty', async ($, on) => {
  const t = setup($, on, { text: '', cursor: 0 })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  t.select('Option A\nOption B')
  await t.clock.advance(400)

  const band = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await band.find({ type: 'Button', key: 'reply' })).toBe(undefined)
  await band.unmount()

  const float = await $.ui.mount({
    plugin: 'skewer',
    component: 'BesidePrompt',
    requestId: 'skewer',
    surface: 'terminal',
    props: { maxColumns: 36, floatRows: 8, floatColumns: 40, isWorking: false, view: {} },
  })
  await float.post('press', { in: 'dismiss' })
  expect(await float.find({ type: 'Client', key: 'reply' })).toBe(undefined)
  expect(t.fills).toEqual([])

  t.select('Option C')
  await t.clock.advance(400)
  await float.post('press', { in: 'reply' })
  expect(t.fills).toEqual(['> Option C\n'])
  expect(await float.find({ type: 'Client', key: 'reply' })).toBe(undefined)
  await float.unmount()
})

const FLOAT = {
  plugin: 'skewer',
  component: 'BesidePrompt',
  requestId: 'skewer',
  surface: 'terminal',
  props: { maxColumns: 36, floatRows: 8, floatColumns: 40, isWorking: false, view: {} },
} as const

for (const [where, over, most] of [
  ['in an empty row', 'Option A\n ↩ Reply  ×', 0],
  ['over text', 'Opt ↩ Reply  ×', 1],
] as const) {
  test(`button lying on the selection ${where}: flickers at most ${most}, quote stays clean`, async ($, on) => {
    const t = setup($, on, { text: '', cursor: 0 })
    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
    const float = await $.ui.mount(FLOAT)
    const isShown = async () => (await float.find({ type: 'Client', key: 'reply' })) !== undefined
    let was = false
    let hides = 0

    // The engine reads the selection off the screen, so it also sees the drawn button in it.
    for (let i = 0; i < 20; i++) {
      t.select(was ? over : 'Option A\n')
      await t.clock.advance(150)

      const is = await isShown()

      hides += was && !is ? 1 : 0
      was = is
    }

    expect(was).toBe(true)
    expect(hides).toBe(most)
    await float.post('press', { in: 'reply' })
    expect(t.fills).toEqual(['> Option A\n'])
    await float.unmount()
  })
}

test('an unused button goes away after 5 s, but not under the mouse', async ($, on) => {
  const t = setup($, on, { text: '', cursor: 0 })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const float = await $.ui.mount(FLOAT)
  const isShown = async () => (await float.find({ type: 'Client', key: 'reply' })) !== undefined

  t.select('Option A')
  await t.clock.advance(600)
  expect(await isShown()).toBe(true)
  await float.post('enter', { in: 'reply' })
  await t.clock.advance(8000)
  expect(await isShown()).toBe(true)
  await float.post('leave', { in: 'reply' })
  await t.clock.advance(5200)
  expect(await isShown()).toBe(false)
  await float.unmount()
})

for (const [what, text, id, isExpected] of [
  ['a part', 'line of the draft', undefined, false],
  ['from the prompt sign', '❯ first line', undefined, false],
  ['across a wrapped line', 'draft, which\n  wraps\n\n  thi', undefined, false],
  ['same text in a message', 'line of the draft', 'm1', true],
  ['text not in the draft', 'something else', undefined, true],
] as const) {
  test(`selection in the prompt (${what}): the button ${isExpected ? 'appears' : 'does not appear'}`, async ($, on) => {
    const draft = 'first line of the draft, which wraps\n\nthird'
    const t = setup($, on, { text: draft, cursor: draft.length })
    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
    const float = await $.ui.mount(FLOAT)

    t.select(text, id)
    let wasShown = false

    for (let i = 0; i < 8; i++) {
      await t.clock.advance(150)
      wasShown ||= (await float.find({ type: 'Client', key: 'reply' })) !== undefined
    }

    expect(wasShown).toBe(isExpected)
    await float.unmount()
  })
}

test("the button sits on the prompt's upper rule, or above other mods' rows", async ($, on) => {
  const t = setup($, on, { text: '', cursor: 0 })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const { isCollapsed, ...props } = BAND.props
  const list = (rows: unknown[]) =>
    $.ui.mount({ plugin: 'skewer', component: 'AbovePromptList', requestId: 'list', surface: 'terminal', props: { ...props, isCollapsed, rows } } as any)
  const float = await $.ui.mount(FLOAT)
  const bottom = async () => Number(/"bottom":(-?\d+)/.exec(JSON.stringify(await float.find({ type: 'Box' })))?.[1])

  t.select('Option A')
  await t.clock.advance(600)
  expect(await bottom()).toBe(-2)

  const taken = await list([{ plugin: 'other', tree: { type: 'Text', props: {}, children: ['row'] } }])
  await t.clock.advance(300)
  expect(await bottom()).toBe(0)
  await taken.unmount()

  const free = await list([])
  await t.clock.advance(300)
  expect(await bottom()).toBe(-2)
  await free.unmount()
  await float.unmount()
})
