import { useEffect, useRef, useState } from 'react'
import {
  Bot,
  GripHorizontal,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Sparkles,
  X,
} from 'lucide-react'
import type { BotState } from '../types/chat'
import { RobotAssistant } from './RobotAssistant'

interface FloatingBotWidgetProps {
  botState: BotState
  isSpeechSupported: boolean
  isLoading: boolean
  onVoiceToggle: () => void
  onSelectPrompt: (prompt: string) => void
}

const CLUB_POPOVER_PROMPTS = [
  'Tell me about IEEE Student Branch at CEC',
  'What does Robotics & IoT Club do?',
  'How do I join student clubs & earn activity points?',
  'Tell me about AAKRITI fest events',
] as const

const MARGIN = 10

export function FloatingBotWidget({
  botState,
  isSpeechSupported,
  isLoading,
  onVoiceToggle,
  onSelectPrompt,
}: FloatingBotWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const [showPopover, setShowPopover] = useState(false)

  const dragMetaRef = useRef<{
    active: boolean
    pointerId: number
    startX: number
    startY: number
    startTime: number
    originX: number
    originY: number
    width: number
    height: number
    moved: boolean
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startTime: 0,
    originX: 0,
    originY: 0,
    width: 144,
    height: 144,
    moved: false,
  })

  // Clamp floating widget inside viewport on window resize or minimize toggle
  useEffect(() => {
    const clampPosition = () => {
      if (!position || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const maxX = Math.max(MARGIN, window.innerWidth - rect.width - MARGIN)
      const maxY = Math.max(MARGIN, window.innerHeight - rect.height - MARGIN)
      const clampedX = Math.min(Math.max(MARGIN, position.x), maxX)
      const clampedY = Math.min(Math.max(MARGIN, position.y), maxY)
      if (clampedX !== position.x || clampedY !== position.y) {
        setPosition({ x: clampedX, y: clampedY })
      }
    }

    window.addEventListener('resize', clampPosition)
    return () => window.removeEventListener('resize', clampPosition)
  }, [position, isMinimized])

  const triggerBotTap = () => {
    if (isMinimized) {
      setIsMinimized(false)
      return
    }
    if (isLoading) return

    if (isSpeechSupported) {
      onVoiceToggle()
    } else {
      onVoiceToggle()
      setShowPopover((prev) => !prev)
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-no-drag="true"]')) {
      return
    }
    const el = e.currentTarget
    const rect = el.getBoundingClientRect()

    dragMetaRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      originX: rect.left,
      originY: rect.top,
      width: rect.width,
      height: rect.height,
      moved: false,
    }

    el.setPointerCapture(e.pointerId)
    setIsDragging(true)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const meta = dragMetaRef.current
    if (!meta.active || meta.pointerId !== e.pointerId) return

    const dx = e.clientX - meta.startX
    const dy = e.clientY - meta.startY

    if (!meta.moved && Math.hypot(dx, dy) >= 8) {
      meta.moved = true
    }

    if (meta.moved) {
      const maxX = Math.max(MARGIN, window.innerWidth - meta.width - MARGIN)
      const maxY = Math.max(MARGIN, window.innerHeight - meta.height - MARGIN)
      const nextX = Math.min(Math.max(MARGIN, meta.originX + dx), maxX)
      const nextY = Math.min(Math.max(MARGIN, meta.originY + dy), maxY)
      setPosition({ x: nextX, y: nextY })
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const meta = dragMetaRef.current
    if (!meta.active || meta.pointerId !== e.pointerId) return

    meta.active = false
    setIsDragging(false)

    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      // Ignore if capture already released
    }

    const dx = e.clientX - meta.startX
    const dy = e.clientY - meta.startY
    const elapsed = performance.now() - meta.startTime

    // Handle tap directly in onPointerUp so Three.js Canvas never swallows mobile taps
    if (e.type === 'pointerup' && Math.hypot(dx, dy) < 8 && elapsed < 350) {
      triggerBotTap()
    }
  }

  const handleMicButtonClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    if (isLoading) return
    if (isSpeechSupported) {
      onVoiceToggle()
    } else {
      onVoiceToggle()
      setShowPopover((prev) => !prev)
    }
  }

  const isListening = botState === 'listening'

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{
        touchAction: 'none',
        ...(position ? { left: `${position.x}px`, top: `${position.y}px` } : {}),
      }}
      className={`fixed z-40 touch-none select-none ${
        position
          ? ''
          : 'right-3 top-16 md:bottom-24 md:right-6 md:top-auto'
      } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
    >
      {/* Fallback Quick-Club Popover when SpeechRecognition is unsupported */}
      {showPopover && !isMinimized && (
        <div
          data-no-drag="true"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-[#EA580C]/35 bg-[#0A0807]/95 p-3 shadow-[0_0_30px_rgba(234,88,12,0.28)] backdrop-blur-xl sm:w-72 md:bottom-full md:top-auto md:mb-3 md:mt-0"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#FB923C]">
              <Sparkles className="h-3.5 w-3.5 text-[#EA580C]" />
              Quick Club Prompts
            </span>
            <button
              type="button"
              data-no-drag="true"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={() => setShowPopover(false)}
              aria-label="Close quick club menu"
              className="rounded-md p-1 text-[#A8A29E] transition hover:bg-[#1C1917] hover:text-[#F5F5F4]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-1.5">
            {CLUB_POPOVER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                data-no-drag="true"
                disabled={isLoading}
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                onClick={() => {
                  setShowPopover(false)
                  onSelectPrompt(prompt)
                }}
                className="w-full rounded-xl border border-[#292524] bg-[#0E0B09] px-3 py-2 text-left text-xs text-[#F5F5F4] transition hover:border-[#EA580C]/70 hover:text-[#FB923C] disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {isMinimized ? (
        <div
          title="Expand CEC-BOT"
          className={`group relative flex h-12 w-12 items-center justify-center rounded-full border bg-[#0A0807]/85 backdrop-blur-md transition md:h-14 md:w-14 ${
            isListening
              ? 'border-[#F97316] shadow-[0_0_24px_rgba(249,115,22,0.55)]'
              : 'border-[#EA580C]/45 shadow-[0_0_20px_rgba(234,88,12,0.28)] hover:border-[#EA580C]'
          }`}
        >
          <Bot className="h-5 w-5 text-[#FB923C] md:h-6 md:w-6" />
          <button
            type="button"
            data-no-drag="true"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              setIsMinimized(false)
            }}
            aria-label="Expand 3D CEC-BOT"
            className="absolute -right-1 -top-1 z-20 flex h-5 w-5 items-center justify-center rounded-full border border-[#292524] bg-[#0C0A09] text-[#A8A29E] opacity-90 transition md:opacity-0 md:group-hover:opacity-100 hover:border-[#EA580C] hover:text-[#FB923C]"
          >
            <Maximize2 className="h-2.5 w-2.5" />
          </button>
        </div>
      ) : (
        <div
          className={`group relative h-36 w-36 overflow-hidden rounded-2xl border backdrop-blur-md transition-shadow sm:h-44 sm:w-44 md:h-60 md:w-60 ${
            isListening
              ? 'border-[#F97316]/80 bg-[#0A0807]/75 shadow-[0_0_32px_rgba(249,115,22,0.45)]'
              : 'border-[#EA580C]/25 bg-[#0A0807]/55 shadow-[0_0_26px_rgba(234,88,12,0.16)] hover:border-[#EA580C]/45'
          }`}
        >
          {/* Minimal Drag Handle + Top-Right Mic & Minimize Controls */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-2 py-1.5 md:px-2.5 md:py-2">
            <div className="flex items-center gap-1 rounded-full border border-[#292524]/80 bg-[#0C0A09]/75 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#A8A29E] opacity-85 transition md:px-2 md:text-[10px] md:opacity-0 md:group-hover:opacity-100">
              <GripHorizontal className="h-2.5 w-2.5 text-[#EA580C] md:h-3 md:w-3" />
              <span className="hidden sm:inline">CEC-BOT</span>
            </div>

            <div className="pointer-events-auto z-20 flex items-center gap-1">
              <button
                type="button"
                data-no-drag="true"
                disabled={isLoading}
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                onClick={handleMicButtonClick}
                title={
                  isSpeechSupported
                    ? isListening
                      ? 'Stop voice input'
                      : 'Voice input'
                    : 'Quick club prompts'
                }
                aria-label={
                  isSpeechSupported
                    ? isListening
                      ? 'Stop voice input'
                      : 'Start voice input'
                    : 'Open quick club prompts'
                }
                className={`pointer-events-auto z-20 rounded-lg border p-1.5 transition ${
                  isListening
                    ? 'border-[#F97316] bg-[#EA580C]/25 text-[#FB923C]'
                    : 'border-[#292524]/80 bg-[#0C0A09]/80 text-[#A8A29E] opacity-90 md:opacity-0 md:group-hover:opacity-100 hover:border-[#EA580C]/60 hover:text-[#FB923C]'
                }`}
              >
                {isSpeechSupported ? (
                  isListening ? (
                    <Mic className="h-3.5 w-3.5 animate-pulse" />
                  ) : (
                    <MicOff className="h-3.5 w-3.5" />
                  )
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                data-no-drag="true"
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation()
                  setShowPopover(false)
                  setIsMinimized(true)
                }}
                title="Minimize CEC-BOT"
                aria-label="Minimize 3D CEC-BOT"
                className="pointer-events-auto z-20 rounded-lg border border-[#292524]/80 bg-[#0C0A09]/80 p-1.5 text-[#A8A29E] opacity-90 transition md:opacity-0 md:group-hover:opacity-100 hover:border-[#EA580C]/60 hover:text-[#FB923C]"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* 3D Robot Canvas (pointer-events-none so Canvas never swallows mobile taps/drags) */}
          <div className="pointer-events-none h-full w-full">
            <RobotAssistant
              botState={botState}
              interactiveOrbit={false}
              transparentBg
              hideBadge
            />
          </div>

          {/* Subtle Bottom Voice / Interaction Hint */}
          <div className="pointer-events-none absolute inset-x-0 bottom-1.5 z-20 flex justify-center md:bottom-2">
            {isListening ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F97316]/70 bg-[#1A0D06]/90 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#FB923C] md:px-2.5 md:text-[10px]">
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#F97316]" />
                Listening...
              </span>
            ) : (
              <span className="hidden rounded-full border border-[#292524]/80 bg-[#0C0A09]/80 px-2.5 py-0.5 text-[10px] text-[#A8A29E] opacity-0 transition md:inline-block md:group-hover:opacity-100">
                {isSpeechSupported
                  ? 'Tap to speak • Drag to move'
                  : 'Tap for clubs • Drag to move'}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
