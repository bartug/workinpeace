import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { type SnowPreset } from './Scene'

// ── Slope math (exported for Skier + Camera) ───────────────────────
export function pathX(z: number): number {
  return Math.sin(z * 0.03) * 8 + Math.sin(z * 0.012) * 4
}

export function pathTangent(z: number): number {
  return Math.cos(z * 0.03) * 0.03 * 8 + Math.cos(z * 0.012) * 0.012 * 4
}

// ── Constants ────────────────────────────────────────────────────────
const SLOPE_HALF = 4
const SEG_LEN = 3
const SEG_COUNT = 90
const BEHIND = 30
const PERIOD = SEG_COUNT * SEG_LEN

// Object counts
const SNOW_PINE_COUNT = 320
const BARE_TREE_COUNT = 100
const MOGUL_COUNT = 180
const SNOW_MOUND_COUNT = 120
const ICE_PATCH_COUNT = 40
const SNOW_DRIFT_COUNT = 80
const ROCK_COUNT = 60

// ── Helper: wrapping ────────────────────────────────────────────────
function wrap(rawZ: number, pz: number): number {
  return (((rawZ - pz) % PERIOD) + PERIOD) % PERIOD - PERIOD / 2
}

// ── Helper: create strip geometry imperatively ──────────────────────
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

function updateStripGeo(
  geo: THREE.BufferGeometry,
  pz: number,
  leftOff: number,
  rightOff: number,
  y: number
) {
  const posAttr = geo.attributes.position as THREE.BufferAttribute
  const arr = posAttr.array as Float32Array
  for (let i = 0; i <= SEG_COUNT; i++) {
    const localZ = BEHIND - i * SEG_LEN
    const worldZ = pz + localZ
    const cx = pathX(worldZ)
    const idx = i * 6
    arr[idx] = cx + leftOff
    arr[idx + 1] = y
    arr[idx + 2] = localZ
    arr[idx + 3] = cx + rightOff
    arr[idx + 4] = y
    arr[idx + 5] = localZ
  }
  posAttr.needsUpdate = true
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
}

// ── Scatter helper ──────────────────────────────────────────────────
interface ScatterItem {
  zOff: number
  xOff: number
  scale: number
  rotY: number
  variant: number
}

function generateScatter(
  count: number,
  minDist: number,
  maxDist: number,
  variants: number
): ScatterItem[] {
  return Array.from({ length: count }, (_, i) => {
    const side = i % 2 === 0 ? 1 : -1
    const dist = minDist + Math.random() * (maxDist - minDist)
    return {
      zOff: -(i / count) * PERIOD,
      xOff: side * dist,
      scale: 0.6 + Math.random() * 0.9,
      rotY: Math.random() * Math.PI * 2,
      variant: i % variants,
    }
  })
}

// ── Slope surface ───────────────────────────────────────────────────
function Slope({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: SnowPreset
}) {
  const geo = useMemo(() => createStripGeo(), [])

  useFrame(() => {
    updateStripGeo(geo, progressRef.current, -SLOPE_HALF, SLOPE_HALF, 0.01)
  })

  return (
    <mesh geometry={geo} frustumCulled={false} receiveShadow>
      <meshLambertMaterial color={preset.slopeColor} flatShading />
    </mesh>
  )
}

