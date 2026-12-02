import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import HeroSection from '../components/HeroSection';
import AboutSection from '../components/AboutSection';
import { BedDouble, CreditCard, Wrench, Users, Bell, Utensils, ArrowRight, ShieldCheck, CheckCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import RegisterPage from './RegisterPage';

export default function LandingPage({ onSelectProperty }) {
  const scrollContainerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = useCallback(() => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 10);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10);
    }
  }, []);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      checkScroll();
      el.addEventListener('scroll', checkScroll, { passive: true });
      window.addEventListener('resize', checkScroll);
      return () => {
        el.removeEventListener('scroll', checkScroll);
        window.removeEventListener('resize', checkScroll);
      };
    }
  }, [checkScroll]);

  const handleScrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -370, behavior: 'smooth' });
    }
  };

  const handleScrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 370, behavior: 'smooth' });
    }
  };
  const features = [
    {
      icon: <BedDouble size={26} color="#202020" />,
      title: 'Smart Room & Bed Allocation',
      desc: 'Real-time room occupancy, floor plans, air conditioning, and bed-level tracking with seamless digital check-in.'
    },
    {
      icon: <CreditCard size={26} color="#202020" />,
      title: 'Rent & Fee Management',
      desc: 'Transparent automated dues reports, monthly rent schedules, and instant digital payment receipts with audit history.'
    },
    {
      icon: <Wrench size={26} color="#202020" />,
      title: 'Maintenance & Complaints',
      desc: 'Submit electrical, plumbing, and housekeeping requests with priority tagging and staff resolution tracking.'
    },
    {
      icon: <Users size={26} color="#202020" />,
      title: 'Digital Visitor Logs',
      desc: 'Pre-register expected guests, record digital gate entry and exit timestamps, and ensure 24/7 campus security.'
    },
    {
      icon: <Bell size={26} color="#202020" />,
      title: 'Hostel Notice Board',
      desc: 'Stay informed with priority administrative announcements, event notices, Wi-Fi upgrades, and holiday schedules.'
    },
    {
      icon: <Utensils size={26} color="#202020" />,
      title: 'Weekly Mess & Dining',
      desc: 'Access curated 7-day breakfast, lunch, and dinner menus, manage meal subscriptions, and submit direct food feedback.'
    }
  ];

  return (
    <div style={{ paddingBottom: '5rem' }}>
      {/* Hero Section */}
      <HeroSection onBookTour={() => {
        const el = document.getElementById('features');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }} />

      {/* Key Features Overview Section */}
      <section id="features" style={{ padding: '6rem 0', backgroundColor: '#141414', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="w-content-width">
          {/* Header */}
          <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 3.5rem auto' }}>
            <h2 className="font-serif" style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', color: '#ffffff', marginBottom: '1rem', fontWeight: 500 }}>
              Engineered for Modern Living & Seamless Administration
            </h2>
            <p style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '1.05rem', lineHeight: 1.6 }}>
              Dormify provides role-based workspaces for hostel administrators, on-ground staff, and residents. Everything from fee receipts to mess schedules is unified in one luxury portal.
            </p>
          </div>

          {/* Scoped CSS to hide horizontal scrollbar across all browsers while preserving scrollability */}
          <style>{`
            .hide-horizontal-scrollbar::-webkit-scrollbar {
              display: none;
              width: 0;
              height: 0;
            }
            .hide-horizontal-scrollbar {
              -ms-overflow-style: none;
              scrollbar-width: none;
            }
          `}</style>

          {/* Feature Cards Horizontal Scroll Row with Left & Right Nav Buttons */}
          <div style={{ position: 'relative' }}>
            {/* Left Scroll Button */}
            <button
              onClick={handleScrollLeft}
              aria-label="Scroll left"
              disabled={!canScrollLeft}
              style={{
                position: 'absolute',
                left: '-22px',
                top: '50%',
                transform: 'translateY(-50%)',
                zIndex: 10,
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                backgroundColor: '#ffffff',
                color: '#141414',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 6px 20px rgba(0, 0, 0, 0.45)',
                cursor: canScrollLeft ? 'pointer' : 'default',
                opacity: canScrollLeft ? 1 : 0.2,
                transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                pointerEvents: canScrollLeft ? 'auto' : 'none',
              }}
              onMouseEnter={(e) => {
                if (canScrollLeft) {
                  e.currentTarget.style.transform = 'translateY(-50%) scale(1.12)';
                  e.currentTarget.style.backgroundColor = '#faf8f5';
                  e.currentTarget.style.boxShadow = '0 8px 24px rgba(201, 169, 110, 0.35)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(-50%) scale(1)';
                e.currentTarget.style.backgroundColor = '#ffffff';
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.45)';
              }}
            >
              <ChevronLeft size={24} strokeWidth={3} />
            </button>

            {/* Feature Cards Horizontal Scroll Row */}
            <div
              ref={scrollContainerRef}
              className="hide-horizontal-scrollbar"
              style={{
                display: 'flex',
                flexDirection: 'row',
                flexWrap: 'nowrap',
                overflowX: 'auto',
                overflowY: 'hidden',
                gap: '1.75rem',
                padding: '0.5rem 0.25rem 1rem 0.25rem',
                scrollSnapType: 'x mandatory',
                WebkitOverflowScrolling: 'touch',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
              }}
            >
              {features.map((feat, idx) => (
                <div
                  key={idx}
                  style={{
                    flex: '0 0 340px',
                    minWidth: '320px',
                    maxWidth: '360px',
                    scrollSnapAlign: 'start',
                    backgroundColor: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid rgba(255, 255, 255, 0.09)',
                    borderRadius: '1rem',
                    padding: '2rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                    transition: 'transform 0.25s ease, border-color 0.25s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.borderColor = 'rgba(201, 169, 110, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.09)';
                  }}
                >
                  <div style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(201, 169, 110, 0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {feat.icon}
                  </div>
                  <h3 style={{ fontSize: '1.2rem', color: '#ffffff', fontWeight: 600 }}>
                    {feat.title}
                  </h3>
                  <p style={{ color: 'rgba(255, 255, 255, 0.65)', fontSize: '0.925rem', lineHeight: 1.6, flexGrow: 1 }}>
                    {feat.desc}
                  </p>
                </div>
              ))}
            </div>

            {/* Right Scroll Button */}
            <button
              onClick={handleScrollRight}
              aria-label="Scroll right"
              disabled={!canScrollRight}
              style={{
                position: 'absolute',
                right: '-22px',
                top: '50%',
                transform: 'translateY(-50%)',
                zIndex: 10,
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                backgroundColor: '#ffffff',
                color: '#141414',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 6px 20px rgba(0, 0, 0, 0.45)',
                cursor: canScrollRight ? 'pointer' : 'default',
                opacity: canScrollRight ? 1 : 0.2,
                transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                pointerEvents: canScrollRight ? 'auto' : 'none',
              }}
              onMouseEnter={(e) => {
                if (canScrollRight) {
                  e.currentTarget.style.transform = 'translateY(-50%) scale(1.12)';
                  e.currentTarget.style.backgroundColor = '#faf8f5';
                  e.currentTarget.style.boxShadow = '0 8px 24px rgba(201, 169, 110, 0.35)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(-50%) scale(1)';
                e.currentTarget.style.backgroundColor = '#ffffff';
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.45)';
              }}
            >
              <ChevronRight size={24} strokeWidth={3} />
            </button>
          </div>

         
        </div>
      </section>

      {/* About Section */}
      <AboutSection onBookTour={() => {
        const el = document.getElementById('features');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }} />

      {/* Maintenance & Support Request Form */}
      <RegisterPage/>
    </div>
  );
}

