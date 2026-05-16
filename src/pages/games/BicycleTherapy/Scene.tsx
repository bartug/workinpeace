import { useRef, useEffect, useMemo } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Stars } from '@react-three/drei'
import * as THREE from 'three'
import Terrain, { pathX } from './Terrain'
import Bike from './Bike'
import Environment from './Environment'
import { type TimeOfDay, TIME_PRESETS } from '../../../types/timeOfDay'

interface SceneProps {
  isAuto: boolean
  timeOfDay: TimeOfDay
  speedRef?: React.MutableRefObject<number>
}

// ── Sky gradient dome ───────────────────────────────────────────────
function SkyDome({ topColor, bottomColor }: { topColor: string; bottomColor: string }) {
  const matRef = useRef<THREE.MeshBasicMaterial>(null)

  useEffect(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 2
    canvas.height = 512
    const ctx = canvas.getContext('2d')!
    const grad = ctx.createLinearGradient(0, 0, 0, 512)
    grad.addColorStop(0, topColor)
    grad.addColorStop(0.45, bottomColor)
    grad.addColorStop(0.55, bottomColor)
    grad.addColorStop(1, topColor)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 2, 512)
    const tex = new THREE.CanvasTexture(canvas)
    if (matRef.current) {
      if (matRef.current.map) matRef.current.map.dispose()
      matRef.current.map = tex
      matRef.current.needsUpdate = true
    }
  }, [topColor, bottomColor])

  return (
    <mesh>
      <sphereGeometry args={[250, 32, 16]} />
      <meshBasicMaterial ref={matRef} side={THREE.BackSide} />
    </mesh>
  )
}

// ── Sun / Moon ──────────────────────────────────────────────────────
function CelestialBody({
  position,
  color,
  size,
}: {
  position: [number, number, number]
  color: string
  size: number
}) {
  return (
    <mesh position={position}>
      <sphereGeometry args={[size, 12, 12]} />
      <meshBasicMaterial color={color} />
    </mesh>
  )
}

// ── Mountains ───────────────────────────────────────────────────────
function Mountains({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: typeof TIME_PRESETS[TimeOfDay]
}) {
  const groupRef = useRef<THREE.Group>(null)

  const mountainData = useMemo(
    () =>
      Array.from({ length: 25 }, (_, i) => ({
        x: -120 + i * 10 + (Math.sin(i * 7.3) * 8),
        z: -80 - Math.abs(Math.sin(i * 3.7)) * 60,
        height: 12 + Math.abs(Math.sin(i * 5.1)) * 25,
        width: 6 + Math.abs(Math.sin(i * 2.3)) * 12,
        segments: 4 + (i % 3),
        layer: i % 3,
      })),
    []
  )

  useFrame(() => {
    if (!groupRef.current) return
    const pz = progressRef.current
    groupRef.current.position.x = pathX(pz) * 0.03
  })

  return (
    <group ref={groupRef}>
      {mountainData.map((m, i) => (
        <mesh key={i} position={[m.x, m.height * 0.4, m.z]}>
          <coneGeometry args={[m.width, m.height, m.segments]} />
          <meshLambertMaterial color={preset.mountainColors[m.layer]} flatShading />
        </mesh>
      ))}
    </group>
  )
}

// ── Ambient particles (fireflies / dust) ────────────────────────────
function AmbientParticles({ preset }: { preset: typeof TIME_PRESETS[TimeOfDay] }) {
  const ref = useRef<THREE.Points>(null)
  const count = 80

  const basePositions = useMemo(
    () =>
      Float32Array.from({ length: count * 3 }, (_, i) =>
        i % 3 === 1 ? 0.5 + Math.random() * 4 : (Math.random() - 0.5) * 30
      ),
    []
  )

  useFrame((state) => {
    if (!ref.current) return
    const t = state.clock.elapsedTime
    const pos = ref.current.geometry.attributes.position.array as Float32Array
    for (let i = 0; i < count; i++) {
      pos[i * 3] = basePositions[i * 3] + Math.sin(t * 0.2 + i * 0.5) * 0.4
      pos[i * 3 + 1] = basePositions[i * 3 + 1] + Math.sin(t * 0.35 + i) * 0.3
      pos[i * 3 + 2] = basePositions[i * 3 + 2] + Math.cos(t * 0.15 + i * 0.8) * 0.3
    }
    ref.current.geometry.attributes.position.needsUpdate = true
  })

  const size = preset.starsVisible ? 0.06 : 0.04
  const opacity = preset.starsVisible ? 0.7 : 0.45

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[new Float32Array(basePositions), 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={preset.starsVisible ? '#aabbff' : '#fffbe8'}
        size={size}
        transparent
        opacity={opacity}
      />
    </points>
  )
}