// ── Ski tracks (two parallel grooves) ───────────────────────────────
function SkiTracks({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const leftGeo = useMemo(() => createStripGeo(), [])
  const rightGeo = useMemo(() => createStripGeo(), [])

  useFrame(() => {
    const pz = progressRef.current
    updateStripGeo(leftGeo, pz, -0.2, -0.12, 0.02)
    updateStripGeo(rightGeo, pz, 0.12, 0.2, 0.02)
  })

  return (
    <>
      <mesh geometry={leftGeo} frustumCulled={false}>
        <meshLambertMaterial color="#c8d8e8" flatShading />
      </mesh>
      <mesh geometry={rightGeo} frustumCulled={false}>
        <meshLambertMaterial color="#c8d8e8" flatShading />
      </mesh>
    </>
  )
}

// ── Slope edges (packed snow borders) ───────────────────────────────
function SlopeEdges({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const leftGeo = useMemo(() => createStripGeo(), [])
  const rightGeo = useMemo(() => createStripGeo(), [])

  useFrame(() => {
    const pz = progressRef.current
    updateStripGeo(leftGeo, pz, -SLOPE_HALF - 0.5, -SLOPE_HALF, 0.03)
    updateStripGeo(rightGeo, pz, SLOPE_HALF, SLOPE_HALF + 0.5, 0.03)
  })

  return (
    <>
      <mesh geometry={leftGeo} frustumCulled={false}>
        <meshLambertMaterial color="#b0c4d8" flatShading />
      </mesh>
      <mesh geometry={rightGeo} frustumCulled={false}>
        <meshLambertMaterial color="#b0c4d8" flatShading />
      </mesh>
    </>
  )
}

// ── Ground (snow field) ─────────────────────────────────────────────
function Ground({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: SnowPreset
}) {
  const ref = useRef<THREE.Mesh>(null)

  useFrame(() => {
    if (!ref.current) return
    ref.current.position.x = pathX(progressRef.current)
  })

  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -100]} receiveShadow>
      <planeGeometry args={[400, 600]} />
      <meshLambertMaterial color={preset.groundColor} />
    </mesh>
  )
}

// ── Snow pines (cone + snow cap) ────────────────────────────────────
function SnowPines({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: SnowPreset
}) {
  const trunkRef = useRef<THREE.InstancedMesh>(null)
  const canopyRef = useRef<THREE.InstancedMesh>(null)
  const snowCapRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(SNOW_PINE_COUNT, 5, 40, 3), [])

  useFrame(() => {
    if (!trunkRef.current || !canopyRef.current || !snowCapRef.current) return
    const pz = progressRef.current

    data.forEach((t, i) => {
      const wz = wrap(t.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + t.xOff

      // Trunk
      dummy.position.set(x, 0.5 * t.scale, wz)
      dummy.scale.set(t.scale * 0.3, t.scale * 0.8, t.scale * 0.3)
      dummy.rotation.set(0, t.rotY, 0)
      dummy.updateMatrix()
      trunkRef.current!.setMatrixAt(i, dummy.matrix)

      // Canopy
      const heightMul = t.variant === 0 ? 1.4 : t.variant === 1 ? 1.0 : 0.7
      dummy.position.set(x, 1.6 * t.scale * heightMul, wz)
      dummy.scale.set(
        t.scale * (0.7 + t.variant * 0.12),
        t.scale * heightMul * 1.2,
        t.scale * (0.7 + t.variant * 0.12)
      )
      dummy.updateMatrix()
      canopyRef.current!.setMatrixAt(i, dummy.matrix)

      // Snow cap on top
      dummy.position.set(x, 1.6 * t.scale * heightMul + t.scale * heightMul * 0.6, wz)
      dummy.scale.set(
        t.scale * (0.45 + t.variant * 0.08),
        t.scale * heightMul * 0.5,
        t.scale * (0.45 + t.variant * 0.08)
      )
      dummy.updateMatrix()
      snowCapRef.current!.setMatrixAt(i, dummy.matrix)
    })
    trunkRef.current.instanceMatrix.needsUpdate = true
    canopyRef.current.instanceMatrix.needsUpdate = true
    snowCapRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, SNOW_PINE_COUNT]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.08, 0.16, 1.2, 6]} />
        <meshLambertMaterial color="#4a3525" flatShading />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[undefined, undefined, SNOW_PINE_COUNT]} castShadow frustumCulled={false}>
        <coneGeometry args={[1.0, 2.8, 6]} />
        <meshLambertMaterial color={preset.treeColor} flatShading />
      </instancedMesh>
      <instancedMesh ref={snowCapRef} args={[undefined, undefined, SNOW_PINE_COUNT]} castShadow frustumCulled={false}>
        <coneGeometry args={[1.0, 1.8, 6]} />
        <meshLambertMaterial color="#e8eef5" flatShading />
      </instancedMesh>
    </>
  )
}

