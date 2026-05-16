import { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { pathX, pathTangent } from './Terrain'

interface ClimberProps {
  progressRef: React.MutableRefObject<number>
  leanRef: React.MutableRefObject<number>
  speedRef: React.MutableRefObject<number>
  isAuto: boolean
  isNight?: boolean
}

const DEFAULT_SPEED = 3
const MIN_SPEED = 1
const MAX_SPEED = 5
const LEAN_SPEED = 2
const MAX_LEAN = 0.25
const ROUTE_HALF = 3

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
        position={[0, 1.55, 0.15]}
        angle={0.6}
        penumbra={0.6}
        intensity={4}
        distance={25}
        color="#ffeecc"
      />
      <object3D ref={targetRef} position={[0, 4, -2]} />
      <mesh position={[0, 1.55, 0.16]}>
        <sphereGeometry args={[0.018, 6, 6]} />
        <meshBasicMaterial color="#ffffdd" />
      </mesh>
    </>
  )
}

export default function Climber({ progressRef, leanRef, speedRef, isAuto, isNight }: ClimberProps) {
  const groupRef = useRef<THREE.Group>(null)
  const bodyGroupRef = useRef<THREE.Group>(null)
  const leftArmRef = useRef<THREE.Group>(null)
  const rightArmRef = useRef<THREE.Group>(null)
  const leftLegRef = useRef<THREE.Group>(null)
  const rightLegRef = useRef<THREE.Group>(null)
  const headRef = useRef<THREE.Group>(null)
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

    // ── Progress (climbing UP = positive Y) ────────────────────
    progressRef.current += speedRef.current * dt
    const py = progressRef.current

    // ── Steering ───────────────────────────────────────────────
    if (isAuto) {
      const tang = pathTangent(py)
      const targetLean = THREE.MathUtils.clamp(-tang * 3, -MAX_LEAN, MAX_LEAN)
      leanRef.current = THREE.MathUtils.lerp(leanRef.current, targetLean, dt * 3)
      laneOffsetRef.current = THREE.MathUtils.lerp(
        laneOffsetRef.current,
        Math.sin(py * 0.008) * 1.0,
        dt * 1.5
      )
    } else {
      const { left, right } = keysRef.current
      if (left) {
        laneOffsetRef.current = THREE.MathUtils.lerp(laneOffsetRef.current, -(ROUTE_HALF - 0.5), dt * 2)
        leanRef.current = THREE.MathUtils.lerp(leanRef.current, -MAX_LEAN, dt * LEAN_SPEED)
      } else if (right) {
        laneOffsetRef.current = THREE.MathUtils.lerp(laneOffsetRef.current, ROUTE_HALF - 0.5, dt * 2)
        leanRef.current = THREE.MathUtils.lerp(leanRef.current, MAX_LEAN, dt * LEAN_SPEED)
      } else {
        laneOffsetRef.current = THREE.MathUtils.lerp(laneOffsetRef.current, 0, dt * 1.5)
        leanRef.current = THREE.MathUtils.lerp(leanRef.current, 0, dt * LEAN_SPEED * 1.5)
      }
    }

    // ── Position (player always at local y=0) ──────────────────
    const routeCenterX = pathX(py)
    const targetX = routeCenterX + laneOffsetRef.current
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, dt * 4)
    groupRef.current.position.y = 0
    groupRef.current.position.z = 0

    // ── Rotation: face the wall (-Z) + horizontal lean ─────────
    groupRef.current.rotation.y = Math.PI
    groupRef.current.rotation.z = -leanRef.current

    // ── Climbing animation ─────────────────────────────────────
    const climbPhase = py * 1.8
    const armReach = 0.4 + (speedRef.current / MAX_SPEED) * 0.25

    // Arms alternate reaching up
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = -Math.PI * 0.6 + Math.sin(climbPhase) * armReach
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = -Math.PI * 0.6 + Math.sin(climbPhase + Math.PI) * armReach
    }

    // Legs push in opposition
    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = Math.sin(climbPhase + Math.PI / 2) * 0.25
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = Math.sin(climbPhase + Math.PI * 1.5) * 0.25
    }

    // Body subtle sway
    if (bodyGroupRef.current) {
      bodyGroupRef.current.rotation.z = Math.sin(climbPhase * 0.5) * 0.03
      bodyGroupRef.current.position.y = Math.sin(climbPhase) * 0.02
    }

    // Head look around
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.3) * 0.08
    }
  })

  return (
    <group ref={groupRef}>
      <group ref={bodyGroupRef}>
        {/* ═══════════════ BOOTS ═══════════════ */}
        <mesh position={[-0.08, 0.08, 0]}>
          <boxGeometry args={[0.1, 0.14, 0.14]} />
          <meshLambertMaterial color="#5a3a2a" flatShading />
        </mesh>
        <mesh position={[0.08, 0.08, 0]}>
          <boxGeometry args={[0.1, 0.14, 0.14]} />
          <meshLambertMaterial color="#5a3a2a" flatShading />
        </mesh>

        {/* ═══════════════ LEGS ═══════════════ */}
        <group ref={leftLegRef} position={[-0.08, 0.35, 0]}>
          {/* Thigh */}
          <mesh position={[0, -0.08, 0]}>
            <boxGeometry args={[0.11, 0.2, 0.11]} />
            <meshLambertMaterial color="#4a6a5a" flatShading />
          </mesh>
          {/* Shin */}
          <mesh position={[0, -0.22, 0]}>
            <boxGeometry args={[0.1, 0.14, 0.1]} />
            <meshLambertMaterial color="#4a6a5a" flatShading />
          </mesh>
        </group>
        <group ref={rightLegRef} position={[0.08, 0.35, 0]}>
          <mesh position={[0, -0.08, 0]}>
            <boxGeometry args={[0.11, 0.2, 0.11]} />
            <meshLambertMaterial color="#4a6a5a" flatShading />
          </mesh>
          <mesh position={[0, -0.22, 0]}>
            <boxGeometry args={[0.1, 0.14, 0.1]} />
            <meshLambertMaterial color="#4a6a5a" flatShading />
          </mesh>
        </group>

        {/* ═══════════════ TORSO ═══════════════ */}
        {/* Climbing jacket */}
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[0.28, 0.34, 0.2]} />
          <meshLambertMaterial color="#cc5522" flatShading />
        </mesh>
        {/* Jacket pocket detail */}
        <mesh position={[0.08, 0.62, 0.105]}>
          <boxGeometry args={[0.1, 0.08, 0.01]} />
          <meshLambertMaterial color="#bb4418" flatShading />
        </mesh>

        {/* ── Harness ── */}
        <mesh position={[0, 0.52, 0.02]}>
          <boxGeometry args={[0.3, 0.05, 0.22]} />
          <meshLambertMaterial color="#333" flatShading />
        </mesh>
        {/* Harness leg loops */}
        <mesh position={[-0.1, 0.44, 0.02]}>
          <boxGeometry args={[0.12, 0.04, 0.14]} />
          <meshLambertMaterial color="#333" flatShading />
        </mesh>
        <mesh position={[0.1, 0.44, 0.02]}>
          <boxGeometry args={[0.12, 0.04, 0.14]} />
          <meshLambertMaterial color="#333" flatShading />
        </mesh>
        {/* Carabiner */}
        <mesh position={[0, 0.52, 0.14]}>
          <boxGeometry args={[0.04, 0.06, 0.02]} />
          <meshStandardMaterial color="#aabb44" roughness={0.2} metalness={0.6} />
        </mesh>

        {/* ── Backpack ── */}
        <mesh position={[0, 0.72, -0.12]}>
          <boxGeometry args={[0.22, 0.28, 0.14]} />
          <meshLambertMaterial color="#2255aa" flatShading />
        </mesh>
        {/* Backpack flap */}
        <mesh position={[0, 0.88, -0.12]}>
          <boxGeometry args={[0.22, 0.06, 0.16]} />
          <meshLambertMaterial color="#1a4488" flatShading />
        </mesh>
        {/* Chalk bag */}
        <mesh position={[0.14, 0.55, -0.06]}>
          <cylinderGeometry args={[0.035, 0.04, 0.08, 6]} />
          <meshLambertMaterial color="#e8e0d0" flatShading />
        </mesh>

        {/* ═══════════════ ARMS ═══════════════ */}
        <group ref={leftArmRef} position={[-0.2, 0.84, 0.02]}>
          {/* Upper arm */}
          <mesh position={[0, 0.1, 0]}>
            <boxGeometry args={[0.1, 0.2, 0.1]} />
            <meshLambertMaterial color="#cc5522" flatShading />
          </mesh>
          {/* Forearm */}
          <mesh position={[0, 0.26, 0]}>
            <boxGeometry args={[0.09, 0.16, 0.09]} />
            <meshLambertMaterial color="#cc5522" flatShading />
          </mesh>
          {/* Glove */}
          <mesh position={[0, 0.38, 0]}>
            <boxGeometry args={[0.09, 0.07, 0.09]} />
            <meshLambertMaterial color="#333" flatShading />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[0.2, 0.84, 0.02]}>
          <mesh position={[0, 0.1, 0]}>
            <boxGeometry args={[0.1, 0.2, 0.1]} />
            <meshLambertMaterial color="#cc5522" flatShading />
          </mesh>
          <mesh position={[0, 0.26, 0]}>
            <boxGeometry args={[0.09, 0.16, 0.09]} />
            <meshLambertMaterial color="#cc5522" flatShading />
          </mesh>
          <mesh position={[0, 0.38, 0]}>
            <boxGeometry args={[0.09, 0.07, 0.09]} />
            <meshLambertMaterial color="#333" flatShading />
          </mesh>
        </group>

        {/* ═══════════════ HEAD ═══════════════ */}
        <group ref={headRef} position={[0, 1.08, 0.04]}>
          {/* Head */}
          <mesh>
            <sphereGeometry args={[0.16, 16, 12]} />
            <meshStandardMaterial color="#f5cfa0" roughness={0.7} />
          </mesh>

          {/* Climbing helmet */}
          <mesh position={[0, 0.06, -0.02]}>
            <sphereGeometry args={[0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
            <meshLambertMaterial color="#dddddd" flatShading />
          </mesh>
          {/* Helmet visor */}
          <mesh position={[0, 0.0, 0.15]} rotation={[-0.3, 0, 0]}>
            <boxGeometry args={[0.16, 0.04, 0.06]} />
            <meshLambertMaterial color="#cccccc" flatShading />
          </mesh>
          {/* Helmet lamp mount */}
          <mesh position={[0, 0.12, 0.15]}>
            <boxGeometry args={[0.04, 0.04, 0.03]} />
            <meshLambertMaterial color="#444" flatShading />
          </mesh>

          {/* Eyes */}
          <mesh position={[-0.06, 0.0, 0.14]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshBasicMaterial color="#222222" />
          </mesh>
          <mesh position={[0.06, 0.0, 0.14]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshBasicMaterial color="#222222" />
          </mesh>
          {/* Eye highlights */}
          <mesh position={[-0.05, 0.015, 0.16]}>
            <sphereGeometry args={[0.01, 6, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0.07, 0.015, 0.16]}>
            <sphereGeometry args={[0.01, 6, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>

          {/* Mouth */}
          <mesh position={[0, -0.06, 0.14]}>
            <boxGeometry args={[0.05, 0.012, 0.01]} />
            <meshBasicMaterial color="#c97a5a" />
          </mesh>

          {/* Cheek blush */}
          <mesh position={[-0.1, -0.03, 0.1]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshBasicMaterial color="#ff9999" transparent opacity={0.5} />
          </mesh>
          <mesh position={[0.1, -0.03, 0.1]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshBasicMaterial color="#ff9999" transparent opacity={0.5} />
          </mesh>
        </group>
      </group>

      {/* Rope trailing below */}
      <mesh position={[0, -0.8, 0.04]}>
        <cylinderGeometry args={[0.015, 0.015, 1.6, 4]} />
        <meshLambertMaterial color="#c8a050" />
      </mesh>

      {/* Headlamp (night only) */}
      {isNight && <Headlamp />}
    </group>
  )
}
