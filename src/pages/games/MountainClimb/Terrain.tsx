import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { type ClimbPreset } from './Scene'

// ── Path math (exported for Climber + Camera) ──────────────────────
// pathX: how the climbing route sways left/right
export function pathX(y: number): number {
  return Math.sin(y * 0.04) * 5 + Math.sin(y * 0.015) * 3
}

export function pathTangent(y: number): number {
  return Math.cos(y * 0.04) * 0.04 * 5 + Math.cos(y * 0.015) * 0.015 * 3
}

// ── Constants ────────────────────────────────────────────────────────
const ROUTE_HALF = 3
const SEG_LEN = 2
const SEG_COUNT = 80
const BELOW = 20
const PERIOD = SEG_COUNT * SEG_LEN // 160
const WALL_Z = -1.5

// Object counts
const LEDGE_COUNT = 60
const SNOW_PATCH_COUNT = 80
const MOSS_PATCH_COUNT = 70
const ROCK_PROTRUSION_COUNT = 120
const ICICLE_COUNT = 50
const FLOWER_COUNT = 80

// ── Helper: wrapping (Y-axis) ───────────────────────────────────────
function wrap(rawY: number, py: number): number {
  return (((rawY - py) % PERIOD) + PERIOD) % PERIOD - PERIOD / 2
}

// ── Helper: create vertical strip geometry ──────────────────────────
function createStripGeo(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry()
  const vertCount = (SEG_COUNT + 1) * 2
  const positions = new Float32Array(vertCount * 3)
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const indices: number[] = []
  for (let i = 0; i < SEG_COUNT; i++) {
    const b = i * 2
    indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
  }
  geo.setIndex(indices)
  return geo
}

// Update strip along Y-axis (vertical wall)
function updateWallGeo(
  geo: THREE.BufferGeometry,
  py: number,
  leftOff: number,
  rightOff: number,
  z: number
) {
  const posAttr = geo.attributes.position as THREE.BufferAttribute
  const arr = posAttr.array as Float32Array
  for (let i = 0; i <= SEG_COUNT; i++) {
    const localY = -BELOW + i * SEG_LEN
    const worldY = py + localY
    const cx = pathX(worldY)
    const depthVar = Math.sin(worldY * 0.05) * 0.4
    const idx = i * 6
    arr[idx] = cx + leftOff
    arr[idx + 1] = localY
    arr[idx + 2] = z + depthVar
    arr[idx + 3] = cx + rightOff
    arr[idx + 4] = localY
    arr[idx + 5] = z + depthVar
  }
  posAttr.needsUpdate = true
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
}

// ── Scatter helper (vertical distribution) ──────────────────────────
interface ScatterItem {
  yOff: number
  xOff: number
  zOff: number
  scale: number
  rotY: number
  variant: number
}

function generateScatter(
  count: number,
  minDistX: number,
  maxDistX: number,
  zBase: number,
  zRange: number,
  variants: number
): ScatterItem[] {
  return Array.from({ length: count }, (_, i) => {
    const side = i % 2 === 0 ? 1 : -1
    const dist = minDistX + Math.random() * (maxDistX - minDistX)
    return {
      yOff: -(i / count) * PERIOD,
      xOff: side * dist,
      zOff: zBase + Math.random() * zRange,
      scale: 0.5 + Math.random() * 0.8,
      rotY: Math.random() * Math.PI * 2,
      variant: i % variants,
    }
  })
}

// ── Cliff face (main mountain wall) ─────────────────────────────────
function CliffFace({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: ClimbPreset
}) {
  const geo = useMemo(() => createStripGeo(), [])

  useFrame(() => {
    updateWallGeo(geo, progressRef.current, -15, 15, WALL_Z)
  })

  return (
    <mesh geometry={geo} frustumCulled={false} receiveShadow>
      <meshLambertMaterial color={preset.wallColor} flatShading />
    </mesh>
  )
}

