import { LETTERS, midiOf, naturalSemis } from './notes.js'

const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11]
const MINOR_STEPS = [0, 2, 3, 5, 7, 8, 10] // natural minor

function makeKey(letter, acc, mode, sig) {
  const accText = acc === 1 ? '#' : acc === -1 ? 'b' : ''
  const prettyAcc = acc === 1 ? '♯' : acc === -1 ? '♭' : ''
  const vex = LETTERS[letter] + accText + (mode === 'minor' ? 'm' : '')
  return {
    id: vex,
    vex,
    label: `${LETTERS[letter]}${prettyAcc} ${mode}`,
    tonic: { letter, acc },
    mode,
    sig, // + sharps, - flats
  }
}

// prettier-ignore
export const MAJOR_KEYS = [
  makeKey(0, 0, 'major', 0),   // C
  makeKey(4, 0, 'major', 1),   // G
  makeKey(3, 0, 'major', -1),  // F
  makeKey(1, 0, 'major', 2),   // D
  makeKey(6, -1, 'major', -2), // Bb
  makeKey(5, 0, 'major', 3),   // A
  makeKey(2, -1, 'major', -3), // Eb
  makeKey(2, 0, 'major', 4),   // E
  makeKey(5, -1, 'major', -4), // Ab
  makeKey(6, 0, 'major', 5),   // B
  makeKey(1, -1, 'major', -5), // Db
  makeKey(3, 1, 'major', 6),   // F#
  makeKey(4, -1, 'major', -6), // Gb
]

// prettier-ignore
export const MINOR_KEYS = [
  makeKey(5, 0, 'minor', 0),   // Am
  makeKey(2, 0, 'minor', 1),   // Em
  makeKey(1, 0, 'minor', -1),  // Dm
  makeKey(6, 0, 'minor', 2),   // Bm
  makeKey(4, 0, 'minor', -2),  // Gm
  makeKey(3, 1, 'minor', 3),   // F#m
  makeKey(0, 0, 'minor', -3),  // Cm
  makeKey(0, 1, 'minor', 4),   // C#m
  makeKey(3, 0, 'minor', -4),  // Fm
  makeKey(4, 1, 'minor', 5),   // G#m
  makeKey(6, -1, 'minor', -5), // Bbm
]

export function majorKeysUpTo(maxAccidentals) {
  return MAJOR_KEYS.filter((k) => Math.abs(k.sig) <= maxAccidentals)
}

/** The 7 scale degrees of a key as { letter, acc } (no octave). */
export function scaleOf(key) {
  const steps = key.mode === 'minor' ? MINOR_STEPS : MAJOR_STEPS
  const tonicSemi = naturalSemis(key.tonic.letter) + key.tonic.acc
  return steps.map((step, i) => {
    const letter = (key.tonic.letter + i) % 7
    const want = (((tonicSemi + step) % 12) + 12) % 12
    const acc = ((want - naturalSemis(letter) + 18) % 12) - 6
    return { letter, acc }
  })
}

/** Accidental the key signature applies to a letter. */
export function keyAccidentalFor(key, letter) {
  return scaleOf(key).find((d) => d.letter === letter).acc
}

export function isDiatonic(key, pitch) {
  return scaleOf(key).some((d) => d.letter === pitch.letter && d.acc === pitch.acc)
}

/** Every scale pitch (with octave) between two MIDI numbers, inclusive, low to high. */
export function scalePitchesBetween(key, lowMidi, highMidi) {
  const degrees = scaleOf(key)
  const out = []
  for (let octave = 0; octave <= 8; octave++) {
    for (const d of degrees) {
      const p = { ...d, octave }
      const m = midiOf(p)
      if (m >= lowMidi && m <= highMidi) out.push(p)
    }
  }
  return out.sort((a, b) => midiOf(a) - midiOf(b))
}
