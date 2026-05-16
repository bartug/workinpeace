import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { pathX } from './Terrain'
import { type TimePreset } from '../../../types/timeOfDay'

const SEG_LEN = 3
const SEG_COUNT = 90
const PERIOD = SEG_COUNT * SEG_LEN

// ── Road signs (posts with sign boards) ─────────────────────────────
const SIGN_COUNT = 24

function RoadSigns({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const groupRef = useRef<THREE.Group>(null)

  const signData = useMemo(
    () =>
      Array.from({ length: SIGN_COUNT }, (_, i) => {
        const side = i % 2 === 0 ? 1 : -1
        const signType = i % 5 // 0=speed, 1=arrow, 2=distance, 3=warning, 4=info
        return {
          zOff: -(i / SIGN_COUNT) * PERIOD,
          xOff: side * 3.4,
          side,
          signType,
          color:
            signType === 0
              ? '#cc3333'
              : signType === 1
                ? '#3366cc'
                : signType === 2
                  ? '#228833'
                  : signType === 3
                    ? '#dd8800'
                    : '#336699',
        }
      }),
    []
  )

  useFrame(() => {
    if (!groupRef.current) return
    groupRef.current.position.z = 0
  })

  return (
    <group ref={groupRef}>
      {signData.map((s, i) => (
        <SignInstance key={i} data={s} progressRef={progressRef} />
      ))}
    </group>
  )
}

function SignInstance({
  data,
  progressRef,
}: {
  data: { zOff: number; xOff: number; side: number; signType: number; color: string }
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame(() => {
    if (!ref.current) return
    const pz = progressRef.current
    const rawZ = data.zOff
    const wrappedZ = (((rawZ - pz) % PERIOD) + PERIOD) % PERIOD - PERIOD / 2
    const worldZ = pz + wrappedZ
    const roadX = pathX(worldZ)
    ref.current.position.set(roadX + data.xOff, 0, wrappedZ)
    ref.current.rotation.y = data.side > 0 ? -0.1 : 0.1
  })

  const isRound = data.signType === 0 || data.signType === 3

  return (
    <group ref={ref}>
      {/* Post */}
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 1.4, 5]} />
        <meshLambertMaterial color="#888888" flatShading />
      </mesh>
      {/* Sign board */}
      {isRound ? (
        <mesh position={[0, 1.5, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.03, 8]} />
          <meshLambertMaterial color={data.color} flatShading />
        </mesh>
      ) : (
        <mesh position={[0, 1.5, 0]}>
          <boxGeometry args={[0.35, 0.25, 0.03]} />
          <meshLambertMaterial color={data.color} flatShading />
        </mesh>
      )}
      {/* Sign face detail (white inner) */}
      {isRound ? (
        <mesh position={[0, 1.5, 0.016 * data.side]}>
          <cylinderGeometry args={[0.14, 0.14, 0.01, 8]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ) : (
        <mesh position={[0, 1.5, 0.016 * data.side]}>
          <boxGeometry args={[0.28, 0.18, 0.01]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      )}
    </group>
  )
}

// ── Billboards (ad frames on road side) ─────────────────────────────
const BILLBOARD_COUNT = 12

function Billboards({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const boardData = useMemo(
    () =>
      Array.from({ length: BILLBOARD_COUNT }, (_, i) => {
        const side = i % 2 === 0 ? 1 : -1
        const colors = ['#2c3e50', '#8e44ad', '#27ae60', '#e67e22', '#2980b9', '#c0392b']
        return {
          zOff: -(i / BILLBOARD_COUNT) * PERIOD - 15,
          xOff: side * (6 + Math.random() * 3),
          side,
          boardColor: colors[i % colors.length],
        }
      }),
    []
  )

  return (
    <group>
      {boardData.map((b, i) => (
        <BillboardInstance key={i} data={b} progressRef={progressRef} />
      ))}
    </group>
  )
}

function BillboardInstance({
  data,
  progressRef,
}: {
  data: { zOff: number; xOff: number; side: number; boardColor: string }
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame(() => {
    if (!ref.current) return
    const pz = progressRef.current
    const rawZ = data.zOff
    const wrappedZ = (((rawZ - pz) % PERIOD) + PERIOD) % PERIOD - PERIOD / 2
    const worldZ = pz + wrappedZ
    const roadX = pathX(worldZ)
    ref.current.position.set(roadX + data.xOff, 0, wrappedZ)
    ref.current.rotation.y = data.side > 0 ? -0.3 : 0.3
  })

  return (
    <group ref={ref}>
      {/* Left post */}
      <mesh position={[-0.55, 1.2, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 2.4, 5]} />
        <meshLambertMaterial color="#555" flatShading />
      </mesh>
      {/* Right post */}
      <mesh position={[0.55, 1.2, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 2.4, 5]} />
        <meshLambertMaterial color="#555" flatShading />
      </mesh>
      {/* Board frame */}
      <mesh position={[0, 2.4, 0]}>
        <boxGeometry args={[1.3, 0.8, 0.06]} />
        <meshLambertMaterial color="#3a3a3a" flatShading />
      </mesh>
      {/* Ad surface */}
      <mesh position={[0, 2.4, 0.035 * data.side]}>
        <boxGeometry args={[1.15, 0.65, 0.01]} />
        <meshLambertMaterial color={data.boardColor} flatShading />
      </mesh>
      {/* White text area */}
      <mesh position={[0, 2.3, 0.04 * data.side]}>
        <boxGeometry args={[0.8, 0.12, 0.005]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.7} />
      </mesh>
    </group>
  )
}

// ── Guardrail posts ─────────────────────────────────────────────────
const GUARD_COUNT = 60

function Guardrails({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const leftRef = useRef<THREE.InstancedMesh>(null)
  const rightRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const postData = useMemo(
    () =>
      Array.from({ length: GUARD_COUNT }, (_, i) => ({
        zOff: -(i / GUARD_COUNT) * PERIOD,
      })),
    []
  )

  useFrame(() => {
    if (!leftRef.current || !rightRef.current) return
    const pz = progressRef.current

    postData.forEach((p, i) => {
      const wrappedZ = (((p.zOff - pz) % PERIOD) + PERIOD) % PERIOD - PERIOD / 2
      const worldZ = pz + wrappedZ
      const roadX = pathX(worldZ)

      // Left post
      dummy.position.set(roadX - 2.9, 0.2, wrappedZ)
      dummy.scale.set(1, 1, 1)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      leftRef.current!.setMatrixAt(i, dummy.matrix)

      // Right post
      dummy.position.set(roadX + 2.9, 0.2, wrappedZ)
      dummy.updateMatrix()
      rightRef.current!.setMatrixAt(i, dummy.matrix)
    })
    leftRef.current.instanceMatrix.needsUpdate = true
    rightRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={leftRef} args={[undefined, undefined, GUARD_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.06, 0.5, 0.06]} />
        <meshLambertMaterial color="#dddddd" flatShading />
      </instancedMesh>
      <instancedMesh ref={rightRef} args={[undefined, undefined, GUARD_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.06, 0.5, 0.06]} />
        <meshLambertMaterial color="#dddddd" flatShading />
      </instancedMesh>
    </>
  )
}

// ── Animals near road ───────────────────────────────────────────────
const ANIMAL_COUNT = 25

interface AnimalDatum {
  zOff: number
  xOff: number
  type: 'cow' | 'dog' | 'cat' | 'squirrel'
  scale: number
  rotY: number
}

function Animals({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const animalData = useMemo<AnimalDatum[]>(
    () =>
      Array.from({ length: ANIMAL_COUNT }, (_, i) => {
        const side = i % 2 === 0 ? 1 : -1
        const types: AnimalDatum['type'][] = ['cow', 'dog', 'cat', 'squirrel']
        return {
          zOff: -(i / ANIMAL_COUNT) * PERIOD - 8,
          xOff: side * (4 + Math.random() * 5),
          type: types[i % types.length],
          scale: 0.8 + Math.random() * 0.4,
          rotY: (Math.random() - 0.5) * 1.5,
        }
      }),
    []
  )

  return (
    <group>
      {animalData.map((a, i) => (
        <AnimalInstance key={i} data={a} progressRef={progressRef} />
      ))}
    </group>
  )
}

function AnimalInstance({
  data,
  progressRef,
}: {
  data: AnimalDatum
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)
  const bounceRef = useRef(Math.random() * 10)

  useFrame((state) => {
    if (!ref.current) return
    const pz = progressRef.current
    const wrappedZ = (((data.zOff - pz) % PERIOD) + PERIOD) % PERIOD - PERIOD / 2
    const worldZ = pz + wrappedZ
    const roadX = pathX(worldZ)
    const t = state.clock.elapsedTime

    ref.current.position.set(roadX + data.xOff, 0, wrappedZ)
    ref.current.rotation.y = data.rotY + Math.sin(t * 0.5 + bounceRef.current) * 0.3
    ref.current.scale.setScalar(data.scale)
  })

  return (
    <group ref={ref}>
      {data.type === 'cow' && <CowModel />}
      {data.type === 'dog' && <DogModel />}
      {data.type === 'cat' && <CatModel />}
      {data.type === 'squirrel' && <SquirrelModel />}
    </group>
  )
}

function CowModel() {
  return (
    <group>
      {/* Body */}
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.35, 0.3, 0.55]} />
        <meshLambertMaterial color="#f5f5f0" flatShading />
      </mesh>
      {/* Spots */}
      <mesh position={[0.1, 0.5, 0.1]}>
        <boxGeometry args={[0.15, 0.15, 0.15]} />
        <meshLambertMaterial color="#2a2a2a" flatShading />
      </mesh>
      <mesh position={[-0.08, 0.45, -0.12]}>
        <boxGeometry args={[0.12, 0.12, 0.12]} />
        <meshLambertMaterial color="#2a2a2a" flatShading />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.55, 0.35]}>
        <boxGeometry args={[0.22, 0.2, 0.18]} />
        <meshLambertMaterial color="#f5f5f0" flatShading />
      </mesh>
      {/* Nose */}
      <mesh position={[0, 0.5, 0.44]}>
        <boxGeometry args={[0.14, 0.1, 0.06]} />
        <meshLambertMaterial color="#ffccaa" flatShading />
      </mesh>
      {/* Legs */}
      {[[-0.12, 0.14, 0.18], [0.12, 0.14, 0.18], [-0.12, 0.14, -0.18], [0.12, 0.14, -0.18]].map(
        (pos, i) => (
          <mesh key={i} position={pos as [number, number, number]}>
            <boxGeometry args={[0.08, 0.28, 0.08]} />
            <meshLambertMaterial color="#f5f5f0" flatShading />
          </mesh>
        )
      )}
    </group>
  )
}

function DogModel() {
  return (
    <group>
      {/* Body */}
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[0.16, 0.16, 0.3]} />
        <meshLambertMaterial color="#c49a6c" flatShading />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.32, 0.2]}>
        <boxGeometry args={[0.14, 0.14, 0.14]} />
        <meshLambertMaterial color="#c49a6c" flatShading />
      </mesh>
      {/* Ears */}
      <mesh position={[-0.06, 0.42, 0.2]}>
        <boxGeometry args={[0.05, 0.08, 0.04]} />
        <meshLambertMaterial color="#8a6540" flatShading />
      </mesh>
      <mesh position={[0.06, 0.42, 0.2]}>
        <boxGeometry args={[0.05, 0.08, 0.04]} />
        <meshLambertMaterial color="#8a6540" flatShading />
      </mesh>
      {/* Nose */}
      <mesh position={[0, 0.3, 0.28]}>
        <boxGeometry args={[0.04, 0.04, 0.04]} />
        <meshBasicMaterial color="#222" />
      </mesh>
      {/* Tail */}
      <mesh position={[0, 0.32, -0.18]} rotation={[-0.5, 0, 0]}>
        <boxGeometry args={[0.04, 0.12, 0.04]} />
        <meshLambertMaterial color="#c49a6c" flatShading />
      </mesh>
      {/* Legs */}
      {[[-0.06, 0.08, 0.1], [0.06, 0.08, 0.1], [-0.06, 0.08, -0.1], [0.06, 0.08, -0.1]].map(
        (pos, i) => (
          <mesh key={i} position={pos as [number, number, number]}>
            <boxGeometry args={[0.05, 0.16, 0.05]} />
            <meshLambertMaterial color="#c49a6c" flatShading />
          </mesh>
        )
      )}
    </group>
  )
}

