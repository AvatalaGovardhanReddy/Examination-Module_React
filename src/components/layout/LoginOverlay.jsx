import { useState } from 'react';
import { ROLE_DATA, useAuthStore } from '../../store/useAuthStore.js';

const ROLE_ICONS = {
  'exam-branch': 'fa-user-tie',
  invigilator: 'fa-chalkboard-teacher',
  evaluator: 'fa-pencil-alt',
  scrutinizer: 'fa-search',
  student: 'fa-user-graduate',
  admin: 'fa-shield-alt',
};

// Port of the login overlay markup + selectLoginRole/handleLogin/
// showLoginError from core.js. Username/password fields are cosmetic only
// (no real authentication) — preserved as-is from the old app.
export default function LoginOverlay() {
  const [selectedRole, setSelectedRole] = useState('exam-branch');
  const [error, setError] = useState('');
  const login = useAuthStore((s) => s.login);
  const loggedInUser = useAuthStore((s) => s.loggedInUser);

  const handleLogin = () => {
    if (!selectedRole) {
      setError('Please select a role');
      return;
    }
    login(selectedRole);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleLogin();
  };

  return (
    <div className={`login-overlay${loggedInUser ? ' hidden' : ''}`} onKeyDown={handleKeyDown}>
      <div className="login-blob" style={{ left: -140, top: -140, width: 420, height: 420, background: 'radial-gradient(circle,rgba(217,70,239,.18),transparent 70%)' }} />
      <div className="login-blob" style={{ right: -160, top: 40, width: 460, height: 460, background: 'radial-gradient(circle,rgba(56,189,248,.18),transparent 70%)' }} />
      <div className="login-blob" style={{ left: '22%', bottom: -220, width: 480, height: 480, background: 'radial-gradient(circle,rgba(245,158,11,.12),transparent 70%)' }} />

      <div className="login-grid">
        <div className="login-marketing">
          <div className="login-marketing-brand">
            <div className="icon-box">
              <i className="fas fa-graduation-cap" />
            </div>
            <div>
              <div className="brand-name">Examination ERP</div>
              <div className="brand-sub">Education Management System</div>
            </div>
          </div>
          <h1>
            Smart Exams, <span>Simplified</span> Management
          </h1>
          <p>One platform for exam branch, invigilators, evaluators and students — configurable for Autonomous, Affiliated and Hybrid colleges.</p>
        </div>

        <div className="login-card-wrap">
          <div className="login-container">
            <div className="login-header">
              <div className="icon">
                <i className="fas fa-graduation-cap" />
              </div>
              <h2>Welcome Back</h2>
              <p>Sign in to access your dashboard</p>
            </div>
            <div className="login-body">
              <div className="login-demo-hint">
                <i className="fas fa-info-circle" /> Demo — click any role to sign in instantly
              </div>
              <div className="form-group">
                <label>Select Role</label>
                <div className="login-role-select">
                  {Object.entries(ROLE_DATA).map(([role, info]) => (
                    <div
                      key={role}
                      className={`login-role${selectedRole === role ? ' selected' : ''}`}
                      onClick={() => {
                        setSelectedRole(role);
                        setError('');
                      }}
                    >
                      <i className={`fas ${ROLE_ICONS[role]}`} />
                      <span>{info.label}</span>
                      <span className="login-cred">
                        <strong>{info.user}</strong> / pass
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Username</label>
                <input className="form-control" value={selectedRole ? ROLE_DATA[selectedRole].user : ''} readOnly placeholder="Enter username" />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input className="form-control" type="text" value={selectedRole ? 'pass' : ''} readOnly placeholder="Enter password" />
              </div>
              <div className={`login-error${error ? ' show' : ''}`}>
                <i className="fas fa-exclamation-circle" /> <span>{error}</span>
              </div>
              <button className="btn btn-primary" onClick={handleLogin}>
                <i className="fas fa-sign-in-alt" /> Sign In
              </button>
            </div>
            <div className="login-footer">Demo v2.0 · No real authentication</div>
          </div>
          <div className="login-footer-copy">© 2026 Examination ERP. All rights reserved.</div>
        </div>
      </div>
    </div>
  );
}
