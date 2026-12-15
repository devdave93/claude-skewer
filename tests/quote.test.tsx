import { expect, mock, test } from 'claude-code/testing'

const PROPS = {
  hasSurvey: false,
  isCollapsed: false,
  isWorking: false,
  maxRows: 10,
  bodyColumns: 80,
  scroll: { offset: 0, bodyRows: 10 },
  view: {},
}
const BAND = { plugin: 'skewer', component: 'AbovePrompt', requestId: 'skewer', props: PROPS } as const

const setup = (on: any) => {
  const clock = mock.clock(on)
  let selection: string | undefined
  const draft = { text: '', cursor: 0 }
  const t = {
    draft,
    start: async ($: any) => {
      await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

      return $.ui.mount({ ...BAND, surface: 'desktop' })
    },
    select: async (text: string | undefined) => {
      selection = text
      await clock.advance(400)
    },
  }

  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
  on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
  on('ui.selection', () => ({ value: selection === undefined ? undefined : { text: selection } }))
  on('prompt.read', () => ({ value: { ...draft } }))
  on('prompt.fill', (_: unknown, e: { text: string; cursor?: number }) => {
    const at = draft.cursor

    draft.text = draft.text.slice(0, at) + e.text + draft.text.slice(at)
    draft.cursor = e.cursor ?? at + e.text.length

    return { isFilled: true, text: draft.text, cursor: draft.cursor }
  })

  return t
}

const button = async (ui: any, key: string) => (await ui.find({ type: 'Button', key }))?.props?.label

test('Reply puts the quote in the prompt', async ($, on) => {
  const t = setup(on)
  const ui = await t.start($)

  await t.select('Is port 8080 fine?')
  expect(await button(ui, 'reply')).toBe('↩ Reply')
  await ui.press({ key: 'reply' })
  expect(t.draft.text).toBe('> Is port 8080 fine?\n')
  await ui.unmount()
})

test('quotes collected without answering leave room for each answer', async ($, on) => {
  const t = setup(on)
  const ui = await t.start($)

  await t.select('First')
  await ui.press({ key: 'reply' })
  await t.select('Second')
  await ui.press({ key: 'reply' })
  expect(t.draft.text).toBe('> First\n\n\n> Second\n')
  expect(t.draft.cursor).toBe(t.draft.text.length)
  await ui.unmount()
})
