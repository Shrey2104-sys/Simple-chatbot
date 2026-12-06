import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  Bot,
  GraduationCap,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from 'lucide-react'
import type { BotState, ChatMessage } from '../types/chat'

interface ChatPanelProps {
  messages: ChatMessage[]
  botState: BotState
  isLoading: boolean
  interimTranscript?: string
  voiceNotice?: string | null
  onSendMessage: (text: string) => void
  onClearChat: () => void
  onVoiceToggle: () => void
}

const QUICK_PROMPTS = [
  'Campus Clubs',
  'IEEE & Tech Clubs',
  'AAKRITI Fest',
  '5th Sem ISE Faculty',
  'Who is the ISE HOD?',
] as const

const STATUS_BADGE: Record<
  BotState,
  { label: string; pingClass: string; coreClass: string; pillGlow: string }
> = {
  idle: {
    label: 'Idle',
    pingClass: 'animate-ping bg-[#F97316]/60',
    coreClass: 'bg-[#F97316]',
    pillGlow: 'shadow-[0_0_15px_rgba(234,88,12,0.2)]',
  },
  listening: {
    label: 'Listening',
    pingClass: 'animate-ping bg-[#F97316]',
    coreClass: 'bg-[#FB923C]',
    pillGlow: 'shadow-[0_0_20px_rgba(249,115,22,0.45)]',
  },
  thinking: {
    label: 'Thinking',
    pingClass: 'animate-ping bg-[#F59E0B]/80',
    coreClass: 'bg-[#F97316]',
    pillGlow: 'shadow-[0_0_18px_rgba(234,88,12,0.32)]',
  },
  speaking: {
    label: 'Speaking',
    pingClass: 'animate-ping bg-[#FF5500]',
    coreClass: 'bg-[#F97316]',
    pillGlow: 'shadow-[0_0_22px_rgba(234,88,12,0.45)]',
  },
}

