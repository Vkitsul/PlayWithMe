// Sea Battle: the classic grid game. Each fleet on a 10x10 grid: one ship of 5, one of 4, two of 3,
// one of 2, straight and not overlapping (touching is allowed). Players take turns firing one shot;
// the owner says hit, miss, or which ship sank. Sinking the whole enemy fleet wins.

export const SIZE = 10
export const FLEET = [
  { name: 'Carrier', size: 5 }, { name: 'Battleship', size: 4 }, { name: 'Cruiser', size: 3 },
  { name: 'Submarine', size: 3 }, { name: 'Destroyer', size: 2 },
]

/** A random legal fleet: [{ name, size, cells: [index], hits: Set }]. Index = row * SIZE + col. */
export function randomFleet(rand = Math.random) {
  const taken = new Set()
  return FLEET.map(({ name, size }) => {
    for (;;) {
      const across = rand() < 0.5
      const r = Math.floor(rand() * (across ? SIZE : SIZE - size + 1))
      const c = Math.floor(rand() * (across ? SIZE - size + 1 : SIZE))
      const cells = Array.from({ length: size }, (_, k) => (across ? r * SIZE + c + k : (r + k) * SIZE + c))
      if (cells.some(i => taken.has(i))) continue
      cells.forEach(i => taken.add(i))
      return { name, size, cells, hits: new Set() }
    }
  })
}

/** Fires at `cell`. Returns { result: 'miss' | 'hit' | 'sunk', ship? }. Mutates the fleet. */
export function fire(fleet, cell) {
  const ship = fleet.find(s => s.cells.includes(cell))
  if (!ship) return { result: 'miss' }
  ship.hits.add(cell)
  return { result: ship.hits.size === ship.size ? 'sunk' : 'hit', ship }
}

export const sunk = ship => ship.hits.size === ship.size
export const defeated = fleet => fleet.every(sunk)
