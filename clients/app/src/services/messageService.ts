import type { Message, Conversation, User } from '@/types';

const MESSAGES_KEY = 'chatflow_messages';
const CONVERSATIONS_KEY = 'chatflow_conversations';

// AI Chatbot user
export const AI_CHATBOT: User = {
  id: 'ai-assistant',
  name: 'AI Assistant',
  email: 'ai@chatflow.app',
  avatar: 'https://ui-avatars.com/api/?name=AI&background=6366f1&color=fff',
  status: 'online',
  createdAt: new Date(),
};

// Mock initial users for demo
const MOCK_USERS: User[] = [
  {
    id: 'user-1',
    name: 'Sarah Johnson',
    email: 'sarah@example.com',
    avatar: 'https://ui-avatars.com/api/?name=Sarah+Johnson&background=e91e63&color=fff',
    status: 'online',
    lastSeen: new Date(),
    createdAt: new Date(),
  },
  {
    id: 'user-2',
    name: 'Michael Chen',
    email: 'mike@example.com',
    avatar: 'https://ui-avatars.com/api/?name=Michael+Chen&background=4caf50&color=fff',
    status: 'offline',
    lastSeen: new Date(Date.now() - 3600000),
    createdAt: new Date(),
  },
  {
    id: 'user-3',
    name: 'Emily Davis',
    email: 'emily@example.com',
    avatar: 'https://ui-avatars.com/api/?name=Emily+Davis&background=ff9800&color=fff',
    status: 'online',
    lastSeen: new Date(),
    createdAt: new Date(),
  },
];

const getStorageData = <T>(key: string, defaultValue: T): T => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : defaultValue;
};

const setStorageData = <T>(key: string, data: T) => {
  localStorage.setItem(key, JSON.stringify(data));
};

