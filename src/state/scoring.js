export const ROUNDS_PER_SET = 10
export const PASS_MARK = 6

export const BASE_POINTS = 100

/** Every 5 in a row adds ×0.5 to the multiplier. */
export function multiplierFor(streak) {
  return 1 + 0.5 * Math.floor(streak / 5)
}

/** Score one self-marked answer. `streak` is the streak before this answer. */
export function scoreAnswer({ correct, usedHelp, streak }) {
  if (!correct) return { points: 0, streak: 0, multiplier: 1 }
  const newStreak = streak + 1
  const multiplier = multiplierFor(newStreak)
  const base = usedHelp ? BASE_POINTS / 2 : BASE_POINTS
  return { points: Math.round(base * multiplier), streak: newStreak, multiplier }
}

export function starsFor(correct, total, anyHelp) {
  if (correct === total && !anyHelp) return 3
  if (correct >= 8) return 2
  if (correct >= PASS_MARK) return 1
  return 0
}

/** The intervals missed most in a set, e.g. ["m3 ↓", "P4 ↑"]. */
export function weakSpots(results, max = 3) {
  const tally = new Map()
  for (const r of results) {
    if (r.correct) continue
    const label = `${r.interval} ${r.dir === 'up' ? '↑' : '↓'}`
    tally.set(label, (tally.get(label) || 0) + 1)
  }
  return [...tally.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([label]) => label)
}
