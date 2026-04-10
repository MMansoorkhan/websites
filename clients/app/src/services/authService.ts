import type { User } from '@/types';

const STORAGE_KEY = 'chatflow_auth';
const USERS_KEY = 'chatflow_users';

// Mock users database
const getUsers = (): Record<string, User & { password: string }> => {
  const users = localStorage.getItem(USERS_KEY);
  return users ? JSON.parse(users) : {};
};

const saveUsers = (users: Record<string, User & { password: string }>) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

// Generate avatar URL
const generateAvatar = (name: string) => {
  const initials = name.split(' ').map(n => n[0]).join('').toUpperCase();
  const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-pink-500', 'bg-indigo-500', 'bg-teal-500'];
  const color = colors[Math.floor(Math.random() * colors.length)];
  return { initials, color };
};

export const authService = {
  // Register new user
  signup: async (name: string, email: string, password: string): Promise<User> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const users = getUsers();
        
        if (users[email]) {
          reject(new Error('User already exists'));
          return;
        }

        generateAvatar(name);
        const newUser: User & { password: string } = {
          id: crypto.randomUUID(),
          name,
          email,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff`,
          status: 'online',
          lastSeen: new Date(),
          createdAt: new Date(),
          password,
        };

        users[email] = newUser;
        saveUsers(users);

        const { password: _, ...userWithoutPassword } = newUser;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(userWithoutPassword));
        resolve(userWithoutPassword);
      }, 500);
    });
  },

  // Login user
  login: async (email: string, password: string): Promise<User> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const users = getUsers();
        const user = users[email];

        if (!user || user.password !== password) {
          reject(new Error('Invalid credentials'));
          return;
        }

        const { password: _, ...userWithoutPassword } = user;
        userWithoutPassword.status = 'online';
        userWithoutPassword.lastSeen = new Date();
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(userWithoutPassword));
        resolve(userWithoutPassword);
      }, 500);
    });
  },

  // Logout user
  logout: async (): Promise<void> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const currentUser = localStorage.getItem(STORAGE_KEY);
        if (currentUser) {
          const user = JSON.parse(currentUser);
          user.status = 'offline';
          user.lastSeen = new Date();
          
          const users = getUsers();
          if (users[user.email]) {
            users[user.email].status = 'offline';
            users[user.email].lastSeen = new Date();
            saveUsers(users);
          }
        }
        localStorage.removeItem(STORAGE_KEY);
        resolve();
      }, 300);
    });
  },

  // Get current user
  getCurrentUser: (): User | null => {
    const user = localStorage.getItem(STORAGE_KEY);
    return user ? JSON.parse(user) : null;
  },

  // Update user profile
  updateProfile: async (updates: Partial<User>): Promise<User> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const currentUser = authService.getCurrentUser();
        if (!currentUser) {
          reject(new Error('Not authenticated'));
          return;
        }

        const users = getUsers();
        const user = users[currentUser.email];
        
        if (!user) {
          reject(new Error('User not found'));
          return;
        }

        const updatedUser = { ...user, ...updates };
        users[currentUser.email] = updatedUser;
        saveUsers(users);

        const { password: _, ...userWithoutPassword } = updatedUser;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(userWithoutPassword));
        resolve(userWithoutPassword);
      }, 300);
    });
  },

  // Get all users (for finding contacts)
  getAllUsers: (): User[] => {
    const users = getUsers();
    const currentUser = authService.getCurrentUser();
    return Object.values(users)
      .filter(u => u.email !== currentUser?.email)
      .map(({ password: _, ...user }) => ({
        ...user,
        status: Math.random() > 0.3 ? 'online' : 'offline',
      }));
  },
};
