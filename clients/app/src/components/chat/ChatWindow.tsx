import React, { useState, useRef, useEffect } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Send, 
  Phone, 
  Video, 
  MoreVertical, 
  Paperclip,
  Smile,
  Bot,
  ArrowLeft
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { MessageBubble } from './MessageBubble';
import { AI_CHATBOT } from '@/services/messageService';
import type { User } from '@/types';

interface ChatWindowProps {
  onMenuClick: () => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ onMenuClick }) => {
  const { user } = useAuth();
  const { 
    conversations, 
    activeConversation, 
    messages, 
    sendMessage, 
    typingUsers,
    isLoading 
  } = useChat();
  const [messageInput, setMessageInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Get current conversation
  const currentConversation = conversations.find(c => c.id === activeConversation);
  
  // Get other participant
  const otherUser: User | undefined = currentConversation?.participants.find(
    p => p.id !== user?.id
  );

  // Get messages for current conversation
  const currentMessages = activeConversation ? messages[activeConversation] || [] : [];

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages, typingUsers]);

  // Focus input when conversation changes
  useEffect(() => {
    if (activeConversation) {
      inputRef.current?.focus();
    }
  }, [activeConversation]);

  const handleSend = async () => {
    if (!messageInput.trim() || !activeConversation) return;
    
    const content = messageInput.trim();
    setMessageInput('');
    await sendMessage(content);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isAI = otherUser?.id === AI_CHATBOT.id;
  const isTyping = otherUser && typingUsers[otherUser.id];

  // Empty state
  if (!activeConversation) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 p-8">
        <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl flex items-center justify-center mb-6 shadow-xl">
          <Bot className="w-12 h-12 text-white" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Welcome to ChatFlow</h2>
        <p className="text-muted-foreground text-center max-w-md mb-6">
          Start a conversation with someone from your contacts, or chat with our AI assistant for help with anything you need.
        </p>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={onMenuClick}
            className="lg:hidden"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Open Sidebar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-white/80 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={onMenuClick}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          
          <div className="relative">
            <Avatar className="w-10 h-10">
              <AvatarImage src={otherUser?.avatar} />
              <AvatarFallback className={isAI ? 'bg-indigo-500 text-white' : undefined}>
                {isAI ? <Bot className="w-5 h-5" /> : otherUser?.name?.[0]}
              </AvatarFallback>
            </Avatar>
            {otherUser?.status === 'online' && (
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
            )}
          </div>
          
          <div>
            <h3 className="font-semibold text-sm">{otherUser?.name}</h3>
            <p className="text-xs text-muted-foreground">
              {isTyping ? (
                <span className="text-blue-500 flex items-center gap-1">
                  typing
                  <span className="flex gap-0.5">
                    <span className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </span>
                </span>
              ) : otherUser?.status === 'online' ? (
                'Online'
              ) : (
                'Offline'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="hidden sm:flex">
            <Phone className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon" className="hidden sm:flex">
            <Video className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon">
            <MoreVertical className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 px-4 py-4">
        <div className="space-y-2">
          {currentMessages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <Send className="w-6 h-6 text-gray-400" />
              </div>
              <p className="text-muted-foreground">
                No messages yet. Start the conversation!
              </p>
            </div>
          ) : (
            currentMessages.map((message, index) => {
              const isCurrentUser = message.senderId === user?.id;
              const sender = isCurrentUser 
                ? user! 
                : currentConversation?.participants.find(p => p.id === message.senderId)!;
              
              // Check if we should show avatar (hide for consecutive messages from same sender)
              const prevMessage = currentMessages[index - 1];
              const showAvatar = !prevMessage || prevMessage.senderId !== message.senderId;

              return (
                <MessageBubble
                  key={message.id}
                  message={message}
                  sender={sender}
                  isCurrentUser={isCurrentUser}
                  showAvatar={showAvatar}
                />
              );
            })
          )}
          
          {/* Typing indicator */}
          {isTyping && (
            <div className="flex items-end gap-2 mb-4">
              <Avatar className="w-8 h-8">
                <AvatarImage src={otherUser?.avatar} />
                <AvatarFallback className={isAI ? 'bg-indigo-500 text-white text-xs' : undefined}>
                  {isAI ? 'AI' : otherUser?.name?.[0]}
                </AvatarFallback>
              </Avatar>
              <div className="bg-gray-100 rounded-2xl rounded-bl-md px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="p-4 border-t border-gray-100 bg-white">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="hidden sm:flex">
            <Paperclip className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon" className="hidden sm:flex">
            <Smile className="w-5 h-5" />
          </Button>
          
          <div className="flex-1 relative">
            <Input
              ref={inputRef}
              placeholder="Type a message..."
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyDown={handleKeyDown}
              className="pr-12 h-11 rounded-full"
              disabled={isLoading}
            />
          </div>
          
          <Button
            onClick={handleSend}
            disabled={!messageInput.trim() || isLoading}
            className="h-11 w-11 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 p-0"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};