function CatModel() {
  return (
    <group>
      {/* Body */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[0.12, 0.12, 0.24]} />
        <meshLambertMaterial color="#ff8844" flatShading />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.28, 0.16]}>
        <boxGeometry args={[0.13, 0.13, 0.1]} />
        <meshLambertMaterial color="#ff8844" flatShading />
      </mesh>
      {/* Ears */}
      <mesh position={[-0.04, 0.38, 0.16]} rotation={[0, 0, -0.2]}>
        <coneGeometry args={[0.03, 0.06, 3]} />
        <meshLambertMaterial color="#ff8844" flatShading />
      </mesh>
      <mesh position={[0.04, 0.38, 0.16]} rotation={[0, 0, 0.2]}>
        <coneGeometry args={[0.03, 0.06, 3]} />
        <meshLambertMaterial color="#ff8844" flatShading />
      </mesh>
      {/* Eyes */}
      <mesh position={[-0.03, 0.29, 0.215]}>
        <sphereGeometry args={[0.015, 4, 4]} />
        <meshBasicMaterial color="#44cc44" />
      </mesh>
      <mesh position={[0.03, 0.29, 0.215]}>
        <sphereGeometry args={[0.015, 4, 4]} />
        <meshBasicMaterial color="#44cc44" />
      </mesh>
      {/* Tail (curvy) */}
      <mesh position={[0, 0.28, -0.16]} rotation={[-0.8, 0, 0]}>
        <cylinderGeometry args={[0.015, 0.02, 0.2, 4]} />
        <meshLambertMaterial color="#ff8844" flatShading />
      </mesh>
      {/* Legs */}
      {[[-0.04, 0.07, 0.08], [0.04, 0.07, 0.08], [-0.04, 0.07, -0.08], [0.04, 0.07, -0.08]].map(
        (pos, i) => (
          <mesh key={i} position={pos as [number, number, number]}>
            <boxGeometry args={[0.04, 0.14, 0.04]} />
            <meshLambertMaterial color="#ff8844" flatShading />
          </mesh>
        )
      )}
    </group>
  )
}