export const messageService = {
  // Get all conversations for current user
  getConversations: (userId: string): Conversation[] => {
    const conversations = getStorageData<Conversation[]>(CONVERSATIONS_KEY, []);
    return conversations
      .filter(conv => conv.participants.some(p => p.id === userId))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  },

  // Get or create conversation with a user
  getOrCreateConversation: (currentUser: User, otherUser: User): Conversation => {
    const conversations = getStorageData<Conversation[]>(CONVERSATIONS_KEY, []);
    
    // Check if conversation already exists
    let conversation = conversations.find(conv => 
      conv.participants.some(p => p.id === currentUser.id) &&
      conv.participants.some(p => p.id === otherUser.id)
    );

    if (!conversation) {
      conversation = {
        id: crypto.randomUUID(),
        participants: [currentUser, otherUser],
        unreadCount: 0,
        updatedAt: new Date(),
      };
      conversations.push(conversation);
      setStorageData(CONVERSATIONS_KEY, conversations);
    }

    return conversation;
  },

  // Get messages for a conversation
  getMessages: (conversationId: string): Message[] => {
    const messages = getStorageData<Record<string, Message[]>>(MESSAGES_KEY, {});
    return messages[conversationId] || [];
  },

  // Send a message
  sendMessage: async (
    conversationId: string,
    senderId: string,
    receiverId: string,
    content: string
  ): Promise<Message> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const message: Message = {
          id: crypto.randomUUID(),
          senderId,
          receiverId,
          content,
          timestamp: new Date(),
          isRead: false,
          type: 'text',
        };

        const messages = getStorageData<Record<string, Message[]>>(MESSAGES_KEY, {});
        if (!messages[conversationId]) {
          messages[conversationId] = [];
        }
        messages[conversationId].push(message);
        setStorageData(MESSAGES_KEY, messages);

        // Update conversation last message
        const conversations = getStorageData<Conversation[]>(CONVERSATIONS_KEY, []);
        const conversation = conversations.find(c => c.id === conversationId);
        if (conversation) {
          conversation.lastMessage = message;
          conversation.updatedAt = new Date();
          if (receiverId !== 'ai-assistant') {
            conversation.unreadCount += 1;
          }
          setStorageData(CONVERSATIONS_KEY, conversations);
        }

        resolve(message);
      }, 200);
    });
  },

  // Mark messages as read
  markAsRead: (conversationId: string, userId: string): void => {
    const messages = getStorageData<Record<string, Message[]>>(MESSAGES_KEY, {});
    if (messages[conversationId]) {
      messages[conversationId] = messages[conversationId].map(msg =>
        msg.receiverId === userId ? { ...msg, isRead: true } : msg
      );
      setStorageData(MESSAGES_KEY, messages);
    }

    const conversations = getStorageData<Conversation[]>(CONVERSATIONS_KEY, []);
    const conversation = conversations.find(c => c.id === conversationId);
    if (conversation) {
      conversation.unreadCount = 0;
      setStorageData(CONVERSATIONS_KEY, conversations);
    }
  },

  // Get mock users for demo
  getMockUsers: (): User[] => MOCK_USERS,

  // Search users
  searchUsers: (query: string, currentUserId: string): User[] => {
    const allUsers = [...MOCK_USERS, AI_CHATBOT];
    return allUsers.filter(user => 
      user.id !== currentUserId &&
      (user.name.toLowerCase().includes(query.toLowerCase()) ||
       user.email.toLowerCase().includes(query.toLowerCase()))
    );
  },

  // Initialize demo data
  initializeDemoData: (currentUser: User): void => {
    const conversations = getStorageData<Conversation[]>(CONVERSATIONS_KEY, []);
    
    if (conversations.length === 0) {
      // Create demo conversations
      const demoConversations: Conversation[] = [
        {
          id: crypto.randomUUID(),
          participants: [currentUser, AI_CHATBOT],
          unreadCount: 0,
          updatedAt: new Date(),
        },
        {
          id: crypto.randomUUID(),
          participants: [currentUser, MOCK_USERS[0]],
          lastMessage: {
            id: crypto.randomUUID(),
            senderId: MOCK_USERS[0].id,
            receiverId: currentUser.id,
            content: 'Hey! How are you doing?',
            timestamp: new Date(Date.now() - 3600000),
            isRead: false,
            type: 'text',
          },
          unreadCount: 1,
          updatedAt: new Date(Date.now() - 3600000),
        },
        {
          id: crypto.randomUUID(),
          participants: [currentUser, MOCK_USERS[1]],
          lastMessage: {
            id: crypto.randomUUID(),
            senderId: currentUser.id,
            receiverId: MOCK_USERS[1].id,
            content: 'Thanks for the help!',
            timestamp: new Date(Date.now() - 86400000),
            isRead: true,
            type: 'text',
          },
          unreadCount: 0,
          updatedAt: new Date(Date.now() - 86400000),
        },
      ];

      setStorageData(CONVERSATIONS_KEY, demoConversations);

      // Add some demo messages
      const messages: Record<string, Message[]> = {};
      
      // AI conversation
      messages[demoConversations[0].id] = [
        {
          id: crypto.randomUUID(),
          senderId: AI_CHATBOT.id,
          receiverId: currentUser.id,
          content: "Hello! I'm your AI assistant. How can I help you today?",
          timestamp: new Date(Date.now() - 7200000),
          isRead: true,
          type: 'text',
        },
      ];

      // Sarah conversation
      messages[demoConversations[1].id] = [
        {
          id: crypto.randomUUID(),
          senderId: currentUser.id,
          receiverId: MOCK_USERS[0].id,
          content: 'Hi Sarah! Long time no see.',
          timestamp: new Date(Date.now() - 7200000),
          isRead: true,
          type: 'text',
        },
        {
          id: crypto.randomUUID(),
          senderId: MOCK_USERS[0].id,
          receiverId: currentUser.id,
          content: 'Hey! How are you doing?',
          timestamp: new Date(Date.now() - 3600000),
          isRead: false,
          type: 'text',
        },
      ];

      // Michael conversation
      messages[demoConversations[2].id] = [
        {
          id: crypto.randomUUID(),
          senderId: MOCK_USERS[1].id,
          receiverId: currentUser.id,
          content: 'I can help you with that project.',
          timestamp: new Date(Date.now() - 172800000),
          isRead: true,
          type: 'text',
        },
        {
          id: crypto.randomUUID(),
          senderId: currentUser.id,
          receiverId: MOCK_USERS[1].id,
          content: 'Thanks for the help!',
          timestamp: new Date(Date.now() - 86400000),
          isRead: true,
          type: 'text',
        },
      ];

      setStorageData(MESSAGES_KEY, messages);
    }
  },
};
