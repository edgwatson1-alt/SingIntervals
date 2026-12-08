import { VOICES } from '../theory/questions.js'

/** Segmented Bass / Tenor / Alto / Soprano switch. */
export default function VoiceSwitch({ value, onChange }) {
  return (
    <div className="voice-switch" role="radiogroup" aria-label="Voice">
      {Object.values(VOICES).map((v) => (
        <button
          key={v.id}
          role="radio"
          aria-checked={value === v.id}
          className={value === v.id ? 'on' : ''}
          onClick={() => onChange(v.id)}
          title={`${v.label}: ${v.rangeText}`}
        >
          <span className="v-name">{v.label}</span>
          <span className="v-range">{v.rangeText}</span>
        </button>
      ))}
    </div>
  )
}
