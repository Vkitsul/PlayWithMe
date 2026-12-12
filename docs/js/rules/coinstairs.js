// Coin Stairs (mathematicians call it "staircase nim"): coins lie on five steps. In turn, take as many coins as you like from
// one step and put them on the step below. Coins on the floor are out. Whoever makes the last move wins.

export const STEPS = 5

/** coins[0] is the floor. */
export function initial(turn, random = Math.random) {
  for (;;) {
    const coins = [0, ...Array.from({ length: STEPS }, () => Math.floor(random() * 4))], s = { coins, turn }
    const all = coins.reduce((a, b) => a + b)
    if (all >= 6 && all <= 9 && wins(s)) return s
  }
}

export const play = (s, { from, n }) => ({ coins: s.coins.map((c, i) => (i === from ? c - n : i === from - 1 ? c + n : c)), turn: 1 - s.turn })

export const moves = s => s.coins.flatMap((c, from) => (from ? Array.from({ length: c }, (_, k) => ({ from, n: k + 1 })) : []))

/** Only the odd steps matter: the player to move can win unless they cancel out. */
export const wins = s => s.coins.reduce((x, c, i) => (i % 2 ? x ^ c : x), 0) !== 0

export const winner = s => (moves(s).length ? null : 1 - s.turn)
