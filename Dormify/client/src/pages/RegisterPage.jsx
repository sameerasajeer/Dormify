import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Phone, User, AlertCircle, CheckCircle2, ShieldCheck, MapPin, Clock } from 'lucide-react';
import { auth } from '../services/api';

export default function RegisterPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'resident',
  });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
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
      await auth.register({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        role: 'resident',
      });
      setFeedback({
        type: 'success',
        message: 'Account registered successfully! Redirecting to login...',
      });
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (err.message && err.message.includes('Network Error')
          ? 'Cannot connect to Dormify server. Please check your network connection.'
          : 'Registration failed. Please check your inputs and try again.');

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
                  color: '#374151',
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
                  <MapPin size={18} color="#737373" />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#4B5563' }}>Hostel Office</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>Dormify Campus • Block A & B</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Phone size={18} color="#737373" />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#4B5563' }}>Warden Helpdesk</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>+91 98765 43210</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Clock size={18} color="#737373" />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#4B5563' }}>Check-in Hours</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>Daily 08:00 AM – 10:00 PM</div>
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
                  color: '#ffffff',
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
                  backgroundColor: 'rgba(201, 169, 110, 0.12)',
                  border: '1px solid rgba(201, 169, 110, 0.25)',
                  fontSize: '0.785rem',
                  color: '#e6cca0',
                  lineHeight: 1.45,
                }}
              >
                <strong style={{ color: '#ffffff' }}>Notice for Staff:</strong> Staff accounts can only be created by the hostel administrator. If you are a staff member, please obtain your login credentials from the admin.
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.3rem' }}>
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  style={{
                    width: '100%',
                    height: '52px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    padding: '0 1.25rem',
                    fontSize: '0.95rem',
                    color: '#ffffff',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.3rem' }}>
                    Email Address *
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
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      padding: '0 1.25rem',
                      fontSize: '0.95rem',
                      color: '#ffffff',
                      outline: 'none',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.3rem' }}>
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    style={{
                      width: '100%',
                      height: '52px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      padding: '0 1.25rem',
                      fontSize: '0.95rem',
                      color: '#ffffff',
                      outline: 'none',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.3rem' }}>
                    Password *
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
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      padding: '0 1.25rem',
                      fontSize: '0.95rem',
                      color: '#ffffff',
                      outline: 'none',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.3rem' }}>
                    Confirm Password *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    style={{
                      width: '100%',
                      height: '52px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      padding: '0 1.25rem',
                      fontSize: '0.95rem',
                      color: '#ffffff',
                      outline: 'none',
                    }}
                  />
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
                {loading ? 'Registering Account...' : 'Create Account'}
              </button>
            </form>

            {/* Footer Card Row */}
            <div
              style={{
                marginTop: '1.5rem',
                paddingTop: '1.25rem',
                borderTop: '1px solid rgba(255, 255, 255, 0.15)',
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
                <span>Sign In</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

