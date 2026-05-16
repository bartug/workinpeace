import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { type TimePreset } from '../../../types/timeOfDay'

// ── Road math (exported for Bike + Camera) ──────────────────────────
export function pathX(z: number): number {
  return Math.sin(z * 0.04) * 6 + Math.sin(z * 0.018) * 3
}

export function pathTangent(z: number): number {
  return Math.cos(z * 0.04) * 0.04 * 6 + Math.cos(z * 0.018) * 0.018 * 3
}

// ── Constants ────────────────────────────────────────────────────────
const ROAD_HALF = 2.5
const SEG_LEN = 3
const SEG_COUNT = 90
const BEHIND = 30
const SHOULDER_W = 0.12
const PERIOD = SEG_COUNT * SEG_LEN

// Tree counts by type — dense forest feel
const PINE_COUNT = 400
const ROUND_TREE_COUNT = 240
const BIRCH_COUNT = 130
const AUTUMN_COUNT = 120
const BUSH_COUNT = 260
const STUMP_COUNT = 50
const LOG_COUNT = 35
const GRASS_COUNT = 400
const FLOWER_PATCH_COUNT = 100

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

// ── Road surface ────────────────────────────────────────────────────
function Road({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const geo = useMemo(() => createStripGeo(), [])

  useFrame(() => {
    updateStripGeo(geo, progressRef.current, -ROAD_HALF, ROAD_HALF, 0.01)
  })

  return (
    <mesh geometry={geo} frustumCulled={false} receiveShadow>
      <meshLambertMaterial color="#555555" flatShading />
    </mesh>
  )
}

// ── Center line (strip geometry — follows road perfectly) ───────────
function CenterLine({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    // Dash pattern: we create many small segments, alternating visible/gap
    const dashLen = 1.6
    const gapLen = 1.8
    const totalLen = SEG_COUNT * SEG_LEN
    const segPerDash = 2
    const dashes: number[] = []
    let z = 0
    while (z < totalLen) {
      // dash segment
      for (let s = 0; s <= segPerDash; s++) {
        dashes.push(z + (s / segPerDash) * dashLen)
      }
      dashes.push(NaN) // separator
      z += dashLen + gapLen
    }
    // Build vertices for all dash strips
    const validZs = dashes.filter((v) => !isNaN(v))
    const vertCount = validZs.length * 2
    const positions = new Float32Array(vertCount * 3)
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    // Build indices for each dash
    const indices: number[] = []
    let baseVert = 0
    let i = 0
    while (i < dashes.length) {
      const start = i
      while (i < dashes.length && !isNaN(dashes[i])) i++
      const count = i - start
      for (let s = 0; s < count - 1; s++) {
        const b = baseVert + s * 2
        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
      }
      baseVert += count * 2
      i++ // skip NaN
    }
    g.setIndex(indices)
    return { geo: g, dashZOffsets: dashes }
  }, [])

  useFrame(() => {
    const pz = progressRef.current
    const posAttr = geo.geo.attributes.position as THREE.BufferAttribute
    const arr = posAttr.array as Float32Array
    const halfW = 0.06
    let vi = 0
    for (const localZ of geo.dashZOffsets) {
      if (isNaN(localZ)) continue
      const worldZ = pz + BEHIND - localZ
      const cx = pathX(worldZ)
      arr[vi] = cx - halfW
      arr[vi + 1] = 0.02
      arr[vi + 2] = BEHIND - localZ
      arr[vi + 3] = cx + halfW
      arr[vi + 4] = 0.02
      arr[vi + 5] = BEHIND - localZ
      vi += 6
    }
    posAttr.needsUpdate = true
    geo.geo.computeBoundingSphere()
  })

  return (
    <mesh geometry={geo.geo} frustumCulled={false}>
      <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
    </mesh>
  )
}

