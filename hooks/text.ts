// Text logic without the engine.

export const PREVIEW_CHARS = 60

// The answer line right under a quote, then an empty line before the next quote.
export const SLOT = '\n'
export const BETWEEN = `${SLOT}\n\n`

export const toQuote = (text: string) =>
  text
    .replace(/\s+$/, '')
    .split('\n')
    .map(line => (line.trim() === '' ? '>' : `> ${line}`))
    .join('\n')

// Whether the selection lies in the draft: the screen adds the prompt sign, wraps and indents.
export const isInDraft = (draft: string, selection: string) =>
  draft.replace(/\s/g, '').includes(selection.replace(/^\s*[❯!]/, '').replace(/\s/g, ''))

export const preview = (text: string) => {
  const flat = text.replace(/\s+/g, ' ').trim()

  return flat.length > PREVIEW_CHARS ? `${flat.slice(0, PREVIEW_CHARS)}…` : flat
}

// How many newlines go before a quote: none at the start, an empty line after text,
// and after a quote not yet answered also room for its answer.
export const gapBefore = (before: string) => {
  if (before.trim() === '') {
    return ''
  }

  const trailing = before.length - before.replace(/\n+$/, '').length
  const lastLine = before.replace(/\n+$/, '').split('\n').pop() ?? ''
  const need = lastLine.startsWith('>') ? BETWEEN.length : 2

  return '\n'.repeat(Math.max(0, need - trailing))
}
