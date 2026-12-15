// Everything the person reads: buttons and messages.

export const texts = {
  reply: 'Reply',
  preview: (text: string) => `“${text}”`,
  notFilled: 'Could not insert the quote into the prompt.',
  needsFullscreen: 'Type /tui fullscreen to get the Reply button',
  needsMouse: (variable: string) => `The Reply button needs the mouse: unset ${variable} and restart Claude Code`,
}
