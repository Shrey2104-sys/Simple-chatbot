import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import {
  Cylinder,
  Environment,
  OrbitControls,
  RoundedBox,
  Sphere,
  Torus,
} from '@react-three/drei'
import * as THREE from 'three'
import type { BotState } from '../types/chat'

interface RobotAssistantProps {
  botState: BotState
}

const IDLE_COLOR = new THREE.Color('#EA580C')
const IDLE_EMISSIVE = new THREE.Color('#EA580C')

const THINKING_COLOR = new THREE.Color('#D97706')
const THINKING_EMISSIVE = new THREE.Color('#B45309')

const SPEAKING_COLOR = new THREE.Color('#FF5500')
const SPEAKING_EMISSIVE = new THREE.Color('#EA580C')

const VISOR_DARK = new THREE.Color('#090504')

interface RobotMeshProps {
  botState: BotState
  pointerRef: React.MutableRefObject<{ x: number; y: number }>
}

function ProceduralRobot({ botState, pointerRef }: RobotMeshProps) {
  const rootGroupRef = useRef<THREE.Group>(null)
  const headGroupRef = useRef<THREE.Group>(null)
  const leftAntennaRef = useRef<THREE.Group>(null)
  const rightAntennaRef = useRef<THREE.Group>(null)
  const visorMeshRef = useRef<THREE.Mesh>(null)
  const leftEyeRef = useRef<THREE.Mesh>(null)
  const rightEyeRef = useRef<THREE.Mesh>(null)
  const ringOuterRef = useRef<THREE.Mesh>(null)
  const ringInnerRef = useRef<THREE.Mesh>(null)

  const visorMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const eyeLeftMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const eyeRightMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const antennaLeftMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const antennaRightMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const ringOuterMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const ringInnerMatRef = useRef<THREE.MeshStandardMaterial>(null)

  const currentColor = useMemo(() => IDLE_COLOR.clone(), [])
  const currentEmissive = useMemo(() => IDLE_EMISSIVE.clone(), [])

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime()
    const smooth = Math.min(1, delta * 7)

    const targetColor =
      botState === 'thinking'
        ? THINKING_COLOR
        : botState === 'speaking'
          ? SPEAKING_COLOR
          : IDLE_COLOR
    const targetEmissive =
      botState === 'thinking'
        ? THINKING_EMISSIVE
        : botState === 'speaking'
          ? SPEAKING_EMISSIVE
          : IDLE_EMISSIVE

    currentColor.lerp(targetColor, smooth)
    currentEmissive.lerp(targetEmissive, smooth)

    // 1. Floating torso + head hover
    if (rootGroupRef.current) {
      const hoverAmp = botState === 'speaking' ? 0.1 : 0.075
      const hoverSpeed = botState === 'thinking' ? 2.6 : 1.7
      rootGroupRef.current.position.y = Math.sin(t * hoverSpeed) * hoverAmp + 0.08
    }

    // 2. Smooth cursor tracking for the head + inquisitive tilt in thinking state
    if (headGroupRef.current) {
      const targetRotY = THREE.MathUtils.clamp(pointerRef.current.x * 0.42, -0.5, 0.5)
      const targetRotX = THREE.MathUtils.clamp(-pointerRef.current.y * 0.28, -0.35, 0.35)
      const targetRotZ =
        botState === 'thinking'
          ? 0.16 + Math.sin(t * 2.2) * 0.03
          : botState === 'speaking'
            ? Math.sin(t * 4) * 0.035
            : 0

      headGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        headGroupRef.current.rotation.y,
        targetRotY,
        smooth
      )
      headGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        headGroupRef.current.rotation.x,
        targetRotX,
        smooth
      )
      headGroupRef.current.rotation.z = THREE.MathUtils.lerp(
        headGroupRef.current.rotation.z,
        targetRotZ,
        smooth
      )
    }

    // 3. Antenna oscillation & faster rotation in thinking state
    const antSpeed = botState === 'thinking' ? 12 : botState === 'speaking' ? 5.5 : 1.8
    const antAmp = botState === 'thinking' ? 0.26 : 0.07
    if (leftAntennaRef.current && rightAntennaRef.current) {
      leftAntennaRef.current.rotation.z = Math.sin(t * antSpeed) * antAmp + 0.12
      leftAntennaRef.current.rotation.y = botState === 'thinking' ? t * 4.5 : 0
      rightAntennaRef.current.rotation.z = -Math.sin(t * antSpeed) * antAmp - 0.12
      rightAntennaRef.current.rotation.y = botState === 'thinking' ? -t * 4.5 : 0
    }

    // 4. State machine emissives & visor/eye scaling
    let emissiveIntensity = 1.6
    let eyeScaleY = 1
    let eyeScaleX = 1
    let visorScaleY = 1
    let visorScaleX = 1

    if (botState === 'thinking') {
      // Rapidly pulsing dark amber-orange between 0.8 and 2.8
      const pulse = 0.5 + 0.5 * Math.sin(t * 8.5)
      emissiveIntensity = 0.8 + pulse * 2.0
      eyeScaleY = 0.82 + pulse * 0.22
    } else if (botState === 'speaking') {
      // High-intensity blazing neon orange pulsing up to 3.5 synced with eye/visor scale
      const voiceWave = Math.max(
        0,
        Math.min(1, 0.5 + 0.35 * Math.sin(t * 15.0) + 0.15 * Math.sin(t * 23.0))
      )
      emissiveIntensity = 1.8 + voiceWave * 1.7
      eyeScaleY = 0.78 + voiceWave * 0.52
      eyeScaleX = 1.0 + voiceWave * 0.12
      visorScaleY = 1.0 + voiceWave * 0.045
      visorScaleX = 1.0 + voiceWave * 0.025
    } else {
      // Idle: steady deep neon-orange emissive glow (1.6) + subtle periodic blink
      emissiveIntensity = 1.6
      const blinkCycle = t % 4.5
      if (blinkCycle > 4.32) {
        eyeScaleY = 0.15
      }
    }

    if (visorMeshRef.current) {
      visorMeshRef.current.scale.y = THREE.MathUtils.lerp(
        visorMeshRef.current.scale.y,
        visorScaleY,
        Math.min(1, delta * 16)
      )
      visorMeshRef.current.scale.x = THREE.MathUtils.lerp(
        visorMeshRef.current.scale.x,
        visorScaleX,
        Math.min(1, delta * 16)
      )
    }

    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.scale.y = THREE.MathUtils.lerp(
        leftEyeRef.current.scale.y,
        eyeScaleY,
        Math.min(1, delta * 18)
      )
      rightEyeRef.current.scale.y = THREE.MathUtils.lerp(
        rightEyeRef.current.scale.y,
        eyeScaleY,
        Math.min(1, delta * 18)
      )
      leftEyeRef.current.scale.x = THREE.MathUtils.lerp(
        leftEyeRef.current.scale.x,
        eyeScaleX,
        Math.min(1, delta * 14)
      )
      rightEyeRef.current.scale.x = THREE.MathUtils.lerp(
        rightEyeRef.current.scale.x,
        eyeScaleX,
        Math.min(1, delta * 14)
      )
    }

    if (visorMatRef.current) {
      visorMatRef.current.emissive.copy(currentEmissive)
      visorMatRef.current.emissiveIntensity = emissiveIntensity * 0.24
    }

    if (eyeLeftMatRef.current && eyeRightMatRef.current) {
      eyeLeftMatRef.current.color.copy(currentColor)
      eyeLeftMatRef.current.emissive.copy(currentEmissive)
      eyeLeftMatRef.current.emissiveIntensity = emissiveIntensity
      eyeRightMatRef.current.color.copy(currentColor)
      eyeRightMatRef.current.emissive.copy(currentEmissive)
      eyeRightMatRef.current.emissiveIntensity = emissiveIntensity
    }

    if (coreMatRef.current) {
      coreMatRef.current.color.copy(currentColor)
      coreMatRef.current.emissive.copy(currentEmissive)
      coreMatRef.current.emissiveIntensity = emissiveIntensity
    }

    if (antennaLeftMatRef.current && antennaRightMatRef.current) {
      antennaLeftMatRef.current.color.copy(currentColor)
      antennaLeftMatRef.current.emissive.copy(currentEmissive)
      antennaLeftMatRef.current.emissiveIntensity = emissiveIntensity * 0.95
      antennaRightMatRef.current.color.copy(currentColor)
      antennaRightMatRef.current.emissive.copy(currentEmissive)
      antennaRightMatRef.current.emissiveIntensity = emissiveIntensity * 0.95
    }

    if (ringOuterMatRef.current) {
      ringOuterMatRef.current.color.copy(currentColor)
      ringOuterMatRef.current.emissive.copy(currentEmissive)
      ringOuterMatRef.current.emissiveIntensity =
        botState === 'idle' ? 1.45 : Math.min(2.6, emissiveIntensity * 0.85)
    }

    if (ringInnerMatRef.current) {
      ringInnerMatRef.current.emissive.copy(currentEmissive)
      ringInnerMatRef.current.emissiveIntensity =
        botState === 'idle' ? 0.65 : 1.1
    }

    // 5. Holographic ground ring rotation
    if (ringOuterRef.current) {
      ringOuterRef.current.rotation.z = t * (botState === 'thinking' ? 0.9 : 0.35)
    }
    if (ringInnerRef.current) {
      ringInnerRef.current.rotation.z = -t * (botState === 'thinking' ? 1.2 : 0.5)
    }
  })

  return (
    <group position={[0, -0.25, 0]}>
      <group ref={rootGroupRef}>
        {/* Head Group (Cursor tracked) */}
        <group ref={headGroupRef} position={[0, 0.95, 0]}>
          {/* Main Rounded Carbon-Black Head Shell */}
          <RoundedBox args={[1.42, 1.06, 1.12]} radius={0.34} smoothness={6}>
            <meshStandardMaterial
              color="#111111"
              metalness={0.85}
              roughness={0.25}
            />
          </RoundedBox>

          {/* Subtle Top Accent Crest */}
          <RoundedBox
            args={[0.56, 0.12, 0.72]}
            radius={0.05}
            smoothness={4}
            position={[0, 0.52, -0.02]}
          >
            <meshStandardMaterial
              color="#111111"
              metalness={0.85}
              roughness={0.25}
            />
          </RoundedBox>

          {/* Glowing LED Visor Screen */}
          <RoundedBox
            ref={visorMeshRef}
            args={[1.14, 0.66, 0.16]}
            radius={0.14}
            smoothness={5}
            position={[0, 0.0, 0.52]}
          >
            <meshStandardMaterial
              ref={visorMatRef}
              color={VISOR_DARK}
              emissive="#EA580C"
              emissiveIntensity={0.38}
              metalness={0.4}
              roughness={0.2}
            />
          </RoundedBox>

          {/* Expressive Dual Eyes */}
          <RoundedBox
            ref={leftEyeRef}
            args={[0.2, 0.26, 0.08]}
            radius={0.08}
            smoothness={4}
            position={[-0.25, 0.02, 0.6]}
          >
            <meshStandardMaterial
              ref={eyeLeftMatRef}
              color="#EA580C"
              emissive="#EA580C"
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </RoundedBox>

          <RoundedBox
            ref={rightEyeRef}
            args={[0.2, 0.26, 0.08]}
            radius={0.08}
            smoothness={4}
            position={[0.25, 0.02, 0.6]}
          >
            <meshStandardMaterial
              ref={eyeRightMatRef}
              color="#EA580C"
              emissive="#EA580C"
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </RoundedBox>

          {/* Left & Right Ear Pods */}
          <Cylinder
            args={[0.2, 0.2, 0.16, 24]}
            rotation={[0, 0, Math.PI / 2]}
            position={[-0.76, 0, 0]}
          >
            <meshStandardMaterial
              color="#111111"
              metalness={0.85}
              roughness={0.25}
            />
          </Cylinder>
          <Cylinder
            args={[0.2, 0.2, 0.16, 24]}
            rotation={[0, 0, Math.PI / 2]}
            position={[0.76, 0, 0]}
          >
            <meshStandardMaterial
              color="#111111"
              metalness={0.85}
              roughness={0.25}
            />
          </Cylinder>

          {/* Left Antenna */}
          <group ref={leftAntennaRef} position={[-0.76, 0.22, 0]}>
            <Cylinder args={[0.03, 0.04, 0.38, 16]} position={[0, 0.19, 0]}>
              <meshStandardMaterial
                color="#1C1917"
                metalness={0.85}
                roughness={0.25}
              />
            </Cylinder>
            <Sphere args={[0.075, 20, 20]} position={[0, 0.4, 0]}>
              <meshStandardMaterial
                ref={antennaLeftMatRef}
                color="#EA580C"
                emissive="#EA580C"
                emissiveIntensity={1.6}
                toneMapped={false}
              />
            </Sphere>
          </group>

          {/* Right Antenna */}
          <group ref={rightAntennaRef} position={[0.76, 0.22, 0]}>
            <Cylinder args={[0.03, 0.04, 0.38, 16]} position={[0, 0.19, 0]}>
              <meshStandardMaterial
                color="#1C1917"
                metalness={0.85}
                roughness={0.25}
              />
            </Cylinder>
            <Sphere args={[0.075, 20, 20]} position={[0, 0.4, 0]}>
              <meshStandardMaterial
                ref={antennaRightMatRef}
                color="#EA580C"
                emissive="#EA580C"
                emissiveIntensity={1.6}
                toneMapped={false}
              />
            </Sphere>
          </group>
        </group>

        {/* Neck Connector */}
        <Cylinder args={[0.2, 0.26, 0.26, 24]} position={[0, 0.32, 0]}>
          <meshStandardMaterial
            color="#111111"
            metalness={0.85}
            roughness={0.25}
          />
        </Cylinder>

        {/* Compact Hovering Torso */}
        <group position={[0, -0.22, 0]}>
          <RoundedBox args={[1.04, 0.92, 0.78]} radius={0.28} smoothness={6}>
            <meshStandardMaterial
              color="#111111"
              metalness={0.85}
              roughness={0.25}
            />
          </RoundedBox>

          {/* Shoulder Accent Pods */}
          <Sphere args={[0.2, 24, 24]} position={[-0.6, 0.18, 0]}>
            <meshStandardMaterial
              color="#111111"
              metalness={0.85}
              roughness={0.25}
            />
          </Sphere>
          <Sphere args={[0.2, 24, 24]} position={[0.6, 0.18, 0]}>
            <meshStandardMaterial
              color="#111111"
              metalness={0.85}
              roughness={0.25}
            />
          </Sphere>

          {/* Emissive Chest Core */}
          <Torus args={[0.22, 0.035, 16, 40]} position={[0, 0.06, 0.39]}>
            <meshStandardMaterial
              color="#1C1917"
              metalness={0.85}
              roughness={0.25}
            />
          </Torus>
          <Sphere args={[0.15, 24, 24]} position={[0, 0.06, 0.38]}>
            <meshStandardMaterial
              ref={coreMatRef}
              color="#EA580C"
              emissive="#EA580C"
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </Sphere>

          {/* Hover Thruster Ring under Torso */}
          <Cylinder args={[0.32, 0.2, 0.14, 24]} position={[0, -0.5, 0]}>
            <meshStandardMaterial
              color="#111111"
              metalness={0.85}
              roughness={0.25}
            />
          </Cylinder>
        </group>
      </group>

      {/* Subtle Holographic Ground Rings */}
      <group position={[0, -1.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <Torus ref={ringOuterRef} args={[1.25, 0.018, 16, 80]}>
          <meshStandardMaterial
            ref={ringOuterMatRef}
            color="#EA580C"
            emissive="#EA580C"
            emissiveIntensity={1.45}
            transparent
            opacity={0.85}
            toneMapped={false}
          />
        </Torus>
        <Torus ref={ringInnerRef} args={[0.9, 0.012, 16, 64]}>
          <meshStandardMaterial
            ref={ringInnerMatRef}
            color="#9A3412"
            emissive="#9A3412"
            emissiveIntensity={0.65}
            transparent
            opacity={0.65}
            toneMapped={false}
          />
        </Torus>
      </group>
    </group>
  )
}

export function RobotAssistant({ botState }: RobotAssistantProps) {
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1
      const ny = -(e.clientY / window.innerHeight) * 2 + 1
      pointerRef.current.x = nx
      pointerRef.current.y = ny
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', handlePointerMove)
  }, [])

  const stateLabel =
    botState === 'thinking'
      ? 'Analyzing CEC Knowledge Base'
      : botState === 'speaking'
        ? 'Delivering Response'
        : 'Ready • Tracking Cursor'

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#050505]">
      {/* Subtle radial dark-orange ambient vignette behind the 3D stage */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          botState === 'idle' ? 'opacity-80' : 'opacity-100'
        }`}
        style={{
          background:
            botState === 'thinking'
              ? 'radial-gradient(circle at 50% 48%, rgba(217, 119, 6, 0.22) 0%, rgba(154, 52, 18, 0.11) 36%, rgba(5, 5, 5, 0) 68%)'
              : botState === 'speaking'
                ? 'radial-gradient(circle at 50% 48%, rgba(255, 85, 0, 0.24) 0%, rgba(234, 88, 12, 0.12) 36%, rgba(5, 5, 5, 0) 68%)'
                : 'radial-gradient(circle at 50% 48%, rgba(234, 88, 12, 0.18) 0%, rgba(154, 52, 18, 0.09) 36%, rgba(5, 5, 5, 0) 68%)',
        }}
      />

      {/* Top HUD */}
      <div className="pointer-events-none absolute left-4 right-4 top-4 z-10 flex items-center justify-between gap-2">
        <div className="rounded-full border border-[#1C1917] bg-[#0C0A09]/85 px-3 py-1.5 backdrop-blur-md">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#F5F5F4]">
            CEC-BOT • Interactive 3D Mascot
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-[#292524] bg-[#0C0A09]/85 px-3 py-1.5 backdrop-blur-md">
          <span
            className={`h-2 w-2 rounded-full ${
              botState === 'thinking'
                ? 'animate-ping bg-[#D97706]'
                : botState === 'speaking'
                  ? 'animate-pulse bg-[#FF5500]'
                  : 'bg-[#EA580C]'
            }`}
          />
          <span className="text-xs font-medium text-[#F5F5F4]">
            {stateLabel}
          </span>
        </div>
      </div>

      <Canvas
        camera={{ position: [0, 0.35, 5.1], fov: 42 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight
          position={[4, 6, 4]}
          intensity={1.35}
          color="#F5F5F4"
        />
        <directionalLight
          position={[-4, 2, -3]}
          intensity={1.35}
          color="#EA580C"
        />
        <pointLight
          position={[0, -1.2, 2.5]}
          intensity={1.1}
          color={
            botState === 'thinking'
              ? '#D97706'
              : botState === 'speaking'
                ? '#FF5500'
                : '#EA580C'
          }
        />

        <Environment preset="city" />
        <ProceduralRobot botState={botState} pointerRef={pointerRef} />

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          minPolarAngle={Math.PI / 3}
          maxPolarAngle={Math.PI / 1.75}
          minAzimuthAngle={-Math.PI / 3}
          maxAzimuthAngle={Math.PI / 3}
        />
      </Canvas>

      {/* Bottom HUD */}
      <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between text-[11px] text-[#A8A29E]">
        <span className="rounded-md border border-[#1C1917] bg-[#0C0A09]/80 px-2.5 py-1 backdrop-blur">
          Drag to orbit • Move cursor to interact
        </span>
        <span className="hidden rounded-md border border-[#1C1917] bg-[#0C0A09]/80 px-2.5 py-1 backdrop-blur sm:inline-block">
          Benjanapadavu • VTU Affiliated
        </span>
      </div>
    </div>
  )
}
