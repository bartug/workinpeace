import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { pathX } from './Terrain'

const SEG_LEN = 2
const SEG_COUNT = 80
const PERIOD = SEG_COUNT * SEG_LEN
const WALL_Z = -1.5

function wrap(rawY: number, py: number): number {
  return (((rawY - py) % PERIOD) + PERIOD) % PERIOD - PERIOD / 2
}

// ── Mountain goats ──────────────────────────────────────────────────
const GOAT_COUNT = 8

function Goats({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const goatData = useMemo(
    () =>
      Array.from({ length: GOAT_COUNT }, (_, i) => ({
        yOff: -(i / GOAT_COUNT) * PERIOD - 10,
        xOff: (i % 2 === 0 ? 1 : -1) * (3 + Math.random() * 5),
        rotY: (Math.random() - 0.5) * 1.5,
      })),
    []
  )

  return (
    <group>
      {goatData.map((g, i) => (
        <GoatInstance key={i} data={g} progressRef={progressRef} />
      ))}
    </group>
  )
}

function GoatInstance({
  data,
  progressRef,
}: {
  data: { yOff: number; xOff: number; rotY: number }
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (!ref.current) return
    const py = progressRef.current
    const localY = wrap(data.yOff, py)
    const worldY = py + localY
    const x = pathX(worldY) + data.xOff
    const t = state.clock.elapsedTime

    ref.current.position.set(x, localY, WALL_Z + 0.6)
    ref.current.rotation.y = data.rotY + Math.sin(t * 0.4 + data.yOff) * 0.2
  })

  return (
    <group ref={ref} scale={0.55}>
      {/* Body */}
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[0.2, 0.2, 0.4]} />
        <meshLambertMaterial color="#c8b8a0" flatShading />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.42, 0.25]}>
        <boxGeometry args={[0.14, 0.14, 0.16]} />
        <meshLambertMaterial color="#c8b8a0" flatShading />
      </mesh>
      {/* Horns */}
      <mesh position={[-0.05, 0.54, 0.24]} rotation={[0.3, 0, -0.3]}>
        <coneGeometry args={[0.02, 0.1, 4]} />
        <meshLambertMaterial color="#8a7a60" flatShading />
      </mesh>
      <mesh position={[0.05, 0.54, 0.24]} rotation={[0.3, 0, 0.3]}>
        <coneGeometry args={[0.02, 0.1, 4]} />
        <meshLambertMaterial color="#8a7a60" flatShading />
      </mesh>
      {/* Beard */}
      <mesh position={[0, 0.34, 0.32]}>
        <boxGeometry args={[0.04, 0.06, 0.03]} />
        <meshLambertMaterial color="#d0c0a8" flatShading />
      </mesh>
      {/* Legs */}
      {[[-0.06, 0.12, 0.12], [0.06, 0.12, 0.12], [-0.06, 0.12, -0.12], [0.06, 0.12, -0.12]].map(
        (pos, i) => (
          <mesh key={i} position={pos as [number, number, number]}>
            <boxGeometry args={[0.04, 0.24, 0.04]} />
            <meshLambertMaterial color="#a09080" flatShading />
          </mesh>
        )
      )}
      {/* Tail */}
      <mesh position={[0, 0.4, -0.22]} rotation={[-0.4, 0, 0]}>
        <boxGeometry args={[0.03, 0.06, 0.03]} />
        <meshLambertMaterial color="#c8b8a0" flatShading />
      </mesh>
    </group>
  )
}

// ── Eagles + nests ──────────────────────────────────────────────────
const EAGLE_COUNT = 5
const NEST_COUNT = 4

