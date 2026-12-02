import React, { useState, useEffect } from 'react';
import { residents, rooms, users } from '../services/api';
import { User, Phone, Mail, MapPin, Calendar, Search, ArrowUpRight, Loader2, X, CheckCircle, ShieldCheck, Check, Ban } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Pagination from '../components/Pagination';

export default function ResidentsPage() {
  const [residentList, setResidentList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;
  const [selectedResident, setSelectedResident] = useState(null);

  // Approval state
  const [approvingResident, setApprovingResident] = useState(null);
  const [allRooms, setAllRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [selectedBedNumber, setSelectedBedNumber] = useState('');
  const [approvalError, setApprovalError] = useState(null);
  const [submittingApproval, setSubmittingApproval] = useState(false);

  const { isAdmin } = useAuth();

  const filterTabs = ['All', 'Active', 'Pending', 'Checked Out'];

  const loadResidents = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (selectedFilter !== 'All') {
        params.status = selectedFilter.toLowerCase().replace(' ', '');
        if (selectedFilter === 'Checked Out') params.status = 'checkedOut';
      }
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await residents.getAll(params);
      const data = res.data?.data || res.data;
      setResidentList(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load residents. Please check your connection.');
      setResidentList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    loadResidents();
  }, [selectedFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadResidents();
  };

  const handleCheckOut = async (id, confirmUnpaid = false) => {
    if (!confirmUnpaid && !window.confirm('Confirm resident checkout? This frees their allocated bed.')) return;
    try {
      await residents.checkOut(id, confirmUnpaid ? { confirmUnpaidDues: true } : {});
      await loadResidents();
    } catch (err) {
      if (err.response?.data?.requiresConfirmation) {
        const count = err.response.data.unpaidCount || 1;
        if (
          window.confirm(
            `Resident has ${count} unpaid dues record(s). Do you want to proceed and check them out anyway?`
          )
        ) {
          handleCheckOut(id, true);
        }
      } else {
        alert(err.response?.data?.message || 'Failed to check out resident.');
      }
    }
  };

  const openApprovalModal = async (resident) => {
    setApprovingResident(resident);
    setApprovalError(null);
    setSelectedRoomId('');
    setSelectedBedNumber('');
    try {
      const res = await rooms.getAll();
      const list = res.data?.data || res.data || [];
      const roomsWithFreeBeds = list.filter(
        (r) => r.status !== 'maintenance' && (r.beds || []).some((b) => b.status === 'available')
      );
      setAllRooms(roomsWithFreeBeds);
      if (roomsWithFreeBeds.length > 0) {
        setSelectedRoomId(roomsWithFreeBeds[0]._id);
        const freeBeds = (roomsWithFreeBeds[0].beds || []).filter((b) => b.status === 'available');
        if (freeBeds.length > 0) {
          setSelectedBedNumber(freeBeds[0].bedNumber);
        }
      }
    } catch (err) {
      setApprovalError('Failed to load available rooms and beds.');
    }
  };

  const handleRoomSelectionChange = (roomId) => {
    setSelectedRoomId(roomId);
    const chosenRoom = allRooms.find((r) => r._id === roomId);
    if (chosenRoom) {
      const freeBeds = (chosenRoom.beds || []).filter((b) => b.status === 'available');
      setSelectedBedNumber(freeBeds.length > 0 ? freeBeds[0].bedNumber : '');
    } else {
      setSelectedBedNumber('');
    }
  };

  const handleApproveSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRoomId || !selectedBedNumber) {
      setApprovalError('Please select both a room and an available bed.');
      return;
    }

    setSubmittingApproval(true);
    setApprovalError(null);
    try {
      await users.approve(approvingResident._id, {
        roomId: selectedRoomId,
        bedNumber: selectedBedNumber,
      });
      setApprovingResident(null);
      await loadResidents();
    } catch (err) {
      setApprovalError(err.response?.data?.message || 'Failed to approve resident.');
    } finally {
      setSubmittingApproval(false);
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Enter reason for rejecting resident application (optional):');
    if (reason === null) return;
    try {
      await users.reject(id, { reason });
      await loadResidents();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject resident application.');
    }
  };

  return (
    <div style={{ paddingTop: '5rem' }}>
      <section
        id="residents"
        style={{
          padding: '3.5rem 0',
          backgroundColor: '#f5f2ec',
          borderTop: '1px solid #E5E5E5',
        }}
      >
        <div className="w-content-width" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Header */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '0.75rem' }}>
            <div className="pill-badge" style={{ padding: '0.3rem 0.85rem', fontSize: '0.8rem' }}>
              <span style={{ color: '#202020' }}>🏠</span>
              <span>Residents</span>
            </div>

            <h2
              className="font-serif text-balance"
              style={{
                fontSize: 'clamp(2rem, 4vw, 2.75rem)',
                fontWeight: 500,
                lineHeight: 1.15,
                color: '#1a1a1a',
              }}
            >
              Resident Directory
            </h2>

            <p
              className="text-balance"
              style={{
                fontSize: '0.95rem',
                lineHeight: 1.5,
                color: 'rgba(26, 26, 26, 0.7)',
                maxWidth: '560px',
              }}
            >
              Manage active enrollments, room occupancies, identity verifications, and resident profiles across all hostel blocks.
            </p>
          </div>

          {/* Filter and Search Bar */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              padding: '0.75rem 1.25rem',
              backgroundColor: '#ffffff',
              borderRadius: '0.85rem',
              boxShadow: '0 4px 18px rgba(0, 0, 0, 0.04)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {/* Filter Tabs */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {filterTabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setSelectedFilter(tab)}
                  style={{
                    padding: '0.35rem 0.9rem',
                    borderRadius: '9999px',
                    fontSize: '0.8rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                    border: 'none',
                    transition: 'all 0.25s ease',
                    backgroundColor: selectedFilter === tab ? '#1a1a1a' : 'transparent',
                    color: selectedFilter === tab ? '#faf8f5' : '#666',
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Search Input Form */}
            <form
              onSubmit={handleSearchSubmit}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: '#faf8f5',
                padding: '0.35rem 0.75rem',
                borderRadius: '9999px',
                border: '1px solid var(--border-subtle)',
                flex: '1',
                maxWidth: '300px',
              }}
            >
              <Search size={15} color="#888" />
              <input
                type="text"
                placeholder="Search by name, email, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  fontSize: '0.85rem',
                  width: '100%',
                  color: '#1a1a1a',
                }}
              />
            </form>
          </div>

          {error && !loading && (
            <div
              style={{
                padding: '2rem',
                backgroundColor: '#fff0f0',
                border: '1px solid #fecaca',
                borderRadius: '0.75rem',
                textAlign: 'center',
                color: '#991b1b',
              }}
            >
              <p>{error}</p>
              <button onClick={loadResidents} className="btn-primary" style={{ marginTop: '0.75rem' }}>
                Retry
              </button>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '5rem 0', gap: '0.75rem' }}>
              <Loader2 size={24} className="animate-spin" color="#737373" />
              <span style={{ color: '#666', fontSize: '0.95rem' }}>Fetching resident records...</span>
            </div>
          )}

          {/* Grid */}
          {!loading && !error && (
            residentList.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '4rem 1.5rem',
                  backgroundColor: '#ffffff',
                  borderRadius: '1.25rem',
                  border: '1px solid var(--border-subtle)',
                  color: '#666',
                }}
              >
                <User size={48} strokeWidth={1} style={{ margin: '0 auto 1rem', opacity: 0.5, color: '#202020' }} />
                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1a1a1a', marginBottom: '0.5rem' }}>
                  No resident records found
                </h3>
                <p style={{ fontSize: '0.95rem', maxWidth: '400px', margin: '0 auto' }}>
                  There are currently no residents registered under this status filter.
                </p>
              </div>
            ) : (
              <>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                    width: '100%',
                    maxWidth: '960px',
                    margin: '0 auto',
                  }}
                >
                  {residentList.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((res) => {
                    const resId = res.id || res._id;
                    const statusLower = (res.status || 'active').toLowerCase();
                    const isActive = statusLower === 'active';
                    const isPending = statusLower === 'pending';
                    const avatar =
                      res.image ||
                      res.profilePhoto ||
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80';

                    return (
                      <div
                        key={resId}
                        className="property-card"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '0.85rem',
                          backgroundColor: '#ffffff',
                          borderRadius: '0.85rem',
                          padding: '0.75rem 1.15rem',
                          border: '1px solid var(--border-subtle)',
                          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        {/* Left: Avatar Thumbnail + Resident Profile Summary */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: '240px', flex: '1 1 320px' }}>
                          <div
                            style={{
                              position: 'relative',
                              width: '52px',
                              height: '52px',
                              borderRadius: '10px',
                              overflow: 'hidden',
                              flexShrink: 0,
                              backgroundColor: '#e5e0d8',
                              cursor: 'pointer',
                              border: '1px solid #E5E5E5',
                            }}
                            onClick={() => setSelectedResident(res)}
                          >
                            <img
                              src={avatar}
                              alt={res.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              loading="lazy"
                            />
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <h3
                                className="font-serif"
                                style={{
                                  fontSize: '1.05rem',
                                  fontWeight: 600,
                                  color: '#1a1a1a',
                                  cursor: 'pointer',
                                  margin: 0,
                                }}
                                onClick={() => setSelectedResident(res)}
                              >
                                {res.name}
                              </h3>
                              <span
                                style={{
                                  backgroundColor: isActive ? '#dcfce7' : isPending ? '#fef3c7' : '#fee2e2',
                                  color: isActive ? '#15803d' : isPending ? '#b45309' : '#b91c1c',
                                  fontSize: '0.68rem',
                                  fontWeight: 700,
                                  padding: '0.12rem 0.5rem',
                                  borderRadius: '999px',
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.04em',
                                }}
                              >
                                {res.status || 'Active'}
                              </span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', fontSize: '0.785rem', color: '#666' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                <Mail size={12} color="#888" />
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{res.email}</span>
                              </div>
                              {res.phone && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                  <Phone size={12} color="#888" />
                                  <span>{res.phone}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Middle: Room Allocation & Bed Details */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                          <div
                            style={{
                              padding: '0.3rem 0.75rem',
                              backgroundColor: '#faf8f5',
                              border: '1px solid #E5E5E5',
                              borderRadius: '999px',
                              fontSize: '0.785rem',
                              fontWeight: 600,
                              color: '#854d0e',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                            }}
                          >
                            <MapPin size={13} color="#737373" />
                            <span>
                              {res.roomId ? `Room ${res.roomId?.roomNumber || res.roomNumber} • Bed ${res.bedNumber || 'A'}` : 'Room Unallocated'}
                            </span>
                            {res.roomId && (
                              <span style={{ color: '#9ca3af', fontWeight: 400 }}>
                                (Floor {res.roomId?.floor || res.floor || 1})
                              </span>
                            )}
                          </div>

                          {res.checkInDate && (
                            <div style={{ fontSize: '0.75rem', color: '#888', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                              <Calendar size={12} color="#737373" />
                              <span>{new Date(res.checkInDate).toLocaleDateString()}</span>
                            </div>
                          )}
                        </div>

                        {/* Right: Actions */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                          <button
                            onClick={() => setSelectedResident(res)}
                            className="btn-primary"
                            style={{ padding: '0.4rem 0.85rem', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                          >
                            <span>Profile</span>
                            <ArrowUpRight size={13} />
                          </button>
                          {isAdmin && isPending && (
                            <>
                              <button
                                onClick={() => openApprovalModal(res)}
                                className="btn-gold"
                                style={{ padding: '0.4rem 0.85rem', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                              >
                                <Check size={13} />
                                <span>Approve</span>
                              </button>
                              <button
                                onClick={() => handleReject(resId)}
                                className="btn-secondary"
                                style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem', color: '#991b1b' }}
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {isAdmin && isActive && (
                            <button
                              onClick={() => handleCheckOut(resId)}
                              className="btn-secondary"
                              style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem', color: '#991b1b' }}
                            >
                              Check Out
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
            <Pagination
              currentPage={currentPage}
              totalPages={Math.ceil(residentList.length / pageSize) || 1}
              totalItems={residentList.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
            />
          </>
        )
      )}
        </div>
      </section>

      {/* Resident Details Modal */}
      {selectedResident && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            backgroundColor: 'rgba(23, 23, 23, 0.65)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'clamp(1rem, 3vw, 2.5rem) 1rem',
            overflowY: 'auto',
          }}
          onClick={() => setSelectedResident(null)}
        >
          <div
            style={{
              position: 'relative',
              backgroundColor: '#faf8f5',
              borderRadius: '1.5rem',
              maxWidth: '800px',
              width: '100%',
              maxHeight: '90vh',
              margin: 'auto 0',
              overflowY: 'auto',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
              border: '1px solid #E5E5E5',
              color: '#1a1a1a',
              padding: '2.5rem',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedResident(null)}
              style={{
                position: 'absolute',
                top: '1.25rem',
                right: '1.25rem',
                zIndex: 20,
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                backgroundColor: 'rgba(26, 26, 26, 0.8)',
                color: '#faf8f5',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '2rem' }}>
              <img
                src={selectedResident.image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80'}
                alt={selectedResident.name}
                style={{ width: '120px', height: '120px', borderRadius: '50%', objectFit: 'cover', border: '3px solid #202020' }}
              />
              <div>
                <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#202020', fontWeight: 600 }}>
                  Resident Profile
                </span>
                <h2 className="font-serif" style={{ fontSize: '2.25rem', fontWeight: 600, margin: '0.2rem 0' }}>
                  {selectedResident.name}
                </h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#555', fontSize: '0.95rem' }}>
                  <MapPin size={16} color="#737373" />
                  <span>Room {selectedResident.roomNumber} • Bed {selectedResident.bedNumber || 'A'} • Floor {selectedResident.floor || 1}</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', backgroundColor: '#ffffff', padding: '1.5rem', borderRadius: '1rem', border: '1px solid var(--border-subtle)' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Phone</div>
                <div style={{ fontWeight: 600, marginTop: '0.2rem' }}>{selectedResident.phone || 'N/A'}</div>
              </div>
              {isAdmin && (
                <>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Email</div>
                    <div style={{ fontWeight: 600, marginTop: '0.2rem' }}>{selectedResident.email || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Guardian Name</div>
                    <div style={{ fontWeight: 600, marginTop: '0.2rem' }}>
                      {selectedResident.guardianName || (typeof selectedResident.emergencyContact === 'object' ? selectedResident.emergencyContact?.name : '') || 'N/A'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Emergency Contact</div>
                    <div style={{ fontWeight: 600, marginTop: '0.2rem' }}>
                      {typeof selectedResident.emergencyContact === 'object'
                        ? [selectedResident.emergencyContact?.name, selectedResident.emergencyContact?.relation ? `(${selectedResident.emergencyContact.relation})` : '', selectedResident.emergencyContact?.phone].filter(Boolean).join(' ') || 'N/A'
                        : selectedResident.emergencyContact || 'N/A'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Institution / College</div>
                    <div style={{ fontWeight: 600, marginTop: '0.2rem' }}>{selectedResident.collegeOrOrg || 'N/A'}</div>
                  </div>
                </>
              )}
              <div>
                <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Status</div>
                <div style={{ fontWeight: 600, marginTop: '0.2rem', color: selectedResident.status === 'active' ? '#065f46' : '#991b1b', textTransform: 'capitalize' }}>
                  {selectedResident.status || 'Active'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Resident Room & Bed Allocation Approval Modal */}
      {approvingResident && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            backgroundColor: 'rgba(23, 23, 23, 0.65)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setApprovingResident(null)}
        >
          <div
            style={{
              position: 'relative',
              backgroundColor: '#faf8f5',
              borderRadius: '1.25rem',
              maxWidth: '540px',
              width: '100%',
              padding: '2rem',
              color: '#1a1a1a',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
              border: '1px solid #E5E5E5',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setApprovingResident(null)}
              style={{
                position: 'absolute',
                top: '1.25rem',
                right: '1.25rem',
                backgroundColor: 'rgba(0, 0, 0, 0.05)',
                border: 'none',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={18} color="#1a1a1a" />
            </button>

            <div className="pill-badge" style={{ marginBottom: '0.75rem', width: 'fit-content' }}>
              <span style={{ color: '#202020' }}>✔</span>
              <span>Resident Approval</span>
            </div>

            <h3 className="font-serif" style={{ fontSize: '1.75rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Allocate Room & Bed
            </h3>
            <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '1.5rem', lineHeight: 1.5 }}>
              Assigning a room and specific bed to approve <strong>{approvingResident.name}</strong> ({approvingResident.email}).
            </p>

            {approvalError && (
              <div
                style={{
                  padding: '0.75rem 1rem',
                  backgroundColor: '#fee2e2',
                  border: '1px solid #fecaca',
                  borderRadius: '0.5rem',
                  color: '#991b1b',
                  fontSize: '0.85rem',
                  marginBottom: '1.25rem',
                }}
              >
                {approvalError}
              </div>
            )}

            <form onSubmit={handleApproveSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Room select */}
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#444', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Select Available Room
                </label>
                <select
                  value={selectedRoomId}
                  onChange={(e) => handleRoomSelectionChange(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: '#ffffff',
                    color: '#1a1a1a',
                    fontSize: '0.9rem',
                    outline: 'none',
                  }}
                >
                  {allRooms.length === 0 ? (
                    <option value="">No rooms with available beds</option>
                  ) : (
                    allRooms.map((room) => {
                      const avail = (room.beds || []).filter((b) => b.status === 'available').length;
                      return (
                        <option key={room._id} value={room._id}>
                          Room {room.roomNumber} (Floor {room.floor}, {room.type}) • {avail} bed(s) available
                        </option>
                      );
                    })
                  )}
                </select>
              </div>

              {/* Bed select */}
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#444', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Select Specific Free Bed
                </label>
                <select
                  value={selectedBedNumber}
                  onChange={(e) => setSelectedBedNumber(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: '#ffffff',
                    color: '#1a1a1a',
                    fontSize: '0.9rem',
                    outline: 'none',
                  }}
                >
                  {(() => {
                    const room = allRooms.find((r) => r._id === selectedRoomId);
                    const freeBeds = room ? (room.beds || []).filter((b) => b.status === 'available') : [];
                    if (freeBeds.length === 0) {
                      return <option value="">No free beds in this room</option>;
                    }
                    return freeBeds.map((bed) => (
                      <option key={bed.bedNumber} value={bed.bedNumber}>
                        Bed {bed.bedNumber} (Status: Available)
                      </option>
                    ));
                  })()}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setApprovingResident(null)}
                  className="btn-secondary"
                  style={{ flex: 1, padding: '0.75rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingApproval || allRooms.length === 0 || !selectedBedNumber}
                  className="btn-gold"
                  style={{ flex: 1, padding: '0.75rem', opacity: submittingApproval ? 0.7 : 1 }}
                >
                  {submittingApproval ? 'Allocating...' : 'Approve & Allocate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

