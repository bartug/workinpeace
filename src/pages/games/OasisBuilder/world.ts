// ── Noise & procedural world generation ─────────────────────────────

function hash2D(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0
  h = ((h ^ (h >> 13)) * 1274126177) | 0
  return (h & 0x7fffffff) / 0x7fffffff
}

function smoothNoise(x: number, y: number): number {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash2D(ix, iy)
  const b = hash2D(ix + 1, iy)
  const c = hash2D(ix, iy + 1)
  const d = hash2D(ix + 1, iy + 1)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

function fractalNoise(x: number, y: number, octaves: number): number {
  let sum = 0
  let amp = 1
  let freq = 1
  let maxAmp = 0
  for (let i = 0; i < octaves; i++) {
    sum += smoothNoise(x * freq, y * freq) * amp
    maxAmp += amp
    amp *= 0.5
    freq *= 2
  }
  return sum / maxAmp
}

// ── Biome types ─────────────────────────────────────────────────────
export type Biome = 'water' | 'sand' | 'grass' | 'meadow' | 'forest' | 'mountain' | 'snow'

export const BIOME_COLORS: Record<Biome, string[]> = {
  water:    ['#2868a8', '#3078b8', '#3888c8'],
  sand:     ['#d0c080', '#c8b870', '#d8c890'],
  grass:    ['#68a848', '#60a040', '#70b050'],
  meadow:   ['#78b858', '#70b048', '#80c060'],
  forest:   ['#488830', '#408028', '#509838'],
  mountain: ['#787878', '#707070', '#808080'],
  snow:     ['#d8e0e8', '#d0d8e0', '#e0e8f0'],
}

export function getBiome(wx: number, wy: number): Biome {
  const elev = fractalNoise(wx * 0.007, wy * 0.007, 4)
  const moist = fractalNoise(wx * 0.012 + 500, wy * 0.012 + 500, 3)

  if (elev < 0.30) return 'water'
  if (elev < 0.35) return 'sand'
  if (elev < 0.50) return moist > 0.55 ? 'meadow' : 'grass'
  if (elev < 0.70) return 'forest'
  if (elev < 0.84) return 'mountain'
  return 'snow'
}

// ── Tile type within a biome ────────────────────────────────────────
export function getTileColor(wx: number, wy: number, biome: Biome): string {
  const detail = hash2D(wx * 3, wy * 3)
  const colors = BIOME_COLORS[biome]
  const idx = Math.floor(detail * colors.length)
  return colors[idx]
}

// ── Object placement (deterministic per tile) ───────────────────────
export type ObjType =
  | 'pine' | 'oak' | 'birch' | 'snow_pine'
  | 'bush' | 'rock' | 'big_rock' | 'log'
  | 'flower_pink' | 'flower_yellow' | 'flower_purple'
  | 'mushroom' | 'berry'
  | 'snow_mound' | 'icicle_rock'
  | 'tall_grass' | 'reed' | 'dead_tree' | 'fern'

export interface WorldObj {
  wx: number
  wy: number
  type: ObjType
}

export function getChunkObjects(cx: number, cy: number): WorldObj[] {
  const objects: WorldObj[] = []
  const CHUNK = 16

  // Main objects — 55 per chunk (was 20)
  for (let i = 0; i < 55; i++) {
    const seed = hash2D(cx * 137 + i * 17, cy * 251 + i * 31)
    const seed2 = hash2D(cx * 311 + i * 23, cy * 173 + i * 41)
    const tx = Math.floor(seed * CHUNK)
    const ty = Math.floor(seed2 * CHUNK)
    const wx = cx * CHUNK + tx
    const wy = cy * CHUNK + ty
    const biome = getBiome(wx, wy)

    if (biome === 'water') continue

    const r = hash2D(wx * 7, wy * 11)

    if (biome === 'forest') {
      if (r < 0.28) objects.push({ wx, wy, type: 'pine' })
      else if (r < 0.46) objects.push({ wx, wy, type: 'oak' })
      else if (r < 0.54) objects.push({ wx, wy, type: 'birch' })
      else if (r < 0.62) objects.push({ wx, wy, type: 'bush' })
      else if (r < 0.67) objects.push({ wx, wy, type: 'mushroom' })
      else if (r < 0.71) objects.push({ wx, wy, type: 'log' })
      else if (r < 0.77) objects.push({ wx, wy, type: 'fern' })
      else if (r < 0.82) objects.push({ wx, wy, type: 'berry' })
    } else if (biome === 'grass' || biome === 'meadow') {
      if (r < 0.10) objects.push({ wx, wy, type: 'oak' })
      else if (r < 0.17) objects.push({ wx, wy, type: 'birch' })
      else if (r < 0.24) objects.push({ wx, wy, type: 'bush' })
      else if (r < 0.30) objects.push({ wx, wy, type: 'rock' })
      else if (r < 0.42 && biome === 'meadow') objects.push({ wx, wy, type: seed > 0.6 ? 'flower_pink' : seed > 0.3 ? 'flower_yellow' : 'flower_purple' })
      else if (r < 0.47) objects.push({ wx, wy, type: 'berry' })
      else if (r < 0.55) objects.push({ wx, wy, type: 'tall_grass' })
      else if (r < 0.60) objects.push({ wx, wy, type: 'fern' })
    } else if (biome === 'sand') {
      if (r < 0.10) objects.push({ wx, wy, type: 'rock' })
      else if (r < 0.20) objects.push({ wx, wy, type: 'reed' })
      else if (r < 0.28) objects.push({ wx, wy, type: 'dead_tree' })
      else if (r < 0.33) objects.push({ wx, wy, type: 'log' })
    } else if (biome === 'mountain') {
      if (r < 0.18) objects.push({ wx, wy, type: 'rock' })
      else if (r < 0.32) objects.push({ wx, wy, type: 'big_rock' })
      else if (r < 0.40) objects.push({ wx, wy, type: 'pine' })
      else if (r < 0.44) objects.push({ wx, wy, type: 'dead_tree' })
    } else if (biome === 'snow') {
      if (r < 0.18) objects.push({ wx, wy, type: 'snow_pine' })
      else if (r < 0.28) objects.push({ wx, wy, type: 'snow_mound' })
      else if (r < 0.36) objects.push({ wx, wy, type: 'icicle_rock' })
      else if (r < 0.42) objects.push({ wx, wy, type: 'rock' })
    }
  }

  return objects
}

// ── Collectible items (rarer, specific positions) ───────────────────
export type ItemType = 'stick' | 'stone' | 'flower' | 'crystal' | 'old_book' | 'figurine' | 'feather' | 'herb' | 'clay' | 'berry_item'

export interface WorldItem {
  wx: number
  wy: number
  type: ItemType
  id: string
}

export function getChunkItems(cx: number, cy: number): WorldItem[] {
  const items: WorldItem[] = []
  const CHUNK = 16

  // 12 items per chunk (was 6)
  for (let i = 0; i < 12; i++) {
    const seed = hash2D(cx * 443 + i * 59, cy * 557 + i * 67)
    const seed2 = hash2D(cx * 661 + i * 71, cy * 773 + i * 83)
    const tx = Math.floor(seed * CHUNK)
    const ty = Math.floor(seed2 * CHUNK)
    const wx = cx * CHUNK + tx
    const wy = cy * CHUNK + ty
    const biome = getBiome(wx, wy)

    if (biome === 'water') continue

    const r = hash2D(wx * 13, wy * 19)
    let type: ItemType | null = null

    if (r < 0.18) type = 'stick'
    else if (r < 0.32) type = 'stone'
    else if (r < 0.44 && (biome === 'meadow' || biome === 'grass')) type = 'flower'
    else if (r < 0.50 && biome === 'mountain') type = 'crystal'
    else if (r < 0.56 && (biome === 'forest' || biome === 'meadow')) type = 'herb'
    else if (r < 0.62 && biome === 'sand') type = 'clay'
    else if (r < 0.66 && (biome === 'forest' || biome === 'meadow')) type = 'berry_item'
    else if (r < 0.69) type = 'old_book'
    else if (r < 0.72) type = 'figurine'
    else if (r < 0.76 && biome === 'forest') type = 'feather'

    if (type) {
      items.push({ wx, wy, type, id: `${wx},${wy}` })
    }
  }

  return items
}

// ── Water animation helper ──────────────────────────────────────────
export function isWater(wx: number, wy: number): boolean {
  return getBiome(wx, wy) === 'water'
}

export function isWalkable(wx: number, wy: number): boolean {
  return getBiome(wx, wy) !== 'water'
}
