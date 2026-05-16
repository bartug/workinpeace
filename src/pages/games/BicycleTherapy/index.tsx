import { useState, useRef, useEffect } from 'react'
import GameLayout from '../../../components/layout/GameLayout'
import Scene from './Scene'
import { useAutoMode } from '../../../hooks/useAutoMode'
import { type TimeOfDay } from '../../../types/timeOfDay'

const TIME_CYCLE: TimeOfDay[] = ['sunrise', 'day', 'sunset', 'night']
const ZEN_CYCLE_MS = 5 * 60 * 1000 // 5 minutes

export default function BicycleTherapy() {
  const { isAuto, toggle } = useAutoMode()
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('sunrise')
  const speedRef = useRef(6)

  // Zen mode: auto-cycle time every 5 minutes
  useEffect(() => {
    if (!isAuto) return
    const id = setInterval(() => {
      setTimeOfDay((prev) => {
        const idx = TIME_CYCLE.indexOf(prev)
        return TIME_CYCLE[(idx + 1) % TIME_CYCLE.length]
      })
    }, ZEN_CYCLE_MS)
    return () => clearInterval(id)
  }, [isAuto])

  return (
    <GameLayout
      title="Bicycle Therapy"
      isAuto={isAuto}
      onToggleAuto={toggle}
      timeOfDay={timeOfDay}
      onChangeTime={setTimeOfDay}
      speedRef={speedRef}
    >
      <Scene isAuto={isAuto} timeOfDay={timeOfDay} speedRef={speedRef} />
    </GameLayout>
  )
}
