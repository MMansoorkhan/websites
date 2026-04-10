import type { Message } from '@/types';

// AI response patterns and knowledge base
const AI_RESPONSES: Record<string, string[]> = {
  greeting: [
    "Hello! How can I assist you today?",
    "Hi there! What can I help you with?",
    "Hey! Ready to help. What's on your mind?",
    "Greetings! How may I be of service?",
  ],
  help: [
    "I'm here to help! You can ask me about:\n• General knowledge\n• Coding questions\n• Writing assistance\n• Or just chat!",
    "I can assist with various topics like programming, general questions, or just friendly conversation. What do you need?",
  ],
  coding: [
    "I'd be happy to help with coding! What language or framework are you working with?",
    "Programming question? I'm your assistant! What are you trying to build?",
    "Code help incoming! Please share what you're working on.",
  ],
  weather: [
    "I don't have real-time weather data, but I can suggest checking a weather app or website for accurate forecasts!",
    "For current weather, I'd recommend checking your local weather service or a weather app.",
  ],
  time: [
    `The current time is ${new Date().toLocaleTimeString()}.`,
    `It's ${new Date().toLocaleTimeString()} right now.`,
  ],
  date: [
    `Today is ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}.`,
    `We're on ${new Date().toLocaleDateString()}.`,
  ],
  joke: [
    "Why do programmers prefer dark mode? Because light attracts bugs! 🐛",
    "Why did the developer go broke? Because he used up all his cache! 💰",
    "How many programmers does it take to change a light bulb? None, that's a hardware problem! 💡",
    "Why do Java developers wear glasses? Because they don't C#! 👓",
  ],
  thanks: [
    "You're welcome! Happy to help! 😊",
    "Anytime! Let me know if you need anything else.",
    "Glad I could help! Feel free to ask more questions.",
  ],
  bye: [
    "Goodbye! Have a great day! 👋",
    "See you later! Take care!",
    "Bye! Come back anytime you need help!",
  ],
  default: [
    "That's interesting! Tell me more.",
    "I see. What else would you like to discuss?",
    "Fascinating! I'm here to chat about anything.",
    "Hmm, let me think about that... What other questions do you have?",
    "I understand. Is there anything specific you'd like help with?",
  ],
};

// Keywords to match user intents
const INTENT_PATTERNS: Record<string, RegExp[]> = {
  greeting: [/\b(hi|hello|hey|greetings|howdy|hola)\b/i],
  help: [/\b(help|assist|support|what can you do)\b/i],
  coding: [/\b(code|program|programming|developer|development|bug|error|debug|javascript|python|react|html|css|api)\b/i],
  weather: [/\b(weather|forecast|temperature|rain|sunny)\b/i],
  time: [/\b(time|clock|hour|minute)\b/i],
  date: [/\b(date|day|month|year|today)\b/i],
  joke: [/\b(joke|funny|humor|laugh|haha)\b/i],
  thanks: [/\b(thanks|thank you|appreciate|grateful)\b/i],
  bye: [/\b(bye|goodbye|see you|later|farewell)\b/i],
};

// Context-aware responses for follow-up questions
const CONTEXT_RESPONSES: Record<string, string[]> = {
  previousCoding: [
    "Building on our coding discussion - are you facing any specific errors?",
    "Since we're talking about code, have you tried debugging with console logs?",
  ],
  previousHelp: [
    "To be more helpful - are you working on a specific project?",
    "What kind of assistance do you need most right now?",
  ],
};

export class AIService {
  private conversationContext: Map<string, {
    lastIntent: string;
    messageCount: number;
    topics: string[];
  }> = new Map();

  // Detect user intent from message
  private detectIntent(message: string): string {
    for (const [intent, patterns] of Object.entries(INTENT_PATTERNS)) {
      if (patterns.some(pattern => pattern.test(message))) {
        return intent;
      }
    }
    return 'default';
  }

  // Generate contextual response based on conversation history
  generateResponse(userId: string, message: string, _history: Message[]): Promise<string> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const intent = this.detectIntent(message);
        const context = this.conversationContext.get(userId) || {
          lastIntent: '',
          messageCount: 0,
          topics: [],
        };

        // Update context
        context.messageCount++;
        context.lastIntent = intent;
        if (!context.topics.includes(intent) && intent !== 'default') {
          context.topics.push(intent);
        }
        this.conversationContext.set(userId, context);

        // Generate contextual response
        let responsePool: string[];

        // Check for contextual follow-up
        if (context.messageCount > 1 && intent === 'default') {
          const lastTopic = context.topics[context.topics.length - 1];
          if (lastTopic === 'coding' && Math.random() > 0.5) {
            responsePool = CONTEXT_RESPONSES.previousCoding;
          } else if (lastTopic === 'help' && Math.random() > 0.5) {
            responsePool = CONTEXT_RESPONSES.previousHelp;
          } else {
            responsePool = AI_RESPONSES[intent];
          }
        } else {
          responsePool = AI_RESPONSES[intent];
        }

        // Select random response from pool
        const response = responsePool[Math.floor(Math.random() * responsePool.length)];

        // Add some personality based on message count
        if (context.messageCount > 5 && Math.random() > 0.7) {
          const personalTouches = [
            "\n\nBy the way, I'm enjoying our conversation!",
            "\n\nYou've been great to chat with!",
          ];
          resolve(response + personalTouches[Math.floor(Math.random() * personalTouches.length)]);
          return;
        }

        resolve(response);
      }, 1000 + Math.random() * 1500); // Simulate typing delay (1-2.5s)
    });
  }

  // Simulate typing indicator
  simulateTyping(): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, 500 + Math.random() * 1000);
    });
  }

  // Clear conversation context
  clearContext(userId: string): void {
    this.conversationContext.delete(userId);
  }
}

export const aiService = new AIService();
