import { MAX_LEVEL } from '../theory/levels.js'
import { DEFAULT_VOICE, VOICES } from '../theory/questions.js'

const STORAGE_KEY = 'singintervals.progress.v1'

export const DEFAULT_SETTINGS = {
  voice: DEFAULT_VOICE, // 'bass' | 'tenor' | 'alto' | 'soprano'
  volume: 0.7,
  tonicChord: true, // from level 4 on; levels 1-3 always play it
}

export function defaultProgress() {
  return { unlocked: 1, totalScore: 0, levels: {}, settings: { ...DEFAULT_SETTINGS } }
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultProgress()
    const saved = JSON.parse(raw)
    const base = defaultProgress()
    const settings = { ...base.settings, ...saved.settings }
    settings.voice = migrateVoice(settings.voice)
    return { ...base, ...saved, settings }
  } catch {
    return defaultProgress()
  }
}

// Early versions only had 'high' / 'low'.
function migrateVoice(voice) {
  if (voice in VOICES) return voice
  if (voice === 'low') return 'bass'
  return DEFAULT_VOICE
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // storage full or disabled: progress just won't persist
  }
}

/** Fold a finished set into progress. */
export function recordSet(progress, level, { score, stars, passed }) {
  const prev = progress.levels[level] || { stars: 0, best: 0 }
  return {
    ...progress,
    totalScore: progress.totalScore + score,
    unlocked: passed ? Math.max(progress.unlocked, Math.min(level + 1, MAX_LEVEL)) : progress.unlocked,
    levels: {
      ...progress.levels,
      [level]: { stars: Math.max(prev.stars, stars), best: Math.max(prev.best, score) },
    },
  }
}
