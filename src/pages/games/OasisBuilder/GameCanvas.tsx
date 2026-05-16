import { useEffect, useRef } from 'react'
import { type TimeOfDay } from '../../../types/timeOfDay'
import { getBiome, getTileColor, getChunkObjects, getChunkItems, isWalkable, type WorldObj, type WorldItem } from './world'
import { getSprite, getSpriteSize } from './sprites'

// ── Constants ────────────────────────────────────────────────────────
const NATIVE_W = 384
const NATIVE_H = 216
const TILE = 16
const VIEW_PAD = 2

interface Props {
  isAuto: boolean
  timeOfDay: TimeOfDay
}

// ── Day/night overlays ──────────────────────────────────────────────
const OVERLAYS: Record<TimeOfDay, { color: string; alpha: number }> = {
  sunrise: { color: '255,180,100', alpha: 0.12 },
  day:     { color: '0,0,0', alpha: 0 },
  sunset:  { color: '255,100,50', alpha: 0.18 },
  night:   { color: '10,15,40', alpha: 0.45 },
}

// ── Camp item types ─────────────────────────────────────────────────
type CampType = 'campfire' | 'tent' | 'bench' | 'lantern' | 'stew_pot' | 'hammock'
interface CampItem { wx: number; wy: number; type: CampType }

// ── Crafting recipes ────────────────────────────────────────────────
interface Recipe {
  label: string
  type: CampType
  cost: Record<string, number>
}

const RECIPES: Recipe[] = [
  { label: 'campfire',  type: 'campfire',  cost: { stick: 3, stone: 2 } },
  { label: 'tent',      type: 'tent',      cost: { stick: 5, feather: 2 } },
  { label: 'bench',     type: 'bench',     cost: { stick: 4, stone: 1 } },
  { label: 'lantern',   type: 'lantern',   cost: { stone: 2, crystal: 1 } },
  { label: 'stew pot',  type: 'stew_pot',  cost: { clay: 2, stone: 2, herb: 1 } },
  { label: 'hammock',   type: 'hammock',   cost: { stick: 4, flower: 3 } },
]

// ── Zen mode activities ─────────────────────────────────────────────
type ZenActivity = 'sitting' | 'guitar' | 'cooking' | 'reading' | 'stargazing'

// ── Item display names + icons ──────────────────────────────────────
const ITEM_ICONS: Record<string, string> = {
  stick: 'stk', stone: 'stn', flower: 'flw', crystal: 'cry',
  herb: 'hrb', clay: 'cly', berry_item: 'bry', old_book: 'bk',
  figurine: 'fig', feather: 'fth',
}

