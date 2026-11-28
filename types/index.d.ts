/** Context-window fill, 0 to 100. */
export type Fill = number

declare module 'claude-code' {
  interface PluginState {
    'smoky-dusk': { fill: Fill }
  }
}
