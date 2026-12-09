export type Stats = { chars: number; asks: number; isLong: boolean }

export type Run =
  | { status: 'running'; original: string; startedAt: number }
  | { status: 'ready'; original: string; optimized: string; changes: string[] }
  | { status: 'failed'; original: string; reason: string }

export type Accepted = { original: string; optimized: string }

declare module 'claude-code' {
  interface PluginState {
    'prompt-optimizer': {
      stats: Shaped<Stats>
      /** The draft's length when the band was dismissed; null while not dismissed. */
      dismissedLen: number | null
      run: Shaped<Run | null>
      accepted: Shaped<Accepted | null>
      /** The draft as it stands, for the band and the review pane. */
      draft: string
    }
  }
}
