import React, { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { Conversation, Message, User } from '@/types';
import { messageService, AI_CHATBOT } from '@/services/messageService';
import { aiService } from '@/services/aiService';
import { useAuth } from './AuthContext';

interface ChatState {
  conversations: Conversation[];
  activeConversation: string | null;
  messages: Record<string, Message[]>;
  typingUsers: Record<string, boolean>;
  isLoading: boolean;
}

interface ChatContextType extends ChatState {
  setActiveConversation: (conversationId: string | null) => void;
  sendMessage: (content: string) => Promise<void>;
  loadConversations: () => void;
  loadMessages: (conversationId: string) => void;
  startConversation: (user: User) => void;
  markAsRead: (conversationId: string) => void;
  searchUsers: (query: string) => User[];
  getAIChatbot: () => User;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [state, setState] = useState<ChatState>({
    conversations: [],
    activeConversation: null,
    messages: {},
    typingUsers: {},
    isLoading: false,
  });

  // Load all conversations for current user
  const loadConversations = useCallback(() => {
    if (!user) return;
    const conversations = messageService.getConversations(user.id);
    setState(prev => ({ ...prev, conversations }));
  }, [user]);

  // Load messages for a specific conversation
  const loadMessages = useCallback((conversationId: string) => {
    const messages = messageService.getMessages(conversationId);
    setState(prev => ({
      ...prev,
      messages: { ...prev.messages, [conversationId]: messages },
    }));
  }, []);

  // Set active conversation
  const setActiveConversation = useCallback((conversationId: string | null) => {
    setState(prev => ({ ...prev, activeConversation: conversationId }));
    if (conversationId) {
      loadMessages(conversationId);
      markAsRead(conversationId);
    }
  }, [loadMessages]);

  // Mark messages as read
  const markAsRead = useCallback((conversationId: string) => {
    if (!user) return;
    messageService.markAsRead(conversationId, user.id);
    loadConversations();
  }, [user, loadConversations]);

  // Send a message
  const sendMessage = useCallback(async (content: string) => {
    if (!user || !state.activeConversation) return;

    const conversation = state.conversations.find(c => c.id === state.activeConversation);
    if (!conversation) return;

    const receiver = conversation.participants.find(p => p.id !== user.id);
    if (!receiver) return;

    setState(prev => ({ ...prev, isLoading: true }));

    try {
      // Send user message
      const message = await messageService.sendMessage(
        state.activeConversation,
        user.id,
        receiver.id,
        content
      );

      setState(prev => ({
        ...prev,
        messages: {
          ...prev.messages,
          [state.activeConversation!]: [
            ...(prev.messages[state.activeConversation!] || []),
            message,
          ],
        },
        isLoading: false,
      }));

      loadConversations();

      // Handle AI response if chatting with AI
      if (receiver.id === AI_CHATBOT.id) {
        // Show typing indicator
        setState(prev => ({
          ...prev,
          typingUsers: { ...prev.typingUsers, [AI_CHATBOT.id]: true },
        }));

        // Get AI response
        const history = state.messages[state.activeConversation] || [];
        const aiResponse = await aiService.generateResponse(
          user.id,
          content,
          history
        );

        // Hide typing indicator
        setState(prev => ({
          ...prev,
          typingUsers: { ...prev.typingUsers, [AI_CHATBOT.id]: false },
        }));

        // Send AI message
        const aiMessage = await messageService.sendMessage(
          state.activeConversation,
          AI_CHATBOT.id,
          user.id,
          aiResponse
        );

        setState(prev => ({
          ...prev,
          messages: {
            ...prev.messages,
            [state.activeConversation!]: [
              ...(prev.messages[state.activeConversation!] || []),
              aiMessage,
            ],
          },
        }));

        loadConversations();
      } else {
        // Simulate received message for demo (auto-reply from mock users)
        setTimeout(async () => {
          setState(prev => ({
            ...prev,
            typingUsers: { ...prev.typingUsers, [receiver.id]: true },
          }));

          await new Promise(resolve => setTimeout(resolve, 2000));

          setState(prev => ({
            ...prev,
            typingUsers: { ...prev.typingUsers, [receiver.id]: false },
          }));

          const replies = [
            "That's interesting! Tell me more.",
            "I see what you mean.",
            "Thanks for sharing!",
            "Got it! 👍",
            "Hmm, let me think about that...",
          ];
          const randomReply = replies[Math.floor(Math.random() * replies.length)];

          const replyMessage = await messageService.sendMessage(
            state.activeConversation!,
            receiver.id,
            user.id,
            randomReply
          );

          setState(prev => ({
            ...prev,
            messages: {
              ...prev.messages,
              [state.activeConversation!]: [
                ...(prev.messages[state.activeConversation!] || []),
                replyMessage,
              ],
            },
          }));

          loadConversations();
        }, 1000);
      }
    } catch (error) {
      setState(prev => ({ ...prev, isLoading: false }));
      console.error('Failed to send message:', error);
    }
  }, [user, state.activeConversation, state.conversations, state.messages, loadConversations]);

  // Start a new conversation with a user
  const startConversation = useCallback((targetUser: User) => {
    if (!user) return;

    // Check if conversation already exists
    const existingConv = state.conversations.find(conv =>
      conv.participants.some(p => p.id === targetUser.id)
    );

    if (existingConv) {
      setActiveConversation(existingConv.id);
      return;
    }

    // Create new conversation
    const conversation = messageService.getOrCreateConversation(user, targetUser);
    loadConversations();
    setActiveConversation(conversation.id);
  }, [user, state.conversations, loadConversations, setActiveConversation]);

  // Search users
  const searchUsers = useCallback((query: string): User[] => {
    if (!user) return [];
    return messageService.searchUsers(query, user.id);
  }, [user]);

  // Get AI chatbot user
  const getAIChatbot = useCallback((): User => AI_CHATBOT, []);

  return (
    <ChatContext.Provider
      value={{
        ...state,
        setActiveConversation,
        sendMessage,
        loadConversations,
        loadMessages,
        startConversation,
        markAsRead,
        searchUsers,
        getAIChatbot,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
