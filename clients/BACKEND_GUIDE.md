# Backend Integration Guide

This guide explains how to integrate a real backend with the ChatFlow Messenger frontend.

## Overview

The current implementation uses localStorage for data persistence and mock services. To connect to a real backend, you'll need to:

1. Set up a Node.js/Express server
2. Add WebSocket support with Socket.io
3. Connect to a database (MongoDB recommended)
4. Integrate with OpenAI API for the chatbot
5. Update frontend services to use API calls

## Recommended Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js 4.x
- **Real-time**: Socket.io 4.x
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (jsonwebtoken)
- **AI**: OpenAI API
- **CORS**: cors middleware

## Project Structure

```
server/
├── src/
│   ├── config/
│   │   ├── database.js
│   │   └── socket.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── messageController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Message.js
│   │   └── Conversation.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── messages.js
│   │   └── users.js
│   ├── services/
│   │   └── aiService.js
│   └── index.js
├── .env
├── package.json
└── README.md
```

## Step-by-Step Implementation

### 1. Setup Project

```bash
mkdir server && cd server
npm init -y
npm install express socket.io mongoose cors bcryptjs jsonwebtoken dotenv axios
npm install -D nodemon
```

### 2. Environment Variables (.env)

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/chatflow
JWT_SECRET=your-super-secret-jwt-key
OPENAI_API_KEY=your-openai-api-key
CLIENT_URL=http://localhost:5173
```

### 3. Database Models

**User.js**
```javascript
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  avatar: { type: String },
  status: { type: String, enum: ['online', 'offline', 'away'], default: 'offline' },
  lastSeen: { type: Date, default: Date.now },
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
```

**Conversation.js**
```javascript
const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
  unreadCount: { type: Map, of: Number, default: {} },
}, { timestamps: true });

module.exports = mongoose.model('Conversation', conversationSchema);
```

**Message.js**
```javascript
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  isRead: { type: Boolean, default: false },
  type: { type: String, enum: ['text', 'image', 'file'], default: 'text' },
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);
```

### 4. Authentication Controller

```javascript
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

exports.signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const user = new User({ name, email, password });
    await user.save();

    const token = generateToken(user._id);
    res.status(201).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        status: user.status,
      },
      token,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    user.status = 'online';
    await user.save();

    const token = generateToken(user._id);
    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        status: user.status,
      },
      token,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.logout = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (user) {
      user.status = 'offline';
      user.lastSeen = new Date();
      await user.save();
    }
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
```

### 5. Socket.io Setup

```javascript
const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
const Message = require('./models/Message');
const Conversation = require('./models/Conversation');

const setupSocket = (server) => {
  const io = socketIo(server, {
    cors: {
      origin: process.env.CLIENT_URL,
      methods: ['GET', 'POST'],
    },
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log('User connected:', socket.userId);
    
    // Join personal room
    socket.join(socket.userId);

    // Handle sending messages
    socket.on('send_message', async (data) => {
      try {
        const { conversationId, receiverId, content } = data;
        
        // Save message to database
        const message = new Message({
          conversation: conversationId,
          sender: socket.userId,
          receiver: receiverId,
          content,
        });
        await message.save();

        // Update conversation
        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessage: message._id,
          $inc: { [`unreadCount.${receiverId}`]: 1 },
        });

        // Populate sender info
        await message.populate('sender', 'name avatar');

        // Emit to receiver
        io.to(receiverId).emit('new_message', {
          conversationId,
          message,
        });

        // Confirm to sender
        socket.emit('message_sent', { message });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    // Handle typing indicators
    socket.on('typing', (data) => {
      socket.to(data.receiverId).emit('user_typing', {
        userId: socket.userId,
        conversationId: data.conversationId,
      });
    });

    socket.on('stop_typing', (data) => {
      socket.to(data.receiverId).emit('user_stop_typing', {
        userId: socket.userId,
        conversationId: data.conversationId,
      });
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log('User disconnected:', socket.userId);
      // Update user status
      const User = require('./models/User');
      await User.findByIdAndUpdate(socket.userId, {
        status: 'offline',
        lastSeen: new Date(),
      });
    });
  });

  return io;
};

module.exports = setupSocket;
```

### 6. AI Service with OpenAI

```javascript
const axios = require('axios');

class AIService {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY;
    this.apiUrl = 'https://api.openai.com/v1/chat/completions';
    this.conversationHistory = new Map();
  }

  async generateResponse(userId, message) {
    try {
      // Get or create conversation history
      if (!this.conversationHistory.has(userId)) {
        this.conversationHistory.set(userId, [
          {
            role: 'system',
            content: 'You are a helpful AI assistant in a messaging app. Be friendly, concise, and conversational.',
          },
        ]);
      }

      const history = this.conversationHistory.get(userId);
      history.push({ role: 'user', content: message });

      // Keep only last 10 messages
      if (history.length > 11) {
        history.splice(1, history.length - 11);
      }

      const response = await axios.post(
        this.apiUrl,
        {
          model: 'gpt-3.5-turbo',
          messages: history,
          max_tokens: 150,
          temperature: 0.7,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const aiMessage = response.data.choices[0].message.content;
      history.push({ role: 'assistant', content: aiMessage });

      return aiMessage;
    } catch (error) {
      console.error('OpenAI API error:', error);
      return "I'm sorry, I'm having trouble responding right now. Please try again later.";
    }
  }
}

module.exports = new AIService();
```

### 7. Main Server File

```javascript
require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const setupSocket = require('./config/socket');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

// Database connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/users', require('./routes/users'));

// Setup Socket.io
const io = setupSocket(server);
app.set('io', io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

### 8. Updated Frontend Services

Replace the mock services with API calls:

**api.ts**
```typescript
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
```

**authService.ts (updated)**
```typescript
import api from './api';
import type { User } from '@/types';

export const authService = {
  signup: async (name: string, email: string, password: string): Promise<User> => {
    const response = await api.post('/auth/signup', { name, email, password });
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data.user));
    return response.data.user;
  },

  login: async (email: string, password: string): Promise<User> => {
    const response = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data.user));
    return response.data.user;
  },

  logout: async (): Promise<void> => {
    await api.post('/auth/logout');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  getCurrentUser: (): User | null => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },
};
```

## Deployment

### Backend Deployment (Render/Railway/Heroku)

1. Create a new web service
2. Connect your GitHub repository
3. Set environment variables
4. Deploy!

### Frontend Deployment

Update the API URL in the frontend:
```typescript
const API_URL = 'https://your-backend-url.com/api';
```

Build and deploy to Vercel/Netlify:
```bash
npm run build
```

## Security Checklist

- [ ] Use HTTPS in production
- [ ] Store JWT in httpOnly cookies (instead of localStorage)
- [ ] Implement rate limiting
- [ ] Validate all inputs
- [ ] Use CORS properly
- [ ] Sanitize user inputs
- [ ] Implement proper error handling
- [ ] Use environment variables for secrets
- [ ] Set up logging and monitoring

## Additional Features to Add

1. **File uploads** - Use Multer + S3/Cloudinary
2. **Push notifications** - Firebase Cloud Messaging
3. **Message encryption** - End-to-end encryption
4. **Group chats** - Extend conversation model
5. **Message reactions** - Add reactions array to messages
6. **Voice messages** - Media recording API
7. **Video calls** - WebRTC integration

## Resources

- [Socket.io Documentation](https://socket.io/docs/)
- [Mongoose Documentation](https://mongoosejs.com/docs/)
- [OpenAI API Documentation](https://platform.openai.com/docs/)
- [JWT Documentation](https://jwt.io/introduction)
