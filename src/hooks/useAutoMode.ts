import { useState, useCallback } from 'react'

export function useAutoMode(defaultAuto = false) {
  const [isAuto, setIsAuto] = useState(defaultAuto)

  const toggle = useCallback(() => setIsAuto((v) => !v), [])
  const enable = useCallback(() => setIsAuto(true), [])
  const disable = useCallback(() => setIsAuto(false), [])

  return { isAuto, toggle, enable, disable }
}