export default function GameCanvas({ isAuto, timeOfDay }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef({
    // Player
    px: 0 * TILE,
    py: 95 * TILE,
    dir: 0 as 0 | 1 | 2 | 3,
    walkFrame: 0,
    walkTimer: 0,
    moving: false,
    // Camera
    cx: 0 * TILE - NATIVE_W / 2,
    cy: 95 * TILE - NATIVE_H / 2,
    // Input
    keys: { up: false, down: false, left: false, right: false, place: false },
    // Inventory
    inventory: new Map<string, number>(),
    // Camp
    campItems: [] as CampItem[],
    selectedRecipe: 0,
    // Chunk cache
    objCache: new Map<string, WorldObj[]>(),
    itemCache: new Map<string, WorldItem[]>(),
    collected: new Set<string>(),
    // Zen
    zenActivity: 'sitting' as ZenActivity,
    zenTimer: 0,
    zenTargetX: 0,
    zenTargetY: 0,
    zenSettled: false,
    // Animation
    time: 0,
    fireFrame: 0,
    // Notification
    notification: '',
    notifTimer: 0,
    // Collect animation
    collectAnim: [] as { x: number; y: number; label: string; t: number }[],
  })

  // ── Input handlers ────────────────────────────────────────────────
  useEffect(() => {
    const s = stateRef.current
    function onDown(e: KeyboardEvent) {
      if (e.key === 'z' || e.key === 'Z' || e.key === 'Escape') return
      const k = e.key.toLowerCase()
      if (k === 'w' || e.key === 'ArrowUp') s.keys.up = true
      if (k === 's' || e.key === 'ArrowDown') s.keys.down = true
      if (k === 'a' || e.key === 'ArrowLeft') s.keys.left = true
      if (k === 'd' || e.key === 'ArrowRight') s.keys.right = true
      if (k === 'e' || k === ' ') s.keys.place = true
      if (k === '1') s.selectedRecipe = 0
      if (k === '2') s.selectedRecipe = 1
      if (k === '3') s.selectedRecipe = 2
      if (k === '4') s.selectedRecipe = 3
      if (k === '5') s.selectedRecipe = 4
      if (k === '6') s.selectedRecipe = 5
      // Q to cycle recipes
      if (k === 'q') s.selectedRecipe = (s.selectedRecipe + 1) % RECIPES.length
    }
    function onUp(e: KeyboardEvent) {
      const k = e.key.toLowerCase()
      if (k === 'w' || e.key === 'ArrowUp') s.keys.up = false
      if (k === 's' || e.key === 'ArrowDown') s.keys.down = false
      if (k === 'a' || e.key === 'ArrowLeft') s.keys.left = false
      if (k === 'd' || e.key === 'ArrowRight') s.keys.right = false
      if (k === 'e' || k === ' ') s.keys.place = false
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
    }
  }, [])

  // ── Main game loop ────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingEnabled = false

    let rafId = 0
    let lastTime = 0

    function getObjects(cx: number, cy: number): WorldObj[] {
      const key = `${cx},${cy}`
      const s = stateRef.current
      if (!s.objCache.has(key)) {
        s.objCache.set(key, getChunkObjects(cx, cy))
      }
      return s.objCache.get(key)!
    }

    function getItems(cx: number, cy: number): WorldItem[] {
      const key = `${cx},${cy}`
      const s = stateRef.current
      if (!s.itemCache.has(key)) {
        s.itemCache.set(key, getChunkItems(cx, cy))
      }
      return s.itemCache.get(key)!
    }

    function canAfford(recipe: Recipe, inv: Map<string, number>): boolean {
      for (const [item, need] of Object.entries(recipe.cost)) {
        if ((inv.get(item) || 0) < need) return false
      }
      return true
    }

    function spendResources(recipe: Recipe, inv: Map<string, number>) {
      for (const [item, need] of Object.entries(recipe.cost)) {
        inv.set(item, (inv.get(item) || 0) - need)
        if (inv.get(item)! <= 0) inv.delete(item)
      }
    }

    function loop(time: number) {
      const dt = Math.min((time - lastTime) / 1000, 0.05)
      lastTime = time
      const s = stateRef.current
      s.time += dt

      // ── Update ──────────────────────────────────────────────
      const speed = 48
      s.moving = false

      if (isAuto) {
        updateZen(s, dt)
      } else {
        // Manual movement
        let dx = 0, dy = 0
        if (s.keys.up) { dy = -1; s.dir = 3 }
        if (s.keys.down) { dy = 1; s.dir = 0 }
        if (s.keys.left) { dx = -1; s.dir = 1 }
        if (s.keys.right) { dx = 1; s.dir = 2 }
        if (dx !== 0 || dy !== 0) {
          const len = Math.sqrt(dx * dx + dy * dy)
          dx /= len; dy /= len
          const nx = s.px + dx * speed * dt
          const ny = s.py + dy * speed * dt
          const twx = Math.floor(nx / TILE)
          const twy = Math.floor(ny / TILE)
          if (isWalkable(twx, twy) && isWalkable(twx + 1, twy) && isWalkable(twx, twy + 1)) {
            s.px = nx
            s.py = ny
          }
          s.moving = true
        }

        // Place camp item (crafting)
        if (s.keys.place) {
          s.keys.place = false
          const twx = Math.floor(s.px / TILE)
          const twy = Math.floor(s.py / TILE)
          const recipe = RECIPES[s.selectedRecipe]

          if (isWalkable(twx, twy)) {
            const exists = s.campItems.some(c => c.wx === twx && c.wy === twy)
            if (exists) {
              s.notification = 'something already here'
              s.notifTimer = 2
            } else if (!canAfford(recipe, s.inventory)) {
              // Show what's needed
              const needed = Object.entries(recipe.cost)
                .map(([k, v]) => `${v}${ITEM_ICONS[k] || k}`)
                .join(' ')
              s.notification = `need: ${needed}`
              s.notifTimer = 2.5
            } else {
              spendResources(recipe, s.inventory)
              s.campItems.push({ wx: twx, wy: twy, type: recipe.type })
              s.notification = `built ${recipe.label}!`
              s.notifTimer = 2
            }
          }
        }
      }

      // Walk animation
      if (s.moving) {
        s.walkTimer += dt
        if (s.walkTimer > 0.25) {
          s.walkTimer = 0
          s.walkFrame = (s.walkFrame + 1) % 2
        }
      } else {
        s.walkFrame = 0
        s.walkTimer = 0
      }

      // Fire animation
      s.fireFrame = Math.floor(s.time * 3) % 2

      // Notification timer
      if (s.notifTimer > 0) s.notifTimer -= dt

      // Collect animation timer
      s.collectAnim = s.collectAnim.filter(a => { a.t -= dt; return a.t > 0 })

      // Collect items
      const ptx = Math.floor(s.px / TILE)
      const pty = Math.floor(s.py / TILE)
      for (let ccx = Math.floor(ptx / 16) - 1; ccx <= Math.floor(ptx / 16) + 1; ccx++) {
        for (let ccy = Math.floor(pty / 16) - 1; ccy <= Math.floor(pty / 16) + 1; ccy++) {
          const items = getItems(ccx, ccy)
          for (const item of items) {
            if (s.collected.has(item.id)) continue
            const dist = Math.abs(item.wx - ptx) + Math.abs(item.wy - pty)
            if (dist <= 1) {
              s.collected.add(item.id)
              const count = s.inventory.get(item.type) || 0
              s.inventory.set(item.type, count + 1)
              // Collect animation
              const asx = Math.floor(item.wx * TILE - s.cx)
              const asy = Math.floor(item.wy * TILE - s.cy)
              s.collectAnim.push({ x: asx, y: asy, label: `+1 ${ITEM_ICONS[item.type] || item.type}`, t: 1.2 })
            }
          }
        }
      }

      // Camera follow (smooth)
      const targetCx = s.px - NATIVE_W / 2
      const targetCy = s.py - NATIVE_H / 2
      s.cx += (targetCx - s.cx) * Math.min(dt * 5, 1)
      s.cy += (targetCy - s.cy) * Math.min(dt * 5, 1)

      // ── Render ──────────────────────────────────────────────
      ctx.clearRect(0, 0, NATIVE_W, NATIVE_H)

      // Tile range
      const startTx = Math.floor(s.cx / TILE) - VIEW_PAD
      const startTy = Math.floor(s.cy / TILE) - VIEW_PAD
      const endTx = startTx + Math.ceil(NATIVE_W / TILE) + VIEW_PAD * 2
      const endTy = startTy + Math.ceil(NATIVE_H / TILE) + VIEW_PAD * 2

      // Draw ground tiles
      for (let ty = startTy; ty <= endTy; ty++) {
        for (let tx = startTx; tx <= endTx; tx++) {
          const screenX = Math.floor(tx * TILE - s.cx)
          const screenY = Math.floor(ty * TILE - s.cy)
          const biome = getBiome(tx, ty)
          const color = getTileColor(tx, ty, biome)
          ctx.fillStyle = color
          ctx.fillRect(screenX, screenY, TILE, TILE)

          // Water shimmer
          if (biome === 'water') {
            const shimmer = Math.sin(s.time * 2 + tx * 0.5 + ty * 0.7) * 0.15
            ctx.fillStyle = `rgba(255,255,255,${0.05 + shimmer * 0.05})`
            ctx.fillRect(screenX, screenY, TILE, TILE)
          }
        }
      }

      // Collect all drawable objects for depth sorting
      interface Drawable { sx: number; sy: number; sprite: string; frame: number; sortY: number; flip?: boolean }
      const drawables: Drawable[] = []

      // World objects
      for (let ccx = Math.floor(startTx / 16) - 1; ccx <= Math.floor(endTx / 16) + 1; ccx++) {
        for (let ccy = Math.floor(startTy / 16) - 1; ccy <= Math.floor(endTy / 16) + 1; ccy++) {
          const objs = getObjects(ccx, ccy)
          for (const obj of objs) {
            const size = getSpriteSize(obj.type)
            const sx = Math.floor(obj.wx * TILE - s.cx - size.w / 2 + TILE / 2)
            const sy = Math.floor(obj.wy * TILE - s.cy - size.h + TILE)
            drawables.push({ sx, sy, sprite: obj.type, frame: 0, sortY: obj.wy * TILE })
          }

          // Collectible items
          const items = getItems(ccx, ccy)
          for (const item of items) {
            if (s.collected.has(item.id)) continue
            const size = getSpriteSize(item.type)
            const bob = Math.sin(s.time * 3 + item.wx + item.wy) * 1.5
            const sx = Math.floor(item.wx * TILE - s.cx - size.w / 2 + TILE / 2)
            const sy = Math.floor(item.wy * TILE - s.cy - size.h + TILE / 2 + bob)
            drawables.push({ sx, sy, sprite: item.type, frame: 0, sortY: item.wy * TILE })
          }
        }
      }

      // Camp items
      for (const camp of s.campItems) {
        const size = getSpriteSize(camp.type)
        const sx = Math.floor(camp.wx * TILE - s.cx - size.w / 2 + TILE / 2)
        const sy = Math.floor(camp.wy * TILE - s.cy - size.h + TILE)
        const frame = camp.type === 'campfire' ? s.fireFrame : 0
        drawables.push({ sx, sy, sprite: camp.type, frame, sortY: camp.wy * TILE })
      }

      // Campfire/lantern glow (drawn before sprites, on ground)
      for (const camp of s.campItems) {
        if (camp.type === 'campfire') {
          const glowR = 28 + Math.sin(s.time * 4) * 5
          const gx = Math.floor(camp.wx * TILE - s.cx + TILE / 2)
          const gy = Math.floor(camp.wy * TILE - s.cy)
          const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, glowR)
          grad.addColorStop(0, 'rgba(255,180,50,0.18)')
          grad.addColorStop(0.5, 'rgba(255,120,30,0.08)')
          grad.addColorStop(1, 'rgba(255,80,20,0)')
          ctx.fillStyle = grad
          ctx.fillRect(gx - glowR, gy - glowR, glowR * 2, glowR * 2)
        }
        if (camp.type === 'lantern') {
          const glowR = 18 + Math.sin(s.time * 3 + 1) * 3
          const gx = Math.floor(camp.wx * TILE - s.cx + TILE / 2)
          const gy = Math.floor(camp.wy * TILE - s.cy)
          const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, glowR)
          grad.addColorStop(0, 'rgba(255,220,100,0.15)')
          grad.addColorStop(1, 'rgba(255,200,80,0)')
          ctx.fillStyle = grad
          ctx.fillRect(gx - glowR, gy - glowR, glowR * 2, glowR * 2)
        }
      }

      // Player sprite
      let playerSprite = 'player_down'
      let playerFrame = s.walkFrame
      let playerFlip = false

      if (isAuto && s.zenSettled) {
        // Zen activity sprites
        if (s.zenActivity === 'guitar') playerSprite = 'player_guitar'
        else if (s.zenActivity === 'cooking') playerSprite = 'player_cook'
        else if (s.zenActivity === 'reading') playerSprite = 'player_read'
        else if (s.zenActivity === 'stargazing') playerSprite = 'player_stargaze'
        else playerSprite = 'player_sit'
        playerFrame = 0
      } else {
        if (s.dir === 3) { playerSprite = 'player_up'; playerFrame = 0 }
        else if (s.dir === 1) playerSprite = 'player_left'
        else if (s.dir === 2) { playerSprite = 'player_left'; playerFlip = true }
      }

      const pSize = getSpriteSize(playerSprite)
      const psx = Math.floor(s.px - s.cx - pSize.w / 2)
      const psy = Math.floor(s.py - s.cy - pSize.h + 4)
      drawables.push({ sx: psx, sy: psy, sprite: playerSprite, frame: playerFrame, sortY: s.py, flip: playerFlip })

      // Sort by Y for depth
      drawables.sort((a, b) => a.sortY - b.sortY)

      // Draw all
      for (const d of drawables) {
        const spr = getSprite(d.sprite, d.frame)
        if (d.flip) {
          ctx.save()
          ctx.scale(-1, 1)
          ctx.drawImage(spr, -d.sx - spr.width, d.sy)
          ctx.restore()
        } else {
          ctx.drawImage(spr, d.sx, d.sy)
        }
      }

      // ── Day/night overlay ─────────────────────────────────
      const ov = OVERLAYS[timeOfDay]
      if (ov.alpha > 0) {
        ctx.fillStyle = `rgba(${ov.color},${ov.alpha})`
        ctx.fillRect(0, 0, NATIVE_W, NATIVE_H)
      }

      // Night: firefly particles
      if (timeOfDay === 'night') {
        for (let i = 0; i < 25; i++) {
          const fx = ((Math.sin(s.time * 0.3 + i * 4.7) * 0.5 + 0.5) * NATIVE_W) | 0
          const fy = ((Math.sin(s.time * 0.4 + i * 3.1) * 0.5 + 0.5) * NATIVE_H) | 0
          const a = 0.3 + Math.sin(s.time * 2 + i) * 0.2
          ctx.fillStyle = `rgba(200,255,100,${a})`
          ctx.fillRect(fx, fy, 1, 1)
        }
      }

      // Stars at night
      if (timeOfDay === 'night') {
        for (let i = 0; i < 40; i++) {
          const sx2 = ((Math.sin(i * 7.3 + 0.5) * 0.5 + 0.5) * NATIVE_W) | 0
          const sy2 = ((Math.sin(i * 11.7 + 2.3) * 0.3 + 0.15) * NATIVE_H) | 0
          const twinkle = 0.15 + Math.sin(s.time * 1.5 + i * 2.7) * 0.12
          ctx.fillStyle = `rgba(255,255,255,${twinkle})`
          ctx.fillRect(sx2, sy2, 1, 1)
        }
      }

      // ── Collect animations (floating text) ────────────────
      for (const anim of s.collectAnim) {
        const alpha = Math.min(anim.t, 0.6) / 0.6
        const yOff = (1.2 - anim.t) * 12
        ctx.fillStyle = `rgba(255,255,200,${alpha * 0.9})`
        ctx.font = '6px monospace'
        ctx.fillText(anim.label, anim.x, anim.y - yOff)
      }

      // ── Notification ──────────────────────────────────────
      if (s.notifTimer > 0 && !isAuto) {
        const alpha = Math.min(s.notifTimer, 1)
        ctx.fillStyle = `rgba(0,0,0,${0.5 * alpha})`
        const nw = ctx.measureText(s.notification).width + 8
        ctx.fillRect(NATIVE_W / 2 - nw / 2, NATIVE_H / 2 - 20, nw, 12)
        ctx.fillStyle = `rgba(255,240,200,${alpha})`
        ctx.font = '7px monospace'
        ctx.textAlign = 'center'
        ctx.fillText(s.notification, NATIVE_W / 2, NATIVE_H / 2 - 11)
        ctx.textAlign = 'left'
      }

      // ── Inventory HUD (left side, compact) ────────────────
      if (!isAuto && s.inventory.size > 0) {
        const invY = 16
        const invH = s.inventory.size * 9 + 6
        ctx.fillStyle = 'rgba(0,0,0,0.45)'
        roundRect(ctx, 2, invY, 52, invH, 2)
        ctx.fill()
        // Title
        ctx.fillStyle = '#c0b898'
        ctx.font = 'bold 6px monospace'
        ctx.fillText('ITEMS', 5, invY + 7)
        let yi = 0
        s.inventory.forEach((count, type) => {
          const icon = ITEM_ICONS[type] || type.slice(0, 3)
          ctx.fillStyle = '#e0d8c8'
          ctx.font = '6px monospace'
          ctx.fillText(`${icon}`, 5, invY + 16 + yi * 9)
          ctx.fillStyle = '#f0e8c0'
          ctx.fillText(`×${count}`, 28, invY + 16 + yi * 9)
          yi++
        })
      }

      // ── Build bar (bottom) ────────────────────────────────
      if (!isAuto) {
        const barY = NATIVE_H - 22
        const barW = RECIPES.length * 50 + 4
        const barX = NATIVE_W / 2 - barW / 2
        ctx.fillStyle = 'rgba(0,0,0,0.45)'
        roundRect(ctx, barX, barY, barW, 20, 2)
        ctx.fill()

        for (let ri = 0; ri < RECIPES.length; ri++) {
          const recipe = RECIPES[ri]
          const rx = barX + 3 + ri * 50
          const isSel = ri === s.selectedRecipe
          const afford = canAfford(recipe, s.inventory)

          // Selection highlight
          if (isSel) {
            ctx.fillStyle = 'rgba(255,220,120,0.2)'
            roundRect(ctx, rx - 1, barY + 1, 49, 18, 1)
            ctx.fill()
          }

          // Sprite preview (tiny)
          const spr = getSprite(recipe.type, 0)
          const previewScale = Math.min(10 / spr.width, 10 / spr.height)
          const pw = spr.width * previewScale
          const ph = spr.height * previewScale
          ctx.drawImage(spr, rx + 1, barY + 10 - ph / 2, pw, ph)

          // Label
          ctx.fillStyle = afford ? (isSel ? '#ffe880' : '#c8c0a0') : '#685848'
          ctx.font = '5px monospace'
          ctx.fillText(recipe.label, rx + 13, barY + 8)

          // Key hint
          ctx.fillStyle = isSel ? '#e0d0a0' : '#807060'
          ctx.font = '5px monospace'
          ctx.fillText(`[${ri + 1}]`, rx + 13, barY + 15)

          // Cost dots
          if (isSel) {
            const costStr = Object.entries(recipe.cost).map(([k, v]) => `${v}${ITEM_ICONS[k] || k}`).join(' ')
            ctx.fillStyle = afford ? '#a0d880' : '#d88080'
            ctx.font = '5px monospace'
            ctx.fillText(costStr, rx + 27, barY + 15)
          }
        }

        // E to build hint
        ctx.fillStyle = '#908878'
        ctx.font = '5px monospace'
        ctx.fillText('[E] build  [Q] cycle', barX, barY - 3)
      }

      // ── Zen activity label ────────────────────────────────
      if (isAuto && s.zenSettled) {
        const label = s.zenActivity === 'guitar' ? '~ playing guitar ~'
          : s.zenActivity === 'cooking' ? '~ cooking stew ~'
          : s.zenActivity === 'reading' ? '~ reading ~'
          : s.zenActivity === 'stargazing' ? '~ stargazing ~'
          : '~ resting ~'
        const alpha = 0.3 + Math.sin(s.time * 0.5) * 0.1
        ctx.fillStyle = `rgba(255,240,200,${alpha})`
        ctx.font = '7px monospace'
        ctx.textAlign = 'center'
        ctx.fillText(label, NATIVE_W / 2, 20)
        ctx.textAlign = 'left'
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [isAuto, timeOfDay])

  return (
    <canvas
      ref={canvasRef}
      width={NATIVE_W}
      height={NATIVE_H}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        imageRendering: 'pixelated',
        background: '#0a1628',
      }}
    />
  )
}

