import { useEffect, useCallback } from 'react';
import { useSocket as useSocketContext } from '../contexts/SocketContext.jsx';

// Custom hook to use socket functionality
export const useSocket = () => {
  const socketContext = useSocketContext();
  return socketContext;
};

// Custom hook to listen for socket events
export const useSocketEvent = (eventName, callback) => {
  const { socket } = useSocketContext();

  useEffect(() => {
    if (socket && eventName && callback) {
      socket.on(eventName, callback);
      
      // Cleanup function to remove listener
      return () => {
        socket.off(eventName, callback);
      };
    }
  }, [socket, eventName, callback]);
};

export default useSocket;