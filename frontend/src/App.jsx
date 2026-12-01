import React, { useState } from 'react';
import LoginPage from './pages/login/LoginPage';
import RegisterPage from './pages/register/RegisterPage';
import ParkingFinder from './pages/parking/ParkingFinder';
import BookingHistoryPage from './pages/history/BookingHistory';
import LandAssessmentPage from './pages/land/LandAssessment';

export default function App() {
  const [currentPage, setCurrentPage] = useState('finder'); // 'finder' | 'history' | 'land' | 'login' | 'register'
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
    setCurrentPage('finder');
  };

  const handleLogout = () => {
    localStorage.removeItem('currentUser');
    setCurrentUser(null);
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
          onNavigateBack={() => setCurrentPage('finder')}
          onNavigateToFinder={() => setCurrentPage('finder')}
        />
      )}

      {currentPage === 'login' && (
        <LoginPage
          onNavigateToRegister={() => setCurrentPage('register')}
          onNavigateToFinder={() => setCurrentPage('finder')}
          onLoginSuccess={handleLoginSuccess}
        />
      )}

      {currentPage === 'register' && (
        <RegisterPage
          onNavigateToLogin={() => setCurrentPage('login')}
          onNavigateToFinder={() => setCurrentPage('finder')}
        />
      )}
    </>
  );
}
