import { useRef, useEffect, useMemo } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Stars } from '@react-three/drei'
import * as THREE from 'three'
import Terrain, { pathX } from './Terrain'
import Climber from './Climber'
import Environment from './Environment'
import { type TimeOfDay } from '../../../types/timeOfDay'

// ── Mountain climb presets ──────────────────────────────────────────
export interface ClimbPreset {
  skyTopColor: string
  skyBottomColor: string
  sunPosition: [number, number, number]
  sunColor: string
  sunIntensity: number
  ambientIntensity: number
  fogColor: string
  fogNear: number
  fogFar: number
  rockColor: string
  wallColor: string
  ledgeColor: string
  mountainColors: [string, string, string]
  starsVisible: boolean
}

export const CLIMB_PRESETS: Record<TimeOfDay, ClimbPreset> = {
  sunrise: {
    skyTopColor: '#5577aa',
    skyBottomColor: '#ffbb88',
    sunPosition: [80, 60, -120],
    sunColor: '#ffaa55',
    sunIntensity: 1.0,
    ambientIntensity: 0.45,
    fogColor: '#ccaa88',
    fogNear: 30,
    fogFar: 150,
    rockColor: '#8a7a68',
    wallColor: '#6a5a48',
    ledgeColor: '#9a8a78',
    mountainColors: ['#8899aa', '#aabbcc', '#ccddee'],
    starsVisible: false,
  },
  day: {
    skyTopColor: '#2266cc',
    skyBottomColor: '#88bbee',
    sunPosition: [50, 90, -60],
    sunColor: '#fffde8',
    sunIntensity: 1.3,
    ambientIntensity: 0.55,
    fogColor: '#a8c4dd',
    fogNear: 40,
    fogFar: 180,
    rockColor: '#9a8a78',
    wallColor: '#7a6a58',
    ledgeColor: '#aa9a88',
    mountainColors: ['#6688aa', '#88aacc', '#aaccee'],
    starsVisible: false,
  },
  sunset: {
    skyTopColor: '#2a1540',
    skyBottomColor: '#ff5533',
    sunPosition: [-80, 40, -100],
    sunColor: '#ff5500',
    sunIntensity: 0.85,
    ambientIntensity: 0.35,
    fogColor: '#aa6644',
    fogNear: 25,
    fogFar: 130,
    rockColor: '#7a5a48',
    wallColor: '#5a4030',
    ledgeColor: '#8a6a58',
    mountainColors: ['#443344', '#665566', '#887788'],
    starsVisible: false,
  },
  night: {
    skyTopColor: '#030310',
    skyBottomColor: '#0a1530',
    sunPosition: [30, 60, -80],
    sunColor: '#99aadd',
    sunIntensity: 0.2,
    ambientIntensity: 0.14,
    fogColor: '#081020',
    fogNear: 15,
    fogFar: 100,
    rockColor: '#2a2530',
    wallColor: '#1a1520',
    ledgeColor: '#3a3540',
    mountainColors: ['#0a1020', '#101828', '#182038'],
    starsVisible: true,
  },
}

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

// ── Celestial body ──────────────────────────────────────────────────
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