export function ChatPanel({
  messages,
  botState,
  isLoading,
  interimTranscript = '',
  voiceNotice = null,
  onSendMessage,
  onClearChat,
  onVoiceToggle,
}: ChatPanelProps) {
  const [input, setInput] = useState('')
  const messageListRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = messageListRef.current
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    }
  }, [messages, isLoading])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed || isLoading) return
    onSendMessage(trimmed)
    setInput('')
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      const trimmed = input.trim()
      if (!trimmed || isLoading) return
      onSendMessage(trimmed)
      setInput('')
    }
  }

  const status = STATUS_BADGE[botState]

  return (
    <section className="relative flex h-full w-full flex-col overflow-hidden border-b border-[#1C1917] bg-[#050505] md:border-x md:border-b-0">
      {/* Ambient Light Blobs */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="pointer-events-none absolute -left-20 -top-20 z-0 h-96 w-96 rounded-full bg-[#EA580C]/30 blur-[120px]" />
        <div className="pointer-events-none absolute -right-24 top-1/2 z-0 h-80 w-80 rounded-full bg-[#9A3412]/35 blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-24 left-10 z-0 h-96 w-96 rounded-full bg-[#7C2D12]/35 blur-[120px]" />
      </div>

      {/* Header */}
      <header className="relative z-20 flex shrink-0 items-center justify-between gap-2.5 overflow-hidden bg-[#0A0807]/80 px-3 py-2.5 backdrop-blur-xl md:gap-3 md:px-5 md:py-3.5">
        {/* Soft top-center ambient glow behind the title */}
        <div className="pointer-events-none absolute -top-10 left-1/2 h-24 w-72 -translate-x-1/2 rounded-full bg-[#EA580C]/15 blur-2xl" />

        {/* Left Brand Emblem & Title Hierarchy */}
        <div className="relative z-10 flex min-w-0 items-center gap-2.5 md:gap-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EA580C]/50 bg-gradient-to-br from-[#EA580C]/25 to-[#431407]/40 text-[#FB923C] shadow-[0_0_20px_rgba(234,88,12,0.3)] md:h-10 md:w-10">
            <GraduationCap className="h-4 w-4 md:h-5 md:w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm leading-tight tracking-tight md:truncate md:text-base">
              <span className="font-bold text-[#F5F5F4] md:hidden">
                CEC Club &amp; Campus Bot
              </span>
              <span className="hidden md:inline">
                <span className="font-bold text-[#F5F5F4]">
                  Canara Engineering College
                </span>
                <span className="mx-2 font-semibold text-[#F97316] drop-shadow-[0_0_8px_rgba(234,88,12,0.7)]">
                  /
                </span>
                <span className="bg-gradient-to-r from-[#FB923C] to-[#EA580C] bg-clip-text font-semibold text-transparent">
                  AI Campus Assistant
                </span>
              </span>
            </h1>
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[#A8A29E] md:truncate md:text-[11px]">
              <span className="md:hidden">
                <span>AUTONOMOUS</span>
                <span className="mx-1.5 text-[#EA580C]/70">•</span>
                <span>CET: E123</span>
              </span>
              <span className="hidden md:inline">
                <span>COLLEGE CLUB INFORMATION BOT</span>
                <span className="mx-1.5 text-[#EA580C]/70">•</span>
                <span>AUTONOMOUS</span>
                <span className="mx-1.5 text-[#EA580C]/70">•</span>
                <span>CET: E123</span>
              </span>
            </p>
          </div>
        </div>

        {/* Right Action & Telemetry Cluster */}
        <div className="relative z-10 flex shrink-0 items-center gap-2 md:gap-2.5">
          <button
            type="button"
            onClick={onClearChat}
            disabled={isLoading}
            title="Clear Chat"
            aria-label="Clear Chat"
            className="rounded-lg border border-[#292524] bg-[#0C0A09]/70 p-2 text-[#A8A29E] transition hover:border-[#EA580C]/50 hover:text-[#FB923C] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <div
            className={`hidden shrink-0 items-center gap-2.5 rounded-full border border-[#EA580C]/40 bg-[#1A0D06]/90 px-3.5 py-1.5 transition-all sm:inline-flex ${status.pillGlow}`}
          >
            <span className="relative flex h-2 w-2">
              <span
                className={`absolute inline-flex h-full w-full rounded-full ${status.pingClass}`}
              />
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${status.coreClass}`}
              />
            </span>
            <span className="font-mono text-xs uppercase tracking-widest text-[#FB923C]">
              {status.label}
            </span>
          </div>
        </div>

        {/* Centered 1px Neon-Orange Gradient Hairline Bottom Divider */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-[#EA580C]/70 to-transparent" />
      </header>

      {/* Scrollable Message List */}
      <div
        ref={messageListRef}
        className="chat-scroll relative z-10 flex-1 space-y-3 overflow-y-auto bg-transparent p-3 md:space-y-4 md:p-6"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user'
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                isUser ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                  isUser
                    ? 'border-[#F97316]/70 bg-[#EA580C]/20 text-[#FB923C] shadow-[0_0_12px_rgba(234,88,12,0.25)]'
                    : 'border-[#292524] bg-[#12100E] text-[#EA580C]'
                }`}
              >
                {isUser ? (
                  <User className="h-4 w-4" />
                ) : (
                  <Bot className="h-4 w-4" />
                )}
              </div>

              <div
                className={`max-w-[88%] rounded-2xl px-3 py-2.5 text-sm md:max-w-[80%] md:px-4 md:py-3 md:text-[15px] ${
                  isUser
                    ? 'rounded-tr-sm border border-[#F97316]/60 bg-[#EA580C] text-[#F5F5F4] shadow-[0_0_18px_rgba(234,88,12,0.35)]'
                    : msg.isError
                      ? 'rounded-tl-sm border border-red-500/40 bg-[#1A0D0D]/80 text-red-200 backdrop-blur-md'
                      : 'rounded-tl-sm border border-[#EA580C]/20 bg-[#0E0B09]/70 text-[#F5F5F4] backdrop-blur-md'
                }`}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {msg.text}
                  </p>
                ) : (
                  <div className="cec-markdown chat-scroll overflow-x-auto pb-1">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.text}
                    </ReactMarkdown>
                  </div>
                )}
                <div
                  className={`mt-1.5 text-[10px] ${
                    isUser ? 'text-[#F5F5F4]/80' : 'text-[#A8A29E]'
                  }`}
                >
                  {msg.timestamp}
                </div>
              </div>
            </div>
          )
        })}

        {isLoading && (
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#EA580C]/50 bg-[#9A3412]/25 text-[#FB923C]">
              <Bot className="h-4 w-4" />
            </div>
            <div className="rounded-2xl rounded-tl-sm border border-[#EA580C]/20 bg-[#0E0B09]/70 px-4 py-3 text-sm text-[#F5F5F4] shadow-[0_0_14px_rgba(234,88,12,0.18)] backdrop-blur-md">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#EA580C] [animation-delay:-0.3s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#EA580C] [animation-delay:-0.15s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#EA580C]" />
                <span className="ml-1 text-xs text-[#A8A29E]">
                  Checking CEC records...
                </span>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Quick-Prompt Chips + Bottom Input Bar */}
      <div className="relative z-10 shrink-0 border-t border-[#EA580C]/20 bg-[#0E0B09]/70 px-3 pb-3 pt-2.5 backdrop-blur-md md:px-6 md:pb-4 md:pt-3">
        {voiceNotice && (
          <div className="mb-2 flex items-center gap-2 rounded-lg border border-[#EA580C]/45 bg-[#1A0D06]/90 px-3 py-1.5 text-xs text-[#FB923C] shadow-[0_0_12px_rgba(234,88,12,0.2)]">
            <MicOff className="h-3.5 w-3.5 shrink-0 text-[#F97316]" />
            <span>{voiceNotice}</span>
          </div>
        )}

        <div className="no-scrollbar mb-2.5 flex flex-nowrap items-center gap-1.5 overflow-x-auto whitespace-nowrap md:mb-3 md:flex-wrap md:gap-2">
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#A8A29E]">
            <Sparkles className="h-3 w-3 text-[#EA580C]" />
            Quick ask:
          </span>
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isLoading}
              onClick={() => onSendMessage(prompt)}
              className="shrink-0 rounded-full border border-[#292524] bg-[#0C0A09] px-2.5 py-1 text-xs font-medium text-[#F5F5F4] transition-all hover:border-[#EA580C] hover:text-[#FB923C] hover:shadow-[0_0_14px_rgba(234,88,12,0.35)] disabled:cursor-not-allowed disabled:opacity-50 md:px-3"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
          <input
            type="text"
            value={botState === 'listening' && interimTranscript ? interimTranscript : input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder={
              botState === 'listening'
                ? 'Listening... speak your CEC question now'
                : isLoading
                  ? 'Awaiting CEC Club Bot response...'
                  : 'Ask about CEC clubs, IEEE, AAKRITI, faculty, or campus info...'
            }
            aria-label="Ask CEC AI Campus Assistant"
            className="flex-1 rounded-xl border border-[#292524] bg-[#0C0A09] px-4 py-3 text-sm text-[#F5F5F4] placeholder-[#A8A29E]/60 outline-none transition focus:border-[#EA580C] focus:ring-1 focus:ring-[#EA580C]/40 disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="button"
            disabled={isLoading}
            onClick={onVoiceToggle}
            title={botState === 'listening' ? 'Stop voice input' : 'Speak your question'}
            aria-label={botState === 'listening' ? 'Stop voice input' : 'Start voice input'}
            className={`inline-flex shrink-0 items-center justify-center rounded-xl border p-3 transition focus:outline-none focus:ring-2 focus:ring-[#F97316]/50 disabled:cursor-not-allowed disabled:opacity-50 ${
              botState === 'listening'
                ? 'border-[#F97316] bg-[#EA580C]/25 text-[#FB923C] shadow-[0_0_16px_rgba(249,115,22,0.45)]'
                : 'border-[#292524] bg-[#0C0A09] text-[#A8A29E] hover:border-[#EA580C]/60 hover:text-[#FB923C]'
            }`}
          >
            <Mic className={`h-4 w-4 ${botState === 'listening' ? 'animate-pulse' : ''}`} />
          </button>
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-4 py-3 text-sm font-semibold text-[#F5F5F4] shadow-[0_0_16px_rgba(234,88,12,0.35)] transition hover:bg-[#F97316] focus:outline-none focus:ring-2 focus:ring-[#F97316]/60 disabled:cursor-not-allowed disabled:bg-[#1C1917] disabled:text-[#A8A29E] disabled:shadow-none"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </section>
  )
}
