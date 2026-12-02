import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { complaints, notices } from './services/api';
import { getStoredReadNoticeIds } from './utils/noticeTracker';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LoadingScreen from './components/LoadingScreen';
import PropertyModal from './components/PropertyModal';
import InquiriesDrawer from './components/InquiriesDrawer';
import NotificationsModal from './components/NotificationsModal';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import RoomsPage from './pages/RoomsPage';
import ResidentsPage from './pages/ResidentsPage';
import PaymentsPage from './pages/PaymentsPage';
import ComplaintsPage from './pages/ComplaintsPage';
import VisitorsPage from './pages/VisitorsPage';
import NoticesPage from './pages/NoticesPage';
import FoodPage from './pages/FoodPage';
import ProfilePage from './pages/ProfilePage';

// 1. Protected Route: Requires authenticated token
export function ProtectedRoute({ children }) {
  const { user, token, loading } = useAuth();
  const location = useLocation();

  if (loading) return null;

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Pending unallocated resident: only allowed on /resident/dashboard and /profile
  if (user?.role === 'resident' && user?.isPending) {
    const allowedForPending = ['/resident/dashboard', '/profile'];
    if (!allowedForPending.includes(location.pathname)) {
      return <Navigate to="/resident/dashboard" replace />;
    }
  }

  return children;
}

// 2. Role Route: Requires authenticated token AND matching role
export function RoleRoute({ children, allowedRoles }) {
  const { user, token, loading } = useAuth();
  const location = useLocation();

  if (loading) return null;

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Pending unallocated resident: only allowed on /resident/dashboard and /profile
  if (user?.role === 'resident' && user?.isPending) {
    const allowedForPending = ['/resident/dashboard', '/profile'];
    if (!allowedForPending.includes(location.pathname)) {
      return <Navigate to="/resident/dashboard" replace />;
    }
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    // Cross-role attempt blocked: redirect to user's authorized role dashboard
    const targetDashboard =
      user.role === 'admin'
        ? '/admin/dashboard'
        : user.role === 'staff'
        ? '/staff/dashboard'
        : '/resident/dashboard';
    return <Navigate to={targetDashboard} replace />;
  }

  return children;
}

// Root Route Helper: Shows Landing Page to public, redirects logged-in user to role dashboard
function RootRoute({ onSelectProperty }) {
  const { user, token, loading } = useAuth();

  if (loading) return null;

  if (token && user) {
    const roleDashboard =
      user.role === 'admin'
        ? '/admin/dashboard'
        : user.role === 'staff'
        ? '/staff/dashboard'
        : '/resident/dashboard';
    return <Navigate to={roleDashboard} replace />;
  }

  return <LandingPage onSelectProperty={onSelectProperty} />;
}

// Common Dashboard Redirect
function DashboardRedirect() {
  const { user, token, loading } = useAuth();

  if (loading) return null;

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const roleDashboard =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'staff'
      ? '/staff/dashboard'
      : '/resident/dashboard';

  return <Navigate to={roleDashboard} replace />;
}

function MainLayout({
  onOpenInquiries,
  inquiryCount,
  onOpenNotifications,
  unreadNoticesCount,
  selectedRoom,
  setSelectedRoom,
  onInquirySuccess,
  children,
}) {
  const location = useLocation();
  const isDashboardRoute =
    location.pathname === '/dashboard' ||
    location.pathname.startsWith('/admin/dashboard') ||
    location.pathname.startsWith('/staff/dashboard') ||
    location.pathname.startsWith('/resident/dashboard') ||
    location.pathname.includes('dashboard');

  return (
    <div className="relative min-h-screen bg-[var(--background)] text-[var(--foreground)] selection:bg-[#202020] selection:text-white">
      <Navbar
        onOpenInquiries={onOpenInquiries}
        inquiryCount={inquiryCount}
        onOpenNotifications={onOpenNotifications}
        unreadNoticesCount={unreadNoticesCount}
      />
      <main>{children}</main>
      {!isDashboardRoute && <Footer />}
      {selectedRoom && (
        <PropertyModal
          property={selectedRoom}
          onClose={() => setSelectedRoom(null)}
          onInquirySuccess={onInquirySuccess}
        />
      )}
    </div>
  );
}

