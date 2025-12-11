import React, { createContext, useContext, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { API_BASE_URL } from '../services/api';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  const connectSocket = useCallback((token) => {
    try {
      const baseUrl = API_BASE_URL.replace(/\/?api\/?$/, '');
      console.log('Connecting to socket at:', baseUrl);
      
      const s = io(baseUrl, {
        transports: ['websocket', 'polling'], // Add polling as fallback
        auth: { token },
        timeout: 20000,
        forceNew: true,
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
        maxReconnectionAttempts: 5
      });
      
      setSocket(s);
      
      s.on('connect', () => {
        console.log('Socket connected successfully');
        setIsConnected(true);
      });
      
      s.on('disconnect', (reason) => {
        console.log('Socket disconnected:', reason);
        setIsConnected(false);
      });
      
      s.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
        setIsConnected(false);
      });
      
      s.on('reconnect', (attemptNumber) => {
        console.log('Socket reconnected after', attemptNumber, 'attempts');
        setIsConnected(true);
      });
      
      s.on('reconnect_error', (error) => {
        console.error('Socket reconnection error:', error);
      });
      
    } catch (e) {
      console.error('Socket connection failed', e);
      setIsConnected(false);
    }
  }, []);

  const disconnectSocket = useCallback(() => {
    if (socket) {
      socket.disconnect();
    }
    setSocket(null);
    setIsConnected(false);
  }, [socket]);

  const value = {
    socket,
    isConnected,
    connectSocket,
    disconnectSocket
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