// ── Road shoulders ──────────────────────────────────────────────────
function Shoulders({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const leftGeo = useMemo(() => createStripGeo(), [])
  const rightGeo = useMemo(() => createStripGeo(), [])

  useFrame(() => {
    const pz = progressRef.current
    updateStripGeo(leftGeo, pz, -ROAD_HALF - SHOULDER_W, -ROAD_HALF, 0.015)
    updateStripGeo(rightGeo, pz, ROAD_HALF, ROAD_HALF + SHOULDER_W, 0.015)
  })

  return (
    <>
      <mesh geometry={leftGeo} frustumCulled={false}>
        <meshBasicMaterial color="#eeeeee" />
      </mesh>
      <mesh geometry={rightGeo} frustumCulled={false}>
        <meshBasicMaterial color="#eeeeee" />
      </mesh>
    </>
  )
}

// ── Ground ──────────────────────────────────────────────────────────
function Ground({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: TimePreset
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

// ── helper: generate items with guaranteed off-road placement ───────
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

// ── Pine trees (cone) ──────────────────────────────────────────────
function PineTrees({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: TimePreset
}) {
  const trunkRef = useRef<THREE.InstancedMesh>(null)
  const canopyRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(PINE_COUNT, 3.8, 35, 3), [])

  useFrame(() => {
    if (!trunkRef.current || !canopyRef.current) return
    const pz = progressRef.current

    data.forEach((t, i) => {
      const wz = wrap(t.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + t.xOff

      dummy.position.set(x, 0.6 * t.scale, wz)
      dummy.scale.set(t.scale * 0.35, t.scale, t.scale * 0.35)
      dummy.rotation.set(0, t.rotY, 0)
      dummy.updateMatrix()
      trunkRef.current!.setMatrixAt(i, dummy.matrix)

      // Taller pines for variety
      const heightMul = t.variant === 0 ? 1.4 : t.variant === 1 ? 1.0 : 0.7
      dummy.position.set(x, 1.8 * t.scale * heightMul, wz)
      dummy.scale.set(t.scale * (0.7 + t.variant * 0.15), t.scale * heightMul * 1.2, t.scale * (0.7 + t.variant * 0.15))
      dummy.updateMatrix()
      canopyRef.current!.setMatrixAt(i, dummy.matrix)
    })
    trunkRef.current.instanceMatrix.needsUpdate = true
    canopyRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, PINE_COUNT]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.1, 0.18, 1.4, 6]} />
        <meshLambertMaterial color="#5a3820" flatShading />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[undefined, undefined, PINE_COUNT]} castShadow frustumCulled={false}>
        <coneGeometry args={[1.0, 2.8, 6]} />
        <meshLambertMaterial color={preset.treeColor} flatShading />
      </instancedMesh>
    </>
  )
}

// ── Round / deciduous trees (sphere canopy) ─────────────────────────
function RoundTrees({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: TimePreset
}) {
  const trunkRef = useRef<THREE.InstancedMesh>(null)
  const canopyRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(ROUND_TREE_COUNT, 4, 38, 3), [])

  // Slightly different greens for round trees
  const leafColor = useMemo(() => {
    const c = new THREE.Color(preset.treeColor)
    c.offsetHSL(0.04, 0.05, 0.06)
    return '#' + c.getHexString()
  }, [preset.treeColor])

  useFrame(() => {
    if (!trunkRef.current || !canopyRef.current) return
    const pz = progressRef.current

    data.forEach((t, i) => {
      const wz = wrap(t.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + t.xOff

      const trunkH = 1.2 * t.scale
      dummy.position.set(x, trunkH * 0.5, wz)
      dummy.scale.set(t.scale * 0.25, t.scale, t.scale * 0.25)
      dummy.rotation.set(0, t.rotY, 0)
      dummy.updateMatrix()
      trunkRef.current!.setMatrixAt(i, dummy.matrix)

      const canopyS = t.scale * (0.9 + t.variant * 0.2)
      dummy.position.set(x, trunkH + canopyS * 0.55, wz)
      dummy.scale.set(canopyS, canopyS * 0.85, canopyS)
      dummy.updateMatrix()
      canopyRef.current!.setMatrixAt(i, dummy.matrix)
    })
    trunkRef.current.instanceMatrix.needsUpdate = true
    canopyRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, ROUND_TREE_COUNT]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.12, 0.2, 1.2, 6]} />
        <meshLambertMaterial color="#6b4423" flatShading />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[undefined, undefined, ROUND_TREE_COUNT]} castShadow frustumCulled={false}>
        <dodecahedronGeometry args={[1, 1]} />
        <meshLambertMaterial color={leafColor} flatShading />
      </instancedMesh>
    </>
  )
}

