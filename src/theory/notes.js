// A pitch is { letter, acc, octave }:
//   letter: 0-6 for C D E F G A B
//   acc:    -2..2 (double flat .. double sharp)
//   octave: scientific pitch octave (C4 = middle C)

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const LETTER_SEMIS = [0, 2, 4, 5, 7, 9, 11]

export function midiOf({ letter, acc, octave }) {
  return 12 * (octave + 1) + LETTER_SEMIS[letter] + acc
}

export function naturalSemis(letter) {
  return LETTER_SEMIS[letter]
}

const ACC_TEXT = { '-2': '𝄫', '-1': '♭', 0: '', 1: '♯', 2: '𝄪' }
const ACC_VEX = { '-2': 'bb', '-1': 'b', 0: 'n', 1: '#', 2: '##' }

/** "F♯4" */
export function pitchName(p, withOctave = true) {
  return LETTERS[p.letter] + ACC_TEXT[p.acc] + (withOctave ? p.octave : '')
}

/** VexFlow key string, e.g. "f#/4". */
export function vexKey(p) {
  const acc = p.acc === 0 ? '' : ACC_VEX[p.acc]
  return `${LETTERS[p.letter].toLowerCase()}${acc}/${p.octave}`
}

/** VexFlow accidental code, e.g. "#", "b", "n". */
export function vexAccidental(acc) {
  return ACC_VEX[acc]
}

export function samePitch(a, b) {
  return a.letter === b.letter && a.acc === b.acc && a.octave === b.octave
}

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12)
}
