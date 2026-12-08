import { describe, expect, it } from 'vitest'
import { defaultProgress, recordSet } from './progress.js'
import { scoreAnswer, starsFor, weakSpots } from './scoring.js'

describe('scoring', () => {
  it('scores answers with help and streak multiplier', () => {
    expect(scoreAnswer({ correct: true, usedHelp: false, streak: 0 })).toMatchObject({ points: 100, streak: 1 })
    expect(scoreAnswer({ correct: true, usedHelp: true, streak: 0 }).points).toBe(50)
    expect(scoreAnswer({ correct: true, usedHelp: false, streak: 4 })).toMatchObject({ points: 150, streak: 5 })
    expect(scoreAnswer({ correct: false, usedHelp: false, streak: 7 })).toMatchObject({ points: 0, streak: 0 })
  })
  it('awards stars', () => {
    expect(starsFor(5, 10, false)).toBe(0)
    expect(starsFor(6, 10, false)).toBe(1)
    expect(starsFor(8, 10, true)).toBe(2)
    expect(starsFor(10, 10, true)).toBe(2)
    expect(starsFor(10, 10, false)).toBe(3)
  })
  it('lists weak spots', () => {
    const r = [
      { correct: false, interval: 'm3', dir: 'down' },
      { correct: false, interval: 'm3', dir: 'down' },
      { correct: false, interval: 'P4', dir: 'up' },
      { correct: true, interval: 'P5', dir: 'up' },
    ]
    expect(weakSpots(r)).toEqual(['m3 ↓', 'P4 ↑'])
  })
})

describe('progress', () => {
  it('unlocks the next level on a pass and keeps best results', () => {
    let p = recordSet(defaultProgress(), 1, { score: 700, stars: 1, passed: true })
    expect(p.unlocked).toBe(2)
    p = recordSet(p, 1, { score: 300, stars: 0, passed: false })
    expect(p.levels[1]).toEqual({ stars: 1, best: 700 })
    expect(p.totalScore).toBe(1000)
    expect(recordSet(p, 10, { score: 1, stars: 1, passed: true }).unlocked).toBe(10)
  })
})
