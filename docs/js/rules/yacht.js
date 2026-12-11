// Yacht, the old dice game: twelve boxes, each filled once with the five dice of a turn (up to three rolls).

export const CATS = ['Ones', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes', 'Full House', 'Four Kind', 'Little Str.', 'Big Str.', 'Choice', 'Yacht']

export function score(cat, dice) {
  const n = [0, 0, 0, 0, 0, 0, 0]
  for (const d of dice) n[d]++
  const sum = dice.reduce((s, d) => s + d, 0), counts = n.filter(Boolean).sort()
  if (cat < 6) return n[cat + 1] * (cat + 1)
  switch (CATS[cat]) {
    case 'Full House': return counts.join() === '2,3' ? sum : 0
    case 'Four Kind': { const f = n.findIndex(c => c >= 4); return f > 0 ? 4 * f : 0 }
    case 'Little Str.': return [1, 2, 3, 4, 5].every(v => n[v] === 1) ? 30 : 0
    case 'Big Str.': return [2, 3, 4, 5, 6].every(v => n[v] === 1) ? 30 : 0
    case 'Choice': return sum
    default: return counts[0] === 5 ? 50 : 0
  }
}

export const total = card => card.reduce((s, v) => s + (v ?? 0), 0)