function AppContent() {
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [isInquiriesOpen, setIsInquiriesOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [inquiryCount, setInquiryCount] = useState(0);
  const [unreadNoticesCount, setUnreadNoticesCount] = useState(0);
  const [toast, setToast] = useState(null);
  const { user, token } = useAuth();

  const refreshInquiryCount = async () => {
    if (!token) {
      setInquiryCount(0);
      setUnreadNoticesCount(0);
      return;
    }
    try {
      const readSet = getStoredReadNoticeIds(user);

      const [compRes, notRes] = await Promise.all([
        complaints.getAll().catch(() => ({ data: [] })),
        notices.getAll().catch(() => ({ data: [] })),
      ]);

      const cList = compRes.data?.data || compRes.data || [];
      const nList = notRes.data?.data || notRes.data || [];

      // Actionable complaints: pending or inProgress
      const pendingComplaintsCount = Array.isArray(cList)
        ? cList.filter((c) => c.status !== 'resolved').length
        : 0;

      // Unread notifications
      const unreadCount = Array.isArray(nList)
        ? nList.filter((n) => {
            const nid = String(n._id || n.id || '');
            if (!nid) return false;
            return !readSet.has(nid) && !n.isRead;
          }).length
        : 0;

      setUnreadNoticesCount(unreadCount);
      setInquiryCount(pendingComplaintsCount + unreadCount);
    } catch (err) {
      setInquiryCount(0);
      setUnreadNoticesCount(0);
    }
  };

  useEffect(() => {
    refreshInquiryCount();

    const handleRefresh = (e) => {
      if (e?.detail?.decrementNotice) {
        setUnreadNoticesCount((prev) => Math.max(0, prev - 1));
        setInquiryCount((prev) => Math.max(0, prev - 1));
      }
      setTimeout(() => {
        refreshInquiryCount();
      }, 50);
    };

    window.addEventListener('dormify:refresh-inquiries', handleRefresh);
    window.addEventListener('storage', () => refreshInquiryCount());
    return () => {
      window.removeEventListener('dormify:refresh-inquiries', handleRefresh);
      window.removeEventListener('storage', () => refreshInquiryCount());
    };
  }, [token, user?._id, user?.id]);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 4500);
  };

  const handleInquirySuccess = () => {
    refreshInquiryCount();
    showToast('✨ Thank you! Your request has been received by Dormify Administration.');
  };

  return (
    <>
      <LoadingScreen />

      <Routes>
        {/* Public Authentication Pages */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Main Application Layout with Navigation & Footer */}
        <Route
          path="/*"
          element={
            <MainLayout
              onOpenInquiries={() => setIsInquiriesOpen(true)}
              inquiryCount={inquiryCount}
              onOpenNotifications={() => setIsNotificationsOpen(true)}
              unreadNoticesCount={unreadNoticesCount}
              selectedRoom={selectedRoom}
              setSelectedRoom={setSelectedRoom}
              onInquirySuccess={handleInquirySuccess}
            >
              <Routes>
                {/* 1. Root / Landing Page (Public to visitors, redirects if logged in) */}
                <Route path="/" element={<RootRoute onSelectProperty={setSelectedRoom} />} />

                {/* 2. Generic Dashboard Redirect */}
                <Route path="/dashboard" element={<DashboardRedirect />} />

                {/* 3. Role-specific Dashboard Routes */}
                <Route
                  path="/admin/dashboard"
                  element={
                    <RoleRoute allowedRoles={['admin']}>
                      <DashboardPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/staff/dashboard"
                  element={
                    <RoleRoute allowedRoles={['staff']}>
                      <DashboardPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/resident/dashboard"
                  element={
                    <RoleRoute allowedRoles={['resident']}>
                      <DashboardPage />
                    </RoleRoute>
                  }
                />

                {/* 4. Admin Role Modules */}
                <Route
                  path="/admin/rooms"
                  element={
                    <RoleRoute allowedRoles={['admin']}>
                      <RoomsPage
                        onSelectProperty={(r) => setSelectedRoom(r)}
                        onBookViewing={(r) => setSelectedRoom(r)}
                      />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/residents"
                  element={
                    <RoleRoute allowedRoles={['admin']}>
                      <ResidentsPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/payments"
                  element={
                    <RoleRoute allowedRoles={['admin']}>
                      <PaymentsPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/complaints"
                  element={
                    <RoleRoute allowedRoles={['admin']}>
                      <ComplaintsPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/visitors"
                  element={
                    <RoleRoute allowedRoles={['admin']}>
                      <VisitorsPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/notices"
                  element={
                    <RoleRoute allowedRoles={['admin']}>
                      <NoticesPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/food"
                  element={
                    <RoleRoute allowedRoles={['admin']}>
                      <FoodPage />
                    </RoleRoute>
                  }
                />

                {/* 5. Staff Role Modules */}
                <Route
                  path="/staff/complaints"
                  element={
                    <RoleRoute allowedRoles={['staff']}>
                      <ComplaintsPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/staff/visitors"
                  element={
                    <RoleRoute allowedRoles={['staff']}>
                      <VisitorsPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/staff/rooms"
                  element={
                    <RoleRoute allowedRoles={['staff']}>
                      <RoomsPage
                        onSelectProperty={(r) => setSelectedRoom(r)}
                        onBookViewing={(r) => setSelectedRoom(r)}
                      />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/staff/residents"
                  element={
                    <RoleRoute allowedRoles={['staff']}>
                      <ResidentsPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/staff/notices"
                  element={
                    <RoleRoute allowedRoles={['staff']}>
                      <NoticesPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/staff/food"
                  element={
                    <RoleRoute allowedRoles={['staff']}>
                      <FoodPage />
                    </RoleRoute>
                  }
                />

                {/* 6. Resident Role Modules */}
                <Route
                  path="/resident/rooms"
                  element={
                    <RoleRoute allowedRoles={['resident']}>
                      <RoomsPage
                        onSelectProperty={(r) => setSelectedRoom(r)}
                        onBookViewing={(r) => setSelectedRoom(r)}
                      />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/resident/payments"
                  element={
                    <RoleRoute allowedRoles={['resident']}>
                      <PaymentsPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/resident/complaints"
                  element={
                    <RoleRoute allowedRoles={['resident']}>
                      <ComplaintsPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/resident/visitors"
                  element={
                    <RoleRoute allowedRoles={['resident']}>
                      <VisitorsPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/resident/notices"
                  element={
                    <RoleRoute allowedRoles={['resident']}>
                      <NoticesPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/resident/food"
                  element={
                    <RoleRoute allowedRoles={['resident']}>
                      <FoodPage />
                    </RoleRoute>
                  }
                />

                {/* 7. General Protected URLs with Role Guards */}
                <Route
                  path="/rooms"
                  element={
                    <ProtectedRoute>
                      <RoomsPage
                        onSelectProperty={(r) => setSelectedRoom(r)}
                        onBookViewing={(r) => setSelectedRoom(r)}
                      />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/residents"
                  element={
                    <RoleRoute allowedRoles={['admin', 'staff']}>
                      <ResidentsPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/payments"
                  element={
                    <RoleRoute allowedRoles={['admin', 'resident']}>
                      <PaymentsPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/complaints"
                  element={
                    <ProtectedRoute>
                      <ComplaintsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/visitors"
                  element={
                    <ProtectedRoute>
                      <VisitorsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/notices"
                  element={
                    <ProtectedRoute>
                      <NoticesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/food"
                  element={
                    <ProtectedRoute>
                      <FoodPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />

                {/* 8. Fallback: unauthenticated -> login, authenticated -> role dashboard */}
                <Route path="*" element={<DashboardRedirect />} />
              </Routes>
            </MainLayout>
          }
        />
      </Routes>

      {/* Slide Drawer for Requests & Management */}
      <InquiriesDrawer
        isOpen={isInquiriesOpen}
        onClose={() => setIsInquiriesOpen(false)}
      />

      {/* Global Notifications & Circulars Modal */}
      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: '2rem',
            right: '2rem',
            zIndex: 2000,
            backgroundColor: '#202020',
            color: '#FFFFFF',
            padding: '1rem 1.5rem',
            borderRadius: '999px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            border: '1px solid #3D3D3D',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            fontSize: '0.9rem',
            fontWeight: 500,
            animation: 'fadeIn 0.3s ease-out',
          }}
        >
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}
