import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, User, Phone, ShieldCheck, ArrowRight, ArrowLeft, Home, UserPlus, CheckCircle2, AlertCircle } from 'lucide-react';
import { registerUser } from '../../services/authService';

export default function RegisterPage({ onNavigateToLogin, onNavigateToFinder }) {
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    role: 'driver',
    password: '',
    confirmPassword: '',
    termsAgreed: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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

    if (!formData.fullName || !formData.phone || !formData.email || !formData.password || !formData.confirmPassword) {
      setFeedback({ type: 'error', message: 'Please complete all required fields.' });
      return;
    }

    if (formData.password.length < 6) {
      setFeedback({ type: 'error', message: 'Password must be at least 6 characters long.' });
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setFeedback({ type: 'error', message: 'Passwords do not match.' });
      return;
    }

    if (!formData.termsAgreed) {
      setFeedback({ type: 'error', message: 'Please agree to the Terms of Service & Privacy Policy.' });
      return;
    }

    try {
      setLoading(true);
      await registerUser({
        fullName: formData.fullName,
        phone: formData.phone,
        email: formData.email,
        role: formData.role,
        password: formData.password,
      });

      setFeedback({
        type: 'success',
        message: 'Account created successfully! Redirecting to login...',
      });

      setTimeout(() => {
        onNavigateToLogin();
      }, 1500);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Registration failed. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper wide-card">
      <div className="auth-card">
        {onNavigateToFinder && (
          <div style={{ marginBottom: '0.75rem' }}>
            <button
              type="button"
              onClick={onNavigateToFinder}
              className="switch-btn"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: '#1d4ed8',
                textDecoration: 'none'
              }}
            >
              <ArrowLeft size={15} />
              <span>Back to Home</span>
            </button>
          </div>
        )}
        <div className="brand-header">
          <div className="brand-badge">
            <UserPlus size={16} />
            SmartPark Onboarding
          </div>
          <h1 className="brand-title">Create Account</h1>
          <p className="brand-subtitle">Set up your profile to manage parking slots and vehicles</p>
        </div>

        {feedback.message && (
          <div className={`alert-box ${feedback.type}`}>
            {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{feedback.message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="regFullName">Full Name</label>
              <div className="input-container">
                <span className="input-icon">
                  <User size={18} />
                </span>
                <input
                  id="regFullName"
                  type="text"
                  name="fullName"
                  placeholder="John Doe"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="regPhone">Phone Number</label>
              <div className="input-container">
                <span className="input-icon">
                  <Phone size={18} />
                </span>
                <input
                  id="regPhone"
                  type="tel"
                  name="phone"
                  placeholder="+1 234 567 890"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="regEmail">Email Address</label>
              <div className="input-container">
                <span className="input-icon">
                  <Mail size={18} />
                </span>
                <input
                  id="regEmail"
                  type="email"
                  name="email"
                  placeholder="john@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="regRole">Account Role</label>
              <div className="input-container">
                <span className="input-icon">
                  <ShieldCheck size={18} />
                </span>
                <select id="regRole" name="role" value={formData.role} onChange={handleChange}>
                  <option value="driver">Vehicle Owner / Driver</option>
                  <option value="operator">Parking Operator / Attendant</option>
                  <option value="admin">System Administrator</option>
                </select>
              </div>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="regPassword">Password</label>
              <div className="input-container">
                <span className="input-icon">
                  <Lock size={18} />
                </span>
                <input
                  id="regPassword"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="At least 6 characters"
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

            <div className="form-group">
              <label htmlFor="regConfirmPassword">Confirm Password</label>
              <div className="input-container">
                <span className="input-icon">
                  <Lock size={18} />
                </span>
                <input
                  id="regConfirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  placeholder="Re-enter password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  className="toggle-pw"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>

          <div className="form-options">
            <label className="remember-me">
              <input
                type="checkbox"
                name="termsAgreed"
                checked={formData.termsAgreed}
                onChange={handleChange}
                required
              />
              <span>
                I agree to the <button type="button" className="switch-btn">Terms of Service</button> &{' '}
                <button type="button" className="switch-btn">Privacy Policy</button>
              </span>
            </label>
          </div>

          <button type="submit" className="btn-submit" disabled={loading}>
            <span>{loading ? 'Creating Account...' : 'Complete Registration'}</span>
            <ArrowRight size={18} />
          </button>
        </form>

        <div className="auth-footer">
          Already have an account?{' '}
          <button type="button" className="switch-btn" onClick={onNavigateToLogin}>
            Log in here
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
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                color: '#1d4ed8',
                padding: '0.7rem 1rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <Home size={16} />
              <span>Go to Home Page (Find Parking)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
