import { type ReactNode, useEffect, useState } from 'react'
import BackToHub from '../ui/BackToHub'
import AutoModeToggle from '../ui/AutoModeToggle'
import SoundToggle from '../ui/SoundToggle'
import TimeSelector from '../ui/TimeSelector'
import { useAmbientAudio } from '../../hooks/useAmbientAudio'
import { type TimeOfDay } from '../../types/timeOfDay'

interface GameLayoutProps {
  children: ReactNode
  title: string
  isAuto: boolean
  onToggleAuto: () => void
  timeOfDay: TimeOfDay
  onChangeTime: (t: TimeOfDay) => void
  speedRef?: React.MutableRefObject<number>
  hint?: string
}

export default function GameLayout({
  children,
  title,
  isAuto,
  onToggleAuto,
  timeOfDay,
  onChangeTime,
  speedRef,
  hint,
}: GameLayoutProps) {
  const { isPlaying, toggle: toggleSound } = useAmbientAudio(true, timeOfDay)
  const [displaySpeed, setDisplaySpeed] = useState(6)

  // Z or ESC to toggle zen mode
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'z' || e.key === 'Z') onToggleAuto()
      if (e.key === 'Escape' && isAuto) onToggleAuto()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onToggleAuto, isAuto])

  // Speed display update
  useEffect(() => {
    if (!speedRef) return
    const id = setInterval(() => {
      setDisplaySpeed(Math.round(speedRef.current * 3.6))
    }, 200)
    return () => clearInterval(id)
  }, [speedRef])

  return (
    <div className="w-full h-full relative overflow-hidden bg-[#0a1628]">
      {children}

      {/* UI overlay — fades out in zen mode */}
      <div
        className={`
          absolute inset-0 pointer-events-none transition-opacity duration-700
          ${isAuto ? 'opacity-0' : 'opacity-100'}
        `}
      >
        {/* Top bar */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-auto">
          <BackToHub />
          <p className="text-white/25 text-xs tracking-widest font-light hidden sm:block">
            {title}
          </p>
          <div className="flex items-center gap-2">
            <TimeSelector current={timeOfDay} onChange={onChangeTime} />
            <SoundToggle isPlaying={isPlaying} onToggle={toggleSound} />
            <AutoModeToggle isAuto={isAuto} onToggle={onToggleAuto} />
          </div>
        </div>

        {/* Speed indicator */}
        {speedRef && (
          <div className="absolute bottom-14 left-4 pointer-events-none">
            <div className="glass rounded-xl px-3 py-2 text-center">
              <span className="text-white/80 text-lg font-light tabular-nums">{displaySpeed}</span>
              <span className="text-white/40 text-[10px] ml-1">km/h</span>
            </div>
          </div>
        )}

        {/* Bottom hint */}
        <div className="absolute bottom-4 left-0 right-0 flex justify-center">
          <p className="text-white/20 text-xs tracking-widest font-light">
            {hint || 'A/D steer \u00a0·\u00a0 W speed up \u00a0·\u00a0 S slow down \u00a0·\u00a0 Z zen mode'}
          </p>
        </div>
      </div>

      {/* Zen mode exit — always visible */}
      {isAuto && (
        <div className="absolute inset-0 pointer-events-none">
          {/* Big center hint (fades after a few seconds via CSS animation) */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-fade-in">
            <p className="text-white/20 text-sm tracking-widest font-light text-center">
              ZEN MODE
            </p>
          </div>

          {/* Bottom exit button — always clickable */}
          <button
            onClick={onToggleAuto}
            className="absolute bottom-6 left-1/2 -translate-x-1/2 pointer-events-auto no-select
              glass rounded-full px-6 py-2 transition-all duration-300
              text-white/25 hover:text-white/70 hover:bg-white/10"
          >
            <span className="text-xs tracking-widest font-light">
              press Z or ESC to exit
            </span>
          </button>

          {/* Top-right small exit X */}
          <button
            onClick={onToggleAuto}
            className="absolute top-4 right-4 pointer-events-auto no-select
              glass rounded-full w-9 h-9 flex items-center justify-center
              text-white/20 hover:text-white/60 hover:bg-white/10 transition-all duration-300"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  )
}
