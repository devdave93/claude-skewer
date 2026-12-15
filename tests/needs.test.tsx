import { expect, mock, test } from 'claude-code/testing'

const BAND = {
  plugin: 'skewer',
  component: 'AbovePrompt',
  requestId: 'skewer',
  surface: 'terminal',
  props: { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 80, scroll: { offset: 0, bodyRows: 10 }, view: {} },
} as const

for (const [name, isFullscreen, env, said] of [
  ['all met', true, {}, null],
  ['variables set to off do not count', true, { CLAUDE_CODE_DISABLE_MOUSE: '0' }, null],
  ['no fullscreen', false, {}, '/tui fullscreen'],
  ['mouse off', true, { CLAUDE_CODE_DISABLE_MOUSE: '1' }, 'CLAUDE_CODE_DISABLE_MOUSE'],
  ['clicks off', true, { CLAUDE_CODE_DISABLE_MOUSE_CLICKS: 'true' }, 'CLAUDE_CODE_DISABLE_MOUSE_CLICKS'],
] as [string, boolean, Record<string, string>, string | null][]) {
  test(`needs: ${name}`, async ($, on) => {
    const clock = mock.clock(on)
    const toasts: string[] = []

    on('ui.render', ($: any, e: any) => {
      const { Text } = $.ui.resolve(e)

      return <Text>engine</Text>
    })
    on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
    on('ui.selection', () => ({ value: undefined }))
    on('env.get', (_: unknown, e: { name: string }) => ({ value: env[e.name] }))
    on('ui.toast', (_: unknown, e: { text: string }) => {
      toasts.push(e.text)

      return { value: undefined }
    })

    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
    const ui = await $.ui.mount({ ...BAND, viewport: { columns: 80, rows: 30, isFullscreen } } as any)
    await clock.advance(3000)

    expect(toasts.length).toBe(said === null ? 0 : 1)
    expect(toasts[0] ?? '').toContain(said ?? '')
    await ui.unmount()
  })
}
