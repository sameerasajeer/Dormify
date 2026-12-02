import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Users,
  Search,
  Filter,
  RefreshCw,
  Phone,
  Mail,
  Home,
  MapPin,
  Calendar,
  ShieldCheck,
  UserCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  School,
  User,
  HeartHandshake,
  Check,
  Ban,
  LogOut
} from 'lucide-react';
import { residents, users } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ResidentsDirectoryModal({ isOpen, onClose }) {
  const { user, isAdmin } = useAuth();
  const [residentsList, setResidentsList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedResident, setSelectedResident] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState(null);

  const formatEmergencyContact = (contact) => {
    if (!contact) return '';
    if (typeof contact === 'string') return contact.trim();
    if (typeof contact === 'object') {
      const parts = [
        contact.name,
        contact.relation ? `(${contact.relation})` : '',
        contact.phone
      ].filter(Boolean);
      return parts.length ? parts.join(' ') : '';
    }
    return '';
  };

  const getGuardianName = (res) => {
    if (!res) return '';
    if (res.guardianName) return String(res.guardianName).trim();
    if (typeof res.emergencyContact === 'object' && res.emergencyContact?.name) {
      return String(res.emergencyContact.name).trim();
    }
    return '';
  };

  const fetchResidents = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await residents.getAll();
      const data = res?.data?.data || res?.data || [];
      setResidentsList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch residents:', err);
      setError(err.response?.data?.message || 'Failed to load residents roster.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchResidents();
      setSelectedResident(null);
      setStatusFeedback(null);
    }
  }, [isOpen]);

  const counts = useMemo(() => {
    const total = residentsList.length;
    let active = 0;
    let pending = 0;
    let checkedOut = 0;

    residentsList.forEach((r) => {
      const s = String(r.status || 'active').toLowerCase();
      if (s === 'active') active++;
      else if (s === 'pending') pending++;
      else if (s === 'checkedout' || s === 'checked out') checkedOut++;
    });

    return { total, active, pending, checkedOut };
  }, [residentsList]);

  const filteredResidents = useMemo(() => {
    return residentsList.filter((res) => {
      const s = String(res.status || 'active').toLowerCase();

      if (statusFilter === 'Active' && s !== 'active') return false;
      if (statusFilter === 'Pending' && s !== 'pending') return false;
      if (statusFilter === 'Checked Out' && s !== 'checkedout' && s !== 'checked out') return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();

      const name = String(res.name || '').toLowerCase();
      const email = String(res.email || '').toLowerCase();
      const phone = String(res.phone || '').toLowerCase();
      const room = String(res.roomNumber || res.roomId?.roomNumber || '').toLowerCase();
      const bed = String(res.bedNumber || '').toLowerCase();
      const college = String(res.collegeOrOrg || '').toLowerCase();
      const guardian = getGuardianName(res).toLowerCase();
      const emergency = formatEmergencyContact(res.emergencyContact).toLowerCase();

      return (
        name.includes(q) ||
        email.includes(q) ||
        phone.includes(q) ||
        room.includes(q) ||
        bed.includes(q) ||
        college.includes(q) ||
        guardian.includes(q) ||
        emergency.includes(q)
      );
    });
  }, [residentsList, statusFilter, searchQuery]);

  const handleApprove = async (resident) => {
    const resId = resident._id || resident.id;
    if (!resId) return;
    try {
      setActionLoading(true);
      await users.approve(resId);
      setStatusFeedback({ type: 'success', message: `${resident.name} has been approved as an active resident!` });
      await fetchResidents();
      if (selectedResident && (selectedResident._id === resId || selectedResident.id === resId)) {
        setSelectedResident((prev) => ({ ...prev, status: 'active' }));
      }
    } catch (err) {
      console.error('Approval failed:', err);
      setStatusFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to approve resident.' });
    } finally {
      setActionLoading(false);
      setTimeout(() => setStatusFeedback(null), 4000);
    }
  };

  const handleReject = async (resident) => {
    const resId = resident._id || resident.id;
    if (!resId) return;
    if (!window.confirm(`Are you sure you want to reject and cancel registration for ${resident.name}?`)) return;
    try {
      setActionLoading(true);
      await users.reject(resId);
      setStatusFeedback({ type: 'success', message: `Registration for ${resident.name} has been rejected.` });
      await fetchResidents();
      if (selectedResident && (selectedResident._id === resId || selectedResident.id === resId)) {
        setSelectedResident(null);
      }
    } catch (err) {
      console.error('Rejection failed:', err);
      setStatusFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to reject resident.' });
    } finally {
      setActionLoading(false);
      setTimeout(() => setStatusFeedback(null), 4000);
    }
  };

  const handleCheckOut = async (resident) => {
    const resId = resident._id || resident.id;
    if (!resId) return;
    if (!window.confirm(`Process official check-out for ${resident.name}? This will free up their bed allocation.`)) return;
    try {
      setActionLoading(true);
      await residents.checkOut(resId);
      setStatusFeedback({ type: 'success', message: `${resident.name} has been checked out successfully.` });
      await fetchResidents();
      if (selectedResident && (selectedResident._id === resId || selectedResident.id === resId)) {
        setSelectedResident((prev) => ({ ...prev, status: 'checkedOut' }));
      }
    } catch (err) {
      console.error('Check out failed:', err);
      setStatusFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to check out resident.' });
    } finally {
      setActionLoading(false);
      setTimeout(() => setStatusFeedback(null), 4000);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(23, 23, 23, 0.65)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.25rem',
        zIndex: 9999,
        overflowY: 'auto',
      }}
      onClick={onClose}
    >
      <div
        style={{
          position: 'relative',
          backgroundColor: '#FFFFFF',
          border: '1px solid #E5E5E5',
          borderRadius: '1.25rem',
          maxWidth: '940px',
          width: '100%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
          color: '#202020',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid #E5E5E5',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0) 100%)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                backgroundColor: '#F5F5F3',
                border: '1px solid #E5E5E5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <UserCheck size={22} color="#737373" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#202020', margin: 0 }}>
                  Residents Directory & Details
                </h3>
                <span
                  style={{
                    backgroundColor: '#F5F5F3',
                    color: '#202020',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '0.15rem 0.6rem',
                    borderRadius: '999px',
                    border: '1px solid #E5E5E5',
                  }}
                >
                  {counts.total} Total
                </span>
              </div>
              <p style={{ fontSize: '0.8rem', color: '#4B5563', margin: '0.2rem 0 0 0' }}>
                Live hostel directory with allocated rooms, bed assignments, and resident profiles
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={fetchResidents}
              style={{
                background: '#F5F5F3',
                border: '1px solid #E5E5E5',
                color: '#374151',
                cursor: 'pointer',
                borderRadius: '8px',
                padding: '0.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s',
              }}
              title="Refresh roster"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: '#F5F5F3',
                border: '1px solid #E5E5E5',
                color: '#374151',
                cursor: 'pointer',
                borderRadius: '8px',
                padding: '0.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s',
              }}
              title="Close modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Feedback Alert */}
        {statusFeedback && (
          <div
            style={{
              padding: '0.75rem 1.25rem',
              backgroundColor: statusFeedback.type === 'success' ? 'rgba(52, 211, 153, 0.12)' : 'rgba(248, 113, 113, 0.12)',
              borderBottom: `1px solid ${statusFeedback.type === 'success' ? 'rgba(52, 211, 153, 0.3)' : 'rgba(248, 113, 113, 0.3)'}`,
              color: statusFeedback.type === 'success' ? '#34d399' : '#f87171',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            {statusFeedback.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{statusFeedback.message}</span>
          </div>
        )}

        {/* Search & Filter Toolbar */}
        <div
          style={{
            padding: '1rem 1.5rem',
            backgroundColor: '#F9FAFB',
            borderBottom: '1px solid #E5E5E5',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.85rem',
          }}
        >
          {/* Search bar */}
          <div
            style={{
              position: 'relative',
              flex: '1 1 260px',
              maxWidth: '420px',
            }}
          >
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: '0.9rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#4B5563',
              }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, room, bed, phone, college..."
              style={{
                width: '100%',
                padding: '0.55rem 0.85rem 0.55rem 2.4rem',
                backgroundColor: '#F9FAFB',
                border: '1px solid #E5E5E5',
                borderRadius: '8px',
                color: '#202020',
                fontSize: '0.85rem',
                outline: 'none',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '0.6rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#4B5563',
                  cursor: 'pointer',
                  padding: '0.2rem',
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            {[
              { id: 'All', label: 'All', count: counts.total },
              { id: 'Active', label: 'Active', count: counts.active },
              { id: 'Pending', label: 'Pending', count: counts.pending },
              { id: 'Checked Out', label: 'Checked Out', count: counts.checkedOut },
            ].map((f) => {
              const active = statusFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  style={{
                    padding: '0.4rem 0.75rem',
                    borderRadius: '999px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    backgroundColor: active ? '#202020' : 'rgba(255, 255, 255, 0.05)',
                    color: active ? '#141414' : 'rgba(255, 255, 255, 0.7)',
                    border: active ? '1px solid #202020' : '1px solid rgba(255, 255, 255, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <span>{f.label}</span>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      padding: '0.05rem 0.4rem',
                      borderRadius: '999px',
                      backgroundColor: active ? 'rgba(20, 20, 20, 0.2)' : 'rgba(255, 255, 255, 0.1)',
                    }}
                  >
                    {f.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Body */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            overflowY: 'auto',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
          }}
        >
          {loading ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: '#4B5563' }}>
              <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 1rem auto', color: '#202020' }} />
              <p style={{ fontSize: '0.9rem' }}>Loading residents roster...</p>
            </div>
          ) : error ? (
            <div
              style={{
                textAlign: 'center',
                padding: '2.5rem 1rem',
                backgroundColor: 'rgba(248, 113, 113, 0.08)',
                border: '1px solid #E5E5E5',
                borderRadius: '12px',
              }}
            >
              <AlertCircle size={32} color="#f87171" style={{ margin: '0 auto 0.75rem auto' }} />
              <p style={{ color: '#f87171', fontSize: '0.9rem', marginBottom: '1rem' }}>{error}</p>
              <button
                type="button"
                onClick={fetchResidents}
                style={{
                  padding: '0.45rem 1rem',
                  backgroundColor: '#202020',
                  color: '#141414',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Retry
              </button>
            </div>
          ) : filteredResidents.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '3.5rem 1.5rem',
                backgroundColor: '#F9FAFB',
                border: '1px dashed rgba(255, 255, 255, 0.1)',
                borderRadius: '12px',
              }}
            >
              <Users size={36} color="rgba(255, 255, 255, 0.25)" style={{ margin: '0 auto 0.75rem auto' }} />
              <h4 style={{ fontSize: '1rem', color: '#202020', marginBottom: '0.25rem' }}>No Residents Found</h4>
              <p style={{ fontSize: '0.825rem', color: '#4B5563', maxWidth: '360px', margin: '0 auto' }}>
                {searchQuery
                  ? `No resident matches "${searchQuery}" in ${statusFilter.toLowerCase()} records.`
                  : `There are currently no residents marked as ${statusFilter.toLowerCase()}.`}
              </p>
            </div>
          ) : (
            filteredResidents.map((res) => {
              const resId = res._id || res.id;
              const statusLower = String(res.status || 'active').toLowerCase();
              const isActive = statusLower === 'active';
              const isPending = statusLower === 'pending';
              const isCheckedOut = statusLower === 'checkedout' || statusLower === 'checked out';

              const roomNum = res.roomNumber || res.roomId?.roomNumber || 'Unassigned';
              const bedNum = res.bedNumber || 'A';
              const floorNum = res.floor || res.roomId?.floor || '1';
              const avatar =
                res.image ||
                res.profilePhoto ||
                res.photoUrl ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80';

              const guardian = getGuardianName(res);
              const emergencyFormatted = formatEmergencyContact(res.emergencyContact);

              return (
                <div
                  key={resId}
                  style={{
                    backgroundColor: '#F9FAFB',
                    border: '1px solid #E5E5E5',
                    borderRadius: '12px',
                    padding: '1rem 1.25rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                    e.currentTarget.style.borderColor = 'rgba(32, 32, 32, 0.35)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.03)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                  }}
                >
                  {/* Left: Avatar + Identity */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', minWidth: '240px', flex: '1 1 240px' }}>
                    <img
                      src={avatar}
                      alt={res.name || 'Resident'}
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '2px solid rgba(32, 32, 32, 0.6)',
                        flexShrink: 0,
                      }}
                      onError={(e) => {
                        e.currentTarget.src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80';
                      }}
                    />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.975rem', color: '#202020' }}>
                          {res.name || 'Unnamed Resident'}
                        </span>
                        {/* Status Badge */}
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            padding: '0.12rem 0.5rem',
                            borderRadius: '999px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                            backgroundColor: isActive
                              ? 'rgba(52, 211, 153, 0.15)'
                              : isPending
                              ? 'rgba(245, 158, 11, 0.15)'
                              : 'rgba(255, 255, 255, 0.1)',
                            color: isActive ? '#34d399' : isPending ? '#fbbf24' : 'rgba(255, 255, 255, 0.6)',
                            border: `1px solid ${
                              isActive ? 'rgba(52, 211, 153, 0.3)' : isPending ? 'rgba(245, 158, 11, 0.3)' : 'rgba(255, 255, 255, 0.15)'
                            }`,
                          }}
                        >
                          {res.status || 'Active'}
                        </span>
                      </div>

                      {/* Room and Bed allocation */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.25rem', fontSize: '0.8rem', color: '#202020' }}>
                        <Home size={13} />
                        <span>Room {roomNum}</span>
                        <span style={{ color: '#4B5563' }}>•</span>
                        <span>Bed {bedNum}</span>
                        <span style={{ color: '#4B5563' }}>•</span>
                        <span style={{ color: '#4B5563' }}>Floor {floorNum}</span>
                      </div>

                      {/* Contact Preview */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginTop: '0.35rem', flexWrap: 'wrap', fontSize: '0.75rem', color: '#4B5563' }}>
                        {res.phone && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Phone size={11} color="rgba(255,255,255,0.4)" />
                            {res.phone}
                          </span>
                        )}
                        {res.email && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Mail size={11} color="rgba(255,255,255,0.4)" />
                            {res.email}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Middle: College / Emergency details */}
                  <div
                    style={{
                      flex: '1 1 200px',
                      fontSize: '0.78rem',
                      color: '#4B5563',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.2rem',
                    }}
                  >
                    {res.collegeOrOrg && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <School size={13} color="#737373" />
                        <span style={{ color: '#202020' }}>{res.collegeOrOrg}</span>
                      </div>
                    )}
                    {guardian && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#4B5563' }}>
                        <User size={12} />
                        <span>Guardian: {guardian}</span>
                      </div>
                    )}
                    {emergencyFormatted && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#4B5563' }}>
                        <HeartHandshake size={12} />
                        <span>Emergency: {emergencyFormatted}</span>
                      </div>
                    )}
                  </div>

                  {/* Right: Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => setSelectedResident(res)}
                      style={{
                        padding: '0.45rem 0.85rem',
                        backgroundColor: 'rgba(32, 32, 32, 0.12)',
                        border: '1px solid #E5E5E5',
                        borderRadius: '8px',
                        color: '#202020',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        transition: 'all 0.2s',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#202020';
                        e.currentTarget.style.color = '#141414';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'rgba(32, 32, 32, 0.12)';
                        e.currentTarget.style.color = '#202020';
                      }}
                    >
                      <span>View Details</span>
                      <ChevronRight size={14} />
                    </button>

                    {isAdmin && isPending && (
                      <>
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleApprove(res)}
                          style={{
                            padding: '0.45rem 0.75rem',
                            backgroundColor: '#34d399',
                            border: 'none',
                            borderRadius: '8px',
                            color: '#064e3b',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                          }}
                          title="Approve registration"
                        >
                          <Check size={13} />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleReject(res)}
                          style={{
                            padding: '0.45rem 0.75rem',
                            backgroundColor: '#F5F5F3',
                            border: '1px solid #E5E5E5',
                            borderRadius: '8px',
                            color: '#f87171',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                          }}
                          title="Reject registration"
                        >
                          <Ban size={13} />
                          <span>Reject</span>
                        </button>
                      </>
                    )}

                    {isAdmin && isActive && (
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleCheckOut(res)}
                        style={{
                          padding: '0.45rem 0.75rem',
                          backgroundColor: '#F9FAFB',
                          border: '1px solid #E5E5E5',
                          borderRadius: '8px',
                          color: '#4B5563',
                          fontSize: '0.78rem',
                          fontWeight: 500,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          transition: 'all 0.2s',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.15)';
                          e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                          e.currentTarget.style.color = '#f87171';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                          e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.12)';
                          e.currentTarget.style.color = 'rgba(255, 255, 255, 0.7)';
                        }}
                        title="Process check out"
                      >
                        <LogOut size={13} />
                        <span>Check Out</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '1rem 1.5rem',
            borderTop: '1px solid #E5E5E5',
            backgroundColor: '#F9FAFB',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.8rem',
            color: '#4B5563',
          }}
        >
          <span>
            Showing <strong style={{ color: '#202020' }}>{filteredResidents.length}</strong> of{' '}
            <strong style={{ color: '#202020' }}>{residentsList.length}</strong> total resident profiles
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '0.45rem 1.25rem',
              backgroundColor: '#F9FAFB',
              border: '1px solid #E5E5E5',
              borderRadius: '8px',
              color: '#202020',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Close
          </button>
        </div>
      </div>

      {/* Resident Full Profile Sub-Modal */}
      {selectedResident && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(23, 23, 23, 0.65)',
            backdropFilter: 'blur(16px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.25rem',
            zIndex: 10000,
          }}
          onClick={() => setSelectedResident(null)}
        >
          <div
            style={{
              position: 'relative',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E5E5',
              borderRadius: '1.25rem',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.15)',
              color: '#202020',
              padding: '2rem',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              type="button"
              onClick={() => setSelectedResident(null)}
              style={{
                position: 'absolute',
                top: '1.25rem',
                right: '1.25rem',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: '#F9FAFB',
                border: '1px solid #E5E5E5',
                color: '#202020',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>

            {/* Resident Header Profile */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '1.75rem', flexWrap: 'wrap' }}>
              <img
                src={
                  selectedResident.image ||
                  selectedResident.profilePhoto ||
                  selectedResident.photoUrl ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'
                }
                alt={selectedResident.name}
                style={{
                  width: '90px',
                  height: '90px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '3px solid #202020',
                }}
              />
              <div>
                <span
                  style={{
                    fontSize: '0.72rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.12em',
                    color: '#202020',
                    fontWeight: 700,
                  }}
                >
                  Verified Resident Profile
                </span>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 600, margin: '0.2rem 0', color: '#202020' }}>
                  {selectedResident.name}
                </h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#4B5563', fontSize: '0.875rem' }}>
                  <MapPin size={15} color="#737373" />
                  <span>
                    Room {selectedResident.roomNumber || selectedResident.roomId?.roomNumber || 'N/A'} • Bed{' '}
                    {selectedResident.bedNumber || 'A'} • Floor {selectedResident.floor || selectedResident.roomId?.floor || 1}
                  </span>
                </div>
              </div>
            </div>

            {/* Grid of details */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: '1rem',
                backgroundColor: '#F9FAFB',
                padding: '1.25rem',
                borderRadius: '12px',
                border: '1px solid #E5E5E5',
                marginBottom: '1.5rem',
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Phone Number
                </div>
                <div style={{ fontWeight: 600, color: '#202020', marginTop: '0.25rem', fontSize: '0.9rem' }}>
                  {selectedResident.phone || 'N/A'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.72rem', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Email Address
                </div>
                <div style={{ fontWeight: 600, color: '#202020', marginTop: '0.25rem', fontSize: '0.9rem' }}>
                  {selectedResident.email || 'N/A'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.72rem', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Status
                </div>
                <div
                  style={{
                    fontWeight: 700,
                    marginTop: '0.25rem',
                    fontSize: '0.85rem',
                    textTransform: 'capitalize',
                    color:
                      String(selectedResident.status).toLowerCase() === 'active'
                        ? '#34d399'
                        : String(selectedResident.status).toLowerCase() === 'pending'
                        ? '#fbbf24'
                        : '#9ca3af',
                  }}
                >
                  {selectedResident.status || 'Active'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.72rem', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Institution / College
                </div>
                <div style={{ fontWeight: 600, color: '#202020', marginTop: '0.25rem', fontSize: '0.9rem' }}>
                  {selectedResident.collegeOrOrg || 'N/A'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.72rem', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Guardian Name
                </div>
                <div style={{ fontWeight: 600, color: '#202020', marginTop: '0.25rem', fontSize: '0.9rem' }}>
                  {getGuardianName(selectedResident) || 'N/A'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.72rem', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Emergency Contact
                </div>
                <div style={{ fontWeight: 600, color: '#202020', marginTop: '0.25rem', fontSize: '0.9rem' }}>
                  {formatEmergencyContact(selectedResident.emergencyContact) || 'N/A'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.72rem', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Check-in Date
                </div>
                <div style={{ fontWeight: 600, color: '#202020', marginTop: '0.25rem', fontSize: '0.9rem' }}>
                  {selectedResident.checkInDate
                    ? new Date(selectedResident.checkInDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : 'Registered'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.72rem', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Rent Assessment
                </div>
                <div style={{ fontWeight: 600, color: '#202020', marginTop: '0.25rem', fontSize: '0.9rem' }}>
                  ₹{Number(selectedResident.currentMonthRent || selectedResident.roomId?.rentPerBed || 8500).toLocaleString('en-IN')}/mo
                </div>
              </div>
            </div>

            {/* Actions Toolbar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {selectedResident.phone && (
                  <a
                    href={`tel:${selectedResident.phone}`}
                    style={{
                      padding: '0.5rem 0.85rem',
                      backgroundColor: '#F9FAFB',
                      border: '1px solid #E5E5E5',
                      borderRadius: '8px',
                      color: '#202020',
                      textDecoration: 'none',
                      fontSize: '0.8rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <Phone size={13} color="#737373" />
                    <span>Call</span>
                  </a>
                )}
                {selectedResident.email && (
                  <a
                    href={`mailto:${selectedResident.email}`}
                    style={{
                      padding: '0.5rem 0.85rem',
                      backgroundColor: '#F9FAFB',
                      border: '1px solid #E5E5E5',
                      borderRadius: '8px',
                      color: '#202020',
                      textDecoration: 'none',
                      fontSize: '0.8rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <Mail size={13} color="#737373" />
                    <span>Email</span>
                  </a>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {isAdmin && String(selectedResident.status).toLowerCase() === 'pending' && (
                  <>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleApprove(selectedResident)}
                      style={{
                        padding: '0.5rem 1rem',
                        backgroundColor: '#34d399',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#064e3b',
                        fontSize: '0.825rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <Check size={14} />
                      <span>Approve Resident</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleReject(selectedResident)}
                      style={{
                        padding: '0.5rem 1rem',
                        backgroundColor: '#F5F5F3',
                        border: '1px solid #E5E5E5',
                        borderRadius: '8px',
                        color: '#f87171',
                        fontSize: '0.825rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <Ban size={14} />
                      <span>Reject</span>
                    </button>
                  </>
                )}

                {isAdmin && String(selectedResident.status).toLowerCase() === 'active' && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleCheckOut(selectedResident)}
                    style={{
                      padding: '0.5rem 1rem',
                      backgroundColor: '#F5F5F3',
                      border: '1px solid #E5E5E5',
                      borderRadius: '8px',
                      color: '#f87171',
                      fontSize: '0.825rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <LogOut size={14} />
                    <span>Check Out Resident</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedResident(null)}
                  style={{
                    padding: '0.5rem 1.25rem',
                    backgroundColor: '#F9FAFB',
                    border: '1px solid #E5E5E5',
                    borderRadius: '8px',
                    color: '#202020',
                    fontSize: '0.825rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Back to Directory
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
