import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Compass,
  ShieldCheck,
  LayoutDashboard,
  LogOut,
  User,
  Bell,
  CreditCard,
  BedDouble,
  Users,
  Wrench,
  Utensils,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({
  onOpenInquiries,
  inquiryCount = 0,
  onOpenNotifications,
  unreadNoticesCount = 0,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token, logout, isAdmin, isResident, isStaff } = useAuth();
  const isLandingPage = location.pathname === '/';

  const getDashboardPath = () => {
    if (isAdmin) return '/admin/dashboard';
    if (isStaff) return '/staff/dashboard';
    if (isResident) return '/resident/dashboard';
    return '/';
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) setIsOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Build role-specific navigation links with rich icons
  let navLinks = [];
  if (!token) {
    navLinks = [
      { name: 'Home', href: '/', desc: 'Hostel Overview & Living Experience', icon: <Compass size={20} /> },
      { name: 'Sign In', href: '/login', desc: 'Resident & Staff Portal Access', icon: <LogIn size={20} /> },
      { name: 'Register', href: '/register', desc: 'New Resident Account Application', icon: <UserPlus size={20} /> },
    ];
  } else if (isAdmin) {
    navLinks = [
      { name: 'Dashboard', href: '/admin/dashboard', desc: 'Hostel Overview & Stats', icon: <LayoutDashboard size={20} /> },
      { name: 'Rooms & Beds', href: '/admin/rooms', desc: 'Room & Bed Allocations', icon: <BedDouble size={20} /> },
      { name: 'Residents', href: '/admin/residents', desc: 'Resident Profiles & Check-in', icon: <Users size={20} /> },
      { name: 'Payments & Fees', href: '/admin/payments', desc: 'Rent & Fee Records', icon: <CreditCard size={20} /> },
      { name: 'Complaints', href: '/admin/complaints', desc: 'Maintenance Queue & Assignments', icon: <Wrench size={20} /> },
      { name: 'Visitor Gate', href: '/admin/visitors', desc: 'Digital Security Log', icon: <ShieldCheck size={20} /> },
      { name: 'Notices', href: '/admin/notices', desc: 'Publish Announcements', icon: <Bell size={20} /> },
      { name: 'Mess & Food', href: '/admin/food', desc: 'Weekly Menus & Subscriptions', icon: <Utensils size={20} /> },
    ];
  } else if (isStaff) {
    navLinks = [
      { name: 'Dashboard', href: '/staff/dashboard', desc: 'Duty Desk & Assigned Tasks', icon: <LayoutDashboard size={20} /> },
      { name: 'Assigned Tasks', href: '/staff/complaints', desc: 'Maintenance Requests', icon: <Wrench size={20} /> },
      { name: 'Visitor Gate', href: '/staff/visitors', desc: 'Record Entry & Exit', icon: <ShieldCheck size={20} /> },
      { name: 'Rooms & Beds', href: '/staff/rooms', desc: 'Bed Availability (Read-only)', icon: <BedDouble size={20} /> },
      { name: 'Resident Directory', href: '/staff/residents', desc: 'Basic Contact Info', icon: <Users size={20} /> },
      { name: 'Notices', href: '/staff/notices', desc: 'Hostel Announcements', icon: <Bell size={20} /> },
      { name: 'Mess Menu', href: '/staff/food', desc: 'Daily Food Schedule', icon: <Utensils size={20} /> },
    ];
  } else if (user?.isPending) {
    navLinks = [
      { name: 'Dashboard', href: '/resident/dashboard', desc: 'Application Status (Waiting for Approval)', icon: <LayoutDashboard size={20} /> },
      { name: 'My Profile', href: '/profile', desc: 'View & Edit Personal Details', icon: <User size={20} /> },
    ];
  } else {
    // Active Resident
    navLinks = [
      { name: 'Dashboard', href: '/resident/dashboard', desc: 'Personal Resident Hub', icon: <LayoutDashboard size={20} /> },
      { name: 'My Room & Bed', href: '/resident/rooms', desc: 'Room Allocation & Amenities', icon: <BedDouble size={20} /> },
      { name: 'Rent & Dues', href: '/resident/payments', desc: 'Payment History & Receipts', icon: <CreditCard size={20} /> },
      { name: 'My Complaints', href: '/resident/complaints', desc: 'Maintenance & Service Requests', icon: <Wrench size={20} /> },
      { name: 'My Visitors', href: '/resident/visitors', desc: 'Pre-register Expected Guests', icon: <ShieldCheck size={20} /> },
      { name: 'Notices', href: '/resident/notices', desc: 'Hostel Announcements', icon: <Bell size={20} /> },
      { name: 'Mess & Dining', href: '/resident/food', desc: 'Weekly Menu & Subscriptions', icon: <Utensils size={20} /> },
    ];
  }

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
      <nav
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: '70px',
          zIndex: 1000,
          padding: '0 1.5rem',
          display: 'flex',
          alignItems: 'center',
          transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          backgroundColor: '#202020',
          borderBottom: '1px solid #3D3D3D',
          boxShadow: '0 2px 12px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {/* Left: Hamburger Toggle + Brand Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', position: 'relative' }}>
            {/* Hamburger Toggle */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle Navigation Menu"
              aria-expanded={isOpen}
              style={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                width: '40px',
                height: '40px',
                borderRadius: '8px',
                backgroundColor: '#202020',
                border: '1px solid #3D3D3D',
                cursor: 'pointer',
                padding: 0,
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#292929';
                e.currentTarget.style.borderColor = '#4A4A4A';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#202020';
                e.currentTarget.style.borderColor = '#3D3D3D';
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  width: '18px',
                  height: '2px',
                  backgroundColor: '#FFFFFF',
                  transition: 'all 0.25s ease',
                  transform: isOpen ? 'rotate(45deg)' : 'translateY(-4px)',
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  width: '18px',
                  height: '2px',
                  backgroundColor: '#FFFFFF',
                  transition: 'all 0.25s ease',
                  transform: isOpen ? 'rotate(-45deg)' : 'translateY(4px)',
                }}
              />
            </button>

            {/* Floating Dropdown Menu Card */}
            {isOpen && (
              <>
                {/* Transparent Backdrop to close on click outside */}
                <div
                  onClick={() => setIsOpen(false)}
                  style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 998,
                    cursor: 'default',
                  }}
                />

                {/* Dropdown Container */}
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 14px)',
                    left: 0,
                    width: '350px',
                    maxWidth: '92vw',
                    maxHeight: 'min(82vh, 520px)',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    boxShadow: '0 20px 45px rgba(0, 0, 0, 0.16), 0 4px 14px rgba(0, 0, 0, 0.06)',
                    border: '1px solid #E5E5E5',
                    zIndex: 999,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    animation: 'fadeIn 0.2s ease-out',
                  }}
                >
                  {/* Header Title */}
                  <div
                    style={{
                      padding: '1.1rem 1.25rem 0.65rem',
                      borderBottom: '1px solid #E5E5E5',
                    }}
                  >
                    <h3
                      style={{
                        margin: 0,
                        fontSize: '0.95rem',
                        fontWeight: 700,
                        color: '#202020',
                        letterSpacing: '-0.01em',
                      }}
                    >
                      {isAdmin
                        ? 'Admin Modules'
                        : isStaff
                        ? 'Staff Operations'
                        : isResident
                        ? 'Resident Services'
                        : 'Explore Dormify'}
                    </h3>
                  </div>

                  {/* Items List */}
                  <div
                    style={{
                      padding: '0.5rem',
                      overflowY: 'auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.2rem',
                    }}
                  >
                    {navLinks.map((item) => {
                      const isActive = location.pathname === item.href;
                      return (
                        <Link
                          key={item.name}
                          to={item.href}
                          onClick={() => setIsOpen(false)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.85rem',
                            padding: '0.65rem 0.75rem',
                            borderRadius: '8px',
                            textDecoration: 'none',
                            backgroundColor: isActive ? '#F5F5F3' : 'transparent',
                            transition: 'background-color 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            if (!isActive) e.currentTarget.style.backgroundColor = '#FAFAFA';
                          }}
                          onMouseLeave={(e) => {
                            if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                          }}
                        >
                          <div
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '8px',
                              backgroundColor: isActive ? '#202020' : '#F5F5F3',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: isActive ? '#FFFFFF' : '#737373',
                              flexShrink: 0,
                            }}
                          >
                            {item.icon}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: '0.875rem',
                                fontWeight: 600,
                                color: isActive ? '#202020' : '#404040',
                                lineHeight: 1.3,
                              }}
                            >
                              {item.name}
                            </div>
                            {item.desc && (
                              <div
                                style={{
                                  fontSize: '0.75rem',
                                  color: '#737373',
                                  marginTop: '2px',
                                  lineHeight: 1.3,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {item.desc}
                              </div>
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* Brand Logo (Reference Screenshot Style: Serif, Uppercase, Elevated Letter Spacing) */}
            <Link
              to={getDashboardPath()}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                textDecoration: 'none',
                color: '#FFFFFF',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.4rem',
                  fontWeight: 600,
                  letterSpacing: '0.22em',
                  textTransform: 'uppercase',
                  color: '#FFFFFF',
                }}
              >
                Dormify
              </span>
            </Link>
          </div>

          {/* Right Action Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {!token ? (
              <>
                <Link
                  to="/login"
                  className="btn-secondary"
                  style={{
                    padding: '0.55rem 1.25rem',
                    fontSize: '0.825rem',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    backgroundColor: '#FFFFFF',
                    color: '#202020',
                    border: '1px solid #E5E5E5',
                  }}
                  title="Sign in to your Dormify account"
                >
                  <span>Sign In</span>
                </Link>
                <Link
                  to="/register"
                  className="btn-primary"
                  style={{
                    padding: '0.55rem 1.25rem',
                    fontSize: '0.825rem',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    backgroundColor: '#202020',
                    color: '#FFFFFF',
                    border: '1px solid #3D3D3D',
                  }}
                >
                  <span>Register</span>
                </Link>
              </>
            ) : (
              <>
                {/* Notifications Button */}
                <button
                  type="button"
                  onClick={onOpenInquiries || onOpenNotifications}
                  style={{
                    position: 'relative',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '38px',
                    height: '38px',
                    borderRadius: '8px',
                    backgroundColor: '#292929',
                    border: '1px solid #3D3D3D',
                    color: '#FFFFFF',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#333333';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#292929';
                  }}
                  title={
                    (inquiryCount > 0 || unreadNoticesCount > 0)
                      ? `${inquiryCount || unreadNoticesCount} Notifications & Requests`
                      : 'Notifications & Requests'
                  }
                  aria-label="Notifications & Requests"
                >
                  <Bell size={18} />
                  {(inquiryCount > 0 || unreadNoticesCount > 0) && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '-3px',
                        right: '-3px',
                        backgroundColor: '#FFFFFF',
                        color: '#202020',
                        fontSize: '0.625rem',
                        fontWeight: 700,
                        minWidth: '17px',
                        height: '17px',
                        padding: '0 4px',
                        borderRadius: '999px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
                        lineHeight: 1,
                      }}
                    >
                      {(inquiryCount || unreadNoticesCount) > 99 ? '99+' : (inquiryCount || unreadNoticesCount)}
                    </span>
                  )}
                </button>

                {/* My Profile Icon Button */}
                <Link
                  to="/profile"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '38px',
                    height: '38px',
                    borderRadius: '8px',
                    backgroundColor: '#292929',
                    color: '#FFFFFF',
                    border: '1px solid #3D3D3D',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textDecoration: 'none',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#333333';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#292929';
                  }}
                  title="My Profile"
                  aria-label="My Profile"
                >
                  <User size={18} />
                </Link>

                {/* Logout Icon Button */}
                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '38px',
                    height: '38px',
                    borderRadius: '8px',
                    backgroundColor: '#292929',
                    border: '1px solid #3D3D3D',
                    color: '#FFFFFF',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#333333';
                    e.currentTarget.style.color = '#EF4444';
                    e.currentTarget.style.borderColor = '#EF4444';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#292929';
                    e.currentTarget.style.color = '#FFFFFF';
                    e.currentTarget.style.borderColor = '#3D3D3D';
                  }}
                  title="Logout"
                  aria-label="Logout"
                >
                  <LogOut size={17} />
                </button>
              </>
            )}
          </div>
        </div>
      </nav>
    </>
  );
}
