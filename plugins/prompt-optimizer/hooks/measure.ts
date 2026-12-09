import type { Stats } from '../types'

export const LONG_CHARS = 400
export const MANY_ASKS = 3

const count = (text: string, re: RegExp) => (text.match(re) ?? []).length

export function measure(draft: string): Stats {
  const text = draft.trim()
  const chars = text.length
  const asks =
    chars === 0
      ? 0
      : 1 +
        count(text, /\b(also|additionally|plus)\b/gi) +
        Math.max(0, count(text, /\?/g) - 1) +
        count(text, /^\s*(\d+[.)]|[-*])\s/gm)

  return { chars, asks, isLong: chars >= LONG_CHARS || asks >= MANY_ASKS }
}

export function isDismissed(draftLen: number, dismissedLen: number | null): boolean {
  return dismissedLen !== null && draftLen > 0 && draftLen < dismissedLen * 1.3
}
