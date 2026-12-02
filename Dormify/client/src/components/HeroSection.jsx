import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { dashboard } from '../services/api';
import { useAuth } from '../context/AuthContext';

const HERO_SLIDES = [
  {
    line1: 'Your Home Away',
    line2: 'Made Comfortable',
    desc: 'Modern hostel accommodations with transparent room allocations, mess meal tracking, digital rent payments, and 24/7 dedicated resident support.',
  },
  {
    line1: 'A Place to Call Home',
    line2: 'Comfort in Every Corner',
    desc: 'Thoughtfully designed living spaces tailored for quiet study, restful sleep, and effortless daily comfort with all-inclusive premium amenities.',
  },
  {
    line1: 'Your Stay, Your Comfort',
    line2: 'Feel at Home, Wherever You Are',
    desc: 'Experience frictionless living with instant digital rent payments, chef-curated dining schedules, and prompt on-demand housekeeping.',
  },
  {
    line1: 'Where Comfort Meets Belonging',
    line2: 'A Home Beyond Home',
    desc: 'Join a vibrant student community protected by smart digital gate security, dedicated hostel wardens, and round-the-clock resident care.',
  },
];

export default function HeroSection({ onBookTour }) {
  const scrollWrapperRef = useRef(null);
  const videoRef = useRef(null);
  const videoTransformRef = useRef(null);
  const cursorPillRef = useRef(null);
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [isHovered, setIsHovered] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [stats, setStats] = useState({ totalResidents: 0, availableBeds: 0 });

  // Divide the 300vh scroll progress into 4 storytelling title milestones
  const activeTitleIndex = Math.min(
    HERO_SLIDES.length - 1,
    Math.floor(scrollProgress * HERO_SLIDES.length)
  );

  // Smooth active slide state transition without ghost layout expansion
  const [slideState, setSlideState] = useState({
    index: 0,
    status: 'entered',
    direction: 'down',
  });

  useEffect(() => {
    if (activeTitleIndex !== slideState.index) {
      const dir = activeTitleIndex > slideState.index ? 'down' : 'up';
      setSlideState((prev) => ({ ...prev, status: 'exiting', direction: dir }));

      const timer = setTimeout(() => {
        setSlideState({ index: activeTitleIndex, status: 'entering', direction: dir });
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setSlideState({ index: activeTitleIndex, status: 'entered', direction: dir });
          });
        });
      }, 180);

      return () => clearTimeout(timer);
    }
  }, [activeTitleIndex, slideState.index]);

  const currentSlide = HERO_SLIDES[slideState.index] || HERO_SLIDES[0];

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = isAdmin ? await dashboard.getAdmin() : await dashboard.getResident();
        const data = res.data?.data || res.data || {};
        const s = data.stats || data;
        setStats({
          totalResidents: s.totalResidents || 0,
          availableBeds: s.availableBeds || 0,
        });
      } catch (err) {
        setStats({ totalResidents: 0, availableBeds: 0 });
      }
    };
    fetchStats();
  }, [isAdmin]);

  // Smooth lerp coordinates for cursor tracking and scroll-scrubbed video time
  const animState = useRef({
    targetX: 0,
    targetY: 0,
    currentX: 0,
    currentY: 0,
    rawClientX: 0,
    rawClientY: 0,
    targetVideoTime: 0,
    currentVideoTime: 0,
  });

  // 1. Initial video setup: Ensure video is PAUSED initially and preloaded
  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.currentTime = 0;

      const handleLoadedMetadata = () => {
        if (video.duration && !isNaN(video.duration)) {
          setVideoDuration(video.duration);
        }
        video.pause();
        video.currentTime = 0;
      };

      video.addEventListener('loadedmetadata', handleLoadedMetadata);
      if (video.readyState >= 1) {
        handleLoadedMetadata();
      }

      return () => video.removeEventListener('loadedmetadata', handleLoadedMetadata);
    }
  }, []);

  // 2. Smooth 60fps Animation Loop:
  useEffect(() => {
    let animId;

    const render = () => {
      const state = animState.current;

      // Cursor 3D lerp
      const cursorLerp = 0.075;
      state.currentX += (state.targetX - state.currentX) * cursorLerp;
      state.currentY += (state.targetY - state.currentY) * cursorLerp;

      if (videoTransformRef.current) {
        const transX = state.currentX * -45;
        const transY = state.currentY * -32;
        const rotY = state.currentX * 3.8;
        const rotX = -state.currentY * 3.8;

        videoTransformRef.current.style.transform = `perspective(1200px) translate3d(${transX}px, ${transY}px, 0) scale(1.14) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
      }

      // Cursor badge follower
      if (cursorPillRef.current && isHovered) {
        cursorPillRef.current.style.transform = `translate3d(${state.rawClientX}px, ${state.rawClientY}px, 0) translate(-50%, -50%)`;
      }

      // Smooth scroll-driven video scrub (video only moves when scrolling)
      const video = videoRef.current;
      if (video && video.duration && !isNaN(video.duration)) {
        const timeDiff = state.targetVideoTime - state.currentVideoTime;
        if (Math.abs(timeDiff) > 0.005) {
          state.currentVideoTime += timeDiff * 0.12;
          video.currentTime = state.currentVideoTime;
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [isHovered]);

  // 3. Scroll Listener: Video moves strictly with scroll progress
  useEffect(() => {
    const handleScroll = () => {
      if (!scrollWrapperRef.current) return;
      const rect = scrollWrapperRef.current.getBoundingClientRect();
      const totalScrollable = rect.height - window.innerHeight;

      if (totalScrollable > 0) {
        const scrolled = -rect.top;
        const progress = Math.min(Math.max(scrolled / totalScrollable, 0), 1);
        setScrollProgress(progress);

        const video = videoRef.current;
        if (video && video.duration && !isNaN(video.duration)) {
          animState.current.targetVideoTime = progress * video.duration;
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // 4. Cursor movement tracking over hero viewport
  const handleMouseMove = useCallback((e) => {
    const normX = (e.clientX / window.innerWidth) * 2 - 1;
    const normY = (e.clientY / window.innerHeight) * 2 - 1;

    animState.current.targetX = normX;
    animState.current.targetY = normY;
    animState.current.rawClientX = e.clientX;
    animState.current.rawClientY = e.clientY;
  }, []);

  const handleMouseEnter = () => setIsHovered(true);
  const handleMouseLeave = () => {
    setIsHovered(false);
    animState.current.targetX = 0;
    animState.current.targetY = 0;
  };

  const clientAvatars = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&h=120&q=80',
    'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=120&h=120&q=80',
  ];

  const handleSubmitRequest = () => {
    if (onBookTour) {
      onBookTour();
    } else {
      navigate('/complaints');
    }
  };

  return (
    <div
      ref={scrollWrapperRef}
      id="hero-wrapper"
      style={{
        position: 'relative',
        height: '300vh',
        marginBottom: '4rem',
      }}
    >
      <section
        id="hero"
        aria-label="Hero section"
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{
          position: 'sticky',
          top: 0,
          height: '100vh',
          width: '100%',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-start',
          color: '#ffffff',
          cursor: isHovered ? 'crosshair' : 'default',
          paddingTop: 'clamp(5.5rem, 11vh, 8rem)',
          paddingBottom: '3.5rem',
          boxSizing: 'border-box',
        }}
      >
        {/* Background Video Layer: Paused initially, moves strictly when scrolling */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          <div
            ref={videoTransformRef}
            style={{
              position: 'absolute',
              inset: '-8%',
              width: '116%',
              height: '116%',
              willChange: 'transform',
              transformOrigin: 'center center',
            }}
          >
            <video
              ref={videoRef}
              src="https://storage.googleapis.com/webild/default/templates/marbella/hero/hero.mp4"
              muted
              playsInline
              preload="auto"
              autoPlay={false}
              loop={false}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          </div>

          {/* Webild Black Dimming Overlay */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.35)',
            }}
            aria-hidden="true"
          />

          {/* Webild Radial Blur Vignette */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: '150vw',
              height: '150vw',
              transform: 'translate(-50%, -50%)',
              backdropFilter: 'blur(3px)',
              WebkitBackdropFilter: 'blur(3px)',
              maskImage: 'radial-gradient(circle, black 20%, transparent 70%)',
              WebkitMaskImage: 'radial-gradient(circle, black 20%, transparent 70%)',
              pointerEvents: 'none',
            }}
            aria-hidden="true"
          />
        </div>

        {/* Hero Content */}
        <div
          className="w-content-width"
          style={{
            position: 'relative',
            zIndex: 10,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              width: '100%',
              maxWidth: '720px',
            }}
          >
            {/* Giant Title */}
            <h1
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: 'clamp(2.75rem, 6.2vw, 5.25rem)',
                lineHeight: 1.1,
                fontWeight: 600,
                color: '#ffffff',
                letterSpacing: '-0.025em',
                textShadow: '0 4px 20px rgba(0, 0, 0, 0.4)',
                margin: '0 0 0.5rem 0',
                wordBreak: 'break-word',
                overflowWrap: 'break-word',
                opacity: slideState.status === 'exiting' ? 0 : 1,
                transform: slideState.status === 'exiting'
                  ? slideState.direction === 'down' ? 'translateY(-16px)' : 'translateY(16px)'
                  : slideState.status === 'entering'
                  ? slideState.direction === 'down' ? 'translateY(16px)' : 'translateY(-16px)'
                  : 'translateY(0)',
                filter: slideState.status === 'entered' ? 'blur(0px)' : 'blur(4px)',
                transition: slideState.status === 'entering'
                  ? 'none'
                  : 'opacity 0.28s cubic-bezier(0.16, 1, 0.3, 1), transform 0.28s cubic-bezier(0.16, 1, 0.3, 1), filter 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
                willChange: 'opacity, transform, filter',
              }}
            >
              {currentSlide.line1} <br />
              <span style={{ fontWeight: 400, fontStyle: 'italic', color: '#f3eedf', display: 'block' }}>
                {currentSlide.line2}
              </span>
            </h1>

            {/* Description */}
            <p
              className="text-balance"
              style={{
                fontSize: 'clamp(1rem, 1.8vw, 1.25rem)',
                lineHeight: 1.5,
                color: 'rgba(255, 255, 255, 0.95)',
                textShadow: '0 2px 10px rgba(0, 0, 0, 0.5)',
                fontWeight: 400,
                maxWidth: '560px',
                margin: '0 0 1.5rem 0',
                opacity: slideState.status === 'exiting' ? 0 : 1,
                transform: slideState.status === 'exiting'
                  ? slideState.direction === 'down' ? 'translateY(-12px)' : 'translateY(12px)'
                  : slideState.status === 'entering'
                  ? slideState.direction === 'down' ? 'translateY(12px)' : 'translateY(-12px)'
                  : 'translateY(0)',
                filter: slideState.status === 'entered' ? 'blur(0px)' : 'blur(3px)',
                transition: slideState.status === 'entering'
                  ? 'none'
                  : 'opacity 0.28s cubic-bezier(0.16, 1, 0.3, 1) 0.04s, transform 0.28s cubic-bezier(0.16, 1, 0.3, 1) 0.04s, filter 0.28s cubic-bezier(0.16, 1, 0.3, 1) 0.04s',
                willChange: 'opacity, transform, filter',
              }}
            >
              {currentSlide.desc}
            </p>

            {/* Action Buttons */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginBottom: '1.25rem' }}>
              {/* <Link
                to="/rooms"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: '#1a1a1a',
                  color: '#faf8f5',
                  padding: '0.8rem 1.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  textDecoration: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.25s ease',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#333';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#1a1a1a';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                View Rooms
              </Link> */}

              {/* <button
                onClick={handleSubmitRequest}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: '#f0ece6',
                  color: '#1a1a1a',
                  padding: '0.8rem 1.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.25s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#e2dbd1';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#f0ece6';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
               >
                Submit Request
              </button> */}
            </div>

            {/* Avatars group - only visible on the first slide ("Your Home Away / Made Comfortable") */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                minHeight: '44px',
                opacity: slideState.index === 0 && slideState.status !== 'exiting' ? 1 : 0,
                transform: slideState.index === 0 && slideState.status === 'entered' ? 'translateY(0)' : 'translateY(8px)',
                pointerEvents: slideState.index === 0 ? 'auto' : 'none',
                transition: 'opacity 0.3s ease, transform 0.3s ease',
              }}
            >
              <div style={{ display: 'flex' }}>
                {clientAvatars.map((src, idx) => (
                  <img
                    key={idx}
                    src={src}
                    alt="Resident Avatar"
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '2px solid #ffffff',
                      marginLeft: idx > 0 ? '-10px' : '0',
                    }}
                  />
                ))}
              </div>
              <span style={{ fontSize: '0.85rem', color: '#faf8f5', textShadow: '0 2px 6px rgba(0,0,0,0.5)' }}>
                Trusted by {stats.totalResidents}+ Happy Residents
              </span>
            </div>
          </div>
        </div>

      </section>
    </div>
  );
}
