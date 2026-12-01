import React, { useState } from 'react';
import LoginPage from './pages/login/LoginPage';
import RegisterPage from './pages/register/RegisterPage';
import ParkingFinder from './pages/parking/ParkingFinder';
import BookingHistoryPage from './pages/history/BookingHistory';
import LandAssessmentPage from './pages/land/LandAssessment';
import AdminVerificationPanel from './pages/admin/AdminVerificationPanel';

export default function App() {
  const [currentPage, setCurrentPage] = useState('finder'); // 'finder' | 'history' | 'land' | 'admin' | 'login' | 'register'
  const [returnPageAfterAuth, setReturnPageAfterAuth] = useState(null);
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
    if (user?.role === 'admin') {
      setReturnPageAfterAuth(null);
      setCurrentPage('admin');
    } else if (returnPageAfterAuth) {
      const target = returnPageAfterAuth;
      setReturnPageAfterAuth(null);
      setCurrentPage(target);
    } else {
      setCurrentPage('finder');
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
          onNavigateBack={() => setCurrentPage('login')}
          onNavigateToLogin={() => setCurrentPage('login')}
          onNavigateToRegister={() => setCurrentPage('register')}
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
          onNavigateToLogin={() => {
            setReturnPageAfterAuth('land');
            setCurrentPage('login');
          }}
          onNavigateToRegister={() => {
            setReturnPageAfterAuth('land');
            setCurrentPage('register');
          }}
        />
      )}

      {currentPage === 'admin' && (
        <AdminVerificationPanel
          currentUser={currentUser}
          onNavigateBack={() => setCurrentPage('finder')}
          onNavigateToLogin={() => setCurrentPage('login')}
          onLogout={handleLogout}
        />
      )}

      {currentPage === 'login' && (
        <LoginPage
          onNavigateToRegister={() => setCurrentPage('register')}
          onNavigateToFinder={() => {
            setReturnPageAfterAuth(null);
            setCurrentPage('finder');
          }}
          onLoginSuccess={handleLoginSuccess}
        />
      )}

      {currentPage === 'register' && (
        <RegisterPage
          onNavigateToLogin={() => setCurrentPage('login')}
          onNavigateToFinder={() => {
            setReturnPageAfterAuth(null);
            setCurrentPage('finder');
          }}
        />
      )}
    </>
  );
}
