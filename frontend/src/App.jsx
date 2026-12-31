import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import api from './api/client';
import SplashScreen from './components/SplashScreen';
import DbOfflineModal from './components/DbOfflineModal';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import DashboardLayout from './pages/DashboardLayout';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('rs2012_token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  const [showSplash, setShowSplash] = useState(() => {
    return !sessionStorage.getItem('rs2012_splash_seen');
  });

  // Keep-alive ping ke /api/health setiap 4 menit saat aplikasi terbuka
  useEffect(() => {
    const interval = setInterval(() => {
      api.get('/health').catch(() => {});
    }, 4 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  function handleSplashComplete() {
    sessionStorage.setItem('rs2012_splash_seen', '1');
    setShowSplash(false);
  }

  return (
    <BrowserRouter>
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
      <DbOfflineModal />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
