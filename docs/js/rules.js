// Game rules with no UI, checked by Tools/rules.test.mjs. Same rules as Sources/Model/Rules.swift.

const other = pl => 1 - pl

/** Pool balls: 'cue', 'eight', or a player number (0 Blue, 1 Red) for that player's color. */
export const PoolRules = {
  /** @returns {{win: number} | {keep: true} | {pass: true, foul: boolean}} */
  resolve(shooter, potted, ownLeftBefore) {
    const scratched = potted.includes('cue')
    if (potted.includes('eight')) {
      return { win: ownLeftBefore === 0 && !scratched ? shooter : other(shooter) }
    }
    if (scratched) return { pass: true, foul: true }
    return potted.includes(shooter) ? { keep: true } : { pass: true, foul: false }
  },
}

/** Short bowling: flat bonuses instead of look-ahead scoring, so every frame is final at once. */
export const BowlingRules = {
  frames: 5,
  frameScore(first, second) {
    if (first === 10) return 20
    if (first + second === 10) return 15
    return first + second
  },
  mark(first, second) {
    if (first === 10) return 'X'
    if (first + second === 10) return '/'
    return String(first + second)
  },
}
