// Twenty-One with every card face up. Each round both players get two cards from one shuffled deck. In turn, take
// another card or stand. Over 21 is bust; aces count 11 or 1. When both have stood or bust, the nearer to 21 wins
// the round (a tie scores nothing). First to five rounds. Who starts swaps each round.

export const GOAL = 5

export const value = r => (r === 1 ? 11 : Math.min(10, r))
/** Best total of a hand of ranks 1..13. */
export function total(hand) {
  let t = hand.reduce((a, r) => a + value(r), 0), aces = hand.filter(r => r === 1).length
  while (t > 21 && aces--) t -= 10
  return t
}

export function deck(random = Math.random) {
  const d = [...Array(52).keys()].map(i => (i % 13) + 1)
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[d[i], d[j]] = [d[j], d[i]]
  }
  return d
}

function deal(s, first, random) {
  const d = s.deck.length < 15 ? deck(random) : [...s.deck]
  return { ...s, deck: d.slice(4), hands: [[d[0], d[2]], [d[1], d[3]]], done: [false, false], turn: first, first }
}

export const initial = (turn = 0, random = Math.random) => deal({ deck: deck(random), points: [0, 0], board: [] }, turn, random)

export const moves = s => (s.done[s.turn] ? [] : [{ hit: true }, { hit: false }])

export function play(s, m, random = Math.random) {
  const hands = s.hands.map(h => [...h]), done = [...s.done], deckLeft = [...s.deck], me = s.turn
  if (m.hit) hands[me].push(deckLeft.shift())
  if (!m.hit || total(hands[me]) >= 21) done[me] = true
  let next = { ...s, hands, done, deck: deckLeft, turn: done[1 - me] ? me : 1 - me }
  if (!done.every(Boolean)) return next
  // Round over: score it, then deal the next with the other player first.
  const t = hands.map(h => (total(h) > 21 ? -1 : total(h))), points = [...s.points]
  const win = t[0] === t[1] ? -1 : t[0] > t[1] ? 0 : 1
  if (win >= 0) points[win]++
  next = { ...next, points, last: { hands, win } }
  return points.some(p => p >= GOAL) ? { ...next, done: [true, true] } : deal(next, 1 - s.first, random)
}

export const winner = s => (s.points[0] >= GOAL ? 0 : s.points[1] >= GOAL ? 1 : null)
