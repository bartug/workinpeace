import { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { pathX, pathTangent } from './Terrain'

interface BikeProps {
  progressRef: React.MutableRefObject<number>
  leanRef: React.MutableRefObject<number>
  speedRef: React.MutableRefObject<number>
  isAuto: boolean
  isNight?: boolean
}

function Headlight() {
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
        position={[0, 0.75, 0.45]}
        angle={0.55}
        penumbra={0.6}
        intensity={5}
        distance={35}
        color="#ffeecc"
      />
      <object3D ref={targetRef} position={[0, -0.2, 8]} />
      {/* Light bulb glow */}
      <mesh position={[0, 0.75, 0.46]}>
        <sphereGeometry args={[0.025, 6, 6]} />
        <meshBasicMaterial color="#ffffdd" />
      </mesh>
      {/* Rear red light */}
      <mesh position={[0, 0.35, -0.4]}>
        <sphereGeometry args={[0.02, 6, 6]} />
        <meshBasicMaterial color="#ff2200" />
      </mesh>
      <pointLight position={[0, 0.35, -0.42]} intensity={0.5} distance={4} color="#ff2200" />
    </>
  )
}

const DEFAULT_SPEED = 6
const MIN_SPEED = 2
const MAX_SPEED = 10
const LEAN_SPEED = 2.5
const MAX_LEAN = 0.25
const ROAD_HALF = 2.5

