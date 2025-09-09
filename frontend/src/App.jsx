import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext.jsx';
import { SocketProvider } from './contexts/SocketContext.jsx';
import { NotificationProvider } from './contexts/NotificationContext.jsx';
import './styles/App.css';
import AppRoutes from './AppRoutes.jsx';

function App() {
  return (
    <BrowserRouter>
      <SocketProvider>
        <AuthProvider>
          <NotificationProvider>
            <div className="App">
              <AppRoutes />
            </div>
          </NotificationProvider>
        </AuthProvider>
      </SocketProvider>
    </BrowserRouter>
  );
}

export default App;