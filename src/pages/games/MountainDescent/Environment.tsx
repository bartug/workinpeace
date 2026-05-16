import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { pathX, pathTangent } from './Terrain'
const SEG_LEN = 3
const SEG_COUNT = 90
const PERIOD = SEG_COUNT * SEG_LEN
const SLOPE_HALF = 4

function wrap(rawZ: number, pz: number): number {
  return (((rawZ - pz) % PERIOD) + PERIOD) % PERIOD - PERIOD / 2
}

// ── Trail markers (flags on poles) ──────────────────────────────────
const MARKER_COUNT = 30

function TrailMarkers({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const leftRef = useRef<THREE.InstancedMesh>(null)
  const rightRef = useRef<THREE.InstancedMesh>(null)
  const flagLeftRef = useRef<THREE.InstancedMesh>(null)
  const flagRightRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(
    () =>
      Array.from({ length: MARKER_COUNT }, (_, i) => ({
        zOff: -(i / MARKER_COUNT) * PERIOD,
      })),
    []
  )

  useFrame(() => {
    if (!leftRef.current || !rightRef.current || !flagLeftRef.current || !flagRightRef.current) return
    const pz = progressRef.current

    data.forEach((m, i) => {
      const wz = wrap(m.zOff, pz)
      const worldZ = pz + wz
      const roadX = pathX(worldZ)

      // Left pole
      dummy.position.set(roadX - SLOPE_HALF - 0.5, 0.5, wz)
      dummy.scale.set(1, 1, 1)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      leftRef.current!.setMatrixAt(i, dummy.matrix)

      // Right pole
      dummy.position.set(roadX + SLOPE_HALF + 0.5, 0.5, wz)
      dummy.updateMatrix()
      rightRef.current!.setMatrixAt(i, dummy.matrix)

      // Left flag
      dummy.position.set(roadX - SLOPE_HALF - 0.5, 1.05, wz)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      flagLeftRef.current!.setMatrixAt(i, dummy.matrix)

      // Right flag
      dummy.position.set(roadX + SLOPE_HALF + 0.5, 1.05, wz)
      dummy.updateMatrix()
      flagRightRef.current!.setMatrixAt(i, dummy.matrix)
    })
    leftRef.current.instanceMatrix.needsUpdate = true
    rightRef.current.instanceMatrix.needsUpdate = true
    flagLeftRef.current.instanceMatrix.needsUpdate = true
    flagRightRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      {/* Poles */}
      <instancedMesh ref={leftRef} args={[undefined, undefined, MARKER_COUNT]} frustumCulled={false}>
        <cylinderGeometry args={[0.025, 0.025, 1.0, 5]} />
        <meshLambertMaterial color="#dd4444" flatShading />
      </instancedMesh>
      <instancedMesh ref={rightRef} args={[undefined, undefined, MARKER_COUNT]} frustumCulled={false}>
        <cylinderGeometry args={[0.025, 0.025, 1.0, 5]} />
        <meshLambertMaterial color="#4444dd" flatShading />
      </instancedMesh>
      {/* Flags */}
      <instancedMesh ref={flagLeftRef} args={[undefined, undefined, MARKER_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.18, 0.12, 0.02]} />
        <meshLambertMaterial color="#ff3333" flatShading />
      </instancedMesh>
      <instancedMesh ref={flagRightRef} args={[undefined, undefined, MARKER_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.18, 0.12, 0.02]} />
        <meshLambertMaterial color="#3333ff" flatShading />
      </instancedMesh>
    </>
  )
}

// ── Safety fence (orange mesh fence along edges) ────────────────────
const FENCE_COUNT = 40

function SafetyFence({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const postRef = useRef<THREE.InstancedMesh>(null)
  const netRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(
    () =>
      Array.from({ length: FENCE_COUNT }, (_, i) => ({
        zOff: -(i / FENCE_COUNT) * PERIOD,
        side: i % 2 === 0 ? -1 : 1,
      })),
    []
  )

  useFrame(() => {
    if (!postRef.current || !netRef.current) return
    const pz = progressRef.current

    data.forEach((f, i) => {
      const wz = wrap(f.zOff, pz)
      const worldZ = pz + wz
      const roadX = pathX(worldZ)
      const sideX = roadX + f.side * (SLOPE_HALF + 2)

      // Post
      dummy.position.set(sideX, 0.35, wz)
      dummy.scale.set(1, 1, 1)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      postRef.current!.setMatrixAt(i, dummy.matrix)

      // Net panel
      dummy.position.set(sideX, 0.4, wz)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      netRef.current!.setMatrixAt(i, dummy.matrix)
    })
    postRef.current.instanceMatrix.needsUpdate = true
    netRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={postRef} args={[undefined, undefined, FENCE_COUNT]} frustumCulled={false}>
        <cylinderGeometry args={[0.025, 0.025, 0.7, 4]} />
        <meshLambertMaterial color="#666" flatShading />
      </instancedMesh>
      <instancedMesh ref={netRef} args={[undefined, undefined, FENCE_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.02, 0.5, 1.8]} />
        <meshLambertMaterial color="#ff6600" transparent opacity={0.6} flatShading />
      </instancedMesh>
    </>
  )
}

// ── Ski lift poles ──────────────────────────────────────────────────
const LIFT_COUNT = 15

function SkiLiftPoles({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const poleData = useMemo(
    () =>
      Array.from({ length: LIFT_COUNT }, (_, i) => ({
        zOff: -(i / LIFT_COUNT) * PERIOD,
        xOff: 12 + Math.sin(i * 2.1) * 3,
      })),
    []
  )

  return (
    <group>
      {poleData.map((p, i) => (
        <LiftPoleInstance key={i} data={p} progressRef={progressRef} />
      ))}
    </group>
  )
}

function LiftPoleInstance({
  data,
  progressRef,
}: {
  data: { zOff: number; xOff: number }
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame(() => {
    if (!ref.current) return
    const pz = progressRef.current
    const wz = wrap(data.zOff, pz)
    const worldZ = pz + wz
    const roadX = pathX(worldZ)
    ref.current.position.set(roadX + data.xOff, 0, wz)
  })

  return (
    <group ref={ref}>
      {/* Main pole */}
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[0.08, 0.12, 6, 6]} />
        <meshLambertMaterial color="#666677" flatShading />
      </mesh>
      {/* Cross arm */}
      <mesh position={[0, 5.8, 0]}>
        <boxGeometry args={[2, 0.08, 0.08]} />
        <meshLambertMaterial color="#555566" flatShading />
      </mesh>
      {/* Cable (thin cylinder) */}
      <mesh position={[0, 6, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.015, 0.015, 2, 4]} />
        <meshLambertMaterial color="#333" />
      </mesh>
      {/* Wheel */}
      <mesh position={[0, 5.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.06, 8]} />
        <meshLambertMaterial color="#444" flatShading />
      </mesh>
    </group>
  )
}

// ── Other skiers (NPCs) ────────────────────────────────────────────
const NPC_COUNT = 10
const JERSEY_COLORS = ['#2255cc', '#cc3344', '#33aa55', '#dd8822', '#8833cc', '#33bbcc', '#cc55aa', '#55aa33', '#dd5533', '#4466dd']

function OtherSkiers({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const skierData = useMemo(
    () =>
      Array.from({ length: NPC_COUNT }, (_, i) => {
        const side = i % 2 === 0 ? 1 : -1
        return {
          zOff: -(i / NPC_COUNT) * PERIOD - 20,
          xOff: side * (1 + Math.random() * (SLOPE_HALF - 1.5)),
          scale: 0.7 + Math.random() * 0.3,
          color: JERSEY_COLORS[i % JERSEY_COLORS.length],
        }
      }),
    []
  )

  return (
    <group>
      {skierData.map((s, i) => (
        <NPCSkierInstance key={i} data={s} progressRef={progressRef} />
      ))}
    </group>
  )
}

function NPCSkierInstance({
  data,
  progressRef,
}: {
  data: { zOff: number; xOff: number; scale: number; color: string }
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (!ref.current) return
    const pz = progressRef.current
    const wz = wrap(data.zOff, pz)
    const worldZ = pz + wz
    const roadX = pathX(worldZ)
    const tang = pathTangent(worldZ)
    const t = state.clock.elapsedTime

    ref.current.position.set(roadX + data.xOff + Math.sin(t * 0.5 + data.zOff) * 0.3, 0, wz)
    ref.current.rotation.y = -Math.atan2(tang, 1)
    ref.current.scale.setScalar(data.scale)
  })

  return (
    <group ref={ref}>
      {/* Skis */}
      <mesh position={[-0.1, 0.02, 0]}>
        <boxGeometry args={[0.08, 0.025, 1.1]} />
        <meshLambertMaterial color="#3355aa" flatShading />
      </mesh>
      <mesh position={[0.1, 0.02, 0]}>
        <boxGeometry args={[0.08, 0.025, 1.1]} />
        <meshLambertMaterial color="#3355aa" flatShading />
      </mesh>
      {/* Boots */}
      <mesh position={[-0.1, 0.12, 0]}>
        <boxGeometry args={[0.09, 0.12, 0.14]} />
        <meshLambertMaterial color="#222" flatShading />
      </mesh>
      <mesh position={[0.1, 0.12, 0]}>
        <boxGeometry args={[0.09, 0.12, 0.14]} />
        <meshLambertMaterial color="#222" flatShading />
      </mesh>
      {/* Legs */}
      <mesh position={[-0.08, 0.32, 0]}>
        <boxGeometry args={[0.1, 0.28, 0.1]} />
        <meshLambertMaterial color="#1a1a3a" flatShading />
      </mesh>
      <mesh position={[0.08, 0.32, 0]}>
        <boxGeometry args={[0.1, 0.28, 0.1]} />
        <meshLambertMaterial color="#1a1a3a" flatShading />
      </mesh>
      {/* Torso */}
      <mesh position={[0, 0.6, 0]}>
        <boxGeometry args={[0.24, 0.28, 0.18]} />
        <meshLambertMaterial color={data.color} flatShading />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.88, 0.02]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshLambertMaterial color="#f5cfa0" flatShading />
      </mesh>
      {/* Beanie */}
      <mesh position={[0, 0.96, 0]}>
        <sphereGeometry args={[0.13, 6, 4, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshLambertMaterial color={data.color} flatShading />
      </mesh>
      {/* Poles */}
      <mesh position={[-0.2, 0.2, 0]}>
        <cylinderGeometry args={[0.01, 0.01, 0.8, 4]} />
        <meshLambertMaterial color="#aaa" />
      </mesh>
      <mesh position={[0.2, 0.2, 0]}>
        <cylinderGeometry args={[0.01, 0.01, 0.8, 4]} />
        <meshLambertMaterial color="#aaa" />
      </mesh>
    </group>
  )
}

// ── Wolves (rare) ───────────────────────────────────────────────────
const WOLF_COUNT = 3

function Wolves({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const wolfData = useMemo(
    () =>
      Array.from({ length: WOLF_COUNT }, (_, i) => ({
        zOff: -(i / WOLF_COUNT) * PERIOD - PERIOD * 0.3,
        xOff: (i % 2 === 0 ? 1 : -1) * (8 + Math.random() * 6),
        rotY: (Math.random() - 0.5) * 1.5,
      })),
    []
  )

  return (
    <group>
      {wolfData.map((w, i) => (
        <WolfInstance key={i} data={w} progressRef={progressRef} />
      ))}
    </group>
  )
}

function WolfInstance({
  data,
  progressRef,
}: {
  data: { zOff: number; xOff: number; rotY: number }
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (!ref.current) return
    const pz = progressRef.current
    const wz = wrap(data.zOff, pz)
    const worldZ = pz + wz
    const roadX = pathX(worldZ)
    const t = state.clock.elapsedTime

    ref.current.position.set(roadX + data.xOff, 0, wz)
    ref.current.rotation.y = data.rotY + Math.sin(t * 0.3) * 0.15
  })

  return (
    <group ref={ref} scale={0.9}>
      {/* Body */}
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[0.2, 0.2, 0.5]} />
        <meshLambertMaterial color="#5a5a6a" flatShading />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.4, 0.3]}>
        <boxGeometry args={[0.16, 0.16, 0.2]} />
        <meshLambertMaterial color="#5a5a6a" flatShading />
      </mesh>
      {/* Snout */}
      <mesh position={[0, 0.36, 0.42]}>
        <boxGeometry args={[0.1, 0.08, 0.1]} />
        <meshLambertMaterial color="#4a4a5a" flatShading />
      </mesh>
      {/* Ears */}
      <mesh position={[-0.06, 0.52, 0.3]} rotation={[0, 0, -0.15]}>
        <coneGeometry args={[0.04, 0.08, 3]} />
        <meshLambertMaterial color="#5a5a6a" flatShading />
      </mesh>
      <mesh position={[0.06, 0.52, 0.3]} rotation={[0, 0, 0.15]}>
        <coneGeometry args={[0.04, 0.08, 3]} />
        <meshLambertMaterial color="#5a5a6a" flatShading />
      </mesh>
      {/* Eyes */}
      <mesh position={[-0.04, 0.42, 0.4]}>
        <sphereGeometry args={[0.015, 4, 4]} />
        <meshBasicMaterial color="#dddd00" />
      </mesh>
      <mesh position={[0.04, 0.42, 0.4]}>
        <sphereGeometry args={[0.015, 4, 4]} />
        <meshBasicMaterial color="#dddd00" />
      </mesh>
      {/* Tail (bushy) */}
      <mesh position={[0, 0.38, -0.3]} rotation={[-0.6, 0, 0]}>
        <coneGeometry args={[0.06, 0.25, 4]} />
        <meshLambertMaterial color="#5a5a6a" flatShading />
      </mesh>
      {/* Legs */}
      {[[-0.07, 0.12, 0.15], [0.07, 0.12, 0.15], [-0.07, 0.12, -0.15], [0.07, 0.12, -0.15]].map(
        (pos, i) => (
          <mesh key={i} position={pos as [number, number, number]}>
            <boxGeometry args={[0.05, 0.24, 0.05]} />
            <meshLambertMaterial color="#4a4a5a" flatShading />
          </mesh>
        )
      )}
    </group>
  )
}

// ── Rabbits ─────────────────────────────────────────────────────────
const RABBIT_COUNT = 10

function Rabbits({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const rabbitData = useMemo(
    () =>
      Array.from({ length: RABBIT_COUNT }, (_, i) => ({
        zOff: -(i / RABBIT_COUNT) * PERIOD - 5,
        xOff: (i % 2 === 0 ? 1 : -1) * (5 + Math.random() * 8),
        rotY: Math.random() * Math.PI * 2,
      })),
    []
  )

  return (
    <group>
      {rabbitData.map((r, i) => (
        <RabbitInstance key={i} data={r} progressRef={progressRef} />
      ))}
    </group>
  )
}

function RabbitInstance({
  data,
  progressRef,
}: {
  data: { zOff: number; xOff: number; rotY: number }
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (!ref.current) return
    const pz = progressRef.current
    const wz = wrap(data.zOff, pz)
    const worldZ = pz + wz
    const roadX = pathX(worldZ)
    const t = state.clock.elapsedTime

    // Small hop animation
    const hop = Math.abs(Math.sin(t * 3 + data.zOff)) * 0.05
    ref.current.position.set(roadX + data.xOff, hop, wz)
    ref.current.rotation.y = data.rotY + Math.sin(t * 0.8 + data.zOff) * 0.4
  })

  return (
    <group ref={ref} scale={0.5}>
      {/* Body */}
      <mesh position={[0, 0.15, 0]}>
        <sphereGeometry args={[0.12, 6, 6]} />
        <meshLambertMaterial color="#e8e0d8" flatShading />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.22, 0.1]}>
        <sphereGeometry args={[0.08, 6, 6]} />
        <meshLambertMaterial color="#e8e0d8" flatShading />
      </mesh>
      {/* Ears */}
      <mesh position={[-0.03, 0.36, 0.08]}>
        <boxGeometry args={[0.03, 0.12, 0.02]} />
        <meshLambertMaterial color="#e8e0d8" flatShading />
      </mesh>
      <mesh position={[0.03, 0.36, 0.08]}>
        <boxGeometry args={[0.03, 0.12, 0.02]} />
        <meshLambertMaterial color="#e8e0d8" flatShading />
      </mesh>
      {/* Ear insides */}
      <mesh position={[-0.03, 0.36, 0.09]}>
        <boxGeometry args={[0.02, 0.08, 0.005]} />
        <meshBasicMaterial color="#ffaaaa" />
      </mesh>
      <mesh position={[0.03, 0.36, 0.09]}>
        <boxGeometry args={[0.02, 0.08, 0.005]} />
        <meshBasicMaterial color="#ffaaaa" />
      </mesh>
      {/* Tail (cotton ball) */}
      <mesh position={[0, 0.15, -0.12]}>
        <sphereGeometry args={[0.04, 5, 5]} />
        <meshLambertMaterial color="#ffffff" flatShading />
      </mesh>
      {/* Eyes */}
      <mesh position={[-0.03, 0.24, 0.17]}>
        <sphereGeometry args={[0.012, 4, 4]} />
        <meshBasicMaterial color="#331111" />
      </mesh>
      <mesh position={[0.03, 0.24, 0.17]}>
        <sphereGeometry args={[0.012, 4, 4]} />
        <meshBasicMaterial color="#331111" />
      </mesh>
      {/* Nose */}
      <mesh position={[0, 0.21, 0.18]}>
        <sphereGeometry args={[0.01, 4, 4]} />
        <meshBasicMaterial color="#ffaaaa" />
      </mesh>
    </group>
  )
}

// ── Eagles (soaring) ────────────────────────────────────────────────
const EAGLE_COUNT = 6

function Eagles({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const bodyRef = useRef<THREE.InstancedMesh>(null)
  const wingLRef = useRef<THREE.InstancedMesh>(null)
  const wingRRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(
    () =>
      Array.from({ length: EAGLE_COUNT }, (_, i) => ({
        zOff: -(i / EAGLE_COUNT) * PERIOD,
        xOff: (Math.random() - 0.5) * 30,
        y: 8 + Math.random() * 12,
        circleR: 3 + Math.random() * 5,
        circleSpeed: 0.2 + Math.random() * 0.15,
        phase: Math.random() * Math.PI * 2,
      })),
    []
  )

  useFrame((state) => {
    if (!bodyRef.current || !wingLRef.current || !wingRRef.current) return
    const pz = progressRef.current
    const t = state.clock.elapsedTime

    data.forEach((e, i) => {
      const wz = wrap(e.zOff, pz)
      const worldZ = pz + wz
      const roadX = pathX(worldZ)
      const angle = t * e.circleSpeed + e.phase
      const x = roadX + e.xOff + Math.cos(angle) * e.circleR
      const z = wz + Math.sin(angle) * e.circleR
      const y = e.y + Math.sin(t * 0.5 + e.phase) * 0.5

      // Body
      dummy.position.set(x, y, z)
      dummy.scale.set(1, 1, 1)
      dummy.rotation.set(0, -angle + Math.PI / 2, 0)
      dummy.updateMatrix()
      bodyRef.current!.setMatrixAt(i, dummy.matrix)

      // Wings with flap
      const flapAngle = Math.sin(t * 1.5 + e.phase) * 0.2
      // Left wing
      dummy.position.set(x - Math.cos(angle) * 0.3, y + flapAngle * 0.5, z + Math.sin(angle) * 0.3)
      dummy.rotation.set(flapAngle, -angle + Math.PI / 2, -0.1)
      dummy.updateMatrix()
      wingLRef.current!.setMatrixAt(i, dummy.matrix)

      // Right wing
      dummy.position.set(x + Math.cos(angle) * 0.3, y - flapAngle * 0.5, z - Math.sin(angle) * 0.3)
      dummy.rotation.set(-flapAngle, -angle + Math.PI / 2, 0.1)
      dummy.updateMatrix()
      wingRRef.current!.setMatrixAt(i, dummy.matrix)
    })
    bodyRef.current.instanceMatrix.needsUpdate = true
    wingLRef.current.instanceMatrix.needsUpdate = true
    wingRRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={bodyRef} args={[undefined, undefined, EAGLE_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.15, 0.12, 0.4]} />
        <meshLambertMaterial color="#3a2a1a" flatShading />
      </instancedMesh>
      <instancedMesh ref={wingLRef} args={[undefined, undefined, EAGLE_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.8, 0.03, 0.25]} />
        <meshLambertMaterial color="#4a3a2a" flatShading />
      </instancedMesh>
      <instancedMesh ref={wingRRef} args={[undefined, undefined, EAGLE_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.8, 0.03, 0.25]} />
        <meshLambertMaterial color="#4a3a2a" flatShading />
      </instancedMesh>
    </>
  )
}

// ── Frozen ponds ────────────────────────────────────────────────────
const POND_COUNT = 5

function FrozenPonds({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(
    () =>
      Array.from({ length: POND_COUNT }, (_, i) => ({
        zOff: -(i / POND_COUNT) * PERIOD - 30,
        xOff: (i % 2 === 0 ? 1 : -1) * (7 + Math.random() * 8),
        scale: 1.5 + Math.random() * 2,
      })),
    []
  )

  useFrame(() => {
    if (!meshRef.current) return
    const pz = progressRef.current

    data.forEach((p, i) => {
      const wz = wrap(p.zOff, pz)
      const worldZ = pz + wz
      const roadX = pathX(worldZ)
      dummy.position.set(roadX + p.xOff, 0.01, wz)
      dummy.scale.set(p.scale, 1, p.scale * 0.7)
      dummy.rotation.set(-Math.PI / 2, 0, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, POND_COUNT]} frustumCulled={false}>
      <circleGeometry args={[1, 12]} />
      <meshStandardMaterial
        color="#8ab8dd"
        roughness={0.05}
        metalness={0.4}
        transparent
        opacity={0.7}
      />
    </instancedMesh>
  )
}

// ── Boulders (large, snow-capped) ───────────────────────────────────
const BOULDER_COUNT = 15

function Boulders({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const rockRef = useRef<THREE.InstancedMesh>(null)
  const capRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(
    () =>
      Array.from({ length: BOULDER_COUNT }, (_, i) => {
        const side = i % 2 === 0 ? 1 : -1
        return {
          zOff: -(i / BOULDER_COUNT) * PERIOD - 10,
          xOff: side * (6 + Math.random() * 10),
          scale: 0.8 + Math.random() * 1.2,
          rotY: Math.random() * Math.PI * 2,
        }
      }),
    []
  )

  useFrame(() => {
    if (!rockRef.current || !capRef.current) return
    const pz = progressRef.current

    data.forEach((b, i) => {
      const wz = wrap(b.zOff, pz)
      const worldZ = pz + wz
      const roadX = pathX(worldZ)

      // Boulder
      dummy.position.set(roadX + b.xOff, b.scale * 0.35, wz)
      dummy.scale.set(b.scale, b.scale * 0.7, b.scale * 0.8)
      dummy.rotation.set(0, b.rotY, 0)
      dummy.updateMatrix()
      rockRef.current!.setMatrixAt(i, dummy.matrix)

      // Snow cap
      dummy.position.set(roadX + b.xOff, b.scale * 0.65, wz)
      dummy.scale.set(b.scale * 0.7, b.scale * 0.15, b.scale * 0.6)
      dummy.rotation.set(0, b.rotY, 0)
      dummy.updateMatrix()
      capRef.current!.setMatrixAt(i, dummy.matrix)
    })
    rockRef.current.instanceMatrix.needsUpdate = true
    capRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={rockRef} args={[undefined, undefined, BOULDER_COUNT]} castShadow frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshLambertMaterial color="#5a6a7a" flatShading />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[undefined, undefined, BOULDER_COUNT]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshLambertMaterial color="#e0e8f2" flatShading />
      </instancedMesh>
    </>
  )
}

// ── Ski cabins (small lodges) ───────────────────────────────────────
const CABIN_COUNT = 4

function SkiCabins({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const cabinData = useMemo(
    () =>
      Array.from({ length: CABIN_COUNT }, (_, i) => ({
        zOff: -(i / CABIN_COUNT) * PERIOD - PERIOD * 0.2,
        xOff: (i % 2 === 0 ? 1 : -1) * (10 + Math.random() * 6),
        rotY: (Math.random() - 0.5) * 0.5,
        roofColor: ['#8b4513', '#a0522d', '#6b3a1a', '#7a4422'][i],
      })),
    []
  )

  return (
    <group>
      {cabinData.map((c, i) => (
        <CabinInstance key={i} data={c} progressRef={progressRef} />
      ))}
    </group>
  )
}

function CabinInstance({
  data,
  progressRef,
}: {
  data: { zOff: number; xOff: number; rotY: number; roofColor: string }
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame(() => {
    if (!ref.current) return
    const pz = progressRef.current
    const wz = wrap(data.zOff, pz)
    const worldZ = pz + wz
    const roadX = pathX(worldZ)
    ref.current.position.set(roadX + data.xOff, 0, wz)
    ref.current.rotation.y = data.rotY
  })

  return (
    <group ref={ref}>
      {/* Main body */}
      <mesh position={[0, 0.6, 0]}>
        <boxGeometry args={[1.6, 1.2, 1.2]} />
        <meshLambertMaterial color="#c4a47a" flatShading />
      </mesh>
      {/* Roof */}
      <mesh position={[0, 1.4, 0]} rotation={[0, 0, 0]}>
        <coneGeometry args={[1.3, 0.8, 4]} />
        <meshLambertMaterial color={data.roofColor} flatShading />
      </mesh>
      {/* Snow on roof */}
      <mesh position={[0, 1.65, 0]}>
        <coneGeometry args={[1.1, 0.25, 4]} />
        <meshLambertMaterial color="#e8f0f8" flatShading />
      </mesh>
      {/* Door */}
      <mesh position={[0, 0.35, 0.61]}>
        <boxGeometry args={[0.3, 0.6, 0.02]} />
        <meshLambertMaterial color="#5a3a1a" flatShading />
      </mesh>
      {/* Window */}
      <mesh position={[0.45, 0.7, 0.61]}>
        <boxGeometry args={[0.25, 0.25, 0.02]} />
        <meshStandardMaterial color="#aaddff" roughness={0.1} metalness={0.2} />
      </mesh>
      <mesh position={[-0.45, 0.7, 0.61]}>
        <boxGeometry args={[0.25, 0.25, 0.02]} />
        <meshStandardMaterial color="#aaddff" roughness={0.1} metalness={0.2} />
      </mesh>
      {/* Chimney */}
      <mesh position={[0.4, 1.6, -0.2]}>
        <boxGeometry args={[0.2, 0.5, 0.2]} />
        <meshLambertMaterial color="#884433" flatShading />
      </mesh>
      {/* Smoke (tiny spheres) */}
      <mesh position={[0.4, 1.95, -0.2]}>
        <sphereGeometry args={[0.08, 5, 5]} />
        <meshBasicMaterial color="#cccccc" transparent opacity={0.3} />
      </mesh>
      <mesh position={[0.45, 2.15, -0.15]}>
        <sphereGeometry args={[0.06, 5, 5]} />
        <meshBasicMaterial color="#cccccc" transparent opacity={0.2} />
      </mesh>
    </group>
  )
}

// ── Default export ──────────────────────────────────────────────────
interface EnvironmentProps {
  progressRef: React.MutableRefObject<number>
}

export default function Environment({ progressRef }: EnvironmentProps) {
  return (
    <group>
      <TrailMarkers progressRef={progressRef} />
      <SafetyFence progressRef={progressRef} />
      <SkiLiftPoles progressRef={progressRef} />
      <OtherSkiers progressRef={progressRef} />
      <Wolves progressRef={progressRef} />
      <Rabbits progressRef={progressRef} />
      <Eagles progressRef={progressRef} />
      <FrozenPonds progressRef={progressRef} />
      <Boulders progressRef={progressRef} />
      <SkiCabins progressRef={progressRef} />
    </group>
  )
}
