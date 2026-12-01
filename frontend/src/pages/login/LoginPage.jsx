import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Car, CheckCircle2, AlertCircle } from 'lucide-react';
import { loginUser } from '../../services/authService';

export default function LoginPage({ onNavigateToRegister, onNavigateToFinder, onLoginSuccess }) {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!formData.email || !formData.password) {
      setFeedback({ type: 'error', message: 'Please provide both email and password.' });
      return;
    }

    try {
      setLoading(true);
      const res = await loginUser({
        email: formData.email,
        password: formData.password,
      });

      setFeedback({
        type: 'success',
        message: `Welcome back, ${res.user.full_name}! Login successful.`,
      });

      localStorage.setItem('currentUser', JSON.stringify(res.user));
      if (res.token) {
        localStorage.setItem('authToken', res.token);
      }
      if (onLoginSuccess) {
        setTimeout(() => {
          onLoginSuccess(res.user);
        }, 800);
      } else if (onNavigateToFinder) {
        setTimeout(() => {
          onNavigateToFinder();
        }, 800);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Login failed. Please check your credentials.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="brand-header">
          <div className="brand-badge">
            <Car size={16} />
            SmartPark Portal
          </div>
          <h1 className="brand-title">Welcome Back</h1>
          <p className="brand-subtitle">Enter your credentials to access your parking dashboard</p>
        </div>

        {feedback.message && (
          <div className={`alert-box ${feedback.type}`}>
            {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{feedback.message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-group">
            <label htmlFor="loginEmail">Email Address</label>
            <div className="input-container">
              <span className="input-icon">
                <Mail size={18} />
              </span>
              <input
                id="loginEmail"
                type="email"
                name="email"
                placeholder="admin@parking.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="loginPassword">
              Password
              <button type="button" className="forgot-link">Forgot?</button>
            </label>
            <div className="input-container">
              <span className="input-icon">
                <Lock size={18} />
              </span>
              <input
                id="loginPassword"
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                className="toggle-pw"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="form-options">
            <label className="remember-me">
              <input
                type="checkbox"
                name="rememberMe"
                checked={formData.rememberMe}
                onChange={handleChange}
              />
              <span>Keep me logged in</span>
            </label>
          </div>

          <button type="submit" className="btn-submit" disabled={loading}>
            <span>{loading ? 'Authenticating...' : 'Sign In to System'}</span>
            <ArrowRight size={18} />
          </button>
        </form>

        <div className="auth-footer">
          Don't have an account?{' '}
          <button type="button" className="switch-btn" onClick={onNavigateToRegister}>
            Register here
          </button>
        </div>

        {onNavigateToFinder && (
          <div style={{ marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border-color)', textAlign: 'center' }}>
            <button
              type="button"
              onClick={onNavigateToFinder}
              style={{
                width: '100%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                background: 'rgba(6, 182, 212, 0.1)',
                border: '1px solid rgba(6, 182, 212, 0.3)',
                color: '#38bdf8',
                padding: '0.7rem 1rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <Car size={16} />
              <span>Find Parking in Aizawl (Mizoram)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
