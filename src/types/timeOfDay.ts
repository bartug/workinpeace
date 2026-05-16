export type TimeOfDay = 'sunrise' | 'day' | 'sunset' | 'night'

export interface TimePreset {
  label: string
  emoji: string
  skyTopColor: string
  skyBottomColor: string
  sunPosition: [number, number, number]
  sunColor: string
  sunIntensity: number
  ambientIntensity: number
  fogColor: string
  fogNear: number
  fogFar: number
  groundColor: string
  treeColor: string
  mountainColors: [string, string, string]
  starsVisible: boolean
}

export const TIME_PRESETS: Record<TimeOfDay, TimePreset> = {
  sunrise: {
    label: 'Sunrise',
    emoji: '🌅',
    skyTopColor: '#5588bb',
    skyBottomColor: '#ff9966',
    sunPosition: [80, 15, -120],
    sunColor: '#ffaa44',
    sunIntensity: 1.0,
    ambientIntensity: 0.45,
    fogColor: '#ddb88a',
    fogNear: 40,
    fogFar: 180,
    groundColor: '#6aaa55',
    treeColor: '#5a9e50',
    mountainColors: ['#8a7a9a', '#aa99bb', '#ccbbdd'],
    starsVisible: false,
  },
  day: {
    label: 'Day',
    emoji: '☀️',
    skyTopColor: '#3377cc',
    skyBottomColor: '#99ccff',
    sunPosition: [50, 80, -60],
    sunColor: '#ffffee',
    sunIntensity: 1.3,
    ambientIntensity: 0.55,
    fogColor: '#b8ddc8',
    fogNear: 50,
    fogFar: 220,
    groundColor: '#5aaa44',
    treeColor: '#4a8e3e',
    mountainColors: ['#6688aa', '#88aacc', '#aaccee'],
    starsVisible: false,
  },
  sunset: {
    label: 'Sunset',
    emoji: '🌇',
    skyTopColor: '#2a1a4a',
    skyBottomColor: '#ff5522',
    sunPosition: [-80, 12, -100],
    sunColor: '#ff4400',
    sunIntensity: 0.85,
    ambientIntensity: 0.35,
    fogColor: '#bb6644',
    fogNear: 35,
    fogFar: 160,
    groundColor: '#5a8844',
    treeColor: '#4a7838',
    mountainColors: ['#442233', '#663355', '#885577'],
    starsVisible: false,
  },
  night: {
    label: 'Night',
    emoji: '🌙',
    skyTopColor: '#040410',
    skyBottomColor: '#0a1530',
    sunPosition: [30, 50, -80],
    sunColor: '#99aadd',
    sunIntensity: 0.2,
    ambientIntensity: 0.12,
    fogColor: '#080e20',
    fogNear: 20,
    fogFar: 120,
    groundColor: '#1a3a20',
    treeColor: '#1a3520',
    mountainColors: ['#0a1020', '#101828', '#182038'],
    starsVisible: true,
  },
}
