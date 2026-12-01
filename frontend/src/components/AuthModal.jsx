import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import LoginPage from '../pages/login/LoginPage';
import RegisterPage from '../pages/register/RegisterPage';
import './AuthModal.css';

export function SmartParkLogo() {
  return (
    <div className="company-brand-lockup">
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="company-logo-svg"
      >
        <rect width="36" height="36" rx="10" fill="url(#spLogoGrad)" />
        <path
          d="M12 27V10H19.5C22.8137 10 25 12.1863 25 15.25C25 18.3137 22.8137 20.5 19.5 20.5H15.5V27H12ZM15.5 17.5H19.1C20.75 17.5 21.75 16.65 21.75 15.25C21.75 13.85 20.75 13 19.1 13H15.5V17.5Z"
          fill="#FFFFFF"
        />
        <defs>
          <linearGradient id="spLogoGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2563EB" />
            <stop offset="1" stopColor="#0284C7" />
          </linearGradient>
        </defs>
      </svg>
      <div className="company-logo-text">
        <span className="company-logo-name">SmartPark</span>
        <span className="company-logo-tag">Mizoram Parking Portal</span>
      </div>
    </div>
  );
}

export default function AuthModal({ mode, onSwitchMode, onClose, onLoginSuccess }) {
  const dialogRef = useRef(null);
  const isOpen = mode === 'login' || mode === 'register';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, mode]);

  // Progressive fallback light-dismiss when browser lacks <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const onDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="authModalTitle"
      className={`auth-modal-dialog ${mode === 'register' ? 'is-wide' : ''}`}
      onClose={() => {
        if (onClose) onClose();
      }}
    >
      {isOpen && (
        <div className="auth-modal-shell">
          <div className="auth-modal-topbar">
            <SmartParkLogo />
            <button
              type="button"
              className="auth-modal-close"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close popup"
              title="Close"
            >
              <X size={18} />
            </button>
          </div>

          <div className="auth-modal-body">
            {mode === 'login' ? (
              <LoginPage
                isModal
                onNavigateToRegister={() => onSwitchMode('register')}
                onLoginSuccess={(user) => {
                  dialogRef.current?.close();
                  if (onLoginSuccess) onLoginSuccess(user);
                }}
              />
            ) : (
              <RegisterPage
                isModal
                onNavigateToLogin={() => onSwitchMode('login')}
              />
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
