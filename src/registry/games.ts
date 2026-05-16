import type { GameConfig } from '../types/game'

/**
 * Game Registry
 * To add a new game:
 *   1. Create src/pages/games/YourGame/index.tsx
 *   2. Add one entry to this array
 */
export const GAMES: GameConfig[] = [
  {
    id: 'oasis-builder',
    title: 'Oasis Builder',
    path: '/games/oasis-builder',
    emoji: '🏕️',
    mood: 'Cozy • Explore • Create',
    description: 'Build your camp in a pixel art wilderness. No stress, no rush — just you and nature.',
    component: () => import('../pages/games/OasisBuilder/index'),
  },
  {
    id: 'bicycle-therapy',
    title: 'Bicycle Therapy',
    path: '/games/bicycle-therapy',
    emoji: '🚴',
    mood: 'Peace • Nature • Flow',
    description: 'Ride through quiet village roads. No timers, no scores — just the wind and you.',
    component: () => import('../pages/games/BicycleTherapy/index'),
  },
  {
    id: 'mountain-descent',
    title: 'Mountain Descent',
    path: '/games/mountain-descent',
    emoji: '⛷️',
    mood: 'Snow • Serenity • Downhill',
    description: 'Ski down an endless snowy mountain. Fresh powder, crisp air, pure calm.',
    component: () => import('../pages/games/MountainDescent/index'),
  },
  {
    id: 'mountain-climb',
    title: 'Mountain Climb',
    path: '/games/mountain-climb',
    emoji: '🧗',
    mood: 'Heights • Focus • Endurance',
    description: 'Scale an endless mountain face. No rush, no summit — just the climb and the view.',
    component: () => import('../pages/games/MountainClimb/index'),
  },
]