// ── Birch trees (white trunk, small canopy) ─────────────────────────
function BirchTrees({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: TimePreset
}) {
  const trunkRef = useRef<THREE.InstancedMesh>(null)
  const canopyRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(BIRCH_COUNT, 5, 28, 2), [])

  const birchLeafColor = useMemo(() => {
    const c = new THREE.Color(preset.treeColor)
    c.offsetHSL(0.08, 0, 0.1)
    return '#' + c.getHexString()
  }, [preset.treeColor])

  useFrame(() => {
    if (!trunkRef.current || !canopyRef.current) return
    const pz = progressRef.current

    data.forEach((t, i) => {
      const wz = wrap(t.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + t.xOff

      const h = 1.6 * t.scale
      dummy.position.set(x, h * 0.5, wz)
      dummy.scale.set(t.scale * 0.15, t.scale * 1.1, t.scale * 0.15)
      dummy.rotation.set(0, t.rotY, 0)
      dummy.updateMatrix()
      trunkRef.current!.setMatrixAt(i, dummy.matrix)

      dummy.position.set(x, h + 0.4 * t.scale, wz)
      dummy.scale.set(t.scale * 0.6, t.scale * 0.7, t.scale * 0.6)
      dummy.updateMatrix()
      canopyRef.current!.setMatrixAt(i, dummy.matrix)
    })
    trunkRef.current.instanceMatrix.needsUpdate = true
    canopyRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, BIRCH_COUNT]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.06, 0.1, 1.6, 5]} />
        <meshLambertMaterial color="#d4c9b0" flatShading />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[undefined, undefined, BIRCH_COUNT]} castShadow frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshLambertMaterial color={birchLeafColor} flatShading />
      </instancedMesh>
    </>
  )
}

// ── Autumn / colorful trees ─────────────────────────────────────────
const AUTUMN_COLORS = ['#cc4422', '#dd7733', '#eebb33', '#cc3355', '#dd5500']

function AutumnTrees({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>
}) {
  const trunkRef = useRef<THREE.InstancedMesh>(null)
  // 5 color groups
  const canopyRefs = useRef<(THREE.InstancedMesh | null)[]>([])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const perColor = Math.ceil(AUTUMN_COUNT / AUTUMN_COLORS.length)

  const data = useMemo(() => generateScatter(AUTUMN_COUNT, 5, 32, AUTUMN_COLORS.length), [])

  useFrame(() => {
    if (!trunkRef.current) return
    const pz = progressRef.current

    data.forEach((t, i) => {
      const wz = wrap(t.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + t.xOff

      const trunkH = 1.0 * t.scale
      dummy.position.set(x, trunkH * 0.5, wz)
      dummy.scale.set(t.scale * 0.2, t.scale * 0.9, t.scale * 0.2)
      dummy.rotation.set(0, t.rotY, 0)
      dummy.updateMatrix()
      trunkRef.current!.setMatrixAt(i, dummy.matrix)

      // Each tree goes to its color group
      const colorIdx = t.variant
      const mesh = canopyRefs.current[colorIdx]
      if (mesh) {
        const localIdx = Math.floor(i / AUTUMN_COLORS.length)
        if (localIdx < perColor) {
          const canopyS = t.scale * 0.85
          dummy.position.set(x, trunkH + canopyS * 0.5, wz)
          dummy.scale.set(canopyS, canopyS * 0.8, canopyS)
          dummy.updateMatrix()
          mesh.setMatrixAt(localIdx, dummy.matrix)
        }
      }
    })
    trunkRef.current.instanceMatrix.needsUpdate = true
    canopyRefs.current.forEach((m) => { if (m) m.instanceMatrix.needsUpdate = true })
  })

  return (
    <>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, AUTUMN_COUNT]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.1, 0.16, 1.0, 6]} />
        <meshLambertMaterial color="#6b4a2a" flatShading />
      </instancedMesh>
      {AUTUMN_COLORS.map((color, ci) => (
        <instancedMesh
          key={ci}
          ref={(el) => { canopyRefs.current[ci] = el }}
          args={[undefined, undefined, perColor]}
          castShadow
          frustumCulled={false}
        >
          <dodecahedronGeometry args={[1, 1]} />
          <meshLambertMaterial color={color} flatShading />
        </instancedMesh>
      ))}
    </>
  )
}