function SquirrelModel() {
  return (
    <group>
      {/* Body */}
      <mesh position={[0, 0.14, 0]}>
        <sphereGeometry args={[0.06, 5, 5]} />
        <meshLambertMaterial color="#8B5E3C" flatShading />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.22, 0.06]}>
        <sphereGeometry args={[0.045, 5, 5]} />
        <meshLambertMaterial color="#8B5E3C" flatShading />
      </mesh>
      {/* Ears */}
      <mesh position={[-0.025, 0.28, 0.06]}>
        <sphereGeometry args={[0.015, 4, 4]} />
        <meshLambertMaterial color="#8B5E3C" flatShading />
      </mesh>
      <mesh position={[0.025, 0.28, 0.06]}>
        <sphereGeometry args={[0.015, 4, 4]} />
        <meshLambertMaterial color="#8B5E3C" flatShading />
      </mesh>
      {/* Eye */}
      <mesh position={[0, 0.23, 0.1]}>
        <sphereGeometry args={[0.01, 4, 4]} />
        <meshBasicMaterial color="#111" />
      </mesh>
      {/* Fluffy tail */}
      <mesh position={[0, 0.22, -0.08]} rotation={[-0.5, 0, 0]}>
        <sphereGeometry args={[0.05, 4, 4]} />
        <meshLambertMaterial color="#A0724A" flatShading />
      </mesh>
    </group>
  )
}

