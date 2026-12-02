import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { complaints } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CheckCircle2, AlertCircle, Mail, Phone, Clock, MapPin, ShieldCheck, LogIn } from 'lucide-react';

export default function ContactSection({ onInquirySuccess }) {
  const { token, user } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    category: 'electrical',
    title: '',
    description: '',
    priority: 'medium',
  });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      navigate('/login');
      return;
    }

    setLoading(true);
    setFeedback(null);

    try {
      const payload = {
        category: formData.category.toLowerCase(),
        title: formData.title.trim(),
        description: formData.description.trim(),
        priority: formData.priority.toLowerCase(),
      };
      const res = await complaints.create(payload);
      setFeedback({
        type: 'success',
        message: res.data?.message || 'Maintenance ticket created successfully. Our team will resolve it promptly.',
      });
      setFormData({
        category: 'electrical',
        title: '',
        description: '',
        priority: 'medium',
      });
      onInquirySuccess?.();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to submit maintenance ticket. Please make sure you are signed in.';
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
      id="contact"
      style={{
        position: 'relative',
        minHeight: '90vh',
        display: 'flex',
        alignItems: 'center',
        padding: '6rem 0',
        overflow: 'hidden',
        color: '#ffffff',
      }}
    >
      {/* Background Parallax Image matching Webild */}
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
                Submit a Complaint <br />
                <span style={{ fontStyle: 'italic', fontWeight: 400, color: '#f3eedf' }}>
                  or Request
                </span>
              </h2>

              <p
                style={{
                  fontSize: '1.05rem',
                  lineHeight: 1.65,
                  color: 'rgba(255, 255, 255, 0.8)',
                  marginTop: '1rem',
                  maxWidth: '520px',
                }}
              >
                Report maintenance issues, plumbing leaks, electrical repairs, Wi-Fi connectivity concerns, or dining feedback. Our dedicated facility technicians respond within hours.
              </p>
            </div>

            {/* Advisory Contact Points */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <MapPin size={18} color="#737373" />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'rgba(255,255,255,0.5)' }}>Hostel Address</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>Dormify Campus, Block A & Block B • Sector 14</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Phone size={18} color="#737373" />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'rgba(255,255,255,0.5)' }}>Admin Contact</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>+91 98765 43210 / Ext 101</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Mail size={18} color="#737373" />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'rgba(255,255,255,0.5)' }}>Support Email</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>support@dormify.com</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Clock size={18} color="#737373" />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'rgba(255,255,255,0.5)' }}>24/7 Support</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>On-duty caretaker & technician available around the clock</div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.825rem', color: '#202020', marginTop: '0.5rem' }}>
              <ShieldCheck size={16} />
              <span>All complaints tracked with timestamped service level guarantees</span>
            </div>
          </div>

          {/* Right Column: Glassmorphic Contact Card */}
          <div
            style={{
              width: '100%',
              maxWidth: '560px',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              borderRadius: '1.25rem',
              padding: 'clamp(2rem, 4vw, 3rem)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.35)',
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
                Maintenance & Care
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
                Maintenance Request
              </h3>
              <p style={{ fontSize: '0.925rem', color: 'rgba(255, 255, 255, 0.75)', lineHeight: 1.5 }}>
                Fill in the details below. Our technical supervisor will inspect your room and resolve the issue.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: 'rgba(255,255,255,0.7)', marginBottom: '0.35rem' }}>
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    style={{
                      width: '100%',
                      height: '52px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      backgroundColor: 'rgba(26, 26, 26, 0.85)',
                      padding: '0 1.25rem',
                      fontSize: '0.95rem',
                      color: '#ffffff',
                      outline: 'none',
                    }}
                  >
                    <option value="electrical">Electrical</option>
                    <option value="plumbing">Plumbing</option>
                    <option value="carpentry">Carpentry / Furniture</option>
                    <option value="cleaning">Housekeeping / Cleaning</option>
                    <option value="wifi">Wi-Fi & Internet</option>
                    <option value="food">Mess / Food</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: 'rgba(255,255,255,0.7)', marginBottom: '0.35rem' }}>
                    Priority *
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    style={{
                      width: '100%',
                      height: '52px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      backgroundColor: 'rgba(26, 26, 26, 0.85)',
                      padding: '0 1.25rem',
                      fontSize: '0.95rem',
                      color: '#ffffff',
                      outline: 'none',
                    }}
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                    <option value="emergency">Emergency</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: 'rgba(255,255,255,0.7)', marginBottom: '0.35rem' }}>
                  Issue Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AC cooling not functioning in Room 102"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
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
                <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: 'rgba(255,255,255,0.7)', marginBottom: '0.35rem' }}>
                  Detailed Description *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Describe what needs repair, specific location in the room, and when technician can visit..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{
                    width: '100%',
                    borderRadius: '8px',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    padding: '1rem 1.25rem',
                    fontSize: '0.95rem',
                    color: '#ffffff',
                    outline: 'none',
                    resize: 'none',
                    fontFamily: 'inherit',
                  }}
                />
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
                style={{
                  height: '52px',
                  borderRadius: '8px',
                  backgroundColor: '#faf8f5',
                  color: '#1a1a1a',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.25s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#eae4d9')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#faf8f5')}
              >
                {!token ? (
                  <>
                    <LogIn size={16} />
                    <span>Sign In to Submit Request</span>
                  </>
                ) : loading ? (
                  'Submitting Ticket...'
                ) : (
                  'Submit Maintenance Request'
                )}
              </button>
            </form>

            {/* Footer Card Row matching Webild */}
            <div
              style={{
                marginTop: '1.75rem',
                paddingTop: '1.5rem',
                borderTop: '1px solid rgba(255, 255, 255, 0.15)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <p style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>
                Urgent issue? Contact hostel warden desk directly.
              </p>

              <a
                href="tel:+919876543210"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                  backdropFilter: 'blur(8px)',
                  padding: '0.4rem 0.9rem',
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
                <Phone size={14} color="#737373" />
                <span>Call Warden</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