// ── Bushes (low spheres) ────────────────────────────────────────────
function Bushes({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: TimePreset
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(BUSH_COUNT, 3.5, 25, 4), [])

  const bushColor = useMemo(() => {
    const c = new THREE.Color(preset.treeColor)
    c.offsetHSL(-0.02, 0.1, -0.04)
    return '#' + c.getHexString()
  }, [preset.treeColor])

  useFrame(() => {
    if (!meshRef.current) return
    const pz = progressRef.current

    data.forEach((b, i) => {
      const wz = wrap(b.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + b.xOff

      const s = b.scale * 0.4
      dummy.position.set(x, s * 0.4, wz)
      dummy.scale.set(s * (1 + b.variant * 0.2), s * 0.7, s * (1 + b.variant * 0.15))
      dummy.rotation.set(0, b.rotY, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, BUSH_COUNT]} castShadow frustumCulled={false}>
      <dodecahedronGeometry args={[1, 1]} />
      <meshLambertMaterial color={bushColor} flatShading />
    </instancedMesh>
  )
}

// ── Tree stumps ─────────────────────────────────────────────────────
function Stumps({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(STUMP_COUNT, 4, 18, 3), [])

  useFrame(() => {
    if (!meshRef.current) return
    const pz = progressRef.current

    data.forEach((s, i) => {
      const wz = wrap(s.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + s.xOff
      const h = 0.15 + s.variant * 0.08
      dummy.position.set(x, h * 0.5, wz)
      dummy.scale.set(s.scale * 0.3, h / 0.3, s.scale * 0.3)
      dummy.rotation.set(0, s.rotY, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, STUMP_COUNT]} frustumCulled={false}>
      <cylinderGeometry args={[0.2, 0.28, 0.3, 6]} />
      <meshLambertMaterial color="#7a5a3a" flatShading />
    </instancedMesh>
  )
}

// ── Fallen logs ─────────────────────────────────────────────────────
function Logs({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(LOG_COUNT, 5, 20, 2), [])

  useFrame(() => {
    if (!meshRef.current) return
    const pz = progressRef.current

    data.forEach((l, i) => {
      const wz = wrap(l.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + l.xOff
      dummy.position.set(x, 0.08, wz)
      dummy.scale.set(l.scale * 0.6, 1, 1)
      dummy.rotation.set(0, l.rotY, Math.PI / 2)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, LOG_COUNT]} frustumCulled={false}>
      <cylinderGeometry args={[0.08, 0.1, 1.2, 5]} />
      <meshLambertMaterial color="#6b4a2a" flatShading />
    </instancedMesh>
  )
}

// ── Grass tufts ─────────────────────────────────────────────────────
function GrassTufts({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: TimePreset
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(() => generateScatter(GRASS_COUNT, 3, 30, 4), [])

  const grassColor = useMemo(() => {
    const c = new THREE.Color(preset.groundColor)
    c.offsetHSL(0.02, 0.15, 0.08)
    return '#' + c.getHexString()
  }, [preset.groundColor])

  useFrame(() => {
    if (!meshRef.current) return
    const pz = progressRef.current

    data.forEach((g, i) => {
      const wz = wrap(g.zOff, pz)
      const worldZ = pz + wz
      const x = pathX(worldZ) + g.xOff
      const h = 0.12 + g.variant * 0.06
      dummy.position.set(x, h * 0.5, wz)
      dummy.scale.set(g.scale * 0.15, h / 0.15, g.scale * 0.15)
      dummy.rotation.set(0, g.rotY, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, GRASS_COUNT]} frustumCulled={false}>
      <coneGeometry args={[0.3, 0.6, 4]} />
      <meshLambertMaterial color={grassColor} flatShading />
    </instancedMesh>
  )
}

// ── Flower patches (off-road, instanced tiny spheres) ───────────────
function FlowerPatches({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: TimePreset
}) {
  // 5 flower colors × FLOWER_PATCH_COUNT each → 5 InstancedMeshes
  const COLORS = ['#ff6b8a', '#ffb347', '#da70d6', '#6bb3ff', '#fff44f']
  const refs = useRef<(THREE.InstancedMesh | null)[]>([])
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const patchData = useMemo(
    () =>
      COLORS.map((_, ci) =>
        Array.from({ length: FLOWER_PATCH_COUNT }, (_, i) => {
          const side = (i + ci) % 2 === 0 ? 1 : -1
          // Always off-road: min distance ROAD_HALF + 1
          const dist = ROAD_HALF + 1 + Math.random() * 18
          // Each flower in a patch is a cluster of 1 point
          return {
            zOff: -((i + ci * FLOWER_PATCH_COUNT) / (FLOWER_PATCH_COUNT * COLORS.length)) * PERIOD,
            xOff: side * dist,
            scale: 0.06 + Math.random() * 0.06,
          }
        })
      ),
    []
  )

  useFrame(() => {
    const pz = progressRef.current

    patchData.forEach((patches, ci) => {
      const mesh = refs.current[ci]
      if (!mesh) return

      patches.forEach((f, i) => {
        const wz = wrap(f.zOff, pz)
        const worldZ = pz + wz
        const x = pathX(worldZ) + f.xOff
        dummy.position.set(x, f.scale * 0.5 + 0.02, wz)
        dummy.scale.setScalar(f.scale / 0.08)
        dummy.rotation.set(0, 0, 0)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    })
  })

  const opacity = preset.starsVisible ? 0.35 : 1.0

  return (
    <>
      {COLORS.map((color, ci) => (
        <instancedMesh
          key={ci}
          ref={(el) => { refs.current[ci] = el }}
          args={[undefined, undefined, FLOWER_PATCH_COUNT]}
          frustumCulled={false}
        >
          <sphereGeometry args={[0.08, 5, 4]} />
          <meshLambertMaterial color={color} transparent opacity={opacity} flatShading />
        </instancedMesh>
      ))}
    </>
  )
}

// ── Terrain (default export) ────────────────────────────────────────
interface TerrainProps {
  progressRef: React.MutableRefObject<number>
  preset: TimePreset
}

export default function Terrain({ progressRef, preset }: TerrainProps) {
  return (
    <group>
      <Ground progressRef={progressRef} preset={preset} />
      <Road progressRef={progressRef} />
      <CenterLine progressRef={progressRef} />
      <Shoulders progressRef={progressRef} />
      <PineTrees progressRef={progressRef} preset={preset} />
      <RoundTrees progressRef={progressRef} preset={preset} />
      <BirchTrees progressRef={progressRef} preset={preset} />
      <AutumnTrees progressRef={progressRef} />
      <Bushes progressRef={progressRef} preset={preset} />
      <Stumps progressRef={progressRef} />
      <Logs progressRef={progressRef} />
      <GrassTufts progressRef={progressRef} preset={preset} />
      <FlowerPatches progressRef={progressRef} preset={preset} />
    </group>
  )
}
