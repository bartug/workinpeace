import { useRef, useEffect, useMemo } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Stars } from '@react-three/drei'
import * as THREE from 'three'
import Terrain, { pathX } from './Terrain'
import Skier from './Skier'
import Environment from './Environment'
import { type TimeOfDay } from '../../../types/timeOfDay'

// ── Snow-specific presets ───────────────────────────────────────────
export interface SnowPreset {
  skyTopColor: string
  skyBottomColor: string
  sunPosition: [number, number, number]
  sunColor: string
  sunIntensity: number
  ambientIntensity: number
  fogColor: string
  fogNear: number
  fogFar: number
  groundColor: string
  slopeColor: string
  mogulColor: string
  treeColor: string
  mountainColors: [string, string, string]
  starsVisible: boolean
}

export const SNOW_PRESETS: Record<TimeOfDay, SnowPreset> = {
  sunrise: {
    skyTopColor: '#6688bb',
    skyBottomColor: '#ffaa88',
    sunPosition: [80, 15, -120],
    sunColor: '#ffaa55',
    sunIntensity: 1.0,
    ambientIntensity: 0.5,
    fogColor: '#ddc8b0',
    fogNear: 40,
    fogFar: 180,
    groundColor: '#d8e4f0',
    slopeColor: '#e8eef8',
    mogulColor: '#d0dce8',
    treeColor: '#2a5a3a',
    mountainColors: ['#8899aa', '#aabbcc', '#ccddee'],
    starsVisible: false,
  },
  day: {
    skyTopColor: '#3388dd',
    skyBottomColor: '#aaddff',
    sunPosition: [50, 80, -60],
    sunColor: '#ffffee',
    sunIntensity: 1.4,
    ambientIntensity: 0.65,
    fogColor: '#c8ddf0',
    fogNear: 50,
    fogFar: 220,
    groundColor: '#dce8f4',
    slopeColor: '#f0f4fa',
    mogulColor: '#dae4f0',
    treeColor: '#2a6a3e',
    mountainColors: ['#7799bb', '#99bbdd', '#bbddff'],
    starsVisible: false,
  },
  sunset: {
    skyTopColor: '#2a1a4a',
    skyBottomColor: '#ff6633',
    sunPosition: [-80, 12, -100],
    sunColor: '#ff5500',
    sunIntensity: 0.85,
    ambientIntensity: 0.4,
    fogColor: '#bb8866',
    fogNear: 35,
    fogFar: 160,
    groundColor: '#c8b8b0',
    slopeColor: '#ddd0c8',
    mogulColor: '#c4b4aa',
    treeColor: '#2a4a32',
    mountainColors: ['#443344', '#665566', '#887788'],
    starsVisible: false,
  },
  night: {
    skyTopColor: '#040410',
    skyBottomColor: '#0a1530',
    sunPosition: [30, 50, -80],
    sunColor: '#99aadd',
    sunIntensity: 0.2,
    ambientIntensity: 0.15,
    fogColor: '#0a1225',
    fogNear: 20,
    fogFar: 120,
    groundColor: '#1a2a3a',
    slopeColor: '#2a3a4a',
    mogulColor: '#1e2e3e',
    treeColor: '#0a2518',
    mountainColors: ['#0a1525', '#101e30', '#18283e'],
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

// ── Mountains (snow-capped) ─────────────────────────────────────────
function Mountains({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: SnowPreset
}) {
  const groupRef = useRef<THREE.Group>(null)

  const mountainData = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        x: -140 + i * 10 + (Math.sin(i * 7.3) * 10),
        z: -80 - Math.abs(Math.sin(i * 3.7)) * 70,
        height: 15 + Math.abs(Math.sin(i * 5.1)) * 30,
        width: 8 + Math.abs(Math.sin(i * 2.3)) * 14,
        segments: 4 + (i % 3),
        layer: i % 3,
        hasSnowCap: i % 2 === 0,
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
        <group key={i} position={[m.x, m.height * 0.4, m.z]}>
          <mesh>
            <coneGeometry args={[m.width, m.height, m.segments]} />
            <meshLambertMaterial color={preset.mountainColors[m.layer]} flatShading />
          </mesh>
          {/* Snow cap */}
          {m.hasSnowCap && (
            <mesh position={[0, m.height * 0.35, 0]}>
              <coneGeometry args={[m.width * 0.35, m.height * 0.25, m.segments]} />
              <meshLambertMaterial color="#eef4ff" flatShading />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}

// ── Snowfall particles ──────────────────────────────────────────────
function Snowfall({ preset }: { preset: SnowPreset }) {
  const ref = useRef<THREE.Points>(null)
  const count = 500

  const basePositions = useMemo(
    () =>
      Float32Array.from({ length: count * 3 }, (_, i) => {
        const dim = i % 3
        if (dim === 1) return 2 + Math.random() * 20
        return (Math.random() - 0.5) * 50
      }),
    []
  )

  const speeds = useMemo(
    () => Float32Array.from({ length: count }, () => 0.5 + Math.random() * 1.5),
    []
  )

  useFrame((state, delta) => {
    if (!ref.current) return
    const pos = ref.current.geometry.attributes.position.array as Float32Array
    for (let i = 0; i < count; i++) {
      // Fall
      pos[i * 3 + 1] -= speeds[i] * delta * 2
      // Drift
      pos[i * 3] += Math.sin(state.clock.elapsedTime * 0.3 + i) * delta * 0.3
      pos[i * 3 + 2] += Math.cos(state.clock.elapsedTime * 0.2 + i * 0.5) * delta * 0.2
      // Reset when below ground
      if (pos[i * 3 + 1] < -1) {
        pos[i * 3] = (Math.random() - 0.5) * 50
        pos[i * 3 + 1] = 15 + Math.random() * 10
        pos[i * 3 + 2] = (Math.random() - 0.5) * 50
      }
    }
    ref.current.geometry.attributes.position.needsUpdate = true
  })

  const snowOpacity = preset.starsVisible ? 0.5 : 0.85

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[new Float32Array(basePositions), 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#ffffff"
        size={0.08}
        transparent
        opacity={snowOpacity}
        depthWrite={false}
      />
    </points>
  )
}

// ── Clouds ─────────────────────────────────────────────────────────
function Clouds({ preset }: { preset: SnowPreset }) {
  const groupRef = useRef<THREE.Group>(null)
  const cloudColor = preset.starsVisible ? '#1a2040' : '#d8e4f0'
  const cloudOpacity = preset.starsVisible ? 0.25 : 0.75

  const cloudData = useMemo(
    () =>
      Array.from({ length: 15 }, (_, i) => ({
        x: -120 + (i / 15) * 240 + (Math.sin(i * 5.3) * 20),
        y: 30 + Math.abs(Math.sin(i * 3.1)) * 25,
        z: -50 - Math.abs(Math.sin(i * 7.7)) * 80,
        scale: 1.5 + Math.abs(Math.sin(i * 2.9)) * 3,
        speed: 0.3 + (i % 5) * 0.12,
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
    const skierX = pathX(pz)

    if (isAuto) {
      cinemaPhase.current = Math.floor(t / 25) % 5

      let tp: THREE.Vector3
      let tl: THREE.Vector3

      switch (cinemaPhase.current) {
        case 0:
          tp = new THREE.Vector3(skierX + Math.sin(t * 0.06) * 2, 3.5, 6)
          tl = new THREE.Vector3(skierX, 0.8, -8)
          break
        case 1:
          tp = new THREE.Vector3(skierX + 8, 2.5, 0)
          tl = new THREE.Vector3(skierX, 0.8, -3)
          break
        case 2:
          tp = new THREE.Vector3(skierX + 0.3, 0.4, 3.5)
          tl = new THREE.Vector3(skierX, 1.2, -7)
          break
        case 3:
          tp = new THREE.Vector3(skierX + Math.sin(t * 0.05) * 5, 16, 3)
          tl = new THREE.Vector3(skierX, 0, -10)
          break
        default:
          tp = new THREE.Vector3(skierX - 6, 5, 9)
          tl = new THREE.Vector3(skierX, 0.3, -12)
      }

      camera.position.lerp(tp, delta * 0.6)
      const curDir = new THREE.Vector3()
      camera.getWorldDirection(curDir)
      const wantDir = tl.clone().sub(camera.position).normalize()
      camera.lookAt(camera.position.clone().add(curDir.lerp(wantDir, delta * 1.0)))
    } else {
      const offX = leanRef.current * 1.8
      const tp = new THREE.Vector3(skierX + offX * 0.3, 2.8, 5.5)
      camera.position.lerp(tp, delta * 4.5)
      camera.lookAt(skierX, 0.8, -4)
    }
  })

  return null
}

// ── Main game scene ─────────────────────────────────────────────────
function GameScene({ isAuto, timeOfDay, speedRef: externalSpeedRef }: SceneProps) {
  const progressRef = useRef(0)
  const leanRef = useRef(0)
  const internalSpeedRef = useRef(7)
  const speedRef = externalSpeedRef || internalSpeedRef
  const preset = SNOW_PRESETS[timeOfDay]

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

      <ambientLight intensity={preset.ambientIntensity} color="#e0e8ff" />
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
        intensity={preset.sunIntensity * 0.25}
        color="#aaccff"
      />

      <Terrain progressRef={progressRef} preset={preset} />
      <Skier
        progressRef={progressRef}
        leanRef={leanRef}
        speedRef={speedRef}
        isAuto={isAuto}
        isNight={preset.starsVisible}
      />
      <Environment progressRef={progressRef} />
      <Mountains progressRef={progressRef} preset={preset} />
      <Clouds preset={preset} />
      <Snowfall preset={preset} />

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
