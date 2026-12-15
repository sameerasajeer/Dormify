import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Phone, AlertCircle, CheckCircle2, MapPin, Clock, Eye, EyeOff, ChevronsUpDown } from 'lucide-react';
import { auth } from '../services/api';
import { useAuth } from '../context/AuthContext';

function CountryFlag({ iso }) {
  const base = { width: '20px', height: '14px', borderRadius: '2px', flexShrink: 0, display: 'block', boxShadow: '0 0 0 1px rgba(0,0,0,0.12)' };
  switch (iso) {
    case 'IN':
      return (
        <svg viewBox="0 0 20 14" style={base}>
          <rect width="20" height="4.67" fill="#FF9933" />
          <rect y="4.67" width="20" height="4.67" fill="#FFFFFF" />
          <rect y="9.33" width="20" height="4.67" fill="#138808" />
          <circle cx="10" cy="7" r="1.6" fill="none" stroke="#000080" strokeWidth="0.7" />
        </svg>
      );
    case 'US':
      return (
        <svg viewBox="0 0 20 14" style={base}>
          <rect width="20" height="14" fill="#FFFFFF" />
          {[0, 2, 4, 6, 8, 10, 12].map((y) => (
            <rect key={y} y={y} width="20" height="1.1" fill="#B22234" />
          ))}
          <rect width="9" height="7.5" fill="#3C3B6E" />
        </svg>
      );
    case 'GB':
      return (
        <svg viewBox="0 0 20 14" style={base}>
          <rect width="20" height="14" fill="#012169" />
          <path d="M0,0 L20,14 M20,0 L0,14" stroke="#FFFFFF" strokeWidth="2.4" />
          <path d="M0,0 L20,14 M20,0 L0,14" stroke="#C8102E" strokeWidth="1.2" />
          <path d="M10,0 V14 M0,7 H20" stroke="#FFFFFF" strokeWidth="4" />
          <path d="M10,0 V14 M0,7 H20" stroke="#C8102E" strokeWidth="2.2" />
        </svg>
      );
    case 'AE':
      return (
        <svg viewBox="0 0 20 14" style={base}>
          <rect x="5" width="15" height="4.67" fill="#00732F" />
          <rect x="5" y="4.67" width="15" height="4.67" fill="#FFFFFF" />
          <rect x="5" y="9.33" width="15" height="4.67" fill="#000000" />
          <rect width="5" height="14" fill="#FF0000" />
        </svg>
      );
    case 'SG':
      return (
        <svg viewBox="0 0 20 14" style={base}>
          <rect width="20" height="7" fill="#EF3340" />
          <rect y="7" width="20" height="7" fill="#FFFFFF" />
          <circle cx="4.5" cy="3.5" r="2" fill="#FFFFFF" />
          <circle cx="5.3" cy="3.5" r="1.7" fill="#EF3340" />
        </svg>
      );
    case 'AU':
      return (
        <svg viewBox="0 0 20 14" style={base}>
          <rect width="20" height="14" fill="#00008B" />
          <rect width="9" height="7" fill="#012169" />
          <path d="M4.5,0 V7 M0,3.5 H9" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M4.5,0 V7 M0,3.5 H9" stroke="#C8102E" strokeWidth="1" />
          <circle cx="14.5" cy="4.5" r="1" fill="#FFFFFF" />
          <circle cx="15.5" cy="9.5" r="1" fill="#FFFFFF" />
        </svg>
      );
    case 'MY':
      return (
        <svg viewBox="0 0 20 14" style={base}>
          <rect width="20" height="14" fill="#FFFFFF" />
          {[0, 2, 4, 6, 8, 10, 12].map((y) => (
            <rect key={y} y={y} width="20" height="1.1" fill="#CC0001" />
          ))}
          <rect width="10" height="7.5" fill="#010066" />
          <circle cx="4.5" cy="3.8" r="2" fill="#FFCC00" />
        </svg>
      );
    case 'DE':
      return (
        <svg viewBox="0 0 20 14" style={base}>
          <rect width="20" height="4.67" fill="#000000" />
          <rect y="4.67" width="20" height="4.67" fill="#DD0000" />
          <rect y="9.33" width="20" height="4.67" fill="#FFCE00" />
        </svg>
      );
    case 'FR':
      return (
        <svg viewBox="0 0 20 14" style={base}>
          <rect width="6.67" height="14" fill="#002395" />
          <rect x="6.67" width="6.67" height="14" fill="#FFFFFF" />
          <rect x="13.33" width="6.67" height="14" fill="#ED2939" />
        </svg>
      );
    case 'JP':
    default:
      return (
        <svg viewBox="0 0 20 14" style={base}>
          <rect width="20" height="14" fill="#FFFFFF" />
          <circle cx="10" cy="7" r="3.5" fill="#BC002D" />
        </svg>
      );
  }
}