// ── Bare trees (dead/leafless) ──────────────────────────────────────
function BareTrees({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>
}) {
  const trunkRef = useRef<THREE.InstancedMesh>(null)
  const branchRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(BARE_TREE_COUNT, 5, 30, 3), [])

  useFrame(() => {
    if (!trunkRef.current || !branchRef.current) return
    const pz = progressRef.current

    data.forEach((t, i) => {
      const wz = wrap(t.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + t.xOff

      // Trunk
      const h = 1.4 * t.scale
      dummy.position.set(x, h * 0.5, wz)
      dummy.scale.set(t.scale * 0.2, t.scale, t.scale * 0.2)
      dummy.rotation.set(0, t.rotY, 0)
      dummy.updateMatrix()
      trunkRef.current!.setMatrixAt(i, dummy.matrix)

      // Branch
      const bAngle = t.variant === 0 ? 0.4 : t.variant === 1 ? -0.3 : 0.5
      dummy.position.set(x + Math.sin(t.rotY) * 0.3 * t.scale, h * 0.7, wz + Math.cos(t.rotY) * 0.3 * t.scale)
      dummy.scale.set(t.scale * 0.12, t.scale * 0.5, t.scale * 0.12)
      dummy.rotation.set(0, t.rotY, bAngle)
      dummy.updateMatrix()
      branchRef.current!.setMatrixAt(i, dummy.matrix)
    })
    trunkRef.current.instanceMatrix.needsUpdate = true
    branchRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, BARE_TREE_COUNT]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.06, 0.14, 1.4, 5]} />
        <meshLambertMaterial color="#5a4535" flatShading />
      </instancedMesh>
      <instancedMesh ref={branchRef} args={[undefined, undefined, BARE_TREE_COUNT]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.03, 0.06, 0.8, 4]} />
        <meshLambertMaterial color="#5a4535" flatShading />
      </instancedMesh>
    </>
  )
}

