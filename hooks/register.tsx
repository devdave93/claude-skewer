import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Selection } from '../types'
import { missingNeed } from './needs'
import { SLOT, gapBefore, isInDraft, preview, toQuote } from './text'
import { texts } from './texts'

const selected = atom({ plugin: 'skewer', key: 'selected' } as const, null as Selection)
const dismissed = atom({ plugin: 'skewer', key: 'dismissed' } as const, null as Selection)

// Whether other mods draw rows between the chat and the prompt.
const hasBand = atom({ plugin: 'skewer', key: 'hasBand' } as const, false)

const POLL_MS = 150
// The engine does not tell a mod about a click elsewhere, so an unused button goes away by itself.
const HIDE_MS = 5000
const NEEDS_MS = 15000

// Inserts the quote at the cursor with an empty line for the answer; the cursor lands on that line.
const quoteIntoPrompt = async ($: EngineInterface, selection: string) => {
  const box = await $.prompt.read()
  const text = `${gapBefore(box.text.slice(0, box.cursor))}${toQuote(selection)}${SLOT}`

  return $.prompt.fill({ text, mode: 'insert', cursor: box.cursor + text.length })
}

const markUsed = ($: EngineInterface, text: string) => update($, dismissed, () => text)

const reply = async ($: EngineInterface, text: string) => {
  const filled = await quoteIntoPrompt($, text)

  if (filled.isFilled) {
    await markUsed($, text)
  } else {
    $.ui.toast(texts.notFilled)
  }
}

export const register: Register = on => {
  const drawnLabel = `↩ ${texts.reply}  ×`
  // The last reading of a selection not yet shown; undefined before the first one.
  let settling: string | null | undefined
  // A reading that differed while the button was shown, and the text shown then.
  let suspect: { shown: string; read: string | null } | null = null
  // How the shown selection reads with the button lying over it.
  let covered: string | null = null
  let idlePolls = 0
  let isOver = false
  let isFloating = false
  // As last drawn; a drawing may not write state, so the clock passes it on to `hasBand`.
  let isBandDrawn = false
  // Known from the first drawing in the terminal; the needs are checked once, right after it.
  let isFullscreen: boolean | undefined
  let isChecked = false

  on('session.start', async ($, e, next) => {
    $.clock.every(POLL_MS, async () => {
      if (!isChecked && isFullscreen !== undefined) {
        isChecked = true

        const missing = await missingNeed($, isFullscreen)

        if (missing !== null) {
          $.ui.toast(missing, { timeoutMs: NEEDS_MS })
        }
      }

      if (isBandDrawn !== (await read($, hasBand))) {
        await update($, hasBand, () => isBandDrawn)
      }

      const selection = await $.ui.selection()
      const shown = await read($, selected)
      const onScreen = selection?.text.trim() || null
      // A button in a blank selected row is read as part of the selection.
      const now = shown !== null && onScreen?.replace(drawnLabel, '').trim() === shown ? shown : onScreen
      const isHidden = shown === (await read($, dismissed))

      if (now === shown || (now !== null && now === covered)) {
        idlePolls = isOver ? 0 : idlePolls + 1

        if (shown !== null && !isHidden && isFloating && idlePolls * POLL_MS >= HIDE_MS) {
          await markUsed($, shown)
        }

        return
      }

      // The selection is read off the screen, so a button over it changes the text.
      // Hide the button and read again before trusting the new text.
      if (shown !== null) {
        suspect = isHidden ? null : { shown, read: now }
        settling = undefined
        await update($, selected, () => null)
        await update($, dismissed, () => null)

        return
      }

      // Still being dragged: wait for two equal readings.
      if (now !== settling) {
        settling = now

        return
      }

      covered = suspect !== null && suspect.shown === now ? suspect.read : null
      suspect = null
      settling = undefined
      idlePolls = 0
      isOver = false
      isFloating = false

      // A selection in the prompt box lies in no message: nothing to reply to there.
      if (now !== null && !selection?.requestId && isInDraft((await $.prompt.read()).text, now)) {
        await markUsed($, now)
      }

      await update($, selected, () => now)
    })

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    // The terminal draws the floating buttons below instead.
    if (e.surface === 'terminal') {
      isFullscreen = e.viewport?.isFullscreen

      return next(e)
    }

    const text = await read($, selected)

    if (e.props.hasSurvey || text === null || text === (await read($, dismissed))) {
      return next(e)
    }

    const { Box, Button, Text } = $.ui.resolve(e)

    return (
      <Box>
        <Button key="reply" label={`↩ ${texts.reply}`} onPress={() => reply($, text)} />
        <Text dimColor wrap="truncate-end">
          {' '}
          {texts.preview(preview(text))}{' '}
        </Text>
        <Button key="dismiss" label="×" onPress={() => markUsed($, text)} />
      </Box>
    )
  })

  on('ui.render', { component: 'AbovePromptList' }, ($, e, next) => {
    isBandDrawn = e.props.hasSurvey || e.props.rows.length > 0

    return next(e)
  })

  // In the terminal a tall prompt leaves the bar above it no row, so the buttons always
  // float over the chat: one place whatever the prompt's height, and the chat never shifts.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const text = await read($, selected)

    if (e.surface !== 'terminal' || text === null || text === (await read($, dismissed))) {
      return next(e)
    }

    const { Box, Client } = $.ui.resolve(e)

    isFloating = true

    // Two rows down is the prompt's upper rule: below the line of notices, clear of the chat.
    // Rows of other mods push the anchor up and would hide the button there, so it stays above them.
    const bottom = (await read($, hasBand)) ? 0 : -2

    return (
      <Box position="absolute" anchor="above" bottom={bottom} right={0} backgroundColor="userMessageBackground">
        <Client key="reply" module="./chip.tsx" props={{ icon: '↩', label: texts.reply }} />
        <Client key="dismiss" module="./chip.tsx" props={{ icon: '×' }} />
      </Box>
    )
  })

  // Typing (or Esc) means the selection is no longer the matter at hand.
  on('ui.key', async ($, e, next) => {
    const text = await read($, selected)

    if (isFloating && text !== null) {
      await markUsed($, text)
    }

    return next(e)
  })

  on('ui.message', async ($, e, next) => {
    const text = await read($, selected)

    if (e.data !== 'press') {
      isOver = e.data === 'enter'
    } else if (text !== null && e.element === 'reply') {
      await reply($, text)
    } else if (text !== null && e.element === 'dismiss') {
      await markUsed($, text)
    }

    return next(e)
  })
}