// ── Oncoming cyclists ───────────────────────────────────────────────
const CYCLIST_COUNT = 10

function OncomingCyclists({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const cyclistData = useMemo(
    () =>
      Array.from({ length: CYCLIST_COUNT }, (_, i) => ({
        zOff: -(i / CYCLIST_COUNT) * PERIOD - 20,
        laneOff: -1.2 - Math.random() * 0.8,
        jerseyColor: ['#cc3333', '#33cc55', '#ff9900', '#9933cc', '#33aacc', '#ff6699', '#66cc33', '#ff3366', '#3399ff', '#ffcc00'][i % 10],
      })),
    []
  )

  return (
    <group>
      {cyclistData.map((c, i) => (
        <OncomingCyclist key={i} data={c} progressRef={progressRef} />
      ))}
    </group>
  )
}

function OncomingCyclist({
  data,
  progressRef,
}: {
  data: { zOff: number; laneOff: number; jerseyColor: string }
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame(() => {
    if (!ref.current) return
    const pz = progressRef.current
    const wrappedZ = (((data.zOff - pz) % PERIOD) + PERIOD) % PERIOD - PERIOD / 2
    const worldZ = pz + wrappedZ
    const roadX = pathX(worldZ)
    ref.current.position.set(roadX + data.laneOff, 0, wrappedZ)

    const tang = pathX(worldZ + 0.5) - pathX(worldZ - 0.5)
    ref.current.rotation.y = -Math.atan2(tang, 1)
  })

  return (
    <group ref={ref}>
      {/* ── Bike frame ── */}
      <mesh position={[0, 0.48, 0]} rotation={[0, 0, 0.06]}>
        <boxGeometry args={[0.05, 0.45, 0.03]} />
        <meshLambertMaterial color="#aa3333" flatShading />
      </mesh>
      <mesh position={[0, 0.68, 0.12]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[0.04, 0.03, 0.38]} />
        <meshLambertMaterial color="#aa3333" flatShading />
      </mesh>
      <mesh position={[0, 0.42, 0.32]} rotation={[-0.08, 0, 0]}>
        <boxGeometry args={[0.03, 0.32, 0.03]} />
        <meshLambertMaterial color="#aa3333" flatShading />
      </mesh>
      {/* Handlebar */}
      <mesh position={[0, 0.76, 0.32]}>
        <boxGeometry args={[0.32, 0.025, 0.03]} />
        <meshLambertMaterial color="#444" />
      </mesh>
      {/* Seat */}
      <mesh position={[0, 0.78, -0.12]}>
        <boxGeometry args={[0.14, 0.03, 0.1]} />
        <meshLambertMaterial color="#8B4513" />
      </mesh>

      {/* ── Wheels ── */}
      <group position={[0, 0.24, 0.36]}>
        <group rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <torusGeometry args={[0.24, 0.028, 8, 16]} />
            <meshLambertMaterial color="#1a1a1a" />
          </mesh>
        </group>
      </group>
      <group position={[0, 0.24, -0.32]}>
        <group rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <torusGeometry args={[0.24, 0.028, 8, 16]} />
            <meshLambertMaterial color="#1a1a1a" />
          </mesh>
        </group>
      </group>

      {/* ── Rider ── */}
      {/* Torso */}
      <mesh position={[0, 1.0, 0.02]}>
        <boxGeometry args={[0.22, 0.26, 0.18]} />
        <meshLambertMaterial color={data.jerseyColor} flatShading />
      </mesh>
      {/* Arms reaching handlebars */}
      <mesh position={[-0.16, 0.92, 0.12]} rotation={[0.6, 0, -0.2]}>
        <boxGeometry args={[0.07, 0.18, 0.07]} />
        <meshLambertMaterial color={data.jerseyColor} flatShading />
      </mesh>
      <mesh position={[0.16, 0.92, 0.12]} rotation={[0.6, 0, 0.2]}>
        <boxGeometry args={[0.07, 0.18, 0.07]} />
        <meshLambertMaterial color={data.jerseyColor} flatShading />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.26, 0.06]}>
        <sphereGeometry args={[0.13, 10, 8]} />
        <meshStandardMaterial color="#f5cfa0" roughness={0.7} />
      </mesh>
      {/* Helmet */}
      <mesh position={[0, 1.32, 0.04]}>
        <sphereGeometry args={[0.15, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshLambertMaterial color="#e8b84b" flatShading />
      </mesh>
      {/* Legs */}
      <mesh position={[-0.07, 0.72, 0]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[0.08, 0.22, 0.08]} />
        <meshLambertMaterial color="#2c5f9e" flatShading />
      </mesh>
      <mesh position={[0.07, 0.72, 0]} rotation={[-0.3, 0, 0]}>
        <boxGeometry args={[0.08, 0.22, 0.08]} />
        <meshLambertMaterial color="#2c5f9e" flatShading />
      </mesh>
      {/* Shoes */}
      <mesh position={[-0.07, 0.57, 0.06]}>
        <boxGeometry args={[0.07, 0.05, 0.1]} />
        <meshLambertMaterial color="#333" flatShading />
      </mesh>
      <mesh position={[0.07, 0.57, -0.06]}>
        <boxGeometry args={[0.07, 0.05, 0.1]} />
        <meshLambertMaterial color="#333" flatShading />
      </mesh>
    </group>
  )
}

// ── Lake / pond ─────────────────────────────────────────────────────
const LAKE_COUNT = 6

function Lakes({
  progressRef,
  preset,
}: {
  progressRef: React.MutableRefObject<number>
  preset: TimePreset
}) {
  const lakeData = useMemo(
    () =>
      Array.from({ length: LAKE_COUNT }, (_, i) => ({
        zOff: -(i / LAKE_COUNT) * PERIOD - 40,
        xOff: (i % 2 === 0 ? 1 : -1) * (12 + Math.random() * 8),
        sizeX: 4 + Math.random() * 6,
        sizeZ: 3 + Math.random() * 5,
      })),
    []
  )

  return (
    <group>
      {lakeData.map((l, i) => (
        <LakeInstance key={i} data={l} progressRef={progressRef} preset={preset} />
      ))}
    </group>
  )
}

function LakeInstance({
  data,
  progressRef,
  preset,
}: {
  data: { zOff: number; xOff: number; sizeX: number; sizeZ: number }
  progressRef: React.MutableRefObject<number>
  preset: TimePreset
}) {
  const ref = useRef<THREE.Mesh>(null)
  const waterColor = preset.starsVisible ? '#0a1530' : '#3388bb'

  useFrame((state) => {
    if (!ref.current) return
    const pz = progressRef.current
    const wrappedZ = (((data.zOff - pz) % PERIOD) + PERIOD) % PERIOD - PERIOD / 2
    const worldZ = pz + wrappedZ
    const roadX = pathX(worldZ)

    ref.current.position.set(roadX + data.xOff, 0.02, wrappedZ)
    ref.current.material = ref.current.material as THREE.MeshBasicMaterial
    ;(ref.current.material as THREE.MeshBasicMaterial).opacity =
      0.6 + Math.sin(state.clock.elapsedTime * 0.5) * 0.1
  })

  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} scale={[data.sizeX, data.sizeZ, 1]}>
      <circleGeometry args={[1, 16]} />
      <meshBasicMaterial color={waterColor} transparent opacity={0.65} />
    </mesh>
  )
}

