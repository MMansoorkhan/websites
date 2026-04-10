import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { User, AuthState } from '@/types';
import { authService } from '@/services/authService';
import { messageService } from '@/services/messageService';

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
  });

  useEffect(() => {
    // Check for existing session
    const user = authService.getCurrentUser();
    if (user) {
      setState({
        user,
        isAuthenticated: true,
        isLoading: false,
      });
      // Initialize demo data
      messageService.initializeDemoData(user);
    } else {
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }, []);

  const login = async (email: string, password: string) => {
    const user = await authService.login(email, password);
    setState({
      user,
      isAuthenticated: true,
      isLoading: false,
    });
    // Initialize demo data after login
    messageService.initializeDemoData(user);
  };

  const signup = async (name: string, email: string, password: string) => {
    const user = await authService.signup(name, email, password);
    setState({
      user,
      isAuthenticated: true,
      isLoading: false,
    });
    // Initialize demo data after signup
    messageService.initializeDemoData(user);
  };

  const logout = async () => {
    await authService.logout();
    setState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
  };

  const updateProfile = async (updates: Partial<User>) => {
    const user = await authService.updateProfile(updates);
    setState(prev => ({
      ...prev,
      user,
    }));
  };

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        signup,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
