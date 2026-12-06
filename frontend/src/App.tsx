import { useCallback, useEffect, useRef, useState } from 'react'
import { ChatPanel } from './components/ChatPanel'
import { RobotAssistant } from './components/RobotAssistant'
import type {
  BotState,
  ChatApiRequest,
  ChatApiResponse,
  ChatMessage,
} from './types/chat'

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

function formatTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function createWelcomeMessage(): ChatMessage {
  return {
    id: 'welcome-cec',
    role: 'model',
    text: `Hello! I am the **CEC College Club Information Bot** (CIE Group G10) for **Canara Engineering College** (Autonomous Institution under VTU).

Ask me about:
- **Student Clubs & Technical Societies** (IEEE Student Branch & chapters, Coding & Tech Club, Robotics & IoT, IIC)
- **Cultural & Service Wings** (Cultural, Literary & Fine Arts Clubs, NSS & Social Service Wing)
- **Membership & Activity Points** (how to join at semester start and earn VTU/Autonomous Activity Points)
- **AAKRITI Techno-Cultural Fest** (events, hackathons, pro-shows & highlights)
- **Extended Campus Support** (HODs, 5th-sem ISE/CSE faculty & timetables, campus buses & fees)`,
    timestamp: formatTime(),
  }
}

export function App() {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(),
  ])
  const [botState, setBotState] = useState<BotState>('idle')
  const [isLoading, setIsLoading] = useState(false)
  const speakingTimerRef = useRef<number | null>(null)

  const clearSpeakingTimer = useCallback(() => {
    if (speakingTimerRef.current !== null) {
      window.clearTimeout(speakingTimerRef.current)
      speakingTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => clearSpeakingTimer()
  }, [clearSpeakingTimer])

  const handleClearChat = useCallback(() => {
    if (isLoading) return
    clearSpeakingTimer()
    setBotState('idle')
    setMessages([createWelcomeMessage()])
  }, [clearSpeakingTimer, isLoading])

  const handleSendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || isLoading) return

      clearSpeakingTimer()

      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        text: trimmed,
        timestamp: formatTime(),
      }

      const historyPayload = messages
        .filter((m) => !m.isError && m.id !== 'welcome-cec')
        .map((m) => ({
          role: m.role,
          text: m.text,
        }))

      setMessages((prev) => [...prev, userMessage])
      setIsLoading(true)
      setBotState('thinking')

      try {
        const requestBody: ChatApiRequest = {
          history: historyPayload,
          message: trimmed,
        }

        const response = await fetch(`${API_BASE_URL}/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        })

        if (!response.ok) {
          let detail = `Request failed with status ${response.status}`
          try {
            const errData = (await response.json()) as { detail?: string }
            if (errData.detail) {
              detail = errData.detail
            }
          } catch {
            // Keep default status error
          }
          throw new Error(detail)
        }

        const data = (await response.json()) as ChatApiResponse

        const botReply: ChatMessage = {
          id: `bot-${Date.now()}`,
          role: 'model',
          text: data.reply,
          timestamp: formatTime(),
        }

        setMessages((prev) => [...prev, botReply])
        setBotState(data.bot_state || 'speaking')

        speakingTimerRef.current = window.setTimeout(() => {
          setBotState('idle')
          speakingTimerRef.current = null
        }, 3000)
      } catch (err) {
        const errMessage =
          err instanceof Error
            ? err.message
            : 'Unable to reach the CEC Assistant backend.'

        const errorReply: ChatMessage = {
          id: `err-${Date.now()}`,
          role: 'model',
          text: `**Connection / API Error:** ${errMessage}\n\nMake sure the FastAPI backend is running on \`${API_BASE_URL}\` with a valid \`GEMINI_API_KEY\`.`,
          timestamp: formatTime(),
          isError: true,
        }

        setMessages((prev) => [...prev, errorReply])
        setBotState('idle')
      } finally {
        setIsLoading(false)
      }
    },
    [clearSpeakingTimer, isLoading, messages]
  )

  return (
    <main className="flex h-screen w-screen flex-col overflow-hidden bg-[#050505] text-[#F5F5F4] md:flex-row">
      {/* Left Panel (55% on desktop) */}
      <div className="order-2 min-h-0 w-full flex-1 overflow-hidden md:order-1 md:h-screen md:w-[55%] md:flex-none">
        <ChatPanel
          messages={messages}
          botState={botState}
          isLoading={isLoading}
          onSendMessage={handleSendMessage}
          onClearChat={handleClearChat}
        />
      </div>

      {/* Right Panel (45% on desktop, compact on mobile) */}
      <div className="order-1 h-[28vh] min-h-[190px] max-h-[240px] w-full shrink-0 overflow-hidden md:order-2 md:h-screen md:max-h-none md:w-[45%]">
        <RobotAssistant botState={botState} />
      </div>
    </main>
  )
}

export default App