// ── Birds flying (V-shape meshes) ───────────────────────────────────
const BIRD_COUNT = 40

function Birds({ preset }: { preset: TimePreset }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const birdColor = preset.starsVisible ? '#556677' : '#222222'

  const birdData = useMemo(
    () =>
      Array.from({ length: BIRD_COUNT }, (_, i) => ({
        x: (Math.random() - 0.5) * 80,
        y: 10 + Math.random() * 20,
        z: (Math.random() - 0.5) * 80 - 20,
        speed: 1.2 + (i % 5) * 0.4,
        phase: Math.random() * Math.PI * 2,
        flapSpeed: 2 + Math.random() * 2,
      })),
    []
  )

  // V-shape bird geometry (two flat triangles angled)
  const birdGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    // V-shape: center body + two angled wings
    const verts = new Float32Array([
      // Left wing
      0, 0, 0,
      -0.4, 0.08, 0.06,
      -0.15, 0, -0.08,
      // Right wing
      0, 0, 0,
      0.15, 0, -0.08,
      0.4, 0.08, 0.06,
      // Body center
      0, 0, 0.1,
      -0.06, 0, -0.06,
      0.06, 0, -0.06,
    ])
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3))
    geo.computeVertexNormals()
    return geo
  }, [])

  useFrame((state) => {
    if (!meshRef.current) return
    const t = state.clock.elapsedTime

    birdData.forEach((b, i) => {
      const flap = Math.sin(t * b.flapSpeed + b.phase) * 0.15
      dummy.position.set(
        b.x + Math.sin(t * 0.18 + b.phase) * b.speed,
        b.y + Math.sin(t * 1.2 + b.phase) * 0.6 + flap,
        b.z + Math.cos(t * 0.12 + b.phase) * b.speed
      )
      // Face movement direction
      const dir = Math.atan2(
        Math.cos(t * 0.18 + b.phase) * b.speed * 0.18,
        -Math.sin(t * 0.12 + b.phase) * b.speed * 0.12
      )
      dummy.rotation.set(flap * 0.5, dir, 0)
      dummy.scale.setScalar(0.8 + (i % 3) * 0.2)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[birdGeo, undefined, BIRD_COUNT]} frustumCulled={false}>
      <meshLambertMaterial color={birdColor} side={THREE.DoubleSide} flatShading />
    </instancedMesh>
  )
}

// ── Large rock formations / boulders ────────────────────────────────
const BOULDER_COUNT = 12

function Boulders({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const boulderData = useMemo(
    () =>
      Array.from({ length: BOULDER_COUNT }, (_, i) => ({
        zOff: -(i / BOULDER_COUNT) * PERIOD,
        xOff: (i % 2 === 0 ? 1 : -1) * (8 + Math.random() * 15),
        scale: 1.2 + Math.random() * 2.5,
        rotY: Math.random() * Math.PI * 2,
        rotX: (Math.random() - 0.5) * 0.3,
      })),
    []
  )

  useFrame(() => {
    if (!meshRef.current) return
    const pz = progressRef.current

    boulderData.forEach((b, i) => {
      const wrappedZ = (((b.zOff - pz) % PERIOD) + PERIOD) % PERIOD - PERIOD / 2
      const worldZ = pz + wrappedZ
      const roadX = pathX(worldZ)
      dummy.position.set(roadX + b.xOff, b.scale * 0.3, wrappedZ)
      dummy.scale.set(b.scale * 1.3, b.scale, b.scale * 1.1)
      dummy.rotation.set(b.rotX, b.rotY, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, BOULDER_COUNT]} castShadow frustumCulled={false}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshLambertMaterial color="#7a7a70" flatShading />
    </instancedMesh>
  )
}

// ── Rare bears (very few, off-road, idle animation) ─────────────────
const BEAR_COUNT = 3

function Bears({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const bearData = useMemo(
    () =>
      Array.from({ length: BEAR_COUNT }, (_, i) => ({
        zOff: -(i / BEAR_COUNT) * PERIOD - PERIOD * 0.15 * (i + 1),
        xOff: (i % 2 === 0 ? 1 : -1) * (8 + Math.random() * 6),
        rotY: (Math.random() - 0.5) * 1.5,
        scale: 0.9 + Math.random() * 0.3,
      })),
    []
  )

  return (
    <group>
      {bearData.map((b, i) => (
        <BearInstance key={i} data={b} progressRef={progressRef} />
      ))}
    </group>
  )
}

function BearInstance({
  data,
  progressRef,
}: {
  data: { zOff: number; xOff: number; rotY: number; scale: number }
  progressRef: React.MutableRefObject<number>
}) {
  const ref = useRef<THREE.Group>(null)
  const headRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (!ref.current) return
    const pz = progressRef.current
    const wrappedZ = (((data.zOff - pz) % PERIOD) + PERIOD) % PERIOD - PERIOD / 2
    const worldZ = pz + wrappedZ
    const roadX = pathX(worldZ)
    const t = state.clock.elapsedTime

    ref.current.position.set(roadX + data.xOff, 0, wrappedZ)
    ref.current.rotation.y = data.rotY + Math.sin(t * 0.3) * 0.15
    ref.current.scale.setScalar(data.scale)

    // Head bob
    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 0.5) * 0.08
      headRef.current.rotation.y = Math.sin(t * 0.25) * 0.12
    }
  })

  return (
    <group ref={ref}>
      {/* Body — large round */}
      <mesh position={[0, 0.45, 0]}>
        <sphereGeometry args={[0.4, 8, 6]} />
        <meshLambertMaterial color="#4a3020" flatShading />
      </mesh>
      {/* Belly */}
      <mesh position={[0, 0.35, 0.15]}>
        <sphereGeometry args={[0.28, 7, 5]} />
        <meshLambertMaterial color="#5a4030" flatShading />
      </mesh>
      {/* Head */}
      <group ref={headRef} position={[0, 0.7, 0.3]}>
        <mesh>
          <sphereGeometry args={[0.22, 7, 6]} />
          <meshLambertMaterial color="#4a3020" flatShading />
        </mesh>
        {/* Snout */}
        <mesh position={[0, -0.05, 0.16]}>
          <sphereGeometry args={[0.1, 6, 5]} />
          <meshLambertMaterial color="#6a5040" flatShading />
        </mesh>
        {/* Nose */}
        <mesh position={[0, -0.02, 0.25]}>
          <sphereGeometry args={[0.04, 5, 5]} />
          <meshBasicMaterial color="#111" />
        </mesh>
        {/* Eyes */}
        <mesh position={[-0.08, 0.05, 0.16]}>
          <sphereGeometry args={[0.025, 5, 5]} />
          <meshBasicMaterial color="#111" />
        </mesh>
        <mesh position={[0.08, 0.05, 0.16]}>
          <sphereGeometry args={[0.025, 5, 5]} />
          <meshBasicMaterial color="#111" />
        </mesh>
        {/* Ears */}
        <mesh position={[-0.15, 0.15, 0]}>
          <sphereGeometry args={[0.07, 5, 5]} />
          <meshLambertMaterial color="#4a3020" flatShading />
        </mesh>
        <mesh position={[0.15, 0.15, 0]}>
          <sphereGeometry args={[0.07, 5, 5]} />
          <meshLambertMaterial color="#4a3020" flatShading />
        </mesh>
      </group>
      {/* Legs */}
      {[[-0.18, 0.12, 0.15], [0.18, 0.12, 0.15], [-0.18, 0.12, -0.15], [0.18, 0.12, -0.15]].map(
        (pos, i) => (
          <mesh key={i} position={pos as [number, number, number]}>
            <cylinderGeometry args={[0.08, 0.1, 0.24, 6]} />
            <meshLambertMaterial color="#3a2518" flatShading />
          </mesh>
        )
      )}
    </group>
  )
}

// ── Rocks along road ────────────────────────────────────────────────
const ROCK_COUNT = 50

function Rocks({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const rockData = useMemo(
    () =>
      Array.from({ length: ROCK_COUNT }, (_, i) => ({
        zOff: -(i / ROCK_COUNT) * PERIOD,
        xOff: (i % 2 === 0 ? 1 : -1) * (3.2 + Math.random() * 3),
        scale: 0.1 + Math.random() * 0.25,
        rotY: Math.random() * Math.PI * 2,
      })),
    []
  )

  useFrame(() => {
    if (!meshRef.current) return
    const pz = progressRef.current

    rockData.forEach((r, i) => {
      const wrappedZ = (((r.zOff - pz) % PERIOD) + PERIOD) % PERIOD - PERIOD / 2
      const worldZ = pz + wrappedZ
      const roadX = pathX(worldZ)
      dummy.position.set(roadX + r.xOff, r.scale * 0.4, wrappedZ)
      dummy.scale.set(r.scale * 2, r.scale, r.scale * 1.5)
      dummy.rotation.set(0, r.rotY, 0)
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, ROCK_COUNT]} frustumCulled={false}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshLambertMaterial color="#888877" flatShading />
    </instancedMesh>
  )
}

// ── Export all environment elements ─────────────────────────────────
interface EnvironmentProps {
  progressRef: React.MutableRefObject<number>
  preset: TimePreset
}

export default function Environment({ progressRef, preset }: EnvironmentProps) {
  return (
    <group>
      <Guardrails progressRef={progressRef} />
      <RoadSigns progressRef={progressRef} />
      <Billboards progressRef={progressRef} />
      <Animals progressRef={progressRef} />
      <OncomingCyclists progressRef={progressRef} />
      <Lakes progressRef={progressRef} preset={preset} />
      <Birds preset={preset} />
      <Rocks progressRef={progressRef} />
      <Boulders progressRef={progressRef} />
      <Bears progressRef={progressRef} />
    </group>
  )
}
