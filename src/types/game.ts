import type { ComponentType } from 'react'

export interface GameConfig {
  id: string
  title: string
  path: string
  emoji: string
  mood: string
  description: string
  // lazy import factory — () => import('../pages/games/SomeGame')
  component: () => Promise<{ default: ComponentType }>
}