// ── Moguls (snow bumps on slope) ────────────────────────────────────
function Moguls({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: SnowPreset
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(
    () =>
      Array.from({ length: MOGUL_COUNT }, (_, i) => {
        const side = (i % 3 === 0) ? 0 : (i % 2 === 0 ? 1 : -1)
        const dist = side === 0 ? (Math.random() - 0.5) * (SLOPE_HALF * 1.5) : side * (1 + Math.random() * (SLOPE_HALF - 1))
        return {
          zOff: -(i / MOGUL_COUNT) * PERIOD,
          xOff: dist,
          scale: 0.3 + Math.random() * 0.5,
        }
      }),
    []
  )

  useFrame(() => {
    if (!meshRef.current) return
    const pz = progressRef.current

    data.forEach((m, i) => {
      const wz = wrap(m.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + m.xOff
      dummy.position.set(x, m.scale * 0.2, wz)
      dummy.scale.set(m.scale * 1.5, m.scale * 0.6, m.scale * 1.2)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MOGUL_COUNT]} frustumCulled={false}>
      <sphereGeometry args={[1, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshLambertMaterial color={preset.mogulColor} flatShading />
    </instancedMesh>
  )
}

// ── Snow mounds (off-slope) ─────────────────────────────────────────
function SnowMounds({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(SNOW_MOUND_COUNT, 5, 25, 3), [])

  useFrame(() => {
    if (!meshRef.current) return
    const pz = progressRef.current

    data.forEach((m, i) => {
      const wz = wrap(m.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + m.xOff
      dummy.position.set(x, m.scale * 0.15, wz)
      dummy.scale.set(m.scale * 1.2, m.scale * 0.4, m.scale * 0.9)
      dummy.rotation.set(0, m.rotY, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, SNOW_MOUND_COUNT]} frustumCulled={false}>
      <sphereGeometry args={[1, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshLambertMaterial color="#dde6f0" flatShading />
    </instancedMesh>
  )
}

// ── Ice patches (flat shiny discs) ──────────────────────────────────
function IcePatches({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(
    () =>
      Array.from({ length: ICE_PATCH_COUNT }, (_, i) => ({
        zOff: -(i / ICE_PATCH_COUNT) * PERIOD,
        xOff: (Math.random() - 0.5) * SLOPE_HALF * 1.5,
        scale: 0.4 + Math.random() * 0.6,
      })),
    []
  )

  useFrame(() => {
    if (!meshRef.current) return
    const pz = progressRef.current

    data.forEach((p, i) => {
      const wz = wrap(p.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + p.xOff
      dummy.position.set(x, 0.02, wz)
      dummy.scale.set(p.scale, 1, p.scale * 0.7)
      dummy.rotation.set(-Math.PI / 2, 0, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, ICE_PATCH_COUNT]} frustumCulled={false}>
      <circleGeometry args={[1, 8]} />
      <meshStandardMaterial color="#a8c8e8" roughness={0.1} metalness={0.3} transparent opacity={0.6} />
    </instancedMesh>
  )
}

// ── Snow drifts (elongated mounds along edges) ──────────────────────
function SnowDrifts({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(SNOW_DRIFT_COUNT, SLOPE_HALF + 0.5, SLOPE_HALF + 4, 3), [])

  useFrame(() => {
    if (!meshRef.current) return
    const pz = progressRef.current

    data.forEach((d, i) => {
      const wz = wrap(d.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + d.xOff
      dummy.position.set(x, d.scale * 0.12, wz)
      dummy.scale.set(d.scale * 0.6, d.scale * 0.3, d.scale * 2.0)
      dummy.rotation.set(0, d.rotY * 0.3, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, SNOW_DRIFT_COUNT]} frustumCulled={false}>
      <sphereGeometry args={[1, 5, 3, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshLambertMaterial color="#d8e4f0" flatShading />
    </instancedMesh>
  )
}

// ── Rocks (snow-dusted) ─────────────────────────────────────────────
function Rocks({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>
}) {
  const rockRef = useRef<THREE.InstancedMesh>(null)
  const snowRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(ROCK_COUNT, 4, 20, 3), [])

  useFrame(() => {
    if (!rockRef.current || !snowRef.current) return
    const pz = progressRef.current

    data.forEach((r, i) => {
      const wz = wrap(r.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + r.xOff

      // Rock body
      dummy.position.set(x, r.scale * 0.25, wz)
      dummy.scale.set(r.scale * 0.5, r.scale * 0.4, r.scale * 0.45)
      dummy.rotation.set(0, r.rotY, 0)
      dummy.updateMatrix()
      rockRef.current!.setMatrixAt(i, dummy.matrix)

      // Snow on top
      dummy.position.set(x, r.scale * 0.45, wz)
      dummy.scale.set(r.scale * 0.4, r.scale * 0.1, r.scale * 0.35)
      dummy.updateMatrix()
      snowRef.current!.setMatrixAt(i, dummy.matrix)
    })
    rockRef.current.instanceMatrix.needsUpdate = true
    snowRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={rockRef} args={[undefined, undefined, ROCK_COUNT]} castShadow frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshLambertMaterial color="#6a7a8a" flatShading />
      </instancedMesh>
      <instancedMesh ref={snowRef} args={[undefined, undefined, ROCK_COUNT]} frustumCulled={false}>
        <sphereGeometry args={[1, 5, 3, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshLambertMaterial color="#e0e8f0" flatShading />
      </instancedMesh>
    </>
  )
}

// ── Terrain (default export) ────────────────────────────────────────
interface TerrainProps {
  progressRef: React.MutableRefObject<number>
  preset: SnowPreset
}

export default function Terrain({ progressRef, preset }: TerrainProps) {
  return (
    <group>
      <Ground progressRef={progressRef} preset={preset} />
      <Slope progressRef={progressRef} preset={preset} />
      <SkiTracks progressRef={progressRef} />
      <SlopeEdges progressRef={progressRef} />
      <SnowPines progressRef={progressRef} preset={preset} />
      <BareTrees progressRef={progressRef} />
      <Moguls progressRef={progressRef} preset={preset} />
      <SnowMounds progressRef={progressRef} />
      <IcePatches progressRef={progressRef} />
      <SnowDrifts progressRef={progressRef} />
      <Rocks progressRef={progressRef} />
    </group>
  )
}
