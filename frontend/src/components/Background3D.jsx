import { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { MeshDistortMaterial } from '@react-three/drei'
import * as THREE from 'three'

const PARTICLE_COUNT = 110
const CONNECT_DIST = 3.2

// ── Neural-network particles + static connection lines ─────────────────────
function NeuralNet({ phase }) {
  const pointsRef = useRef()
  const groupRef = useRef()

  const { initPos, speeds, offsets, lineArray } = useMemo(() => {
    const initPos = new Float32Array(PARTICLE_COUNT * 3)
    const speeds = new Float32Array(PARTICLE_COUNT)
    const offsets = new Float32Array(PARTICLE_COUNT)

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      initPos[i * 3]     = (Math.random() - 0.5) * 28
      initPos[i * 3 + 1] = (Math.random() - 0.5) * 16
      initPos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 5
      speeds[i]  = Math.random() * 0.25 + 0.08
      offsets[i] = Math.random() * Math.PI * 2
    }

    // Precompute static connection lines
    const pts = []
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      for (let j = i + 1; j < PARTICLE_COUNT; j++) {
        const dx = initPos[i * 3]     - initPos[j * 3]
        const dy = initPos[i * 3 + 1] - initPos[j * 3 + 1]
        const dz = initPos[i * 3 + 2] - initPos[j * 3 + 2]
        if (dx * dx + dy * dy + dz * dz < CONNECT_DIST * CONNECT_DIST) {
          pts.push(
            initPos[i * 3], initPos[i * 3 + 1], initPos[i * 3 + 2],
            initPos[j * 3], initPos[j * 3 + 1], initPos[j * 3 + 2],
          )
        }
      }
    }

    return { initPos, speeds, offsets, lineArray: new Float32Array(pts) }
  }, [])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const geom = pointsRef.current?.geometry
    if (!geom) return

    const pos = geom.attributes.position.array
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pos[i * 3]     = initPos[i * 3]     + Math.cos(t * speeds[i] * 0.4 + offsets[i]) * 0.35
      pos[i * 3 + 1] = initPos[i * 3 + 1] + Math.sin(t * speeds[i] + offsets[i])       * 0.45
    }
    geom.attributes.position.needsUpdate = true

    if (groupRef.current) groupRef.current.rotation.y = t * 0.018
  })

  const dotColor   = phase === 'running' ? '#00d4ff' : '#1e6fa8'
  const lineColor  = phase === 'running' ? '#0e4070' : '#0d2a45'
  const dotOpacity = phase === 'running' ? 0.75 : 0.45

  return (
    <group ref={groupRef}>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={PARTICLE_COUNT}
            array={initPos}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          color={dotColor}
          size={0.045}
          transparent
          opacity={dotOpacity}
          sizeAttenuation
        />
      </points>

      {lineArray.length > 0 && (
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={lineArray.length / 3}
              array={lineArray}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color={lineColor} transparent opacity={0.18} />
        </lineSegments>
      )}
    </group>
  )
}

// ── Individual glowing agent orb ───────────────────────────────────────────
function AgentOrb({ position, status, index }) {
  const meshRef  = useRef()
  const ring1Ref = useRef()
  const ring2Ref = useRef()

  const colors = {
    pending: { emissive: '#1a0a3e', intensity: 0.05 },
    running: { emissive: '#00d4ff', intensity: 0.7  },
    done:    { emissive: '#10b981', intensity: 0.35  },
    error:   { emissive: '#ef4444', intensity: 0.4  },
  }
  const c = colors[status] || colors.pending

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + index * 1.3
    if (meshRef.current) {
      meshRef.current.position.y = position[1] + Math.sin(t * 1.2) * 0.12
      if (status === 'running') {
        meshRef.current.material.emissiveIntensity = 0.5 + Math.sin(t * 4) * 0.25
      }
    }
    if (ring1Ref.current) ring1Ref.current.rotation.z = t * (status === 'running' ? 2.5 : 0.4)
    if (ring2Ref.current) ring2Ref.current.rotation.x = t * 0.6
  })

  return (
    <group position={position}>
      {/* Outer glow halo */}
      <mesh>
        <sphereGeometry args={[0.62, 16, 16]} />
        <meshBasicMaterial color={c.emissive} transparent opacity={status === 'running' ? 0.12 : 0.04} />
      </mesh>

      {/* Core distorted orb */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.38, 32, 32]} />
        <MeshDistortMaterial
          color="#05101f"
          emissive={c.emissive}
          emissiveIntensity={c.intensity}
          roughness={0.15}
          metalness={0.9}
          distort={status === 'running' ? 0.35 : 0.1}
          speed={status === 'running' ? 3 : 0.8}
        />
      </mesh>

      {/* Orbit rings */}
      <mesh ref={ring1Ref} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[0.56, 0.018, 8, 80]} />
        <meshBasicMaterial color={c.emissive} transparent opacity={status === 'pending' ? 0.2 : 0.8} />
      </mesh>
      <mesh ref={ring2Ref} rotation={[Math.PI / 6, Math.PI / 4, 0]}>
        <torusGeometry args={[0.7, 0.008, 8, 80]} />
        <meshBasicMaterial color={c.emissive} transparent opacity={0.35} />
      </mesh>
    </group>
  )
}

// ── Slow drifting camera ───────────────────────────────────────────────────
function CameraRig() {
  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime
    camera.position.x = Math.sin(t * 0.07) * 1.8
    camera.position.y = Math.cos(t * 0.05) * 0.9
    camera.lookAt(0, 0, 0)
  })
  return null
}

// ── Root canvas export ─────────────────────────────────────────────────────
export default function Background3D({ phase, steps }) {
  // Place 4 orbs in a horizontal row inside the 3D scene
  const orbPositions = [[-5, 0, 0], [-1.7, 0, 0], [1.7, 0, 0], [5, 0, 0]]

  return (
    <Canvas
      camera={{ position: [0, 0, 12], fov: 60 }}
      gl={{ antialias: true, alpha: true }}
      style={{ background: 'transparent' }}
      dpr={[1, 1.5]}
    >
      <fog attach="fog" args={['#030712', 18, 35]} />
      <ambientLight intensity={0.1} />
      <pointLight position={[0, 5, 5]} intensity={0.4} color="#00d4ff" />

      <NeuralNet phase={phase} />

      {steps &&
        steps.map((s, i) => (
          <AgentOrb
            key={s.step}
            position={orbPositions[i]}
            status={s.status}
            index={i}
          />
        ))}

      <CameraRig />
    </Canvas>
  )
}
