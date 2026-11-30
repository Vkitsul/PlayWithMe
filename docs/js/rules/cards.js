// Color Rush: the classic shedding card game rules for two players.
// 108 cards: in each of 4 colors one 0, two of each 1-9, two Skip, two Reverse, two Draw Two;
// plus 4 Wild and 4 Wild Draw Four. Match the color or the symbol; with two players Reverse
// works like Skip. Wild Draw Four may only be played with no card of the current color in hand.

export const WILD = 4

export function deck() {
  const cards = []
  let id = 0
  for (let color = 0; color < 4; color++) {
    cards.push({ id: id++, color, kind: 'n', n: 0 })
    for (let copy = 0; copy < 2; copy++) {
      for (let n = 1; n <= 9; n++) cards.push({ id: id++, color, kind: 'n', n })
      for (const kind of ['skip', 'rev', 'd2']) cards.push({ id: id++, color, kind })
    }
  }
  for (let k = 0; k < 4; k++) {
    cards.push({ id: id++, color: WILD, kind: 'wild' })
    cards.push({ id: id++, color: WILD, kind: 'w4' })
  }
  return cards
}

export function shuffle(cards) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  return cards
}

/** Can `card` go on `top` while the color in play is `color`? `hand` is needed for Wild Draw Four. */
export function canPlay(card, top, color, hand) {
  if (card.kind === 'w4') return !hand.some(c => c !== card && c.color === color)
  if (card.kind === 'wild' || card.color === color) return true
  return card.kind === 'n' ? top.kind === 'n' && top.n === card.n : card.kind === top.kind
}

/** What a played card does to the other player: cards to draw, and whether they lose their turn. */
export function effect(card) {
  const draw = card.kind === 'd2' ? 2 : card.kind === 'w4' ? 4 : 0
  return { draw, skip: draw > 0 || card.kind === 'skip' || card.kind === 'rev' }
}
