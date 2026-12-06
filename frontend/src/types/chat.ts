export type BotState = 'idle' | 'listening' | 'thinking' | 'speaking'

export type ChatRole = 'user' | 'model'

export interface ChatMessage {
  id: string
  role: ChatRole
  text: string
  timestamp: string
  isError?: boolean
}

export interface ChatHistoryItem {
  role: ChatRole
  text: string
}

export interface ChatApiRequest {
  history: ChatHistoryItem[]
  message: string
}

export interface ChatApiResponse {
  reply: string
  bot_state: 'speaking'
}
