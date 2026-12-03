// Drum Duel: a random beat for three drums, the same for both players, getting busier as it goes.

export const BEAT = 0.5, BARS = 14, LEAD = 2

/** Notes [{ t, drum }], times in seconds, in order. */
export function chart(rand = Math.random) {
  const notes = []
  let last = -1
  for (let bar = 0; bar < BARS; bar++) {
    const busy = bar / (BARS - 1)
    for (let step = 0; step < 8; step++) {
      const onBeat = step % 2 === 0
      // The last bar stays open for a clean finish.
      if (bar === BARS - 1 && step > 0) break
      if (rand() > (onBeat ? 0.78 + busy * 0.2 : busy * 0.5)) continue
      let drum = Math.floor(rand() * 3)
      if (drum === last && rand() < 0.5) drum = (drum + 1) % 3
      last = drum
      const t = LEAD + (bar * 8 + step) * (BEAT / 2)
      notes.push({ t, drum })
      // Now and then two drums at once.
      if (onBeat && busy > 0.35 && rand() < 0.16) notes.push({ t, drum: (drum + 1 + Math.floor(rand() * 2)) % 3 })
    }
  }
  return notes
}

export const LENGTH = LEAD + BARS * 4 * BEAT + 0.5

/** Points for a hit `off` seconds away from the note: 2 for perfect, 1 for good, 0 for a miss. */
export const judge = off => (Math.abs(off) <= 0.06 ? 2 : Math.abs(off) <= 0.14 ? 1 : 0)
