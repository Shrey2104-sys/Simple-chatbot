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

const MARGIN = 12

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
    originX: 0,
    originY: 0,
    width: 240,
    height: 240,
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

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button[data-no-drag="true"]')) {
      return
    }
    const el = containerRef.current
    if (!el) return

    const rect = el.getBoundingClientRect()
    dragMetaRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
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

    if (!meta.moved && Math.hypot(dx, dy) > 6) {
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
      containerRef.current?.releasePointerCapture(e.pointerId)
    } catch {
      // Ignore if capture already released
    }

    // Treat as a click if pointer didn't drag
    if (!meta.moved) {
      if (isMinimized) {
        setIsMinimized(false)
        return
      }
      if (isLoading) return
      if (isSpeechSupported) {
        onVoiceToggle()
      } else {
        setShowPopover((prev) => !prev)
      }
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
      style={
        position
          ? { left: `${position.x}px`, top: `${position.y}px` }
          : undefined
      }
      className={`fixed z-40 hidden select-none md:block ${
        position ? '' : 'bottom-24 right-6'
      } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
    >
      {/* Fallback Quick-Club Popover when SpeechRecognition is unsupported */}
      {showPopover && !isMinimized && (
        <div
          data-no-drag="true"
          className="absolute bottom-full right-0 mb-3 w-72 rounded-2xl border border-[#EA580C]/35 bg-[#0A0807]/95 p-3 shadow-[0_0_30px_rgba(234,88,12,0.28)] backdrop-blur-xl"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#FB923C]">
              <Sparkles className="h-3.5 w-3.5 text-[#EA580C]" />
              Quick Club Prompts
            </span>
            <button
              type="button"
              data-no-drag="true"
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
          className={`group relative flex h-14 w-14 items-center justify-center rounded-full border bg-[#0A0807]/85 backdrop-blur-md transition ${
            isListening
              ? 'border-[#F97316] shadow-[0_0_24px_rgba(249,115,22,0.55)]'
              : 'border-[#EA580C]/45 shadow-[0_0_20px_rgba(234,88,12,0.28)] hover:border-[#EA580C]'
          }`}
        >
          <Bot className="h-6 w-6 text-[#FB923C]" />
          <button
            type="button"
            data-no-drag="true"
            onClick={() => setIsMinimized(false)}
            aria-label="Expand 3D CEC-BOT"
            className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-[#292524] bg-[#0C0A09] text-[#A8A29E] opacity-0 transition group-hover:opacity-100 hover:border-[#EA580C] hover:text-[#FB923C]"
          >
            <Maximize2 className="h-2.5 w-2.5" />
          </button>
        </div>
      ) : (
        <div
          className={`group relative h-60 w-60 overflow-hidden rounded-2xl border backdrop-blur-md transition-shadow ${
            isListening
              ? 'border-[#F97316]/80 bg-[#0A0807]/75 shadow-[0_0_32px_rgba(249,115,22,0.45)]'
              : 'border-[#EA580C]/25 bg-[#0A0807]/55 shadow-[0_0_26px_rgba(234,88,12,0.16)] hover:border-[#EA580C]/45'
          }`}
        >
          {/* Minimal Hover Drag Handle + Corner Minimize Button */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-2.5 py-2">
            <div className="flex items-center gap-1 rounded-full border border-[#292524]/80 bg-[#0C0A09]/75 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-[#A8A29E] opacity-0 transition group-hover:opacity-100">
              <GripHorizontal className="h-3 w-3 text-[#EA580C]" />
              <span>CEC-BOT</span>
            </div>

            <div className="pointer-events-auto flex items-center gap-1">
              <button
                type="button"
                data-no-drag="true"
                disabled={isLoading}
                onClick={() => {
                  if (isSpeechSupported) {
                    onVoiceToggle()
                  } else {
                    setShowPopover((prev) => !prev)
                  }
                }}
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
                className={`rounded-lg border p-1.5 transition ${
                  isListening
                    ? 'border-[#F97316] bg-[#EA580C]/25 text-[#FB923C]'
                    : 'border-[#292524]/80 bg-[#0C0A09]/75 text-[#A8A29E] opacity-0 group-hover:opacity-100 hover:border-[#EA580C]/60 hover:text-[#FB923C]'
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
                onClick={() => {
                  setShowPopover(false)
                  setIsMinimized(true)
                }}
                title="Minimize CEC-BOT"
                aria-label="Minimize 3D CEC-BOT"
                className="rounded-lg border border-[#292524]/80 bg-[#0C0A09]/75 p-1.5 text-[#A8A29E] opacity-0 transition group-hover:opacity-100 hover:border-[#EA580C]/60 hover:text-[#FB923C]"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* 3D Robot Canvas (interactiveOrbit disabled so click/drag works directly) */}
          <div className="h-full w-full">
            <RobotAssistant
              botState={botState}
              interactiveOrbit={false}
              transparentBg
              hideBadge
            />
          </div>

          {/* Subtle Bottom Voice / Interaction Hint */}
          <div className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex justify-center">
            {isListening ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F97316]/70 bg-[#1A0D06]/90 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#FB923C]">
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#F97316]" />
                Listening...
              </span>
            ) : (
              <span className="rounded-full border border-[#292524]/80 bg-[#0C0A09]/80 px-2.5 py-0.5 text-[10px] text-[#A8A29E] opacity-0 transition group-hover:opacity-100">
                {isSpeechSupported
                  ? 'Click to speak • Drag to move'
                  : 'Click for clubs • Drag to move'}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
