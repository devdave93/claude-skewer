/** A piece of the chat's text; null when there is none. */
export type Selection = string | null

declare module 'claude-code' {
  interface PluginState {
    'skewer': {
      /** The text last selected with the mouse. */
      selected: Selection
      /** A selection already quoted or dismissed; the bar does not show it. */
      dismissed: Selection
      /** Whether other mods draw rows right above the prompt. */
      hasBand: boolean
    }
  }
}
