import { MAX_LEVEL } from '../theory/levels.js'
import { PASS_MARK } from '../state/scoring.js'
import { Stars } from './LevelSelect.jsx'

export default function Summary({ set, onNext, onRetry, onHome }) {
  const { level, key, results, score, correct, stars, passed, weak } = set
  const total = results.length
  return (
    <div className="summary card">
      <h2>{passed ? (stars === 3 ? 'Perfect! 🎉' : 'Level passed! 🎶') : 'Nearly there 💪'}</h2>
      <p className="sub">
        Level {level} · {key.label}
      </p>
      <div className="big-stars">
        <Stars n={stars} />
      </div>

      <div className="summary-stats">
        <div>
          <strong>
            {correct}/{total}
          </strong>
          <span>correct</span>
        </div>
        <div>
          <strong>{score}</strong>
          <span>points</span>
        </div>
        <div>
          <strong>{results.filter((r) => r.usedHelp).length}</strong>
          <span>helps used</span>
        </div>
      </div>

      <ol className="result-list">
        {results.map((r, i) => (
          <li key={i} className={r.correct ? 'ok' : 'miss'}>
            {r.correct ? '✅' : '❌'} {r.intervalName} {r.dir === 'up' ? '↑' : '↓'}
            {r.usedHelp && <span className="tag">help</span>}
            <span className="pts">{r.points ? `+${r.points}` : ''}</span>
          </li>
        ))}
      </ol>

      {weak.length > 0 && (
        <p className="weak">
          Work on: <strong>{weak.join(', ')}</strong>
        </p>
      )}
      {!passed && <p className="weak">Get {PASS_MARK}/10 to unlock the next level.</p>}

      <div className="controls">
        <button className="btn ghost" onClick={onHome}>
          Levels
        </button>
        <button className={`btn ${passed ? 'ghost' : 'primary'}`} onClick={onRetry}>
          Retry
        </button>
        {passed && level < MAX_LEVEL && (
          <button className="btn primary" onClick={onNext}>
            Next level →
          </button>
        )}
      </div>
    </div>
  )
}
