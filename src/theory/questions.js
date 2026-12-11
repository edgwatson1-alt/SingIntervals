import { INTERVALS, transpose } from './intervals.js'
import { isDiatonic, scaleOf, scalePitchesBetween } from './keys.js'
import { midiOf } from './notes.js'

// Typical choral ranges (MIDI numbers). Every note the app plays for a voice,
// including help runs and key chords, stays inside its range.
// Tenor is written in treble clef an octave higher than it sounds ("treble 8vb").
export const VOICES = {
  bass: { id: 'bass', label: 'Bass', low: 41, high: 62, rangeText: 'F2–D4', clef: 'bass' },
  tenor: {
    id: 'tenor',
    label: 'Tenor',
    low: 48,
    high: 69,
    rangeText: 'C3–A4',
    clef: 'treble',
    clefAnnotation: '8vb',
    writtenOctaveShift: 1,
  },
  alto: { id: 'alto', label: 'Alto', low: 53, high: 74, rangeText: 'F3–D5', clef: 'treble' },
  soprano: { id: 'soprano', label: 'Soprano', low: 60, high: 81, rangeText: 'C4–A5', clef: 'treble' },
}

export const DEFAULT_VOICE = 'soprano'

export function getVoice(id) {
  return VOICES[id] ?? VOICES[DEFAULT_VOICE]
}

const UNBOUNDED = { low: 0, high: 127 }
const inRange = (range, m) => m >= range.low && m <= range.high

function shuffle(arr, rng) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function startDegrees(level) {
  if (level.start === 'tonic') return [0]
  if (level.start === 'tonicDominant') return [0, 4]
  return [0, 1, 2, 3, 4, 5, 6]
}

/** All valid (start, interval, direction) questions for one interval in a key. */
export function candidatesFor(level, key, range, intervalId) {
  const interval = INTERVALS[intervalId]
  const degrees = scaleOf(key)
  const out = []
  for (const deg of startDegrees(level)) {
    for (let octave = 1; octave <= 7; octave++) {
      const start = { ...degrees[deg], octave }
      const sm = midiOf(start)
      if (sm < range.low || sm > range.high) continue
      for (const dir of level.dirs) {
        const target = transpose(start, interval, dir)
        const tm = midiOf(target)
        if (tm < range.low || tm > range.high) continue
        out.push({ key, start, target, interval, dir, range, diatonic: isDiatonic(key, target) })
      }
    }
  }
  // Below level 10, prefer targets that are in the key, when there are any.
  if (!level.allowChromatic) {
    const diatonic = out.filter((c) => c.diatonic)
    if (diatonic.length) return diatonic
  }
  return out
}

function sameQuestion(a, b) {
  return (
    a && b && a.interval.id === b.interval.id && a.dir === b.dir && midiOf(a.start) === midiOf(b.start)
  )
}

/**
 * Pick a question: choose an interval at random (so each interval comes up
 * about equally often), then a random start note and direction for it.
 *
 * Never the same exercise twice in a row: when it can, the next question
 * also changes the interval or direction AND the start note, so it feels
 * new. If the level is too small for that, it still never repeats the
 * previous question exactly (unless that is the only question there is).
 */
export function generateQuestion(level, key, range, prev = null, rng = Math.random) {
  const fresh = (c) => !prev || ((c.interval.id !== prev.interval.id || c.dir !== prev.dir) && midiOf(c.start) !== midiOf(prev.start))
  const notSame = (c) => !sameQuestion(c, prev)
  const any = () => true
  for (const keep of [fresh, notSame, any]) {
    for (const id of shuffle(level.intervals, rng)) {
      const cands = candidatesFor(level, key, range, id).filter(keep)
      if (cands.length) return cands[Math.floor(rng() * cands.length)]
    }
  }
  throw new Error(`No questions possible for level ${level.n} in ${key.label}`)
}

/**
 * HELP ME: play the scale from the start note towards the target and stop on
 * the note just before it, so the learner fills in the gap.
 * For 2nds (nothing in between) we approach the start note from the other
 * side instead, so the scale's momentum leads to the target.
 */
export function helpSequence(q) {
  const range = q.range ?? UNBOUNDED
  const sm = midiOf(q.start)
  const tm = midiOf(q.target)
  const up = tm > sm
  const between = scalePitchesBetween(q.key, Math.min(sm, tm) + 1, Math.max(sm, tm) - 1)
  if (!up) between.reverse()
  if (between.length) return [q.start, ...between]

  const approach = up
    ? scalePitchesBetween(q.key, sm - 12, sm - 1).slice(-2)
    : scalePitchesBetween(q.key, sm + 1, sm + 12).slice(0, 2).reverse()
  // at the edge of the voice range there may be no room to approach from
  return [...approach.filter((p) => inRange(range, midiOf(p))), q.start]
}

/**
 * Root-position tonic triad, placed as close to (at or just below) the start
 * note as possible while keeping every chord note inside the voice range.
 */
export function tonicChord(q) {
  const range = q.range ?? UNBOUNDED
  const [root, , third, , fifth] = scaleOf(q.key)
  const sm = midiOf(q.start)
  const build = (octave) => {
    const r = { ...root, octave }
    const rm = midiOf(r)
    const place = (d) => {
      let o = octave
      while (midiOf({ ...d, octave: o }) <= rm) o++
      return { ...d, octave: o }
    }
    return [r, place(third), place(fifth)]
  }
  const options = []
  for (let octave = 0; octave <= 8; octave++) {
    const chord = build(octave)
    if (chord.every((p) => inRange(range, midiOf(p)))) options.push(chord)
  }
  if (!options.length) {
    let octave = q.start.octave
    while (midiOf({ ...root, octave }) > sm) octave--
    return build(octave)
  }
  // prefer roots at or below the start note, nearest first
  const score = (c) => {
    const d = sm - midiOf(c[0])
    return d >= 0 ? d : 100 - d
  }
  return options.sort((a, b) => score(a) - score(b))[0]
}
