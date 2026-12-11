// Liar's Dice: each player has five dice under a cup. Take turns bidding how many dice of one face (2 to 6) lie under
// both cups together; ones are wild and count as every face. Each bid must be higher: more dice, or the same number
// of a higher face. Instead of bidding you can call the last bid a lie. Then both cups lift: if there are at least as
// many as bid, the caller loses a die, otherwise the bidder does. The loser starts the next round. No dice left loses.

export const DICE = 5

const roll = (n, random) => Array.from({ length: n }, () => 1 + Math.floor(random() * 6))

export const initial = (turn = 0, random = Math.random) => ({ hands: [roll(DICE, random), roll(DICE, random)], turn, bid: null, by: null, last: null })

/** How many dice show `face`, counting the wild ones. */
export const count = (hands, face) => hands.flat().filter(v => v === face || v === 1).length

export const higher = (bid, prev) => !prev || bid.qty > prev.qty || (bid.qty === prev.qty && bid.face > prev.face)

/** Moves: { qty, face } bids, or { call: true } once there is a bid to call. */
export function moves(s) {
  if (!s.hands[0].length || !s.hands[1].length) return []
  const total = s.hands[0].length + s.hands[1].length, out = []
  for (let qty = 1; qty <= total; qty++) for (let face = 2; face <= 6; face++) if (higher({ qty, face }, s.bid)) out.push({ qty, face })
  if (s.bid) out.push({ call: true })
  return out
}

export function play(s, m, random = Math.random) {
  if (!m.call) return { ...s, bid: { qty: m.qty, face: m.face }, by: s.turn, turn: 1 - s.turn }
  const have = count(s.hands, s.bid.face), loser = have >= s.bid.qty ? s.turn : s.by
  const sizes = s.hands.map((h, pl) => h.length - (pl === loser ? 1 : 0))
  return { hands: sizes.map(n => roll(n, random)), turn: loser, bid: null, by: null, last: { hands: s.hands, bid: s.bid, have, loser, caller: s.turn } }
}

export const winner = s => (!s.hands[0].length ? 1 : !s.hands[1].length ? 0 : null)
