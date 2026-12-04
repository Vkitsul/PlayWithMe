// Settings and statistics kept on this device. Storage can be missing or full (private browsing):
// the game then simply runs with what is in memory.

const KEY = 'play-with-me'
export const DEFAULTS = { sound: true, vibration: true, shadows: 'high', hats: ['none', 'none'], plays: 0, wins: [0, 0], cups: [0, 0], games: {}, best: {} }

/** Merges saved data over the defaults, ignoring anything with the wrong shape. */
export function clean(saved) {
  const out = structuredClone(DEFAULTS)
  if (!saved || typeof saved !== 'object') return out
  const pair = v => Array.isArray(v) && v.length === 2 && v.every(n => Number.isInteger(n) && n >= 0)
  for (const k of ['sound', 'vibration']) if (typeof saved[k] === 'boolean') out[k] = saved[k]
  if (['high', 'low', 'off'].includes(saved.shadows)) out.shadows = saved.shadows
  if (Array.isArray(saved.hats) && saved.hats.length === 2 && saved.hats.every(h => typeof h === 'string')) out.hats = [...saved.hats]
  if (Number.isInteger(saved.plays) && saved.plays >= 0) out.plays = saved.plays
  for (const k of ['wins', 'cups']) if (pair(saved[k])) out[k] = [...saved[k]]
  for (const [name, w] of Object.entries(saved.games ?? {})) if (pair(w)) out.games[name] = [...w]
  for (const [name, v] of Object.entries(saved.best ?? {})) if (Number.isFinite(v) && v >= 0) out.best[name] = v
  return out
}

function load() {
  try {
    return clean(JSON.parse(localStorage.getItem(KEY)))
  } catch {
    return clean(null)
  }
}

export const store = load()

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(store))
  } catch { /* nothing to do: progress lasts until the page closes */ }
}

/** Counts a finished game; `winner` is a player or null for a draw. Mutates and returns `s`. */
export function record(s, title, winner) {
  s.plays++
  s.games[title] ??= [0, 0]
  if (winner !== null) {
    s.wins[winner]++
    s.games[title][winner]++
  }
  return s
}

/** Clears the statistics but keeps settings and unlocked hats. */
export function resetStats(s) {
  s.wins = [0, 0]
  s.cups = [0, 0]
  s.games = {}
  s.best = {}
}

/** Hats unlock as games are played, so there is always a next one to look forward to. */
export const HATS = [
  { id: 'none', name: 'Nothing', at: 0 }, { id: 'bow', name: 'Bow', at: 0 }, { id: 'party', name: 'Party hat', at: 2 },
  { id: 'cap', name: 'Cap', at: 5 }, { id: 'ears', name: 'Cat ears', at: 9 }, { id: 'flower', name: 'Flower', at: 14 },
  { id: 'top', name: 'Top hat', at: 20 }, { id: 'crown', name: 'Crown', at: 30 },
  { id: 'beanie', name: 'Woolly hat', at: 40 }, { id: 'chef', name: "Chef's hat", at: 50 }, { id: 'wizard', name: 'Wizard hat', at: 65 },
  { id: 'prop', name: 'Propeller', at: 80 }, { id: 'viking', name: 'Viking helmet', at: 95 }, { id: 'pirate', name: 'Pirate hat', at: 110 },
  { id: 'phones', name: 'Headphones', at: 130 }, { id: 'wreath', name: 'Flower wreath', at: 150 },
  { id: 'cowboy', name: 'Cowboy hat', at: 170 }, { id: 'fireman', name: 'Fire helmet', at: 190 }, { id: 'bee', name: 'Bee feelers', at: 215 }, { id: 'halo', name: 'Halo', at: 250 },
]
export const unlocked = plays => HATS.filter(h => h.at <= plays)
export const nextHat = plays => HATS.find(h => h.at > plays) ?? null
