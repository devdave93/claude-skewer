import type { EngineInterface } from 'claude-code'

import { texts } from './texts'

const isOn = (value: string | undefined) => /^(1|true|yes|on)$/i.test(value ?? '')

// What keeps text from being selected with the mouse, and how to turn it on; null when nothing does.
export async function missingNeed($: EngineInterface, isFullscreen: boolean): Promise<string | null> {
  if (!isFullscreen) {
    return texts.needsFullscreen
  }

  if (isOn(await $.env.get('CLAUDE_CODE_DISABLE_MOUSE'))) {
    return texts.needsMouse('CLAUDE_CODE_DISABLE_MOUSE')
  }

  if (isOn(await $.env.get('CLAUDE_CODE_DISABLE_MOUSE_CLICKS'))) {
    return texts.needsMouse('CLAUDE_CODE_DISABLE_MOUSE_CLICKS')
  }

  return null
}
