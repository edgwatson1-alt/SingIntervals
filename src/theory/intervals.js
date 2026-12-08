import { midiOf, naturalSemis } from './notes.js'

// semis = size in semitones, steps = size in letter names (a 3rd = 2 steps).
export const INTERVALS = {
  m2: { id: 'm2', name: 'minor 2nd', short: 'm2', semis: 1, steps: 1 },
  M2: { id: 'M2', name: 'Major 2nd', short: 'M2', semis: 2, steps: 1 },
  m3: { id: 'm3', name: 'minor 3rd', short: 'm3', semis: 3, steps: 2 },
  M3: { id: 'M3', name: 'Major 3rd', short: 'M3', semis: 4, steps: 2 },
  P4: { id: 'P4', name: 'Perfect 4th', short: 'P4', semis: 5, steps: 3 },
  TT: { id: 'TT', name: 'Tritone', short: 'TT', semis: 6, steps: 3 },
  P5: { id: 'P5', name: 'Perfect 5th', short: 'P5', semis: 7, steps: 4 },
  m6: { id: 'm6', name: 'minor 6th', short: 'm6', semis: 8, steps: 5 },
  M6: { id: 'M6', name: 'Major 6th', short: 'M6', semis: 9, steps: 5 },
  m7: { id: 'm7', name: 'minor 7th', short: 'm7', semis: 10, steps: 6 },
  M7: { id: 'M7', name: 'Major 7th', short: 'M7', semis: 11, steps: 6 },
  P8: { id: 'P8', name: 'Octave', short: 'P8', semis: 12, steps: 7 },
}

/**
 * Transpose a pitch by an interval, spelling the result correctly
 * (e.g. D up a Major 3rd is F♯, not G♭).
 */
export function transpose(pitch, interval, dir) {
  const sign = dir === 'up' ? 1 : -1
  const targetMidi = midiOf(pitch) + sign * interval.semis
  const absStep = pitch.octave * 7 + pitch.letter + sign * interval.steps
  const letter = ((absStep % 7) + 7) % 7
  const octave = Math.floor(absStep / 7)
  const acc = targetMidi - midiOf({ letter, acc: 0, octave })
  if (Math.abs(acc) <= 2) return { letter, acc, octave }
  return simplestSpelling(targetMidi)
}

/** Fallback spelling for a MIDI number (sharps), used only for odd edge cases. */
export function simplestSpelling(midi) {
  const octave = Math.floor(midi / 12) - 1
  const pc = midi % 12
  for (let letter = 0; letter < 7; letter++) {
    if (naturalSemis(letter) === pc) return { letter, acc: 0, octave }
  }
  for (let letter = 0; letter < 7; letter++) {
    if (naturalSemis(letter) + 1 === pc) return { letter, acc: 1, octave }
  }
  throw new Error(`Cannot spell midi ${midi}`)
}
