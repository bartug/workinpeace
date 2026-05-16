import { useRef, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { pathX, pathTangent } from './Terrain'

interface SkierProps {
  progressRef: React.MutableRefObject<number>
  leanRef: React.MutableRefObject<number>
  speedRef: React.MutableRefObject<number>
  isAuto: boolean
  isNight?: boolean
}

const DEFAULT_SPEED = 7
const MIN_SPEED = 3
const MAX_SPEED = 14
const LEAN_SPEED = 2.5
const MAX_LEAN = 0.3
const SLOPE_HALF = 4

function Headlamp() {
  const lightRef = useRef<THREE.SpotLight>(null)
  const targetRef = useRef<THREE.Object3D>(null)

  useFrame(() => {
    if (lightRef.current && targetRef.current) {
      lightRef.current.target = targetRef.current
    }
  })

  return (
    <>
      <spotLight
        ref={lightRef}
        position={[0, 1.4, 0.3]}
        angle={0.6}
        penumbra={0.6}
        intensity={5}
        distance={35}
        color="#ffeecc"
      />
      <object3D ref={targetRef} position={[0, -0.2, 8]} />
      <mesh position={[0, 1.4, 0.31]}>
        <sphereGeometry args={[0.02, 6, 6]} />
        <meshBasicMaterial color="#ffffdd" />
      </mesh>
    </>
  )
}

// ── Snow spray particles ────────────────────────────────────────────
function SnowSpray({
  speedRef,
  leanRef,
}: {
  speedRef: React.MutableRefObject<number>
  leanRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Points>(null)
  const count = 40

  const basePositions = useMemo(
    () => new Float32Array(count * 3),
    []
  )

  useFrame((state) => {
    if (!ref.current) return
    const t = state.clock.elapsedTime
    const speed = speedRef.current
    const lean = leanRef.current
    const pos = ref.current.geometry.attributes.position.array as Float32Array
    const intensity = Math.abs(lean) * speed * 0.3

    for (let i = 0; i < count; i++) {
      const life = ((t * 3 + i * 0.7) % 1)
      const side = lean > 0 ? -1 : 1
      pos[i * 3] = side * (0.2 + life * intensity * 0.5) + (Math.random() - 0.5) * 0.3
      pos[i * 3 + 1] = life * 0.8 + Math.random() * 0.2
      pos[i * 3 + 2] = -0.3 - life * speed * 0.05
    }
    ref.current.geometry.attributes.position.needsUpdate = true

    const mat = ref.current.material as THREE.PointsMaterial
    mat.opacity = Math.min(intensity * 0.6, 0.7)
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[basePositions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#ffffff"
        size={0.06}
        transparent
        opacity={0}
        depthWrite={false}
      />
    </points>
  )
}

export default function Skier({ progressRef, leanRef, speedRef, isAuto, isNight }: SkierProps) {
  const groupRef = useRef<THREE.Group>(null)
  const bodyGroupRef = useRef<THREE.Group>(null)
  const headRef = useRef<THREE.Group>(null)
  const leftArmRef = useRef<THREE.Group>(null)
  const rightArmRef = useRef<THREE.Group>(null)
  const laneOffsetRef = useRef(0)
  const keysRef = useRef({ left: false, right: false, up: false, down: false })

  useEffect(() => {
    function onDown(e: KeyboardEvent) {
      if (e.key === 'z' || e.key === 'Z') return
      const k = e.key.toLowerCase()
      if (k === 'a' || e.key === 'ArrowLeft') keysRef.current.left = true
      if (k === 'd' || e.key === 'ArrowRight') keysRef.current.right = true
      if (k === 'w' || e.key === 'ArrowUp') keysRef.current.up = true
      if (k === 's' || e.key === 'ArrowDown') keysRef.current.down = true
    }
    function onUp(e: KeyboardEvent) {
      const k = e.key.toLowerCase()
      if (k === 'a' || e.key === 'ArrowLeft') keysRef.current.left = false
      if (k === 'd' || e.key === 'ArrowRight') keysRef.current.right = false
      if (k === 'w' || e.key === 'ArrowUp') keysRef.current.up = false
      if (k === 's' || e.key === 'ArrowDown') keysRef.current.down = false
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
    }
  }, [])

  useFrame((state, delta) => {
    if (!groupRef.current) return
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime

    // ── Speed ──────────────────────────────────────────────────
    if (isAuto) {
      speedRef.current = THREE.MathUtils.lerp(speedRef.current, DEFAULT_SPEED, dt * 2)
    } else {
      const { up, down } = keysRef.current
      const target = up ? MAX_SPEED : down ? MIN_SPEED : DEFAULT_SPEED
      speedRef.current = THREE.MathUtils.lerp(speedRef.current, target, dt * 2.5)
    }
    speedRef.current = THREE.MathUtils.clamp(speedRef.current, MIN_SPEED, MAX_SPEED)

    // ── Progress ───────────────────────────────────────────────
    progressRef.current -= speedRef.current * dt
    const pz = progressRef.current

    // ── Steering ───────────────────────────────────────────────
    if (isAuto) {
      const tang = pathTangent(pz)
      const targetLean = THREE.MathUtils.clamp(-tang * 3.5, -MAX_LEAN, MAX_LEAN)
      leanRef.current = THREE.MathUtils.lerp(leanRef.current, targetLean, dt * 3)
      laneOffsetRef.current = THREE.MathUtils.lerp(
        laneOffsetRef.current,
        Math.sin(pz * 0.006) * 1.2,
        dt * 1.5
      )
    } else {
      const { left, right } = keysRef.current
      if (left) {
        laneOffsetRef.current = THREE.MathUtils.lerp(laneOffsetRef.current, -(SLOPE_HALF - 0.8), dt * 2.5)
        leanRef.current = THREE.MathUtils.lerp(leanRef.current, -MAX_LEAN, dt * LEAN_SPEED)
      } else if (right) {
        laneOffsetRef.current = THREE.MathUtils.lerp(laneOffsetRef.current, SLOPE_HALF - 0.8, dt * 2.5)
        leanRef.current = THREE.MathUtils.lerp(leanRef.current, MAX_LEAN, dt * LEAN_SPEED)
      } else {
        laneOffsetRef.current = THREE.MathUtils.lerp(laneOffsetRef.current, 0, dt * 2)
        leanRef.current = THREE.MathUtils.lerp(leanRef.current, 0, dt * LEAN_SPEED * 1.5)
      }
    }

    // ── Position ───────────────────────────────────────────────
    const roadCenterX = pathX(pz)
    const targetX = roadCenterX + laneOffsetRef.current
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, dt * 5)
    groupRef.current.position.y = 0
    groupRef.current.position.z = 0

    // ── Rotation ───────────────────────────────────────────────
    const tangent = pathTangent(pz)
    groupRef.current.rotation.y = Math.PI - Math.atan2(tangent, 1)
    groupRef.current.rotation.z = leanRef.current

    // ── Body tuck (lean forward when fast) ─────────────────────
    if (bodyGroupRef.current) {
      const tuck = THREE.MathUtils.mapLinear(speedRef.current, MIN_SPEED, MAX_SPEED, 0.05, 0.35)
      bodyGroupRef.current.rotation.x = THREE.MathUtils.lerp(bodyGroupRef.current.rotation.x, tuck, dt * 3)
      bodyGroupRef.current.position.y = Math.sin(t * 4) * 0.01
    }

    // ── Head subtle look ───────────────────────────────────────
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.25) * 0.05
    }

    // ── Arms swing with turns ──────────────────────────────────
    const armSwing = leanRef.current * 1.2
    if (leftArmRef.current) {
      leftArmRef.current.rotation.z = -0.3 + armSwing
      leftArmRef.current.rotation.x = 0.4
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.z = 0.3 + armSwing
      rightArmRef.current.rotation.x = 0.4
    }
  })

  return (
    <group ref={groupRef}>
      {/* ═══════════════ SKIS ═══════════════ */}
      {/* Left ski */}
      <mesh position={[-0.12, 0.02, 0]}>
        <boxGeometry args={[0.1, 0.03, 1.4]} />
        <meshLambertMaterial color="#2255aa" flatShading />
      </mesh>
      {/* Left ski tip (curved up) */}
      <mesh position={[-0.12, 0.06, 0.72]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[0.1, 0.03, 0.15]} />
        <meshLambertMaterial color="#2255aa" flatShading />
      </mesh>
      {/* Right ski */}
      <mesh position={[0.12, 0.02, 0]}>
        <boxGeometry args={[0.1, 0.03, 1.4]} />
        <meshLambertMaterial color="#2255aa" flatShading />
      </mesh>
      {/* Right ski tip */}
      <mesh position={[0.12, 0.06, 0.72]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[0.1, 0.03, 0.15]} />
        <meshLambertMaterial color="#2255aa" flatShading />
      </mesh>

      {/* Ski bindings */}
      <mesh position={[-0.12, 0.06, 0.05]}>
        <boxGeometry args={[0.08, 0.04, 0.12]} />
        <meshLambertMaterial color="#333" flatShading />
      </mesh>
      <mesh position={[0.12, 0.06, 0.05]}>
        <boxGeometry args={[0.08, 0.04, 0.12]} />
        <meshLambertMaterial color="#333" flatShading />
      </mesh>

      {/* ═══════════════ RIDER ═══════════════ */}
      <group ref={bodyGroupRef}>
        {/* Ski boots */}
        <mesh position={[-0.12, 0.14, 0.05]}>
          <boxGeometry args={[0.1, 0.14, 0.16]} />
          <meshLambertMaterial color="#2a2a2a" flatShading />
        </mesh>
        <mesh position={[0.12, 0.14, 0.05]}>
          <boxGeometry args={[0.1, 0.14, 0.16]} />
          <meshLambertMaterial color="#2a2a2a" flatShading />
        </mesh>

        {/* Legs (ski pants) */}
        <mesh position={[-0.1, 0.38, 0.02]}>
          <boxGeometry args={[0.12, 0.35, 0.12]} />
          <meshLambertMaterial color="#1a1a3a" flatShading />
        </mesh>
        <mesh position={[0.1, 0.38, 0.02]}>
          <boxGeometry args={[0.12, 0.35, 0.12]} />
          <meshLambertMaterial color="#1a1a3a" flatShading />
        </mesh>

        {/* Torso (ski jacket) */}
        <mesh position={[0, 0.74, 0.02]}>
          <boxGeometry args={[0.3, 0.35, 0.22]} />
          <meshLambertMaterial color="#cc2244" flatShading />
        </mesh>
        {/* Jacket collar */}
        <mesh position={[0, 0.93, 0.02]}>
          <boxGeometry args={[0.26, 0.06, 0.2]} />
          <meshLambertMaterial color="#dd3355" flatShading />
        </mesh>
        {/* Jacket zipper line */}
        <mesh position={[0, 0.74, 0.12]}>
          <boxGeometry args={[0.02, 0.3, 0.01]} />
          <meshLambertMaterial color="#888" flatShading />
        </mesh>

        {/* ── Arms + poles ── */}
        <group ref={leftArmRef} position={[-0.2, 0.82, 0.04]}>
          {/* Upper arm (jacket) */}
          <mesh position={[0, -0.1, 0]}>
            <boxGeometry args={[0.1, 0.2, 0.1]} />
            <meshLambertMaterial color="#cc2244" flatShading />
          </mesh>
          {/* Forearm + glove */}
          <mesh position={[-0.02, -0.28, 0.06]}>
            <boxGeometry args={[0.09, 0.18, 0.09]} />
            <meshLambertMaterial color="#cc2244" flatShading />
          </mesh>
          <mesh position={[-0.02, -0.38, 0.08]}>
            <boxGeometry args={[0.1, 0.08, 0.1]} />
            <meshLambertMaterial color="#222" flatShading />
          </mesh>
          {/* Ski pole */}
          <mesh position={[-0.02, -0.38, 0.08]}>
            <cylinderGeometry args={[0.012, 0.012, 1.1, 4]} />
            <meshLambertMaterial color="#aaa" />
          </mesh>
          {/* Pole basket */}
          <mesh position={[-0.02, -0.92, 0.08]}>
            <cylinderGeometry args={[0.04, 0.04, 0.01, 6]} />
            <meshLambertMaterial color="#333" />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[0.2, 0.82, 0.04]}>
          <mesh position={[0, -0.1, 0]}>
            <boxGeometry args={[0.1, 0.2, 0.1]} />
            <meshLambertMaterial color="#cc2244" flatShading />
          </mesh>
          <mesh position={[0.02, -0.28, 0.06]}>
            <boxGeometry args={[0.09, 0.18, 0.09]} />
            <meshLambertMaterial color="#cc2244" flatShading />
          </mesh>
          <mesh position={[0.02, -0.38, 0.08]}>
            <boxGeometry args={[0.1, 0.08, 0.1]} />
            <meshLambertMaterial color="#222" flatShading />
          </mesh>
          <mesh position={[0.02, -0.38, 0.08]}>
            <cylinderGeometry args={[0.012, 0.012, 1.1, 4]} />
            <meshLambertMaterial color="#aaa" />
          </mesh>
          <mesh position={[0.02, -0.92, 0.08]}>
            <cylinderGeometry args={[0.04, 0.04, 0.01, 6]} />
            <meshLambertMaterial color="#333" />
          </mesh>
        </group>

        {/* ── Head group ── */}
        <group ref={headRef} position={[0, 1.14, 0.06]}>
          {/* Head */}
          <mesh>
            <sphereGeometry args={[0.16, 16, 12]} />
            <meshStandardMaterial color="#f5cfa0" roughness={0.7} />
          </mesh>

          {/* Beanie */}
          <mesh position={[0, 0.08, -0.01]}>
            <sphereGeometry args={[0.18, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshLambertMaterial color="#cc2244" flatShading />
          </mesh>
          {/* Beanie rim */}
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.06, 10]} />
            <meshLambertMaterial color="#dd3355" flatShading />
          </mesh>
          {/* Beanie pom-pom */}
          <mesh position={[0, 0.24, 0]}>
            <sphereGeometry args={[0.05, 6, 6]} />
            <meshLambertMaterial color="#ffffff" flatShading />
          </mesh>

          {/* Goggles */}
          <mesh position={[0, 0.02, 0.14]}>
            <boxGeometry args={[0.28, 0.1, 0.06]} />
            <meshLambertMaterial color="#333" flatShading />
          </mesh>
          {/* Goggle lenses */}
          <mesh position={[-0.07, 0.02, 0.17]}>
            <boxGeometry args={[0.1, 0.06, 0.01]} />
            <meshStandardMaterial color="#4488cc" roughness={0.1} metalness={0.5} />
          </mesh>
          <mesh position={[0.07, 0.02, 0.17]}>
            <boxGeometry args={[0.1, 0.06, 0.01]} />
            <meshStandardMaterial color="#4488cc" roughness={0.1} metalness={0.5} />
          </mesh>

          {/* Mouth (subtle smile) */}
          <mesh position={[0, -0.07, 0.14]}>
            <boxGeometry args={[0.06, 0.015, 0.01]} />
            <meshBasicMaterial color="#c97a5a" />
          </mesh>

          {/* Cheek blush */}
          <mesh position={[-0.11, -0.04, 0.1]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshBasicMaterial color="#ff9999" transparent opacity={0.5} />
          </mesh>
          <mesh position={[0.11, -0.04, 0.1]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshBasicMaterial color="#ff9999" transparent opacity={0.5} />
          </mesh>

          {/* Scarf / neck gaiter */}
          <mesh position={[0, -0.14, 0.02]}>
            <cylinderGeometry args={[0.13, 0.14, 0.1, 8]} />
            <meshLambertMaterial color="#2266aa" flatShading />
          </mesh>
        </group>
      </group>

      {/* Snow spray effect */}
      <SnowSpray speedRef={speedRef} leanRef={leanRef} />

      {/* Headlamp (night only) */}
      {isNight && <Headlamp />}
    </group>
  )
}
