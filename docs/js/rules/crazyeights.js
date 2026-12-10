// Crazy Eights: play a card matching the suit or the rank of the top card, or any 8 and name a new suit. Can't (or
// won't) play? Draw one card, then play it or pass. First to empty their hand wins.

export const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], HAND = 7

/** Cards are numbers 0..51: suit is n / 13, rank n % 13. */
export const suit = n => Math.floor(n / 13), rank = n => n % 13
export const EIGHT = 7

export function deal(random = Math.random) {
  const deck = [...Array(52).keys()]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const hands = [deck.splice(0, HAND), deck.splice(0, HAND)]
  // The first top card is never an 8.
  let k = deck.findIndex(n => rank(n) !== EIGHT)
  const top = deck.splice(k, 1)[0]
  return { hands, deck, pile: [top], want: suit(top) }
}

/** Whether card n may go on the pile: an 8, the suit asked for, or the top card's rank. */
export const fits = (n, top, want) => rank(n) === EIGHT || suit(n) === want || rank(n) === rank(top)

/** Take one card from the deck, reshuffling the pile under the top card when the deck runs out. */
export function draw(g, pl, random = Math.random) {
  if (!g.deck.length && g.pile.length > 1) {
    const top = g.pile.pop()
    g.deck = g.pile.sort(() => random() - 0.5)
    g.pile = [top]
  }
  if (!g.deck.length) return null
  const n = g.deck.pop()
  g.hands[pl].push(n)
  return n
}
