import { useState, useEffect } from 'react'
import GameLayout from '../../../components/layout/GameLayout'
import GameCanvas from './GameCanvas'
import { useAutoMode } from '../../../hooks/useAutoMode'
import { type TimeOfDay } from '../../../types/timeOfDay'

const TIME_CYCLE: TimeOfDay[] = ['sunrise', 'day', 'sunset', 'night']
const ZEN_CYCLE_MS = 5 * 60 * 1000

export default function OasisBuilder() {
  const { isAuto, toggle } = useAutoMode()
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('sunrise')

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
      title="Oasis Builder"
      isAuto={isAuto}
      onToggleAuto={toggle}
      timeOfDay={timeOfDay}
      onChangeTime={setTimeOfDay}
      hint="WASD move · E build · 1-4 select · Z zen mode"
    >
      <GameCanvas isAuto={isAuto} timeOfDay={timeOfDay} />
    </GameLayout>
  )
}
