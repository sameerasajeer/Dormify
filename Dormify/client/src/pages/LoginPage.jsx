import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, AlertCircle, CheckCircle2, ShieldCheck, MapPin, Phone, Clock } from 'lucide-react';
import { auth } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token, login } = useAuth();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Forgot password flow
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState(1);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotFeedback, setForgotFeedback] = useState(null);

  const handleForgotRequest = async (e) => {
    e.preventDefault();
    setForgotLoading(true);
    setForgotFeedback(null);
    try {
      const res = await auth.forgotPassword({ email: forgotEmail });
      setForgotFeedback({ type: 'success', message: res.data?.message || 'Reset token generated.' });
      if (res.data?.resetToken) {
        setResetToken(res.data.resetToken);
      }
      setForgotStep(2);
    } catch (err) {
      setForgotFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to request reset.' });
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setForgotLoading(true);
    setForgotFeedback(null);
    try {
      const res = await auth.resetPassword(resetToken.trim(), { password: newPassword });
      setForgotFeedback({ type: 'success', message: res.data?.message || 'Password reset successful!' });
      setTimeout(() => {
        setShowForgotModal(false);
        setForgotStep(1);
        setFeedback({ type: 'success', message: 'Password reset successfully! Please sign in with your new password.' });
      }, 1500);
    } catch (err) {
      setForgotFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to reset password.' });
    } finally {
      setForgotLoading(false);
    }
  };

  // If already logged in, redirect to role dashboard
  useEffect(() => {
    if (token && user) {
      if (user.role === 'admin') navigate('/admin/dashboard', { replace: true });
      else if (user.role === 'staff') navigate('/staff/dashboard', { replace: true });
      else navigate('/resident/dashboard', { replace: true });
    }
  }, [token, user, navigate]);

  // Check for expired session toast message
  useEffect(() => {
    const expiredMsg = sessionStorage.getItem('dormify_auth_message');
    if (expiredMsg) {
      setFeedback({ type: 'error', message: expiredMsg });
      sessionStorage.removeItem('dormify_auth_message');
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    try {
      const res = await auth.login(formData);
      const jwtToken = res.data?.token || res.data?.data?.token;
      const userData = res.data?.data || res.data?.user;

      if (!jwtToken || !userData) {
        throw new Error('No authentication credentials received from server.');
      }

      login(jwtToken, userData);

      // Redirect destination based on role and remembered URL
      const roleDashboard = userData.role === 'admin'
        ? '/admin/dashboard'
        : userData.role === 'staff'
          ? '/staff/dashboard'
          : '/resident/dashboard';

      const remembered = sessionStorage.getItem('dormify_redirect_after_login');
      if (remembered) {
        sessionStorage.removeItem('dormify_redirect_after_login');
      }

      const destination = remembered || (location.state?.from?.pathname && location.state.from.pathname !== '/' && location.state.from.pathname !== '/login'
        ? location.state.from.pathname
        : roleDashboard);

      navigate(destination, { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (err.message && err.message.includes('Network Error')
          ? 'Cannot connect to Dormify server. Please check your network connection.'
          : 'Login failed. Please check your email and password.');

      setFeedback({
        type: 'error',
        message: msg,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      id="login"
      style={{
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        padding: '6rem 0',
        overflow: 'hidden',
        color: '#ffffff',
      }}
    >
      {/* Background Parallax Image matching ContactSection */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          backgroundImage: `url('https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1920&q=80')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
        }}
      >
        {/* Dark Vignette Overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(12, 12, 12, 0.65)',
            backdropFilter: 'blur(3px)',
          }}
        />
      </div>

      <div className="w-content-width" style={{ position: 'relative', zIndex: 10 }}>
        <div className="contact-grid">
          {/* Left Column: Brand Context & VIP Advisory Info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>


            <div>
              <h2
                className="font-serif text-balance"
                style={{
                  fontSize: 'clamp(2.5rem, 5vw, 4.25rem)',
                  fontWeight: 500,
                  color: '#ffffff',
                  lineHeight: 1.15,
                  letterSpacing: '-0.02em',
                }}
              >
                Welcome Back to <br />
                <span style={{ fontStyle: 'italic', fontWeight: 400, color: '#f3eedf' }}>
                  Dormify
                </span>{' '}
                Living
              </h2>

              <p
                style={{
                  fontSize: '1.05rem',
                  lineHeight: 1.65,
                  color: '#374151',
                  marginTop: '1rem',
                  maxWidth: '520px',
                }}
              >
                Access your resident dashboard, room assignments, payment records, mess menu, and maintenance requests in one centralized hostel portal.
              </p>
            </div>

            {/* Advisory Contact Points */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <MapPin size={18} color="#737373" />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#4B5563' }}>Hostel Location</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>Dormify Campus • Block A & B • Main Boulevard</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Phone size={18} color="#737373" />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#4B5563' }}>Admin Desk / Helpdesk</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>+91 98765 43210</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Mail size={18} color="#737373" />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#4B5563' }}>Support Email</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>support@dormify.com</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Clock size={18} color="#737373" />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#4B5563' }}>Availability</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>Monday – Sunday, 24/7 Security & Support</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Glassmorphic Contact Card */}
          <div
            style={{
              width: '100%',
              maxWidth: '560px',
              backgroundColor: '#F9FAFB',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              border: '1px solid #D1D5DB',
              borderRadius: '1.25rem',
              padding: 'clamp(2rem, 4vw, 3rem)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
            }}
          >
            {/* Header */}
            <div style={{ marginBottom: '1.75rem' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.15em',
                  color: '#202020',
                  fontWeight: 600,
                }}
              >
                Resident & Admin Portal
              </span>
              <h3
                className="font-serif"
                style={{
                  fontSize: 'clamp(2rem, 3.5vw, 2.75rem)',
                  fontWeight: 500,
                  color: '#ffffff',
                  margin: '0.35rem 0 0.5rem 0',
                }}
              >
                Sign In
              </h3>
              <p style={{ fontSize: '0.925rem', color: '#4B5563', lineHeight: 1.5 }}>
                Enter your credentials to access your room details, dues, mess subscriptions, and hostel services.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="resident@dormify.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  style={{
                    width: '100%',
                    height: '52px',
                    borderRadius: '8px',
                    border: '1px solid #E5E5E5',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    padding: '0 1.25rem',
                    fontSize: '0.95rem',
                    color: '#ffffff',
                    outline: 'none',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                  Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  style={{
                    width: '100%',
                    height: '52px',
                    borderRadius: '8px',
                    border: '1px solid #E5E5E5',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    padding: '0 1.25rem',
                    fontSize: '0.95rem',
                    color: '#ffffff',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '-0.35rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotModal(true);
                    setForgotFeedback(null);
                    setForgotStep(1);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#202020',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    padding: 0,
                    textDecoration: 'underline'
                  }}
                >
                  Forgot password?
                </button>
              </div>

              {feedback && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.85rem 1rem',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    backgroundColor: feedback.type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                    border: `1px solid ${feedback.type === 'success' ? '#10b981' : '#ef4444'}`,
                    color: feedback.type === 'success' ? '#6ee7b7' : '#fca5a5',
                  }}
                >
                  {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                  <span>{feedback.message}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-gold"
                style={{
                  height: '52px',
                  borderRadius: '8px',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  marginTop: '0.5rem',
                }}
              >
                {loading ? 'Signing In...' : 'Login to Dormify'}
              </button>
            </form>

            {/* Quick Demo Logins
            <div style={{ marginTop: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#4B5563', marginBottom: '0.5rem' }}>
                Quick Demo Credentials (Click to fill)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setFormData({ email: 'admin@dormify.com', password: 'Admin@123' })}
                  style={{
                    backgroundColor: 'rgba(201, 169, 110, 0.15)',
                    border: '1px solid #E5E5E5',
                    color: '#202020',
                    padding: '0.4rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ email: 'staff.rajesh@dormify.com', password: 'Staff@123' })}
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid #E5E5E5',
                    color: '#ffffff',
                    padding: '0.4rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    fontWeight: 500,
                  }}
                >
                  Staff (Rajesh)
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ email: 'aarav.patel@example.com', password: 'Resident@123' })}
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid #E5E5E5',
                    color: '#ffffff',
                    padding: '0.4rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    fontWeight: 500,
                  }}
                >
                  Resident (Aarav)
                </button>
              </div>
            </div> */}

            {/* Footer Card Row matching ContactSection */}
            <div
              style={{
                marginTop: '1.75rem',
                paddingTop: '1.5rem',
                borderTop: '1px solid #E5E5E5',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <p style={{ fontSize: '0.875rem', color: '#374151' }}>
                New resident? Register your account.
              </p>

              <Link
                to="/register"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                  backdropFilter: 'blur(8px)',
                  padding: '0.5rem 1.1rem',
                  borderRadius: '9999px',
                  fontSize: '0.825rem',
                  fontWeight: 500,
                  color: '#ffffff',
                  textDecoration: 'none',
                  transition: 'background-color 0.2s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.25)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)')}
              >
                <span>Register</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password Flow Modal */}
      {showForgotModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '480px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E5E5',
              borderRadius: '1rem',
              padding: '2rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
              color: '#ffffff',
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: '#202020' }}>
                {forgotStep === 1 ? 'Reset Your Password' : 'Set New Password'}
              </h3>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#4B5563',
                  cursor: 'pointer',
                  fontSize: '1.25rem',
                }}
              >
                ✕
              </button>
            </div>

            {forgotFeedback && (
              <div
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  fontSize: '0.825rem',
                  marginBottom: '1rem',
                  backgroundColor: forgotFeedback.type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                  border: `1px solid ${forgotFeedback.type === 'success' ? '#10b981' : '#ef4444'}`,
                  color: forgotFeedback.type === 'success' ? '#6ee7b7' : '#fca5a5',
                }}
              >
                {forgotFeedback.message}
              </div>
            )}

            {forgotStep === 1 ? (
              <form onSubmit={handleForgotRequest} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p style={{ fontSize: '0.85rem', color: '#4B5563', lineHeight: 1.5 }}>
                  Enter your registered Dormify email address. A password reset token will be generated for your account.
                </p>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                    Registered Email
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. resident@example.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    style={{
                      width: '100%',
                      height: '46px',
                      borderRadius: '8px',
                      border: '1px solid #E5E5E5',
                      backgroundColor: '#F9FAFB',
                      padding: '0 1rem',
                      color: '#ffffff',
                      outline: 'none',
                      fontSize: '0.9rem',
                    }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="btn-gold"
                  style={{ height: '46px', borderRadius: '8px', fontSize: '0.9rem', marginTop: '0.5rem' }}
                >
                  {forgotLoading ? 'Generating Token...' : 'Generate Reset Token'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p style={{ fontSize: '0.85rem', color: '#4B5563', lineHeight: 1.5 }}>
                  Provide your reset token and your new chosen password.
                </p>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                    Reset Token
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Paste reset token"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    style={{
                      width: '100%',
                      height: '46px',
                      borderRadius: '8px',
                      border: '1px solid #E5E5E5',
                      backgroundColor: '#F9FAFB',
                      padding: '0 1rem',
                      color: '#ffffff',
                      outline: 'none',
                      fontSize: '0.85rem',
                      fontFamily: 'monospace',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                    New Password (min 6 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Enter new strong password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    style={{
                      width: '100%',
                      height: '46px',
                      borderRadius: '8px',
                      border: '1px solid #E5E5E5',
                      backgroundColor: '#F9FAFB',
                      padding: '0 1rem',
                      color: '#ffffff',
                      outline: 'none',
                      fontSize: '0.9rem',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setForgotStep(1)}
                    className="btn-secondary"
                    style={{ flex: 1, height: '46px', borderRadius: '8px', fontSize: '0.85rem' }}
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="btn-gold"
                    style={{ flex: 2, height: '46px', borderRadius: '8px', fontSize: '0.85rem' }}
                  >
                    {forgotLoading ? 'Resetting Password...' : 'Confirm Reset Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

