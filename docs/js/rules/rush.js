// Seven Rush, an original card game: both players play at the same time, no turns.
// 48 critter cards: four kinds, numbers 1 to 6, two of each. Both have four open cards and a stack of
// their own; two shared piles lie in the middle. A card fits a pile if it
//   - makes seven with the top card (any kind): the top of your stack also goes to your opponent, or
//   - is the same kind as the top card and higher.
// First to get rid of every card wins.

export const KINDS = 4, TOP = 6, HAND = 4, STACK = 16

export function deck() {
  const cards = []
  for (let kind = 0; kind < KINDS; kind++) for (let n = 1; n <= TOP; n++) for (let k = 0; k < 2; k++) cards.push({ kind, n })
  return cards
}

export function shuffle(a, rand = Math.random) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function deal(rand = Math.random) {
  const d = shuffle(deck(), rand)
  return {
    hands: [d.splice(0, HAND), d.splice(0, HAND)],
    stacks: [d.splice(0, STACK), d.splice(0, STACK)],
    piles: [d.splice(0, 1), d.splice(0, 1)],
    spare: d,
    dry: 0,
  }
}

/** 'seven', 'climb' or null. */
export function fits(card, top) {
  if (card.n + top.n === 7) return 'seven'
  return card.kind === top.kind && card.n > top.n ? 'climb' : null
}

const top = pile => pile[pile.length - 1]

/** The pile a hand card goes to, { pile, how }, preferring a seven; null if it fits neither. */
export function target(s, pl, slot) {
  const card = s.hands[pl][slot]
  if (!card) return null
  const ways = s.piles.map((p, pile) => ({ pile, how: fits(card, top(p)) })).filter(w => w.how)
  return ways.find(w => w.how === 'seven') ?? ways[0] ?? null
}

export const left = (s, pl) => s.stacks[pl].length + s.hands[pl].filter(Boolean).length

function refill(s, pl) {
  s.hands[pl].forEach((c, k) => { if (!c && s.stacks[pl].length) s.hands[pl][k] = s.stacks[pl].pop() })
}

/** Plays a hand card. Returns { pile, how, gift } (gift: the card handed over, or null), or null if it does not fit. */
export function play(s, pl, slot) {
  const t = target(s, pl, slot)
  if (!t) return null
  s.piles[t.pile].push(s.hands[pl][slot])
  s.hands[pl][slot] = null
  s.dry = 0
  let gift = null
  if (t.how === 'seven' && s.stacks[pl].length) {
    gift = s.stacks[pl].pop()
    s.stacks[1 - pl].unshift(gift)
  }
  refill(s, pl)
  refill(s, 1 - pl)
  return { ...t, gift }
}

export const winner = s => [0, 1].find(pl => left(s, pl) === 0) ?? null

export const stuck = s => [0, 1].every(pl => s.hands[pl].every((_, k) => !target(s, pl, k)))

/**
 * When nobody can play: a new card on each pile, recycling buried ones once the spares run out. If that
 * has not helped a few times in a row, the cards needed may all be in the stacks: both swap their hands too.
 */
export function reseed(s, rand = Math.random) {
  if (++s.dry > 2) {
    for (const pl of [0, 1]) {
      s.stacks[pl] = shuffle([...s.stacks[pl], ...s.hands[pl].filter(Boolean)], rand)
      s.hands[pl] = Array(HAND).fill(null)
      refill(s, pl)
    }
  }
  for (const p of s.piles) {
    if (!s.spare.length) s.spare = shuffle(s.piles.flatMap(q => q.splice(0, q.length - 1)), rand)
    if (s.spare.length) p.push(s.spare.pop())
  }
}