const COUNTRY_CODES = [
  { iso: 'IN', code: '+91', name: 'India' },
  { iso: 'US', code: '+1', name: 'United States' },
  { iso: 'GB', code: '+44', name: 'United Kingdom' },
  { iso: 'AE', code: '+971', name: 'UAE' },
  { iso: 'SG', code: '+65', name: 'Singapore' },
  { iso: 'AU', code: '+61', name: 'Australia' },
  { iso: 'MY', code: '+60', name: 'Malaysia' },
  { iso: 'DE', code: '+49', name: 'Germany' },
  { iso: 'FR', code: '+33', name: 'France' },
  { iso: 'JP', code: '+81', name: 'Japan' },
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login, token, user } = useAuth();
  const countryDropdownRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    countryCode: '+91',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'resident',
  });
  const [showCountryMenu, setShowCountryMenu] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const selectedCountry = COUNTRY_CODES.find((c) => c.code === formData.countryCode) || COUNTRY_CODES[0];

  useEffect(() => {
    if (token && user) {
      if (user.role === 'admin') navigate('/admin/dashboard', { replace: true });
      else if (user.role === 'staff') navigate('/staff/dashboard', { replace: true });
      else navigate('/resident/dashboard', { replace: true });
    }
  }, [token, user, navigate]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (countryDropdownRef.current && !countryDropdownRef.current.contains(e.target)) {
        setShowCountryMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.name.trim().length < 2) {
      setFeedback({
        type: 'error',
        message: 'Name must be at least 2 characters.',
      });
      return;
    }
    if (formData.password.length < 6) {
      setFeedback({
        type: 'error',
        message: 'Password must be at least 6 characters.',
      });
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setFeedback({
        type: 'error',
        message: 'Passwords do not match. Please re-enter your password.',
      });
      return;
    }

    setLoading(true);
    setFeedback(null);

    try {
      const cleanPhone = formData.phone.trim();
      const formattedPhone = cleanPhone
        ? cleanPhone.startsWith('+')
          ? cleanPhone
          : `${formData.countryCode} ${cleanPhone}`
        : '';

      const res = await auth.register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formattedPhone,
        password: formData.password,
        role: 'resident',
      });

      const jwtToken = res.data?.token || res.data?.data?.token;
      const userData = res.data?.data || res.data?.user;

      if (jwtToken && userData) {
        login(jwtToken, {
          ...userData,
          isPending: userData.role === 'resident' ? true : Boolean(userData.isPending),
        });
      }

      setFeedback({
        type: 'success',
        message: 'Account registered successfully! Redirecting to your dashboard...',
      });
      setTimeout(() => {
        navigate('/resident/dashboard', { replace: true });
      }, 800);
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      const firstFieldError =
        apiErrors && typeof apiErrors === 'object' ? Object.values(apiErrors)[0] : null;

      const msg =
        err.response?.data?.message ||
        firstFieldError ||
        (err.response?.status >= 500 || (err.message && err.message.includes('Network Error'))
          ? 'Cannot connect to Dormify server. Please ensure the backend server is running on port 5001.'
          : 'Registration failed. Please check your inputs and try again.');

      setFeedback({
        type: 'error',
        message: msg,
      });
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: '100%',
    height: '52px',
    borderRadius: '8px',
    border: '1px solid #D1D5DB',
    backgroundColor: '#FFFFFF',
    padding: '0 1.25rem',
    fontSize: '0.95rem',
    color: '#111827',
    outline: 'none',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '0.785rem',
    fontWeight: 600,
    color: '#374151',
    marginBottom: '0.3rem',
  };

  return (
    <section
      id="register"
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
      {/* Background Parallax Image */}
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
          {/* Left Column: Brand Context */}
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
                Join the <br />
                <span style={{ fontStyle: 'italic', fontWeight: 400, color: '#f3eedf' }}>
                  Dormify
                </span>{' '}
                Community
              </h2>

              <p
                style={{
                  fontSize: '1.05rem',
                  lineHeight: 1.65,
                  color: '#E5E7EB',
                  marginTop: '1rem',
                  maxWidth: '520px',
                }}
              >
                Register to view room allocations, pay rent dues securely, track food menu schedules, book visitors, and submit maintenance tickets directly to hostel administration.
              </p>
            </div>

            {/* Advisory Contact Points */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <MapPin size={18} color="#f3eedf" />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#D1D5DB' }}>Hostel Office</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500, color: '#FFFFFF' }}>Dormify Campus • Block A & B</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Phone size={18} color="#f3eedf" />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#D1D5DB' }}>Warden Helpdesk</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500, color: '#FFFFFF' }}>+91 98765 43210</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Clock size={18} color="#f3eedf" />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#D1D5DB' }}>Check-in Hours</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500, color: '#FFFFFF' }}>Daily 08:00 AM – 10:00 PM</div>
                </div>
              </div>
            </div>

           
          </div>

          {/* Right Column: Glassmorphic Card */}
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
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.35)',
            }}
          >
            {/* Header */}
            <div style={{ marginBottom: '1.5rem' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.15em',
                  color: '#202020',
                  fontWeight: 600,
                }}
              >
                Registration
              </span>
              <h3
                className="font-serif"
                style={{
                  fontSize: 'clamp(2rem, 3.5vw, 2.75rem)',
                  fontWeight: 500,
                  color: '#111827',
                  margin: '0.35rem 0 0.5rem 0',
                }}
              >
                Create Account
              </h3>
              <p style={{ fontSize: '0.925rem', color: '#4B5563', lineHeight: 1.5 }}>
                Fill in your details below to create your resident account.
              </p>
              <div
                style={{
                  marginTop: '0.75rem',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  backgroundColor: '#FEF3C7',
                  border: '1px solid #F59E0B',
                  fontSize: '0.785rem',
                  color: '#78350F',
                  lineHeight: 1.45,
                }}
              >
                <strong style={{ color: '#451A03' }}>Notice for Staff:</strong> Staff accounts can only be created by the hostel administrator. If you are a staff member, please obtain your login credentials from the admin.
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={labelStyle}>
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={labelStyle}>
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="resident@dormify.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>
                    Phone Number *
                  </label>
                  <div
                    ref={countryDropdownRef}
                    style={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      width: '100%',
                      height: '52px',
                      borderRadius: '8px',
                      border: '1px solid #D1D5DB',
                      backgroundColor: '#FFFFFF',
                    }}
                  >
                    <button
                      type="button"
                      aria-label="Select Country Code"
                      onClick={() => setShowCountryMenu((prev) => !prev)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        height: '100%',
                        padding: '0 0.7rem 0 0.85rem',
                        border: 'none',
                        borderRight: '1px solid #E5E7EB',
                        backgroundColor: 'transparent',
                        color: '#374151',
                        fontSize: '0.95rem',
                        fontWeight: 500,
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}
                    >
                      <CountryFlag iso={selectedCountry.iso} />
                      <span>{selectedCountry.code}</span>
                      <ChevronsUpDown size={14} color="#6B7280" />
                    </button>

                    {showCountryMenu && (
                      <div
                        style={{
                          position: 'absolute',
                          top: 'calc(100% + 4px)',
                          left: 0,
                          zIndex: 50,
                          minWidth: '220px',
                          maxHeight: '220px',
                          overflowY: 'auto',
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #D1D5DB',
                          borderRadius: '8px',
                          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.12)',
                          padding: '0.25rem',
                        }}
                      >
                        {COUNTRY_CODES.map((c) => {
                          const isSelected = c.code === formData.countryCode;
                          return (
                            <button
                              key={c.code}
                              type="button"
                              onClick={() => {
                                setFormData({ ...formData, countryCode: c.code });
                                setShowCountryMenu(false);
                              }}
                              style={{
                                width: '100%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.6rem',
                                padding: '0.5rem 0.65rem',
                                border: 'none',
                                borderRadius: '6px',
                                backgroundColor: isSelected ? '#F3F4F6' : 'transparent',
                                color: '#111827',
                                fontSize: '0.875rem',
                                cursor: 'pointer',
                                textAlign: 'left',
                              }}
                            >
                              <span style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                                <CountryFlag iso={c.iso} />
                                <span>{c.name}</span>
                              </span>
                              <span style={{ color: '#6B7280', fontWeight: 500 }}>{c.code}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <input
                      type="tel"
                      required
                      placeholder="Phone Number"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        height: '100%',
                        border: 'none',
                        backgroundColor: 'transparent',
                        padding: '0 1rem',
                        fontSize: '0.95rem',
                        color: '#111827',
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={labelStyle}>
                    Password *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      placeholder="••••••••"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      style={{ ...inputStyle, paddingRight: '3rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      style={{
                        position: 'absolute',
                        right: '0.85rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: '#4B5563',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '0.25rem',
                      }}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>
                    Confirm Password *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      placeholder="••••••••"
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      style={{ ...inputStyle, paddingRight: '3rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      style={{
                        position: 'absolute',
                        right: '0.85rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: '#4B5563',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '0.25rem',
                      }}
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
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
                    backgroundColor: feedback.type === 'success' ? '#ECFDF5' : '#FEF2F2',
                    border: `1px solid ${feedback.type === 'success' ? '#10B981' : '#EF4444'}`,
                    color: feedback.type === 'success' ? '#065F46' : '#991B1B',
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
                {loading ? 'Registering Account...' : 'Create Account'}
              </button>
            </form>

            {/* Footer Card Row */}
            <div
              style={{
                marginTop: '1.5rem',
                paddingTop: '1.25rem',
                borderTop: '1px solid #E5E7EB',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <p style={{ fontSize: '0.875rem', color: '#374151' }}>
                Already have an account?
              </p>

              <Link
                to="/login"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  backgroundColor: '#202020',
                  padding: '0.5rem 1.1rem',
                  borderRadius: '9999px',
                  fontSize: '0.825rem',
                  fontWeight: 500,
                  color: '#ffffff',
                  textDecoration: 'none',
                  transition: 'background-color 0.2s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#333333')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#202020')}
              >
                <span>Sign In</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

