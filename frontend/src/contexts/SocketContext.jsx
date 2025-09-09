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
      const s = io(baseUrl, {
        transports: ['websocket'],
        auth: { token },
      });
      setSocket(s);
      s.on('connect', () => setIsConnected(true));
      s.on('disconnect', () => setIsConnected(false));
    } catch (e) {
      console.error('Socket connection failed', e);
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
