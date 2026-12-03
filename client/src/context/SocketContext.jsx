import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { SERVER_URL } from '../config';

const SocketContext = createContext();

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  // Diagnostics shown in the lobby: which transport is in use and the last connection error
  const [connInfo, setConnInfo] = useState({ transport: null, error: null });
  const { user, token } = useAuth();

  useEffect(() => {
    // Only establish socket connection if user exists (guest or authenticated)
    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    // Initialize Socket.io Connection
    // SERVER_URL is '' by default -> undefined -> socket.io connects to the page's own origin
    const newSocket = io(SERVER_URL || undefined, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      auth: {
        token: token || null,
        userId: user._id,
        username: user.username
      }
    });

    newSocket.on('connect', () => {
      console.log('⚡ Socket Connected:', newSocket.id);
      setIsConnected(true);
      setConnInfo({ transport: newSocket.io.engine.transport.name, error: null });
      newSocket.io.engine.on('upgrade', (t) => setConnInfo((c) => ({ ...c, transport: t.name })));
    });

    newSocket.on('disconnect', (reason) => {
      console.log('❌ Socket Disconnected:', reason);
      setIsConnected(false);
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket Connection Error:', err.message);
      setConnInfo((c) => ({ ...c, error: err.message }));
    });

    setSocket(newSocket);

    // Cleanup on unmount or user change
    return () => {
      newSocket.disconnect();
    };
  }, [user?._id, token]);

  return (
    <SocketContext.Provider value={{ socket, isConnected, connInfo }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}