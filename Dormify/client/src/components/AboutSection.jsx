import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { dashboard } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AboutSection({ onBookTour }) {
  const sectionRef = useRef(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const { isAdmin } = useAuth();
  const [statsData, setStatsData] = useState({
    totalResidents: '0',
    availableBeds: '0',
    activeStaff: '0',
    resolvedIssues: '0',
  });

  const headline = 'Where Comfort Meets Community Every Day.';
  const words = headline.split(' ');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = isAdmin ? await dashboard.getAdmin() : await dashboard.getResident();
        const d = res.data?.data || res.data || {};
        const s = d.stats || d;
        setStatsData({
          totalResidents: s.totalResidents !== undefined ? `${s.totalResidents}` : '0',
          availableBeds: s.availableBeds !== undefined ? `${s.availableBeds}` : '0',
          activeStaff: s.activeStaff !== undefined ? `${s.activeStaff}` : '0',
          resolvedIssues: s.resolvedComplaints !== undefined ? `${s.resolvedComplaints}` : '0',
        });
      } catch (err) {
        setStatsData({
          totalResidents: '0',
          availableBeds: '0',
          activeStaff: '0',
          resolvedIssues: '0',
        });
      }
    };
    fetchStats();
  }, [isAdmin]);

  useEffect(() => {
    const handleScroll = () => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      const progress = Math.min(Math.max((windowHeight - rect.top) / (windowHeight + rect.height * 0.5), 0), 1);
      setScrollProgress(progress);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const stats = [
    { value: statsData.totalResidents, label: 'Total Residents' },
    { value: statsData.availableBeds, label: 'Available Beds' },
    { value: statsData.activeStaff, label: 'Active Staff' },
    { value: statsData.resolvedIssues, label: 'Resolved Issues' },
  ];

  return (
    <section
      id="about"
      ref={sectionRef}
      style={{
        padding: '7rem 0',
        backgroundColor: 'var(--background)',
        color: 'var(--foreground)',
      }}
    >
      <div className="w-content-width" style={{ display: 'flex', flexDirection: 'column', gap: '3.5rem' }}>
        {/* Section Header */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '1.25rem' }}>
          

          {/* Interactive Text Fill Headline */}
          <h2
            className="font-serif text-balance"
            style={{
              fontSize: 'clamp(2.5rem, 5.5vw, 4.75rem)',
              fontWeight: 500,
              lineHeight: 1.15,
              maxWidth: '960px',
              letterSpacing: '-0.02em',
            }}
          >
            {words.map((word, i) => {
              const wordProgress = (i + 1) / words.length;
              const isFilled = scrollProgress >= wordProgress * 0.65;
              return (
                <span
                  key={i}
                  style={{
                    display: 'inline-block',
                    marginRight: '0.3em',
                    transition: 'color 0.4s ease, opacity 0.4s ease',
                    color: isFilled ? '#1a1a1a' : 'rgba(26, 26, 26, 0.22)',
                  }}
                >
                  {word}
                </span>
              );
            })}
          </h2>

          <p
            className="text-balance"
            style={{
              fontSize: '1.15rem',
              lineHeight: 1.7,
              color: 'rgba(26, 26, 26, 0.7)',
              maxWidth: '720px',
            }}
          >
            Dormify provides a seamless, modern residential living experience for students and working professionals.
            From fully furnished rooms and round-the-clock security to nutritious meal plans and instant maintenance resolution,
            everything is managed effortlessly.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '1rem', marginTop: '0.5rem' }}>
            <Link to="/rooms" className="btn-primary" style={{ textDecoration: 'none' }}>
              View All Rooms
            </Link>
            <Link to="/complaints" className="btn-secondary" style={{ textDecoration: 'none' }}>
              Contact Admin
            </Link>
          </div>
        </div>

        {/* Large Statement Image */}
        <div
          style={{
            position: 'relative',
            borderRadius: '1.25rem',
            overflow: 'hidden',
            aspectRatio: '16/9',
            maxHeight: '620px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)',
          }}
        >
          <img
            src="https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1920&q=80"
            alt="Modern Hostel Facilities"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, transparent 60%, rgba(0, 0, 0, 0.65) 100%)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '2rem',
              left: '2rem',
              right: '2rem',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              color: '#ffffff',
            }}
          >
            <div>
              <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: '#A3A3A3' }}>
                Modern Facilities
              </span>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.75rem', fontWeight: 500 }}>
                Block A & Block B, Dormify Hostel
              </h3>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
