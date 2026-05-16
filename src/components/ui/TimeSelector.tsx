import { type TimeOfDay, TIME_PRESETS } from '../../types/timeOfDay'

const TIMES: TimeOfDay[] = ['sunrise', 'day', 'sunset', 'night']

interface TimeSelectorProps {
  current: TimeOfDay
  onChange: (t: TimeOfDay) => void
}

export default function TimeSelector({ current, onChange }: TimeSelectorProps) {
  return (
    <div className="flex items-center gap-1">
      {TIMES.map((t) => {
        const preset = TIME_PRESETS[t]
        const active = t === current
        return (
          <button
            key={t}
            onClick={() => onChange(t)}
            title={preset.label}
            className={`
              glass rounded-full w-9 h-9 flex items-center justify-center text-sm
              transition-all duration-300 no-select
              ${active
                ? 'bg-white/20 text-white scale-110 border-white/30'
                : 'text-white/40 hover:text-white/70 hover:bg-white/10'
              }
            `}
          >
            {preset.emoji}
          </button>
        )
      })}
    </div>
  )
}
