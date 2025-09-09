
import React, { createContext, useContext, useState, useEffect } from 'react';
import api, { login as apiLogin, register as apiRegister, logout as apiLogout } from '../services/api';
import { v4 as uuidv4 } from 'uuid';
import { useSocket } from './SocketContext.jsx';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const getDeviceId = () => {
  let id = localStorage.getItem('deviceId');
  if (!id) {
    id = uuidv4();
    localStorage.setItem('deviceId', id);
  }
  return id;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { socket, connectSocket, disconnectSocket } = useSocket();

  useEffect(() => {
    // Check if user is logged in on app load
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      try {
        // Safe JSON parsing - only parse if userData is not "undefined" string
        const parsedUser = userData && userData !== "undefined" ? JSON.parse(userData) : null;
        if (parsedUser) {
          setUser(parsedUser);
          connectSocket(token); // Connect socket with the stored token
        } else {
          // Clear invalid data
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        }
      } catch (error) {
        console.error('Error parsing user data:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
    
    setLoading(false);
  }, [connectSocket]);

  const login = async (credentials) => {
    try {
      const response = await apiLogin({ ...credentials, deviceId: getDeviceId() });
      const dataLayer = response?.data?.data ?? response?.data ?? {};
      const token = dataLayer?.token;
      const user = dataLayer?.user;
      
      if (token && user) {
        // Store token and user data
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        
        setUser(user);
        connectSocket(token); // Connect socket after successful login
      }
      
      return response;
    } catch (error) {
      throw error;
    }
  };

  const register = async (userData) => {
    try {
      const response = await apiRegister({ ...userData, deviceId: getDeviceId() });
      const dataLayer = response?.data?.data ?? response?.data ?? {};
      const token = dataLayer?.token;
      const user = dataLayer?.user;
      
      if (token && user) {
        // Store token and user data
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        
        setUser(user);
        connectSocket(token); // Connect socket after successful registration
      }
      
      return response;
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      await apiLogout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear local storage
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // Disconnect socket
      disconnectSocket();
      
      // Clear axios default auth header if it was ever set
      try {
        if (api?.defaults?.headers?.Authorization) {
          delete api.defaults.headers.Authorization;
        }
        if (api?.defaults?.headers?.common?.Authorization) {
          delete api.defaults.headers.common.Authorization;
        }
      } catch {}

      // Clear user state
      setUser(null);
    }
  };

  const value = {
    user,
    login,
    register,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};