// ── Climbing route (lighter strip on wall) ──────────────────────────
function ClimbingRoute({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: ClimbPreset
}) {
  const geo = useMemo(() => createStripGeo(), [])

  useFrame(() => {
    updateWallGeo(geo, progressRef.current, -ROUTE_HALF, ROUTE_HALF, WALL_Z + 0.05)
  })

  return (
    <mesh geometry={geo} frustumCulled={false}>
      <meshLambertMaterial color={preset.rockColor} flatShading />
    </mesh>
  )
}

// ── Rope line (thin strip along climbing path center) ───────────────
function RopeLine({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>
}) {
  const geo = useMemo(() => createStripGeo(), [])

  useFrame(() => {
    updateWallGeo(geo, progressRef.current, -0.03, 0.03, WALL_Z + 0.1)
  })

  return (
    <mesh geometry={geo} frustumCulled={false}>
      <meshBasicMaterial color="#c8a050" transparent opacity={0.7} />
    </mesh>
  )
}

// ── Ledges (horizontal rock shelves protruding from wall) ───────────
function Ledges({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: ClimbPreset
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(
    () =>
      Array.from({ length: LEDGE_COUNT }, (_, i) => {
        const side = i % 2 === 0 ? 1 : -1
        return {
          yOff: -(i / LEDGE_COUNT) * PERIOD,
          xOff: side * (1 + Math.random() * 6),
          width: 0.8 + Math.random() * 1.5,
          depth: 0.3 + Math.random() * 0.6,
        }
      }),
    []
  )

  useFrame(() => {
    if (!meshRef.current) return
    const py = progressRef.current

    data.forEach((l, i) => {
      const localY = wrap(l.yOff, py)
      const worldY = py + localY
      const x = pathX(worldY) + l.xOff
      const depthVar = Math.sin(worldY * 0.05) * 0.4
      dummy.position.set(x, localY, WALL_Z + depthVar + l.depth * 0.5 + 0.1)
      dummy.scale.set(l.width, 0.15, l.depth)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, LEDGE_COUNT]} castShadow frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshLambertMaterial color={preset.ledgeColor} flatShading />
    </instancedMesh>
  )
}

// ── Rock protrusions (bumpy wall surface) ───────────────────────────
function RockProtrusions({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(ROCK_PROTRUSION_COUNT, 0.5, 12, WALL_Z + 0.1, 0.5, 3), [])

  useFrame(() => {
    if (!meshRef.current) return
    const py = progressRef.current

    data.forEach((r, i) => {
      const localY = wrap(r.yOff, py)
      const worldY = py + localY
      const x = pathX(worldY) + r.xOff
      dummy.position.set(x, localY, r.zOff)
      dummy.scale.set(r.scale * 0.5, r.scale * 0.4, r.scale * 0.3)
      dummy.rotation.set(r.rotY * 0.5, r.rotY, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, ROCK_PROTRUSION_COUNT]} frustumCulled={false}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshLambertMaterial color="#6a6058" flatShading />
    </instancedMesh>
  )
}

// ── Snow patches (white patches on wall) ────────────────────────────
function SnowPatches({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(SNOW_PATCH_COUNT, 1, 10, WALL_Z + 0.08, 0.15, 3), [])

  useFrame(() => {
    if (!meshRef.current) return
    const py = progressRef.current

    data.forEach((s, i) => {
      const localY = wrap(s.yOff, py)
      const worldY = py + localY
      const x = pathX(worldY) + s.xOff
      dummy.position.set(x, localY, s.zOff)
      dummy.scale.set(s.scale * 1.2, s.scale * 0.8, s.scale * 0.15)
      dummy.rotation.set(0, s.rotY, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, SNOW_PATCH_COUNT]} frustumCulled={false}>
      <sphereGeometry args={[1, 5, 3, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshLambertMaterial color="#e8eef5" flatShading />
    </instancedMesh>
  )
}

// ── Moss / grass patches (green on wall) ────────────────────────────
function MossPatches({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(MOSS_PATCH_COUNT, 1, 8, WALL_Z + 0.06, 0.1, 4), [])

  useFrame(() => {
    if (!meshRef.current) return
    const py = progressRef.current

    data.forEach((m, i) => {
      const localY = wrap(m.yOff, py)
      const worldY = py + localY
      const x = pathX(worldY) + m.xOff
      dummy.position.set(x, localY, m.zOff)
      dummy.scale.set(m.scale * 0.8, m.scale * 0.5, m.scale * 0.1)
      dummy.rotation.set(0, m.rotY, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MOSS_PATCH_COUNT]} frustumCulled={false}>
      <sphereGeometry args={[1, 4, 3]} />
      <meshLambertMaterial color="#4a7a3a" flatShading />
    </instancedMesh>
  )
}

// ── Icicles (hanging down from ledges/overhangs) ────────────────────
function Icicles({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(ICICLE_COUNT, 1, 10, WALL_Z + 0.2, 0.3, 3), [])

  useFrame(() => {
    if (!meshRef.current) return
    const py = progressRef.current

    data.forEach((ic, i) => {
      const localY = wrap(ic.yOff, py)
      const worldY = py + localY
      const x = pathX(worldY) + ic.xOff
      const h = 0.2 + ic.scale * 0.3
      dummy.position.set(x, localY - h * 0.5, ic.zOff)
      dummy.scale.set(ic.scale * 0.15, h / 0.4, ic.scale * 0.15)
      dummy.rotation.set(Math.PI, 0, 0) // point downward
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, ICICLE_COUNT]} frustumCulled={false}>
      <coneGeometry args={[0.15, 0.8, 4]} />
      <meshStandardMaterial color="#b0d0ee" roughness={0.1} metalness={0.2} transparent opacity={0.7} />
    </instancedMesh>
  )
}

// ── Flowers (small colored clusters on the wall) ────────────────────
const FLOWER_COLORS = ['#ff6b8a', '#ffb347', '#da70d6', '#6bb3ff', '#fff44f']

function Flowers({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: ClimbPreset
}) {
  const refs = useRef<(THREE.InstancedMesh | null)[]>([])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const perColor = Math.ceil(FLOWER_COUNT / FLOWER_COLORS.length)

  const data = useMemo(
    () =>
      FLOWER_COLORS.map((_, ci) =>
        Array.from({ length: perColor }, (_, i) => ({
          yOff: -((i + ci * perColor) / (perColor * FLOWER_COLORS.length)) * PERIOD,
          xOff: ((i + ci) % 2 === 0 ? 1 : -1) * (2 + Math.random() * 8),
          zOff: WALL_Z + 0.1 + Math.random() * 0.2,
          scale: 0.04 + Math.random() * 0.05,
        }))
      ),
    []
  )

  useFrame(() => {
    const py = progressRef.current

    data.forEach((group, ci) => {
      const mesh = refs.current[ci]
      if (!mesh) return

      group.forEach((f, i) => {
        const localY = wrap(f.yOff, py)
        const worldY = py + localY
        const x = pathX(worldY) + f.xOff
        dummy.position.set(x, localY, f.zOff)
        dummy.scale.setScalar(f.scale / 0.06)
        dummy.rotation.set(0, 0, 0)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    })
  })

  const opacity = preset.starsVisible ? 0.3 : 1.0

  return (
    <>
      {FLOWER_COLORS.map((color, ci) => (
        <instancedMesh
          key={ci}
          ref={(el) => { refs.current[ci] = el }}
          args={[undefined, undefined, perColor]}
          frustumCulled={false}
        >
          <sphereGeometry args={[0.06, 5, 4]} />
          <meshLambertMaterial color={color} transparent opacity={opacity} flatShading />
        </instancedMesh>
      ))}
    </>
  )
}

// ── Terrain (default export) ────────────────────────────────────────
interface TerrainProps {
  progressRef: React.MutableRefObject<number>
  preset: ClimbPreset
}

export default function Terrain({ progressRef, preset }: TerrainProps) {
  return (
    <group>
      <CliffFace progressRef={progressRef} preset={preset} />
      <ClimbingRoute progressRef={progressRef} preset={preset} />
      <RopeLine progressRef={progressRef} />
      <Ledges progressRef={progressRef} preset={preset} />
      <RockProtrusions progressRef={progressRef} />
      <SnowPatches progressRef={progressRef} />
      <MossPatches progressRef={progressRef} />
      <Icicles progressRef={progressRef} />
      <Flowers progressRef={progressRef} preset={preset} />
    </group>
  )
}
