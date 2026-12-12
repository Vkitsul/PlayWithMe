// Daisy, an old petal game (Sam Loyd and Henry Dudeney wrote about it): in turn, pull one petal or two that grow side by
// side. Whoever pulls the last one wins. A few petals are missing from the start: on a whole daisy the second player
// always wins by copying across the middle.

export const SIZE = 13, MISSING = 3

export const initial = (turn, gone) => ({ board: Array.from({ length: SIZE }, (_, i) => !gone.includes(i)), turn })

export const fits = (s, picks) => picks.every(i => s.board[i]) && (picks.length === 1 || (picks.length === 2 && [1, SIZE - 1].includes(Math.abs(picks[0] - picks[1]))))

export const play = (s, picks) => ({ board: s.board.map((b, i) => b && !picks.includes(i)), turn: 1 - s.turn })

/** The one who pulled the last petal wins. */
export const winner = s => (s.board.some(Boolean) ? null : 1 - s.turn)
