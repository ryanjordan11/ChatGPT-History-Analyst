
export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export interface Conversation {
  id: string;
  title: string;
  createTime: string;
  messages: Message[];
}

export interface ChatHistoryStats {
  totalConversations: number;
  totalMessages: number;
  topTopics: string[];
  dateRange: {
    start: string;
    end: string;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  timestamp: Date;
}