export default function Bike({ progressRef, leanRef, speedRef, isAuto, isNight }: BikeProps) {
  const groupRef = useRef<THREE.Group>(null)
  const wheelFrontRef = useRef<THREE.Group>(null)
  const wheelBackRef = useRef<THREE.Group>(null)
  const leftLegRef = useRef<THREE.Group>(null)
  const rightLegRef = useRef<THREE.Group>(null)
  const leftFootRef = useRef<THREE.Mesh>(null)
  const rightFootRef = useRef<THREE.Mesh>(null)
  const bodyGroupRef = useRef<THREE.Group>(null)
  const scarfRef = useRef<THREE.Mesh>(null)
  const headRef = useRef<THREE.Group>(null)
  const pedalAngleRef = useRef(0)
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

    // ── Speed (hard capped) ─────────────────────────────────────
    if (isAuto) {
      speedRef.current = THREE.MathUtils.lerp(speedRef.current, DEFAULT_SPEED, dt * 2)
    } else {
      const { up, down } = keysRef.current
      const target = up ? MAX_SPEED : down ? MIN_SPEED : DEFAULT_SPEED
      speedRef.current = THREE.MathUtils.lerp(speedRef.current, target, dt * 2.5)
    }
    speedRef.current = THREE.MathUtils.clamp(speedRef.current, MIN_SPEED, MAX_SPEED)

    // ── Progress ────────────────────────────────────────────────
    progressRef.current -= speedRef.current * dt
    const pz = progressRef.current

    // ── Steering ────────────────────────────────────────────────
    if (isAuto) {
      const tang = pathTangent(pz)
      const targetLean = THREE.MathUtils.clamp(-tang * 4, -MAX_LEAN, MAX_LEAN)
      leanRef.current = THREE.MathUtils.lerp(leanRef.current, targetLean, dt * 3)
      laneOffsetRef.current = THREE.MathUtils.lerp(
        laneOffsetRef.current,
        Math.sin(pz * 0.008) * 0.8,
        dt * 1.5
      )
    } else {
      const { left, right } = keysRef.current
      if (left) {
        laneOffsetRef.current = THREE.MathUtils.lerp(laneOffsetRef.current, -(ROAD_HALF - 0.5), dt * 2.5)
        leanRef.current = THREE.MathUtils.lerp(leanRef.current, -MAX_LEAN, dt * LEAN_SPEED)
      } else if (right) {
        laneOffsetRef.current = THREE.MathUtils.lerp(laneOffsetRef.current, ROAD_HALF - 0.5, dt * 2.5)
        leanRef.current = THREE.MathUtils.lerp(leanRef.current, MAX_LEAN, dt * LEAN_SPEED)
      } else {
        laneOffsetRef.current = THREE.MathUtils.lerp(laneOffsetRef.current, 0, dt * 2)
        leanRef.current = THREE.MathUtils.lerp(leanRef.current, 0, dt * LEAN_SPEED * 1.5)
      }
    }

    // ── Position ────────────────────────────────────────────────
    const roadCenterX = pathX(pz)
    const targetX = roadCenterX + laneOffsetRef.current
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, dt * 5)
    groupRef.current.position.y = 0
    groupRef.current.position.z = 0

    // ── Rotation (face -Z = away from camera) ───────────────────
    const tangent = pathTangent(pz)
    groupRef.current.rotation.y = Math.PI - Math.atan2(tangent, 1)
    groupRef.current.rotation.z = leanRef.current

    // ── Wheel spin ──────────────────────────────────────────────
    const wheelSpin = speedRef.current * dt * 2.5
    if (wheelFrontRef.current) wheelFrontRef.current.rotation.z -= wheelSpin
    if (wheelBackRef.current) wheelBackRef.current.rotation.z -= wheelSpin

    // ── Pedaling animation ──────────────────────────────────────
    pedalAngleRef.current += speedRef.current * dt * 3
    const pa = pedalAngleRef.current
    const legSwing = 0.5 + (speedRef.current / MAX_SPEED) * 0.2

    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = Math.sin(pa) * legSwing
      if (leftFootRef.current) leftFootRef.current.rotation.x = Math.sin(pa + 0.5) * 0.2
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = Math.sin(pa + Math.PI) * legSwing
      if (rightFootRef.current) rightFootRef.current.rotation.x = Math.sin(pa + Math.PI + 0.5) * 0.2
    }

    // ── Body bob ────────────────────────────────────────────────
    if (bodyGroupRef.current) {
      bodyGroupRef.current.position.y = Math.sin(pa * 2) * 0.015
      bodyGroupRef.current.rotation.x = 0.12 + Math.sin(pa) * 0.02
    }

    // ── Head look around (subtle) ───────────────────────────────
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.3) * 0.06
    }

    // ── Scarf wave ──────────────────────────────────────────────
    if (scarfRef.current) {
      const windStrength = 0.3 + (speedRef.current / MAX_SPEED) * 0.4
      scarfRef.current.rotation.x = -0.6 - windStrength + Math.sin(t * 4) * 0.15
      scarfRef.current.rotation.z = Math.sin(t * 3.7) * 0.08
    }
  })

  return (
    <group ref={groupRef}>
      {/* ═══════════════ BICYCLE ═══════════════ */}

      {/* Frame: main tube */}
      <mesh position={[0, 0.5, 0]} rotation={[0, 0, 0.06]}>
        <boxGeometry args={[0.06, 0.55, 0.04]} />
        <meshLambertMaterial color="#cc4444" flatShading />
      </mesh>
      {/* Frame: top tube */}
      <mesh position={[0, 0.76, 0.14]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[0.05, 0.04, 0.48]} />
        <meshLambertMaterial color="#cc4444" flatShading />
      </mesh>
      {/* Frame: seat stay */}
      <mesh position={[0, 0.53, -0.14]} rotation={[-0.18, 0, 0]}>
        <boxGeometry args={[0.04, 0.42, 0.04]} />
        <meshLambertMaterial color="#cc4444" flatShading />
      </mesh>
      {/* Frame: chain stay */}
      <mesh position={[0, 0.28, -0.2]} rotation={[0.05, 0, 0]}>
        <boxGeometry args={[0.04, 0.04, 0.4]} />
        <meshLambertMaterial color="#cc4444" flatShading />
      </mesh>
      {/* Frame: fork */}
      <mesh position={[0, 0.48, 0.36]} rotation={[-0.08, 0, 0]}>
        <boxGeometry args={[0.04, 0.38, 0.04]} />
        <meshLambertMaterial color="#cc4444" flatShading />
      </mesh>

      {/* Handlebar stem */}
      <mesh position={[0, 0.78, 0.36]}>
        <cylinderGeometry args={[0.015, 0.015, 0.15, 6]} />
        <meshLambertMaterial color="#666" />
      </mesh>
      {/* Handlebar */}
      <mesh position={[0, 0.86, 0.36]}>
        <boxGeometry args={[0.4, 0.03, 0.04]} />
        <meshLambertMaterial color="#444" />
      </mesh>
      {/* Handlebar grips */}
      <mesh position={[-0.2, 0.86, 0.36]}>
        <cylinderGeometry args={[0.025, 0.025, 0.06, 8]} />
        <meshLambertMaterial color="#8B4513" />
      </mesh>
      <mesh position={[0.2, 0.86, 0.36]}>
        <cylinderGeometry args={[0.025, 0.025, 0.06, 8]} />
        <meshLambertMaterial color="#8B4513" />
      </mesh>

      {/* Seat post */}
      <mesh position={[0, 0.82, -0.14]}>
        <cylinderGeometry args={[0.015, 0.015, 0.12, 6]} />
        <meshLambertMaterial color="#666" />
      </mesh>
      {/* Seat */}
      <mesh position={[0, 0.89, -0.14]}>
        <boxGeometry args={[0.18, 0.04, 0.12]} />
        <meshLambertMaterial color="#8B4513" />
      </mesh>

      {/* ── Front wheel ── */}
      <group position={[0, 0.28, 0.42]}>
        {/* Orientation: torus XY → YZ plane, hole along X (axle) */}
        <group rotation={[0, Math.PI / 2, 0]}>
          {/* Spin group */}
          <group ref={wheelFrontRef}>
            <mesh>
              <torusGeometry args={[0.28, 0.035, 12, 24]} />
              <meshLambertMaterial color="#1a1a1a" />
            </mesh>
            {/* Spokes */}
            <mesh>
              <boxGeometry args={[0.52, 0.012, 0.012]} />
              <meshLambertMaterial color="#aaa" />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <boxGeometry args={[0.52, 0.012, 0.012]} />
              <meshLambertMaterial color="#aaa" />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 4]}>
              <boxGeometry args={[0.52, 0.012, 0.012]} />
              <meshLambertMaterial color="#aaa" />
            </mesh>
            <mesh rotation={[0, 0, -Math.PI / 4]}>
              <boxGeometry args={[0.52, 0.012, 0.012]} />
              <meshLambertMaterial color="#aaa" />
            </mesh>
          </group>
        </group>
        {/* Hub (static, aligned along axle) */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, 0.06, 8]} />
          <meshLambertMaterial color="#999" />
        </mesh>
      </group>

      {/* ── Back wheel ── */}
      <group position={[0, 0.28, -0.38]}>
        <group rotation={[0, Math.PI / 2, 0]}>
          <group ref={wheelBackRef}>
            <mesh>
              <torusGeometry args={[0.28, 0.035, 12, 24]} />
              <meshLambertMaterial color="#1a1a1a" />
            </mesh>
            <mesh>
              <boxGeometry args={[0.52, 0.012, 0.012]} />
              <meshLambertMaterial color="#aaa" />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <boxGeometry args={[0.52, 0.012, 0.012]} />
              <meshLambertMaterial color="#aaa" />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 4]}>
              <boxGeometry args={[0.52, 0.012, 0.012]} />
              <meshLambertMaterial color="#aaa" />
            </mesh>
            <mesh rotation={[0, 0, -Math.PI / 4]}>
              <boxGeometry args={[0.52, 0.012, 0.012]} />
              <meshLambertMaterial color="#aaa" />
            </mesh>
          </group>
        </group>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, 0.06, 8]} />
          <meshLambertMaterial color="#999" />
        </mesh>
      </group>

      {/* ── Headlight (night only) ── */}
      {isNight && <Headlight />}

      {/* Pedal cranks */}
      <mesh position={[0, 0.28, 0.0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 0.2, 6]} />
        <meshLambertMaterial color="#666" />
      </mesh>

      {/* ═══════════════ RIDER (Indie/cute style) ═══════════════ */}
      <group ref={bodyGroupRef} position={[0, 0, 0]}>
        {/* Torso */}
        <mesh position={[0, 1.12, 0.04]}>
          <boxGeometry args={[0.28, 0.3, 0.22]} />
          <meshLambertMaterial color="#3a7cc9" flatShading />
        </mesh>
        {/* Torso bottom */}
        <mesh position={[0, 0.95, 0.02]}>
          <boxGeometry args={[0.24, 0.1, 0.18]} />
          <meshLambertMaterial color="#3a7cc9" flatShading />
        </mesh>

        {/* Backpack */}
        <mesh position={[0, 1.1, -0.12]}>
          <boxGeometry args={[0.2, 0.24, 0.14]} />
          <meshLambertMaterial color="#e67e22" flatShading />
        </mesh>
        {/* Backpack flap */}
        <mesh position={[0, 1.24, -0.12]}>
          <boxGeometry args={[0.2, 0.05, 0.16]} />
          <meshLambertMaterial color="#d35400" flatShading />
        </mesh>
        {/* Backpack straps */}
        <mesh position={[-0.1, 1.14, 0.0]}>
          <boxGeometry args={[0.03, 0.2, 0.06]} />
          <meshLambertMaterial color="#d35400" flatShading />
        </mesh>
        <mesh position={[0.1, 1.14, 0.0]}>
          <boxGeometry args={[0.03, 0.2, 0.06]} />
          <meshLambertMaterial color="#d35400" flatShading />
        </mesh>

        {/* ── Arms ── */}
        <mesh position={[-0.2, 1.08, 0.12]} rotation={[0.65, 0, -0.25]}>
          <boxGeometry args={[0.09, 0.2, 0.09]} />
          <meshLambertMaterial color="#3a7cc9" flatShading />
        </mesh>
        <mesh position={[-0.22, 0.95, 0.28]} rotation={[0.3, 0, -0.1]}>
          <boxGeometry args={[0.08, 0.16, 0.08]} />
          <meshStandardMaterial color="#f5cfa0" roughness={0.8} />
        </mesh>
        <mesh position={[0.2, 1.08, 0.12]} rotation={[0.65, 0, 0.25]}>
          <boxGeometry args={[0.09, 0.2, 0.09]} />
          <meshLambertMaterial color="#3a7cc9" flatShading />
        </mesh>
        <mesh position={[0.22, 0.95, 0.28]} rotation={[0.3, 0, 0.1]}>
          <boxGeometry args={[0.08, 0.16, 0.08]} />
          <meshStandardMaterial color="#f5cfa0" roughness={0.8} />
        </mesh>

        {/* ── Head group ── */}
        <group ref={headRef} position={[0, 1.46, 0.08]}>
          {/* Head — smooth sphere */}
          <mesh>
            <sphereGeometry args={[0.18, 16, 12]} />
            <meshStandardMaterial color="#f5cfa0" roughness={0.7} />
          </mesh>

          {/* Helmet */}
          <mesh position={[0, 0.06, -0.01]}>
            <sphereGeometry args={[0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshLambertMaterial color="#e8b84b" flatShading />
          </mesh>
          {/* Helmet visor */}
          <mesh position={[0, 0.02, 0.14]} rotation={[-0.3, 0, 0]}>
            <boxGeometry args={[0.18, 0.04, 0.08]} />
            <meshLambertMaterial color="#e8b84b" flatShading />
          </mesh>

          {/* Eyes */}
          <mesh position={[-0.07, 0.0, 0.15]}>
            <sphereGeometry args={[0.035, 8, 8]} />
            <meshBasicMaterial color="#222222" />
          </mesh>
          <mesh position={[0.07, 0.0, 0.15]}>
            <sphereGeometry args={[0.035, 8, 8]} />
            <meshBasicMaterial color="#222222" />
          </mesh>
          {/* Eye highlights */}
          <mesh position={[-0.06, 0.015, 0.17]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0.08, 0.015, 0.17]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>

          {/* Mouth */}
          <mesh position={[0, -0.07, 0.16]}>
            <boxGeometry args={[0.06, 0.015, 0.01]} />
            <meshBasicMaterial color="#c97a5a" />
          </mesh>

          {/* Cheek blush */}
          <mesh position={[-0.12, -0.04, 0.12]}>
            <sphereGeometry args={[0.025, 8, 8]} />
            <meshBasicMaterial color="#ff9999" transparent opacity={0.5} />
          </mesh>
          <mesh position={[0.12, -0.04, 0.12]}>
            <sphereGeometry args={[0.025, 8, 8]} />
            <meshBasicMaterial color="#ff9999" transparent opacity={0.5} />
          </mesh>

          {/* Scarf — flows in wind */}
          <mesh ref={scarfRef} position={[0, -0.14, -0.06]} rotation={[-0.6, 0, 0]}>
            <boxGeometry args={[0.16, 0.35, 0.04]} />
            <meshLambertMaterial color="#e74c3c" flatShading />
          </mesh>
          {/* Scarf knot */}
          <mesh position={[0, -0.14, 0.06]}>
            <boxGeometry args={[0.2, 0.06, 0.08]} />
            <meshLambertMaterial color="#e74c3c" flatShading />
          </mesh>
        </group>
      </group>

      {/* ── Legs (pedaling) ── */}
      <group ref={leftLegRef} position={[-0.08, 0.82, 0.0]}>
        <mesh position={[0, -0.12, 0]}>
          <boxGeometry args={[0.1, 0.24, 0.1]} />
          <meshLambertMaterial color="#2c5f9e" flatShading />
        </mesh>
        <mesh position={[0, -0.3, 0]}>
          <boxGeometry args={[0.08, 0.16, 0.08]} />
          <meshLambertMaterial color="#2c5f9e" flatShading />
        </mesh>
        <mesh ref={leftFootRef} position={[0, -0.42, 0.03]}>
          <boxGeometry args={[0.09, 0.06, 0.13]} />
          <meshLambertMaterial color="#c0392b" flatShading />
        </mesh>
      </group>
      <group ref={rightLegRef} position={[0.08, 0.82, 0.0]}>
        <mesh position={[0, -0.12, 0]}>
          <boxGeometry args={[0.1, 0.24, 0.1]} />
          <meshLambertMaterial color="#2c5f9e" flatShading />
        </mesh>
        <mesh position={[0, -0.3, 0]}>
          <boxGeometry args={[0.08, 0.16, 0.08]} />
          <meshLambertMaterial color="#2c5f9e" flatShading />
        </mesh>
        <mesh ref={rightFootRef} position={[0, -0.42, 0.03]}>
          <boxGeometry args={[0.09, 0.06, 0.13]} />
          <meshLambertMaterial color="#c0392b" flatShading />
        </mesh>
      </group>
    </group>
  )
}