// ── Distant mountain peaks ──────────────────────────────────────────
function DistantPeaks({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: ClimbPreset
}) {
  const groupRef = useRef<THREE.Group>(null)

  const peakData = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => ({
        x: -100 + i * 11 + Math.sin(i * 5.3) * 12,
        z: -30 - Math.abs(Math.sin(i * 3.7)) * 60,
        height: 20 + Math.abs(Math.sin(i * 5.1)) * 40,
        width: 8 + Math.abs(Math.sin(i * 2.3)) * 15,
        segments: 4 + (i % 3),
        layer: i % 3,
        hasSnowCap: Math.random() > 0.4,
      })),
    []
  )

  useFrame(() => {
    if (!groupRef.current) return
    groupRef.current.position.x = pathX(progressRef.current) * 0.02
  })

  return (
    <group ref={groupRef}>
      {peakData.map((m, i) => (
        <group key={i} position={[m.x, m.height * 0.3 - 10, m.z]}>
          <mesh>
            <coneGeometry args={[m.width, m.height, m.segments]} />
            <meshLambertMaterial color={preset.mountainColors[m.layer]} flatShading />
          </mesh>
          {m.hasSnowCap && (
            <mesh position={[0, m.height * 0.35, 0]}>
              <coneGeometry args={[m.width * 0.3, m.height * 0.2, m.segments]} />
              <meshLambertMaterial color="#e0e8f0" flatShading />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}

// ── Wind / mist particles ───────────────────────────────────────────
function WindParticles({ preset }: { preset: ClimbPreset }) {
  const ref = useRef<THREE.Points>(null)
  const count = 200

  const basePositions = useMemo(
    () =>
      Float32Array.from({ length: count * 3 }, (_, i) => {
        const dim = i % 3
        if (dim === 0) return (Math.random() - 0.5) * 40
        if (dim === 1) return (Math.random() - 0.5) * 40
        return (Math.random() - 0.5) * 20
      }),
    []
  )

  const speeds = useMemo(
    () => Float32Array.from({ length: count }, () => 1 + Math.random() * 3),
    []
  )

  useFrame((state, delta) => {
    if (!ref.current) return
    const pos = ref.current.geometry.attributes.position.array as Float32Array
    const t = state.clock.elapsedTime
    for (let i = 0; i < count; i++) {
      // Wind drift sideways
      pos[i * 3] += speeds[i] * delta * 1.5
      // Slight vertical drift
      pos[i * 3 + 1] += Math.sin(t * 0.3 + i) * delta * 0.5
      // Forward/back drift
      pos[i * 3 + 2] += Math.cos(t * 0.2 + i * 0.3) * delta * 0.3
      // Reset when out of bounds
      if (pos[i * 3] > 20) pos[i * 3] = -20
    }
    ref.current.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[new Float32Array(basePositions), 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#ffffff"
        size={0.05}
        transparent
        opacity={preset.starsVisible ? 0.3 : 0.5}
        depthWrite={false}
      />
    </points>
  )
}

// ── Clouds (drifting through mountain) ──────────────────────────────
function Clouds({ preset }: { preset: ClimbPreset }) {
  const groupRef = useRef<THREE.Group>(null)
  const cloudColor = preset.starsVisible ? '#1a2040' : '#d0d8e0'
  const cloudOpacity = preset.starsVisible ? 0.2 : 0.5

  const cloudData = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        x: -60 + (i / 12) * 120 + Math.sin(i * 4.3) * 15,
        y: -10 + Math.abs(Math.sin(i * 2.7)) * 25,
        z: -8 - Math.abs(Math.sin(i * 6.1)) * 25,
        scale: 2 + Math.abs(Math.sin(i * 3.3)) * 4,
        speed: 0.3 + (i % 4) * 0.1,
        puffs: Array.from({ length: 3 + (i % 3) }, (_, j) => ({
          x: (j - 1.5) * 1.5,
          y: Math.abs(Math.sin(j * 2.1)) * 0.4,
          z: Math.sin(j * 3.3) * 0.5,
          s: 0.4 + Math.abs(Math.sin(j * 4.7)) * 0.5,
        })),
      })),
    []
  )

  useFrame((_, delta) => {
    if (!groupRef.current) return
    groupRef.current.children.forEach((cloud, i) => {
      cloud.position.x += cloudData[i].speed * delta
      if (cloud.position.x > 70) cloud.position.x = -70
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

// ── Camera rig (vertical climbing) ──────────────────────────────────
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
    const py = progressRef.current
    const climberX = pathX(py)

    if (isAuto) {
      cinemaPhase.current = Math.floor(t / 25) % 5

      let tp: THREE.Vector3
      let tl: THREE.Vector3

      switch (cinemaPhase.current) {
        case 0: // Behind, looking up
          tp = new THREE.Vector3(climberX + Math.sin(t * 0.06) * 1.5, -3.5, 7)
          tl = new THREE.Vector3(climberX, 5, -2)
          break
        case 1: // Side view
          tp = new THREE.Vector3(climberX + 8, 1, 4)
          tl = new THREE.Vector3(climberX, 2, -1.5)
          break
        case 2: // Dramatic low angle
          tp = new THREE.Vector3(climberX + 0.5, -6, 5)
          tl = new THREE.Vector3(climberX, 4, -1.5)
          break
        case 3: // Bird's eye
          tp = new THREE.Vector3(climberX + Math.sin(t * 0.04) * 6, 14, 10)
          tl = new THREE.Vector3(climberX, 0, -2)
          break
        default: // Wide landscape
          tp = new THREE.Vector3(climberX - 7, 3, 12)
          tl = new THREE.Vector3(climberX, 2, -5)
      }

      camera.position.lerp(tp, delta * 0.5)
      const curDir = new THREE.Vector3()
      camera.getWorldDirection(curDir)
      const wantDir = tl.clone().sub(camera.position).normalize()
      camera.lookAt(camera.position.clone().add(curDir.lerp(wantDir, delta * 0.8)))
    } else {
      // Manual: behind and below, looking up
      const offX = leanRef.current * 1.5
      const tp = new THREE.Vector3(climberX + offX * 0.3, -3, 6.5)
      camera.position.lerp(tp, delta * 4)
      camera.lookAt(climberX, 4, -1.5)
    }
  })

  return null
}

// ── Main game scene ─────────────────────────────────────────────────
function GameScene({ isAuto, timeOfDay, speedRef: externalSpeedRef }: SceneProps) {
  const progressRef = useRef(0)
  const leanRef = useRef(0)
  const internalSpeedRef = useRef(3)
  const speedRef = externalSpeedRef || internalSpeedRef
  const preset = CLIMB_PRESETS[timeOfDay]

  return (
    <>
      <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />

      <SkyDome topColor={preset.skyTopColor} bottomColor={preset.skyBottomColor} />
      {preset.starsVisible && (
        <Stars radius={150} depth={60} count={4000} factor={4} saturation={0} fade speed={0.5} />
      )}
      <CelestialBody
        position={preset.sunPosition}
        color={preset.sunColor}
        size={preset.starsVisible ? 4 : 6}
      />

      <ambientLight intensity={preset.ambientIntensity} color="#e0e4f0" />
      <directionalLight
        position={preset.sunPosition}
        intensity={preset.sunIntensity}
        color={preset.sunColor}
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
      />
      <directionalLight
        position={[-10, 15, -15]}
        intensity={preset.sunIntensity * 0.2}
        color="#aaccff"
      />

      <Terrain progressRef={progressRef} preset={preset} />
      <Climber
        progressRef={progressRef}
        leanRef={leanRef}
        speedRef={speedRef}
        isAuto={isAuto}
        isNight={preset.starsVisible}
      />
      <Environment progressRef={progressRef} />
      <DistantPeaks progressRef={progressRef} preset={preset} />
      <Clouds preset={preset} />
      <WindParticles preset={preset} />

      <CameraRig progressRef={progressRef} leanRef={leanRef} isAuto={isAuto} />
    </>
  )
}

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
