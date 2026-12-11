import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { SocketProvider } from './context/SocketContext';
import Sidebar from './components/Sidebar';
import RightPanel from './components/RightPanel';
import LanguageModal from './components/LanguageModal';
import Home from './pages/Home';
import Explore from './pages/Explore';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Subscriptions from './pages/Subscriptions';
import Profile from './pages/Profile';

function ProtectedLayout({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center text-sm">
        Loading X Platform...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return (
    <div className="min-h-screen bg-black text-slate-100 flex justify-center">
      <div className="w-full max-w-7xl flex">
        <Sidebar />
        <main className="flex-1 min-w-0 border-r border-xborder pb-20 sm:pb-0">{children}</main>
        <RightPanel />
      </div>
      <LanguageModal />
    </div>
  );
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <LanguageProvider>
          <SocketProvider>
            <Routes>
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <Login />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicOnlyRoute>
                    <Register />
                  </PublicOnlyRoute>
                }
              />
              <Route path="/forgot-password" element={<ForgotPassword />} />

              <Route
                path="/"
                element={
                  <ProtectedLayout>
                    <Home />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/explore"
                element={
                  <ProtectedLayout>
                    <Explore />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/subscriptions"
                element={
                  <ProtectedLayout>
                    <Subscriptions />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/profile/:username"
                element={
                  <ProtectedLayout>
                    <Profile />
                  </ProtectedLayout>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </SocketProvider>
        </LanguageProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