// ── Helpers ──────────────────────────────────────────────────────────
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

// ── Zen mode update ─────────────────────────────────────────────────
function updateZen(
  s: {
    px: number; py: number; dir: number; moving: boolean;
    campItems: CampItem[]; zenActivity: ZenActivity;
    zenTimer: number; zenTargetX: number; zenTargetY: number;
    zenSettled: boolean; time: number;
  },
  dt: number
) {
  // Find nearest campfire
  const campfire = s.campItems.find(c => c.type === 'campfire')

  if (!campfire) {
    // No campfire: just sit and relax wherever we are
    s.moving = false
    s.zenSettled = true
    s.zenActivity = 'sitting'
    return
  }

  const targetX = campfire.wx * TILE + TILE / 2
  const targetY = campfire.wy * TILE + TILE

  if (!s.zenSettled) {
    // Walk toward campfire
    const dx = targetX - s.px
    const dy = targetY - s.py
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (dist > 12) {
      const speed = 36
      s.px += (dx / dist) * speed * dt
      s.py += (dy / dist) * speed * dt
      s.moving = true
      s.dir = Math.abs(dx) > Math.abs(dy)
        ? (dx > 0 ? 2 : 1)
        : (dy > 0 ? 0 : 3)
    } else {
      s.zenSettled = true
      s.px = targetX - 12
      s.py = targetY
      s.dir = 2 // face right (toward fire)
      s.moving = false
      s.zenTimer = 0
      s.zenActivity = 'sitting'
    }
    return
  }

  // Settled: cycle activities every 20 seconds
  s.zenTimer += dt
  if (s.zenTimer > 20) {
    s.zenTimer = 0
    const activities: ZenActivity[] = ['sitting', 'guitar', 'cooking', 'reading', 'stargazing']
    const idx = activities.indexOf(s.zenActivity)
    s.zenActivity = activities[(idx + 1) % activities.length]
  }
  s.moving = false
}
