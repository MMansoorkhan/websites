# ChatFlow Messenger

A modern, responsive MVP web application for a messaging platform that works seamlessly on both mobile and desktop devices. Built with React, TypeScript, Tailwind CSS, and shadcn/ui.

![ChatFlow Messenger](https://images.unsplash.com/photo-1611746872915-64382b5c76da?w=1200&h=600&fit=crop)

## Features

### Core Features
- **User Authentication** - Secure signup, login, and logout functionality
- **Real-time One-to-One Messaging** - Instant message delivery with simulated real-time updates
- **Message Timestamps & Read Receipts** - See when messages were sent and read
- **Conversation List/Sidebar** - Easy access to recent chats with unread indicators
- **AI Chatbot Integration** - Built-in AI assistant that responds conversationally
- **Profile Management** - Update name and avatar

### AI Chatbot
- Built-in AI assistant that can respond conversationally
- Context-aware responses based on conversation history
- Typing indicators for realism
- Continuous conversation context
- Can discuss various topics: coding, general knowledge, jokes, and more

### UI/UX Design
- Clean, modern, and visually appealing design
- Fully responsive (mobile-first, optimized for desktop)
- Layout similar to popular messaging apps (sidebar + chat window)
- Smooth animations and transitions
- Soft color palette with good contrast (light mode)
- Rounded chat bubbles with subtle shadows
- Sticky input bar at the bottom

### Bonus Features
- Online/offline status indicators
- Message persistence with localStorage
- Unread message counters
- Search users functionality
- Typing indicators

## Tech Stack

### Frontend
- **React 18** - Modern UI library
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool
- **Tailwind CSS** - Utility-first styling
- **shadcn/ui** - Modern UI components
- **Lucide React** - Beautiful icons

### State Management
- React Context API for auth and chat state
- localStorage for data persistence

### AI Integration
- Mock AI service with intelligent response patterns
- Context-aware conversation handling
- Easily replaceable with OpenAI API or similar

## Project Structure

```
app/
├── src/
│   ├── components/
│   │   ├── auth/
│   │   │   ├── LoginForm.tsx
│   │   │   └── SignupForm.tsx
│   │   └── chat/
│   │       ├── Sidebar.tsx
│   │       ├── ChatWindow.tsx
│   │       └── MessageBubble.tsx
│   ├── context/
│   │   ├── AuthContext.tsx
│   │   └── ChatContext.tsx
│   ├── services/
│   │   ├── authService.ts
│   │   ├── messageService.ts
│   │   └── aiService.ts
│   ├── types/
│   │   └── index.ts
│   ├── lib/
│   │   └── utils.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── public/
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

## Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd chatflow-messenger
```

2. Install dependencies:
```bash
cd app
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:5173`

### Building for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## Usage

### First Time Setup
1. Sign up with your name, email, and password
2. You'll be automatically logged in and see the chat interface
3. Demo conversations are pre-loaded for you to explore

### Starting a Conversation
1. Use the search bar to find users
2. Click on a user to start a new conversation
3. Or click on the AI Assistant to chat with the bot

### Chatting with AI
1. Click on "AI Assistant" in the sidebar
2. Type your message and send
3. The AI will respond with contextual, helpful answers
4. Try asking about coding, jokes, or general questions!

### Mobile Usage
- On mobile devices, the sidebar is hidden by default
- Use the menu button to open the conversation list
- The interface is fully optimized for touch interactions

## Customization

### Adding Real Backend
To connect to a real backend:

1. Replace `authService.ts` with API calls to your auth endpoints
2. Replace `messageService.ts` with WebSocket or API calls
3. Update `aiService.ts` to call OpenAI API or similar

Example OpenAI integration:
```typescript
const response = await fetch('https://api.openai.com/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${OPENAI_API_KEY}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: message }],
  }),
});
```

### Theming
- Colors are defined in `tailwind.config.js`
- CSS variables in `src/index.css`
- shadcn/ui components can be customized via the CLI

## Architecture

### Authentication Flow
1. User signs up/logs in
2. Credentials stored in localStorage (demo mode)
3. AuthContext provides user state to all components
4. Protected routes redirect to login if not authenticated

### Messaging Flow
1. User selects a conversation
2. Messages are loaded from localStorage
3. User sends a message
4. Message is stored and displayed immediately
5. For AI chats: AI service generates response
6. For user chats: Simulated auto-reply

### AI Service
1. Detects user intent from message content
2. Maintains conversation context per user
3. Generates contextual responses
4. Simulates typing delay for realism

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Performance

- Lazy loading of components
- Optimized bundle size
- Smooth 60fps animations
- Efficient re-renders with React best practices

## Security Notes

This is an MVP/demo application. For production:

1. **Never store passwords in localStorage** - Use proper backend authentication
2. **Implement proper session management** - JWT tokens with refresh
3. **Validate all inputs** - Sanitize user inputs
4. **Use HTTPS** - Encrypt all communications
5. **Rate limiting** - Prevent abuse of AI/chat endpoints

## License

MIT License - feel free to use this for your own projects!

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Acknowledgments

- Built with [shadcn/ui](https://ui.shadcn.com/) components
- Icons by [Lucide](https://lucide.dev/)
- UI Avatars for placeholder images