// ── Camera rig ──────────────────────────────────────────────────────
function CameraRig({
  progressRef,
  leanRef,
  isAuto,
}: {
  progressRef: React.MutableRefObject<number>
  leanRef: React.MutableRefObject<number>
  isAuto: boolean
}) {
  const { camera } = useThree()
  const timeRef = useRef(0)
  const cinemaPhase = useRef(0)

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    cam.fov = 68
    cam.near = 0.1
    cam.far = 400
    cam.updateProjectionMatrix()
  }, [camera])

  useFrame((_, delta) => {
    timeRef.current += delta
    const t = timeRef.current
    const pz = progressRef.current
    const bikeX = pathX(pz)

    if (isAuto) {
      cinemaPhase.current = Math.floor(t / 25) % 5

      let tp: THREE.Vector3
      let tl: THREE.Vector3

      switch (cinemaPhase.current) {
        case 0: // Behind elevated
          tp = new THREE.Vector3(bikeX + Math.sin(t * 0.06) * 1.5, 3.2, 6)
          tl = new THREE.Vector3(bikeX, 1.0, -8)
          break
        case 1: // Side tracking
          tp = new THREE.Vector3(bikeX + 7, 2.0, 0)
          tl = new THREE.Vector3(bikeX, 1.0, -3)
          break
        case 2: // Low dramatic
          tp = new THREE.Vector3(bikeX + 0.3, 0.5, 4)
          tl = new THREE.Vector3(bikeX, 1.5, -7)
          break
        case 3: // Bird's eye
          tp = new THREE.Vector3(bikeX + Math.sin(t * 0.05) * 4, 14, 2)
          tl = new THREE.Vector3(bikeX, 0, -8)
          break
        default: // Wide landscape
          tp = new THREE.Vector3(bikeX - 5, 4.5, 8)
          tl = new THREE.Vector3(bikeX, 0.5, -10)
      }

      camera.position.lerp(tp, delta * 0.6)
      const curDir = new THREE.Vector3()
      camera.getWorldDirection(curDir)
      const wantDir = tl.clone().sub(camera.position).normalize()
      camera.lookAt(camera.position.clone().add(curDir.lerp(wantDir, delta * 1.0)))
    } else {
      // Manual follow-cam
      const offX = leanRef.current * 1.5
      const tp = new THREE.Vector3(bikeX + offX * 0.3, 2.5, 5)
      camera.position.lerp(tp, delta * 4.5)
      camera.lookAt(bikeX, 1.0, -4)
    }
  })

  return null
}

// ── Clouds ─────────────────────────────────────────────────────────
function Clouds({ preset }: { preset: typeof TIME_PRESETS[TimeOfDay] }) {
  const groupRef = useRef<THREE.Group>(null)
  const cloudColor = preset.starsVisible ? '#1a2040' : '#ffffff'
  const cloudOpacity = preset.starsVisible ? 0.25 : 0.8

  const cloudData = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        x: -120 + (i / 18) * 240 + (Math.sin(i * 5.3) * 20),
        y: 28 + Math.abs(Math.sin(i * 3.1)) * 25,
        z: -50 - Math.abs(Math.sin(i * 7.7)) * 80,
        scale: 1.5 + Math.abs(Math.sin(i * 2.9)) * 3,
        speed: 0.4 + (i % 5) * 0.15,
        puffs: Array.from({ length: 3 + (i % 3) }, (_, j) => ({
          x: (j - 1.5) * 1.2 + Math.sin(j * 4.1) * 0.5,
          y: Math.abs(Math.sin(j * 2.3)) * 0.5,
          z: Math.sin(j * 3.7) * 0.4,
          s: 0.5 + Math.abs(Math.sin(j * 5.1)) * 0.5,
        })),
      })),
    []
  )

  useFrame((_, delta) => {
    if (!groupRef.current) return
    groupRef.current.children.forEach((cloud, i) => {
      cloud.position.x += cloudData[i].speed * delta
      if (cloud.position.x > 130) cloud.position.x = -130
    })
  })

  return (
    <group ref={groupRef}>
      {cloudData.map((cloud, i) => (
        <group key={i} position={[cloud.x, cloud.y, cloud.z]} scale={cloud.scale}>
          {cloud.puffs.map((puff, j) => (
            <mesh key={j} position={[puff.x, puff.y, puff.z]}>
              <sphereGeometry args={[puff.s, 7, 5]} />
              <meshLambertMaterial
                color={cloudColor}
                transparent
                opacity={cloudOpacity}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

// ── Main game scene ─────────────────────────────────────────────────
function GameScene({ isAuto, timeOfDay, speedRef: externalSpeedRef }: SceneProps) {
  const progressRef = useRef(0)
  const leanRef = useRef(0)
  const internalSpeedRef = useRef(6)
  const speedRef = externalSpeedRef || internalSpeedRef
  const preset = TIME_PRESETS[timeOfDay]

  return (
    <>
      {/* Fog */}
      <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />

      {/* Sky */}
      <SkyDome topColor={preset.skyTopColor} bottomColor={preset.skyBottomColor} />
      {preset.starsVisible && (
        <Stars radius={150} depth={60} count={4000} factor={4} saturation={0} fade speed={0.5} />
      )}
      <CelestialBody
        position={preset.sunPosition}
        color={preset.sunColor}
        size={preset.starsVisible ? 4 : 6}
      />

      {/* Lighting */}
      <ambientLight intensity={preset.ambientIntensity} color="#ffe8d0" />
      <directionalLight
        position={preset.sunPosition}
        intensity={preset.sunIntensity}
        color={preset.sunColor}
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
      />
      <directionalLight
        position={[-10, 8, -15]}
        intensity={preset.sunIntensity * 0.2}
        color="#aaccff"
      />

      {/* World */}
      <Terrain progressRef={progressRef} preset={preset} />
      <Bike
        progressRef={progressRef}
        leanRef={leanRef}
        speedRef={speedRef}
        isAuto={isAuto}
        isNight={preset.starsVisible}
      />
      <Environment progressRef={progressRef} preset={preset} />
      <Mountains progressRef={progressRef} preset={preset} />
      <Clouds preset={preset} />
      <AmbientParticles preset={preset} />

      {/* Camera */}
      <CameraRig progressRef={progressRef} leanRef={leanRef} isAuto={isAuto} />
    </>
  )
}

// ── Canvas wrapper (default export) ─────────────────────────────────
export default function Scene({ isAuto, timeOfDay, speedRef }: SceneProps) {
  return (
    <Canvas
      shadows
      gl={{ antialias: true, alpha: false }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <GameScene isAuto={isAuto} timeOfDay={timeOfDay} speedRef={speedRef} />
    </Canvas>
  )
}