function Eagles({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const bodyRef = useRef<THREE.InstancedMesh>(null)
  const wingLRef = useRef<THREE.InstancedMesh>(null)
  const wingRRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(
    () =>
      Array.from({ length: EAGLE_COUNT }, (_, i) => ({
        yOff: -(i / EAGLE_COUNT) * PERIOD,
        xOff: (Math.random() - 0.5) * 20,
        radius: 4 + Math.random() * 6,
        speed: 0.15 + Math.random() * 0.1,
        phase: Math.random() * Math.PI * 2,
        zBase: 2 + Math.random() * 5,
      })),
    []
  )

  useFrame((state) => {
    if (!bodyRef.current || !wingLRef.current || !wingRRef.current) return
    const py = progressRef.current
    const t = state.clock.elapsedTime

    data.forEach((e, i) => {
      const localY = wrap(e.yOff, py)
      const worldY = py + localY
      const roadX = pathX(worldY)
      const angle = t * e.speed + e.phase
      const x = roadX + e.xOff + Math.cos(angle) * e.radius
      const y = localY + Math.sin(t * 0.4 + e.phase) * 1
      const z = e.zBase + Math.sin(angle) * e.radius * 0.3

      dummy.position.set(x, y, z)
      dummy.rotation.set(0, -angle + Math.PI / 2, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      bodyRef.current!.setMatrixAt(i, dummy.matrix)

      const flapAngle = Math.sin(t * 1.2 + e.phase) * 0.25
      dummy.position.set(x - Math.cos(angle) * 0.4, y + flapAngle * 0.4, z + Math.sin(angle) * 0.4)
      dummy.rotation.set(flapAngle, -angle + Math.PI / 2, -0.1)
      dummy.updateMatrix()
      wingLRef.current!.setMatrixAt(i, dummy.matrix)

      dummy.position.set(x + Math.cos(angle) * 0.4, y - flapAngle * 0.4, z - Math.sin(angle) * 0.4)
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
        <boxGeometry args={[0.15, 0.12, 0.35]} />
        <meshLambertMaterial color="#3a2a1a" flatShading />
      </instancedMesh>
      <instancedMesh ref={wingLRef} args={[undefined, undefined, EAGLE_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.9, 0.03, 0.25]} />
        <meshLambertMaterial color="#4a3a2a" flatShading />
      </instancedMesh>
      <instancedMesh ref={wingRRef} args={[undefined, undefined, EAGLE_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.9, 0.03, 0.25]} />
        <meshLambertMaterial color="#4a3a2a" flatShading />
      </instancedMesh>
    </>
  )
}

function EagleNests({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const nestData = useMemo(
    () =>
      Array.from({ length: NEST_COUNT }, (_, i) => ({
        yOff: -(i / NEST_COUNT) * PERIOD - PERIOD * 0.15,
        xOff: (i % 2 === 0 ? 1 : -1) * (4 + Math.random() * 4),
      })),
    []
  )

  return (
    <group>
      {nestData.map((n, i) => (
        <NestInstance key={i} data={n} progressRef={progressRef} />
      ))}
    </group>
  )
}

function NestInstance({
  data,
  progressRef,
}: {
  data: { yOff: number; xOff: number }
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame(() => {
    if (!ref.current) return
    const py = progressRef.current
    const localY = wrap(data.yOff, py)
    const worldY = py + localY
    const x = pathX(worldY) + data.xOff
    ref.current.position.set(x, localY, WALL_Z + 0.3)
  })

  return (
    <group ref={ref}>
      {/* Nest base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.25, 0.3, 0.1, 8]} />
        <meshLambertMaterial color="#6a5a3a" flatShading />
      </mesh>
      {/* Twigs */}
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.22, 0.04, 4, 8]} />
        <meshLambertMaterial color="#5a4a2a" flatShading />
      </mesh>
      {/* Eggs */}
      <mesh position={[-0.05, 0.06, 0]}>
        <sphereGeometry args={[0.04, 5, 5]} />
        <meshLambertMaterial color="#eee8dd" flatShading />
      </mesh>
      <mesh position={[0.05, 0.06, 0.03]}>
        <sphereGeometry args={[0.035, 5, 5]} />
        <meshLambertMaterial color="#eee8dd" flatShading />
      </mesh>
    </group>
  )
}

// ── Skeleton climbers (dead, hanging from ropes) ────────────────────
const SKELETON_COUNT = 5

function SkeletonClimbers({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const skelData = useMemo(
    () =>
      Array.from({ length: SKELETON_COUNT }, (_, i) => ({
        yOff: -(i / SKELETON_COUNT) * PERIOD - PERIOD * 0.4,
        xOff: (i % 2 === 0 ? 1 : -1) * (1 + Math.random() * 4),
        rotZ: (Math.random() - 0.5) * 0.6,
      })),
    []
  )

  return (
    <group>
      {skelData.map((s, i) => (
        <SkeletonInstance key={i} data={s} progressRef={progressRef} />
      ))}
    </group>
  )
}

function SkeletonInstance({
  data,
  progressRef,
}: {
  data: { yOff: number; xOff: number; rotZ: number }
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (!ref.current) return
    const py = progressRef.current
    const localY = wrap(data.yOff, py)
    const worldY = py + localY
    const x = pathX(worldY) + data.xOff
    const t = state.clock.elapsedTime

    ref.current.position.set(x, localY, WALL_Z + 0.5)
    // Gentle swaying in wind
    ref.current.rotation.z = data.rotZ + Math.sin(t * 0.5 + data.yOff) * 0.05
  })

  return (
    <group ref={ref}>
      {/* Rope from above */}
      <mesh position={[0, 0.8, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.2, 4]} />
        <meshLambertMaterial color="#8a7a50" />
      </mesh>
      {/* Skull */}
      <mesh position={[0, 0.3, 0.04]}>
        <sphereGeometry args={[0.1, 6, 6]} />
        <meshLambertMaterial color="#d8d0c0" flatShading />
      </mesh>
      {/* Eye sockets */}
      <mesh position={[-0.03, 0.32, 0.12]}>
        <sphereGeometry args={[0.025, 4, 4]} />
        <meshBasicMaterial color="#222" />
      </mesh>
      <mesh position={[0.03, 0.32, 0.12]}>
        <sphereGeometry args={[0.025, 4, 4]} />
        <meshBasicMaterial color="#222" />
      </mesh>
      {/* Torso (ribcage) */}
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[0.16, 0.25, 0.1]} />
        <meshLambertMaterial color="#d0c8b8" flatShading />
      </mesh>
      {/* Arms hanging */}
      <mesh position={[-0.12, 0.0, 0]} rotation={[0, 0, 0.3]}>
        <boxGeometry args={[0.04, 0.2, 0.04]} />
        <meshLambertMaterial color="#d0c8b8" flatShading />
      </mesh>
      <mesh position={[0.12, -0.02, 0]} rotation={[0, 0, -0.2]}>
        <boxGeometry args={[0.04, 0.22, 0.04]} />
        <meshLambertMaterial color="#d0c8b8" flatShading />
      </mesh>
      {/* Legs hanging */}
      <mesh position={[-0.04, -0.2, 0]} rotation={[0, 0, 0.1]}>
        <boxGeometry args={[0.04, 0.22, 0.04]} />
        <meshLambertMaterial color="#d0c8b8" flatShading />
      </mesh>
      <mesh position={[0.04, -0.22, 0]} rotation={[0, 0, -0.15]}>
        <boxGeometry args={[0.04, 0.24, 0.04]} />
        <meshLambertMaterial color="#d0c8b8" flatShading />
      </mesh>
      {/* Tattered clothing */}
      <mesh position={[0, 0.05, 0.06]}>
        <boxGeometry args={[0.18, 0.15, 0.02]} />
        <meshLambertMaterial color="#5a6a5a" transparent opacity={0.5} flatShading />
      </mesh>
    </group>
  )
}

// ── Other live climbers ─────────────────────────────────────────────
const LIVE_CLIMBER_COUNT = 6
const CLIMBER_COLORS = ['#cc3344', '#33aa55', '#3355cc', '#dd8822', '#8833cc', '#33bbcc']

function OtherClimbers({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const climberData = useMemo(
    () =>
      Array.from({ length: LIVE_CLIMBER_COUNT }, (_, i) => ({
        yOff: -(i / LIVE_CLIMBER_COUNT) * PERIOD - 25,
        xOff: (i % 2 === 0 ? 1 : -1) * (1.5 + Math.random() * 3),
        color: CLIMBER_COLORS[i % CLIMBER_COLORS.length],
      })),
    []
  )

  return (
    <group>
      {climberData.map((c, i) => (
        <LiveClimberInstance key={i} data={c} progressRef={progressRef} />
      ))}
    </group>
  )
}

function LiveClimberInstance({
  data,
  progressRef,
}: {
  data: { yOff: number; xOff: number; color: string }
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (!ref.current) return
    const py = progressRef.current
    const localY = wrap(data.yOff, py)
    const worldY = py + localY
    const x = pathX(worldY) + data.xOff
    const t = state.clock.elapsedTime

    ref.current.position.set(x, localY, WALL_Z + 0.4)
    // Subtle climbing motion
    ref.current.position.y = localY + Math.sin(t * 0.8 + data.yOff) * 0.05
  })

  return (
    <group ref={ref} rotation={[0, Math.PI, 0]} scale={0.8}>
      {/* Boots */}
      <mesh position={[-0.06, 0.06, 0]}>
        <boxGeometry args={[0.08, 0.1, 0.1]} />
        <meshLambertMaterial color="#3a3a3a" flatShading />
      </mesh>
      <mesh position={[0.06, 0.06, 0]}>
        <boxGeometry args={[0.08, 0.1, 0.1]} />
        <meshLambertMaterial color="#3a3a3a" flatShading />
      </mesh>
      {/* Legs */}
      <mesh position={[-0.06, 0.28, 0]}>
        <boxGeometry args={[0.09, 0.26, 0.09]} />
        <meshLambertMaterial color="#3a4a3a" flatShading />
      </mesh>
      <mesh position={[0.06, 0.28, 0]}>
        <boxGeometry args={[0.09, 0.26, 0.09]} />
        <meshLambertMaterial color="#3a4a3a" flatShading />
      </mesh>
      {/* Torso */}
      <mesh position={[0, 0.58, 0]}>
        <boxGeometry args={[0.22, 0.28, 0.16]} />
        <meshLambertMaterial color={data.color} flatShading />
      </mesh>
      {/* Backpack */}
      <mesh position={[0, 0.58, -0.1]}>
        <boxGeometry args={[0.16, 0.22, 0.1]} />
        <meshLambertMaterial color="#4a5a4a" flatShading />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.84, 0.02]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshStandardMaterial color="#f5cfa0" roughness={0.7} />
      </mesh>
      {/* Helmet */}
      <mesh position={[0, 0.88, 0]}>
        <sphereGeometry args={[0.12, 6, 4, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshLambertMaterial color={data.color} flatShading />
      </mesh>
      {/* Rope */}
      <mesh position={[0, 0.3, 0.08]}>
        <cylinderGeometry args={[0.01, 0.01, 0.5, 4]} />
        <meshLambertMaterial color="#c8a050" />
      </mesh>
    </group>
  )
}

// ── Caves (dark openings in wall) ───────────────────────────────────
const CAVE_COUNT = 6

function Caves({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(
    () =>
      Array.from({ length: CAVE_COUNT }, (_, i) => ({
        yOff: -(i / CAVE_COUNT) * PERIOD - PERIOD * 0.25,
        xOff: (i % 2 === 0 ? 1 : -1) * (2 + Math.random() * 5),
        width: 0.8 + Math.random() * 1.2,
        height: 0.6 + Math.random() * 0.8,
      })),
    []
  )

  useFrame(() => {
    if (!meshRef.current) return
    const py = progressRef.current

    data.forEach((c, i) => {
      const localY = wrap(c.yOff, py)
      const worldY = py + localY
      const x = pathX(worldY) + c.xOff
      dummy.position.set(x, localY, WALL_Z + 0.02)
      dummy.scale.set(c.width, c.height, 0.3)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, CAVE_COUNT]} frustumCulled={false}>
      <sphereGeometry args={[1, 6, 4, 0, Math.PI, 0, Math.PI]} />
      <meshLambertMaterial color="#1a1518" flatShading />
    </instancedMesh>
  )
}

// ── Watchers (people on ledges looking down) ────────────────────────
const WATCHER_COUNT = 4

function Watchers({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const watcherData = useMemo(
    () =>
      Array.from({ length: WATCHER_COUNT }, (_, i) => ({
        yOff: -(i / WATCHER_COUNT) * PERIOD - PERIOD * 0.6,
        xOff: (i % 2 === 0 ? 1 : -1) * (3 + Math.random() * 4),
      })),
    []
  )

  return (
    <group>
      {watcherData.map((w, i) => (
        <WatcherInstance key={i} data={w} progressRef={progressRef} />
      ))}
    </group>
  )
}

function WatcherInstance({
  data,
  progressRef,
}: {
  data: { yOff: number; xOff: number }
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame(() => {
    if (!ref.current) return
    const py = progressRef.current
    const localY = wrap(data.yOff, py)
    const worldY = py + localY
    const x = pathX(worldY) + data.xOff
    ref.current.position.set(x, localY, WALL_Z + 0.7)
  })

  return (
    <group ref={ref} scale={0.7}>
      {/* Sitting body */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[0.2, 0.25, 0.15]} />
        <meshLambertMaterial color="#aa5533" flatShading />
      </mesh>
      {/* Legs (sitting, extended forward) */}
      <mesh position={[-0.06, 0.04, 0.12]} rotation={[0.8, 0, 0]}>
        <boxGeometry args={[0.08, 0.2, 0.08]} />
        <meshLambertMaterial color="#3a4a5a" flatShading />
      </mesh>
      <mesh position={[0.06, 0.04, 0.12]} rotation={[0.8, 0, 0]}>
        <boxGeometry args={[0.08, 0.2, 0.08]} />
        <meshLambertMaterial color="#3a4a5a" flatShading />
      </mesh>
      {/* Head (looking down) */}
      <mesh position={[0, 0.44, 0.06]} rotation={[0.3, 0, 0]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshStandardMaterial color="#f5cfa0" roughness={0.7} />
      </mesh>
      {/* Beanie */}
      <mesh position={[0, 0.5, 0.04]}>
        <sphereGeometry args={[0.11, 6, 4, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshLambertMaterial color="#dd4444" flatShading />
      </mesh>
    </group>
  )
}

// ── Pitons / anchors (metal pieces in rock) ─────────────────────────
const PITON_COUNT = 30

function Pitons({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const ringRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const data = useMemo(
    () =>
      Array.from({ length: PITON_COUNT }, (_, i) => ({
        yOff: -(i / PITON_COUNT) * PERIOD,
        xOff: (Math.random() - 0.5) * 4,
      })),
    []
  )

  useFrame(() => {
    if (!meshRef.current || !ringRef.current) return
    const py = progressRef.current

    data.forEach((p, i) => {
      const localY = wrap(p.yOff, py)
      const worldY = py + localY
      const x = pathX(worldY) + p.xOff
      const depthVar = Math.sin(worldY * 0.05) * 0.4

      // Piton spike
      dummy.position.set(x, localY, WALL_Z + depthVar + 0.12)
      dummy.scale.set(1, 1, 1)
      dummy.rotation.set(Math.PI / 2, 0, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)

      // Ring
      dummy.position.set(x, localY, WALL_Z + depthVar + 0.18)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      ringRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
    ringRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={meshRef} args={[undefined, undefined, PITON_COUNT]} frustumCulled={false}>
        <coneGeometry args={[0.02, 0.08, 4]} />
        <meshStandardMaterial color="#888899" roughness={0.3} metalness={0.7} />
      </instancedMesh>
      <instancedMesh ref={ringRef} args={[undefined, undefined, PITON_COUNT]} frustumCulled={false}>
        <torusGeometry args={[0.025, 0.006, 4, 8]} />
        <meshStandardMaterial color="#999aaa" roughness={0.3} metalness={0.7} />
      </instancedMesh>
    </>
  )
}

// ── Default export ──────────────────────────────────────────────────
interface EnvironmentProps {
  progressRef: React.MutableRefObject<number>
}

export default function Environment({ progressRef }: EnvironmentProps) {
  return (
    <group>
      <Goats progressRef={progressRef} />
      <Eagles progressRef={progressRef} />
      <EagleNests progressRef={progressRef} />
      <SkeletonClimbers progressRef={progressRef} />
      <OtherClimbers progressRef={progressRef} />
      <Caves progressRef={progressRef} />
      <Watchers progressRef={progressRef} />
      <Pitons progressRef={progressRef} />
    </group>
  )
}
