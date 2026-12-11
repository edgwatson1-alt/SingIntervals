import { describe, expect, it } from 'vitest'
import { INTERVALS, transpose } from './intervals.js'
import { MAJOR_KEYS, MINOR_KEYS, isDiatonic, scaleOf } from './keys.js'
import { LEVELS } from './levels.js'
import { midiOf, pitchName } from './notes.js'
import { VOICES, candidatesFor, generateQuestion, helpSequence, tonicChord } from './questions.js'

const P = (letter, acc, octave) => ({ letter, acc, octave })
const C4 = P(0, 0, 4)
const key = (id) => [...MAJOR_KEYS, ...MINOR_KEYS].find((k) => k.id === id)
const names = (ps) => ps.map((p) => pitchName(p))

describe('notes', () => {
  it('computes MIDI numbers', () => {
    expect(midiOf(C4)).toBe(60)
    expect(midiOf(P(5, 0, 4))).toBe(69) // A4
    expect(midiOf(P(0, -1, 4))).toBe(59) // Cb4 == B3
  })
})

describe('transpose', () => {
  it('spells intervals correctly', () => {
    expect(pitchName(transpose(C4, INTERVALS.P5, 'up'))).toBe('G4')
    expect(pitchName(transpose(C4, INTERVALS.m3, 'up'))).toBe('E♭4')
    expect(pitchName(transpose(P(1, 0, 4), INTERVALS.M3, 'up'))).toBe('F♯4')
    expect(pitchName(transpose(C4, INTERVALS.P5, 'down'))).toBe('F3')
    expect(pitchName(transpose(C4, INTERVALS.m2, 'down'))).toBe('B3')
    expect(pitchName(transpose(C4, INTERVALS.P8, 'up'))).toBe('C5')
    expect(pitchName(transpose(C4, INTERVALS.TT, 'up'))).toBe('F♯4')
  })
  it('keeps the semitone size for every interval and direction', () => {
    for (const k of MAJOR_KEYS) {
      for (const d of scaleOf(k)) {
        const start = { ...d, octave: 4 }
        for (const iv of Object.values(INTERVALS)) {
          expect(midiOf(transpose(start, iv, 'up')) - midiOf(start)).toBe(iv.semis)
          expect(midiOf(start) - midiOf(transpose(start, iv, 'down'))).toBe(iv.semis)
        }
      }
    }
  })
})

describe('keys', () => {
  it('builds scales', () => {
    expect(scaleOf(key('D')).map((d) => pitchName(d, false))).toEqual(['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯'])
    expect(scaleOf(key('Bb')).map((d) => pitchName(d, false))).toEqual(['B♭', 'C', 'D', 'E♭', 'F', 'G', 'A'])
    expect(scaleOf(key('Am')).map((d) => pitchName(d, false))).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G'])
  })
  it('scale accidentals match key signatures', () => {
    for (const k of [...MAJOR_KEYS, ...MINOR_KEYS]) {
      const accs = scaleOf(k).map((d) => d.acc)
      const sharps = accs.filter((a) => a === 1).length
      const flats = accs.filter((a) => a === -1).length
      expect(sharps - flats).toBe(k.sig)
    }
  })
  it('detects diatonic notes', () => {
    expect(isDiatonic(key('G'), P(3, 1, 4))).toBe(true)
    expect(isDiatonic(key('G'), P(3, 0, 4))).toBe(false)
  })
})

describe('questions', () => {
  it('never asks the same exercise twice in a row, in any level, key or voice', () => {
    const same = (a, b) => a.interval.id === b.interval.id && a.dir === b.dir && midiOf(a.start) === midiOf(b.start)
    for (const lv of LEVELS) {
      for (const k of lv.keys.slice(0, 3)) {
        for (const range of Object.values(VOICES)) {
          let prev = generateQuestion(lv, k, range)
          for (let i = 0; i < 40; i++) {
            const q = generateQuestion(lv, k, range, prev)
            expect(same(q, prev), `L${lv.n} ${k.id} ${range.id}`).toBe(false)
            prev = q
          }
        }
      }
    }
  })
  it('when it can, the next question changes the start note and the interval or direction', () => {
    const lv = LEVELS[LEVELS.length - 1]
    const k = lv.keys[0]
    let prev = generateQuestion(lv, k, VOICES.alto)
    for (let i = 0; i < 100; i++) {
      const q = generateQuestion(lv, k, VOICES.alto, prev)
      expect(midiOf(q.start)).not.toBe(midiOf(prev.start))
      expect(q.interval.id !== prev.interval.id || q.dir !== prev.dir).toBe(true)
      prev = q
    }
  })
  it('level 1 only asks M2/P5 up from C', () => {
    const lv = LEVELS[0]
    for (let i = 0; i < 200; i++) {
      const q = generateQuestion(lv, key('C'), VOICES.soprano)
      expect(['M2', 'P5']).toContain(q.interval.id)
      expect(q.dir).toBe('up')
      expect(q.start.letter).toBe(0)
    }
  })
  it('every level can produce every interval in every key and voice range', () => {
    for (const lv of LEVELS) {
      for (const k of lv.keys) {
        for (const range of Object.values(VOICES)) {
          for (const id of lv.intervals) {
            const c = candidatesFor(lv, k, range, id)
            expect(c.length, `L${lv.n} ${k.id} ${range.id} ${id}`).toBeGreaterThan(0)
            for (const q of c) {
              expect(midiOf(q.target)).toBeGreaterThanOrEqual(range.low)
              expect(midiOf(q.target)).toBeLessThanOrEqual(range.high)
            }
          }
        }
      }
    }
  })
})

describe('help', () => {
  const q = (start, id, dir, k = 'C') => ({
    key: key(k),
    start,
    interval: INTERVALS[id],
    dir,
    target: transpose(start, INTERVALS[id], dir),
  })
  it('walks the scale and stops before the target', () => {
    expect(names(helpSequence(q(C4, 'P5', 'up')))).toEqual(['C4', 'D4', 'E4', 'F4'])
    expect(names(helpSequence(q(P(0, 0, 5), 'P4', 'down')))).toEqual(['C5', 'B4', 'A4'])
    expect(names(helpSequence(q(C4, 'm3', 'up')))).toEqual(['C4', 'D4'])
  })
  it('approaches 2nds from the other side', () => {
    expect(names(helpSequence(q(C4, 'M2', 'up')))).toEqual(['A3', 'B3', 'C4'])
    expect(names(helpSequence(q(C4, 'm2', 'down')))).toEqual(['E4', 'D4', 'C4'])
  })
  it('keeps help runs and chords inside every voice range', () => {
    for (const lv of LEVELS) {
      for (const k of lv.keys) {
        for (const range of Object.values(VOICES)) {
          for (const id of lv.intervals) {
            for (const c of candidatesFor(lv, k, range, id)) {
              for (const p of [...helpSequence(c), ...tonicChord(c)]) {
                const m = midiOf(p)
                expect(m >= range.low && m <= range.high, `${range.id} ${k.id} ${id} ${pitchName(p)}`).toBe(true)
              }
            }
          }
        }
      }
    }
  })
  it('builds a tonic chord at or below the start note', () => {
    expect(names(tonicChord(q(P(4, 0, 4), 'M2', 'up')))).toEqual(['C4', 'E4', 'G4'])
    expect(names(tonicChord(q(P(4, 0, 4), 'M2', 'up', 'Am')))).toEqual(['A3', 'C4', 'E4'])
  })
})
