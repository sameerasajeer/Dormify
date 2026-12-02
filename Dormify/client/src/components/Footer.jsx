import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check } from 'lucide-react';

export default function Footer({ onCategoryClick }) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email) return;
    setSubscribed(true);
    setTimeout(() => {
      setEmail('');
      setSubscribed(false);
    }, 4000);
  };

  const columns = [
    {
      title: 'Management',
      items: [
        { label: 'Rooms & Beds', href: '/rooms' },
        { label: 'Residents', href: '/residents' },
        { label: 'Payments', href: '/payments' },
        { label: 'Staff', href: '/residents' },
      ],
    },
    {
      title: 'Services',
      items: [
        { label: 'Complaints', href: '/complaints' },
        { label: 'Maintenance', href: '/complaints' },
        { label: 'Food/Mess', href: '/food' },
        { label: 'Visitors', href: '/visitors' },
      ],
    },
    {
      title: 'Information',
      items: [
        { label: 'Notices', href: '/notices' },
        { label: 'Dashboard', href: '/' },
        { label: 'Profile', href: '/profile' },
        { label: 'Help', href: '/notices' },
      ],
    },
    {
      title: 'Legal',
      items: [
        { label: 'Privacy Policy', href: '#' },
        { label: 'Terms of Service', href: '#' },
        { label: 'Hostel Rules', href: '/notices' },
        { label: 'Contact Us', href: '/complaints' },
      ],
    },
  ];

  return (
    <footer
      style={{
        backgroundColor: '#121212',
        color: '#faf8f5',
        padding: '5rem 0 3rem 0',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="w-content-width" style={{ display: 'flex', flexDirection: 'column', gap: '4rem' }}>
        {/* Top Row: Newsletter Subscription */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            paddingBottom: '3.5rem',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          {/* Newsletter Box */}
          <div
            style={{
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'center',
              width: 'fit-content',
              maxWidth: '100%',
              margin: '0 auto',
              textAlign: 'center',
            }}
          >
            <h4
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '2rem',
                marginBottom: '0.5rem',
                color: '#ffffff',
                fontWeight: 600,
                textAlign: 'center',
              }}
            >
              Subscribe to Notices
            </h4>
            <p
              style={{
                fontSize: '0.925rem',
                color: 'rgba(250, 248, 245, 0.65)',
                marginBottom: '1.5rem',
                lineHeight: 1.6,
                textAlign: 'center',
              }}
            >
              Get notified about new announcements and hostel updates.
              <br />
              <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
                Receive real-time alerts on dining schedules, maintenance windows, and campus events directly to your inbox.
              </span>
            </p>

            <form
              onSubmit={handleSubscribe}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '0.75rem',
                width: '100%',
              }}
            >
              <input
                type="email"
                required
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  flex: '1 1 320px',
                  minWidth: 0,
                  padding: '0.85rem 1.4rem',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#ffffff',
                  fontSize: '0.925rem',
                  outline: 'none',
                  transition: 'border-color 0.2s ease',
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#3D3D3D';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                }}
              />
              <button
                type="submit"
                className="btn-gold"
                style={{
                  flex: '0 0 auto',
                  padding: '0.85rem 2.25rem',
                  fontSize: '0.925rem',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                }}
              >
                {subscribed ? (
                  <>
                    <Check size={18} /> Subscribed
                  </>
                ) : (
                  <>
                    Subscribe <ArrowUpRight size={16} />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Middle Row: Links Columns */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '2.5rem',
          }}
        >
          {columns.map((col, idx) => (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h5
                style={{
                  fontSize: '0.8rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.12em',
                  color: '#FFFFFF',
                  fontWeight: 600,
                }}
              >
                {col.title}
              </h5>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {col.items.map((item, i) => (
                  <Link
                    key={i}
                    to={item.href}
                    style={{
                      textDecoration: 'none',
                      color: 'rgba(250, 248, 245, 0.7)',
                      fontSize: '0.9rem',
                      transition: 'color 0.2s',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = '#FFFFFF')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(250, 248, 245, 0.7)')}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Row */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            paddingTop: '2rem',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            fontSize: '0.85rem',
            color: 'rgba(250, 248, 245, 0.5)',
          }}
        >
          <div>© 2026 Dormify. All rights reserved.</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ color: '#FFFFFF' }}>●</span>
            <span>Dormify Hostel, Block A & B</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
