import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { Message, User } from '@/types';
import { Check, CheckCheck } from 'lucide-react';
import { format } from '@/lib/utils';

interface MessageBubbleProps {
  message: Message;
  sender: User;
  isCurrentUser: boolean;
  showAvatar?: boolean;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  sender,
  isCurrentUser,
  showAvatar = true,
}) => {
  const isAI = sender.id === 'ai-assistant';

  return (
    <div
      className={`
        flex items-end gap-2 mb-4
        ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}
      `}
    >
      {/* Avatar */}
      {showAvatar && !isCurrentUser ? (
        <Avatar className="w-8 h-8 flex-shrink-0">
          <AvatarImage src={sender.avatar} />
          <AvatarFallback className={isAI ? 'bg-indigo-500 text-white text-xs' : 'bg-gray-200'}>
            {isAI ? 'AI' : sender.name[0]}
          </AvatarFallback>
        </Avatar>
      ) : (
        <div className="w-8 flex-shrink-0" />
      )}

      {/* Message Content */}
      <div
        className={`
          max-w-[70%] group
          ${isCurrentUser ? 'items-end' : 'items-start'}
        `}
      >
        {/* Sender Name (for group chats) */}
        {!isCurrentUser && showAvatar && (
          <p className="text-xs text-muted-foreground mb-1 ml-1">
            {sender.name}
          </p>
        )}

        {/* Bubble */}
        <div
          className={`
            relative px-4 py-2.5 rounded-2xl text-sm
            ${isCurrentUser
              ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-br-md'
              : isAI
                ? 'bg-gradient-to-r from-indigo-50 to-purple-50 text-foreground border border-indigo-100 rounded-bl-md'
                : 'bg-gray-100 text-foreground rounded-bl-md'
            }
            shadow-sm hover:shadow-md transition-shadow
          `}
        >
          {message.content}
        </div>

        {/* Timestamp & Read Status */}
        <div
          className={`
            flex items-center gap-1 mt-1
            ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}
          `}
        >
          <span className="text-xs text-muted-foreground">
            {format(new Date(message.timestamp), 'h:mm a')}
          </span>
          {isCurrentUser && (
            <span className="text-muted-foreground">
              {message.isRead ? (
                <CheckCheck className="w-3.5 h-3.5 text-blue-500" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
