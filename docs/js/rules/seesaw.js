// Seesaw: nine slots along a plank balanced on its middle. Take turns setting the next weight (1 to 3, shown in
// advance) on any slot with room; each slot holds two. Tip the plank past its limit and you lose; a full plank is
// a draw.

export const SLOTS = 9, MID = 4, HIGH = 2, LIMIT = 9

export function initial(turn = 0, random = Math.random) {
  const weights = Array.from({ length: SLOTS * HIGH }, () => 1 + Math.floor(random() * 3))
  return { board: Array(SLOTS).fill(-1), stacks: Array.from({ length: SLOTS }, () => []), weights, turn, placed: 0 }
}

export const torque = s => s.stacks.reduce((t, stack, i) => t + stack.reduce((a, b) => a + b.w, 0) * (i - MID), 0)

export const moves = s => (Math.abs(torque(s)) > LIMIT ? [] : s.stacks.flatMap((st, to) => (st.length < HIGH ? [{ to }] : [])))

export function play(s, m) {
  const stacks = s.stacks.map((st, i) => (i === m.to ? [...st, { w: s.weights[s.placed], pl: s.turn }] : st))
  return { ...s, stacks, turn: 1 - s.turn, placed: s.placed + 1 }
}

/** Whoever tipped it (the player who just moved) loses. */
export function winner(s) {
  if (Math.abs(torque(s)) > LIMIT) return s.turn
  return s.placed >= SLOTS * HIGH ? -1 : null
}
