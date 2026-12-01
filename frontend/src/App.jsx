import React, { useState } from 'react';
import ParkingFinder from './pages/parking/ParkingFinder';
import BookingHistoryPage from './pages/history/BookingHistory';
import LandAssessmentPage from './pages/land/LandAssessment';
import AdminVerificationPanel from './pages/admin/AdminVerificationPanel';
import AuthModal from './components/AuthModal';

export default function App() {
  const [currentPage, setCurrentPage] = useState('finder'); // 'finder' | 'history' | 'land' | 'admin'
  const [authModalMode, setAuthModalMode] = useState(null); // null | 'login' | 'register'
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('currentUser');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    setAuthModalMode(null);
    if (user?.role === 'admin') {
      setCurrentPage('admin');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('authToken');
    setCurrentUser(null);
    if (currentPage === 'admin') {
      setCurrentPage('finder');
    }
  };

  return (
    <>
      <div className="ambient-glow glow-top-left"></div>
      <div className="ambient-glow glow-bottom-right"></div>

      {currentPage === 'finder' && (
        <ParkingFinder
          currentUser={currentUser}
          onNavigateBack={() => setAuthModalMode('login')}
          onNavigateToLogin={() => setAuthModalMode('login')}
          onNavigateToRegister={() => setAuthModalMode('register')}
          onLogout={handleLogout}
          onNavigateToHistory={() => setCurrentPage('history')}
          onNavigateToLand={() => setCurrentPage('land')}
          onNavigateToAdmin={() => setCurrentPage('admin')}
        />
      )}

      {currentPage === 'history' && (
        <BookingHistoryPage
          currentUser={currentUser}
          onNavigateBack={() => setCurrentPage('finder')}
          onNavigateToFinder={() => setCurrentPage('finder')}
        />
      )}

      {currentPage === 'land' && (
        <LandAssessmentPage
          currentUser={currentUser}
          onNavigateBack={() => setCurrentPage('finder')}
          onNavigateToFinder={() => setCurrentPage('finder')}
          onNavigateToLogin={() => setAuthModalMode('login')}
          onNavigateToRegister={() => setAuthModalMode('register')}
        />
      )}

      {currentPage === 'admin' && (
        <AdminVerificationPanel
          currentUser={currentUser}
          onNavigateBack={() => setCurrentPage('finder')}
          onNavigateToLogin={() => setAuthModalMode('login')}
          onLogout={handleLogout}
        />
      )}

      <AuthModal
        mode={authModalMode}
        onSwitchMode={(nextMode) => setAuthModalMode(nextMode)}
        onClose={() => setAuthModalMode(null)}
        onLoginSuccess={handleLoginSuccess}
      />
    </>
  );
}
