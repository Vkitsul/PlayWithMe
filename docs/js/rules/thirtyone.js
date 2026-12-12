// Thirty-One, an old card game (a favourite of Sam Loyd and Henry Dudeney): the ace to six of all four suits lie face up.
// In turn, turn one down and add it to the total. Make exactly 31 and you win; nobody may go over, so whoever cannot
// move loses. One card is turned at the start by chance, so no opening can be learned by heart.

export const TARGET = 31, FACES = 6, EACH = 4

/** Always six buttons; `may` says which of them still work. */
export const times = () => FACES

export const may = (s, k) => s.left[k - 1] > 0 && s.nums[0] + k <= TARGET

export const play = (s, k) => ({ nums: [s.nums[0] + k], left: s.left.map((n, i) => n - (i === k - 1)), turn: 1 - s.turn })

export const winner = s => (s.left.some((_, i) => may(s, i + 1)) ? null : 1 - s.turn)

export const deal = (turn, random = Math.random) => ({ ...play({ nums: [0], left: Array(FACES).fill(EACH) }, 1 + Math.floor(random() * FACES)), turn })
