import { MINOR_KEYS, majorKeysUpTo } from './keys.js'

// Intervals are added roughly in order of how common they are in melodies:
// steps (2nds) first, then 3rds, then the "anchor" leaps (5th, 4th, octave),
// then 6ths, 7ths and finally the tritone.
const L4 = ['m2', 'M2', 'm3', 'M3', 'P4', 'P5']
const L5 = [...L4, 'P8']
const L6 = [...L5, 'M6']
const L7 = [...L6, 'm6']
const L8 = [...L7, 'm7']
const L9 = [...L8, 'M7']
const L10 = [...L9, 'TT']

const BOTH = ['up', 'down']

export const LEVELS = [
  { n: 1, title: 'First steps', intervals: ['M2', 'P5'], dirs: ['up'], keys: majorKeysUpTo(0), start: 'tonic' },
  { n: 2, title: 'Adding thirds', intervals: ['M2', 'M3', 'P5'], dirs: ['up'], keys: majorKeysUpTo(0), start: 'tonic' },
  { n: 3, title: 'Up and down', intervals: ['M2', 'M3', 'P4', 'P5'], dirs: BOTH, keys: majorKeysUpTo(0), start: 'tonic' },
  { n: 4, title: 'Minor colours', intervals: L4, dirs: BOTH, keys: majorKeysUpTo(1), start: 'tonicDominant' },
  { n: 5, title: 'The octave', intervals: L5, dirs: BOTH, keys: majorKeysUpTo(2), start: 'any' },
  { n: 6, title: 'Major sixth', intervals: L6, dirs: BOTH, keys: majorKeysUpTo(2), start: 'any' },
  { n: 7, title: 'Minor sixth', intervals: L7, dirs: BOTH, keys: majorKeysUpTo(3), start: 'any' },
  { n: 8, title: 'Minor seventh', intervals: L8, dirs: BOTH, keys: majorKeysUpTo(4), start: 'any' },
  { n: 9, title: 'Major seventh', intervals: L9, dirs: BOTH, keys: majorKeysUpTo(6), start: 'any' },
  {
    n: 10,
    title: 'Master',
    intervals: L10,
    dirs: BOTH,
    keys: [...majorKeysUpTo(6), ...MINOR_KEYS],
    start: 'any',
    allowChromatic: true,
  },
].map((l) => ({
  ...l,
  // Levels 1-3 always sound the tonic chord first to set the key.
  alwaysTonicChord: l.n <= 3,
}))

export const MAX_LEVEL = LEVELS.length

export function getLevel(n) {
  return LEVELS[n - 1]
}
