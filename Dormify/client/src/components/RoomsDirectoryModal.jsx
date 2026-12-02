import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  BedDouble,
  Bed,
  Search,
  Filter,
  RefreshCw,
  Home,
  Users,
  CheckCircle2,
  AlertCircle,
  Plus,
  Edit3,
  Trash2,
  ChevronRight,
  Layers,
  DollarSign,
  ShieldCheck
} from 'lucide-react';
import { rooms } from '../services/api';
import { useAuth } from '../context/AuthContext';
import EditRoomModal from './EditRoomModal';

export default function RoomsDirectoryModal({
  isOpen,
  onClose,
  onSelectRoom,
  onOpenCreateRoom,
}) {
  const { isAdmin } = useAuth();
  const [roomsList, setRoomsList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [editingRoom, setEditingRoom] = useState(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState(null);

  const fetchRooms = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await rooms.getAll({ limit: 100 });
      const data = res?.data?.data || res?.data || [];
      setRoomsList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch rooms:', err);
      setError(err.response?.data?.message || 'Failed to load rooms list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRooms();
      setStatusFeedback(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleRefresh = () => {
      fetchRooms();
    };
    window.addEventListener('dormify:refresh-rooms', handleRefresh);
    return () => {
      window.removeEventListener('dormify:refresh-rooms', handleRefresh);
    };
  }, []);

  const summary = useMemo(() => {
    const totalRooms = roomsList.length;
    let totalBeds = 0;
    let occupiedBeds = 0;

    roomsList.forEach((rm) => {
      const cap = rm.capacity || (rm.beds && rm.beds.length) || 1;
      const occ = rm.occupiedCount !== undefined ? rm.occupiedCount : (rm.occupiedBeds || 0);
      totalBeds += cap;
      occupiedBeds += occ;
    });

    const availableBeds = Math.max(0, totalBeds - occupiedBeds);
    return { totalRooms, totalBeds, occupiedBeds, availableBeds };
  }, [roomsList]);

  const filteredRooms = useMemo(() => {
    return roomsList.filter((rm) => {
      const typeLower = String(rm.type || 'standard').toLowerCase();
      const cap = rm.capacity || (rm.beds && rm.beds.length) || 1;
      const occ = rm.occupiedCount !== undefined ? rm.occupiedCount : (rm.occupiedBeds || 0);
      const isVacant = occ === 0;
      const isFull = occ >= cap;

      if (categoryFilter === 'Single' && typeLower !== 'single') return false;
      if (categoryFilter === 'Double' && typeLower !== 'double') return false;
      if (categoryFilter === 'Triple' && typeLower !== 'triple') return false;
      if (categoryFilter === 'Dormitory' && typeLower !== 'dormitory') return false;
      if (categoryFilter === 'Vacant' && !isVacant) return false;
      if (categoryFilter === 'Full' && !isFull) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();

      const rNum = String(rm.roomNumber || '').toLowerCase();
      const floorStr = String(rm.floor || '').toLowerCase();
      const blockStr = 'block a block b';
      const amenitiesStr = Array.isArray(rm.amenities) ? rm.amenities.join(' ').toLowerCase() : '';

      // Also search bed letters or occupants if present
      const bedsStr = Array.isArray(rm.beds)
        ? rm.beds.map((b) => `${b.bedNumber} ${b.status}`).join(' ').toLowerCase()
        : '';

      return (
        rNum.includes(q) ||
        floorStr.includes(q) ||
        typeLower.includes(q) ||
        amenitiesStr.includes(q) ||
        bedsStr.includes(q)
      );
    });
  }, [roomsList, categoryFilter, searchQuery]);

  const handleDeleteRoom = async (room) => {
    const roomId = room._id || room.id;
    const rNum = room.roomNumber || 'this room';
    const occ = room.occupiedCount || room.occupiedBeds || 0;

    if (occ > 0) {
      alert(`Cannot delete Room ${rNum}: it has ${occ} active occupant(s). Please unassign occupants first.`);
      return;
    }

    if (!window.confirm(`Are you sure you want to permanently delete Room ${rNum}? This action cannot be undone.`)) {
      return;
    }

    try {
      await rooms.delete(roomId);
      setStatusFeedback({ type: 'success', message: `Room ${rNum} was deleted successfully.` });
      await fetchRooms();
    } catch (err) {
      console.error('Delete room failed:', err);
      setStatusFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to delete room.' });
    } finally {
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
          maxWidth: '1020px',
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
              <BedDouble size={22} color="#60a5fa" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#202020', margin: 0 }}>
                  Rooms & Beds Directory & Allocations
                </h3>
                <span
                  style={{
                    backgroundColor: '#F5F5F3',
                    color: '#60a5fa',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '0.15rem 0.6rem',
                    borderRadius: '999px',
                    border: '1px solid #E5E5E5',
                  }}
                >
                  {summary.totalRooms} Rooms • {summary.occupiedBeds}/{summary.totalBeds} Beds Occupied
                </span>
              </div>
              <p style={{ fontSize: '0.8rem', color: '#4B5563', margin: '0.2rem 0 0 0' }}>
                Live hostel capacity overview with structured bed layout allocations and vacancy tracking
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {isAdmin && onOpenCreateRoom && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCreateRoom();
                }}
                className="btn-gold"
                style={{
                  padding: '0.45rem 0.85rem',
                  fontSize: '0.8rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  borderRadius: '8px',
                }}
                title="Create a new room"
              >
                <Plus size={15} />
                <span>+ Add Room</span>
              </button>
            )}
            <button
              type="button"
              onClick={fetchRooms}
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
              title="Refresh rooms"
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
              maxWidth: '380px',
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
              placeholder="Search by room number, floor, bed..."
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
            {['All', 'Single', 'Double', 'Triple', 'Dormitory', 'Vacant', 'Full'].map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  style={{
                    padding: '0.38rem 0.75rem',
                    borderRadius: '999px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    backgroundColor: active ? '#60a5fa' : 'rgba(255, 255, 255, 0.05)',
                    color: active ? '#0f172a' : 'rgba(255, 255, 255, 0.7)',
                    border: active ? '1px solid #60a5fa' : '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Body: Aligned in Column */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            overflowY: 'auto',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}
        >
          {loading ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: '#4B5563' }}>
              <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 1rem auto', color: '#60a5fa' }} />
              <p style={{ fontSize: '0.9rem' }}>Loading rooms and bed allocations...</p>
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
                onClick={fetchRooms}
                style={{
                  padding: '0.45rem 1rem',
                  backgroundColor: '#60a5fa',
                  color: '#0f172a',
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
          ) : filteredRooms.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '3.5rem 1.5rem',
                backgroundColor: '#F9FAFB',
                border: '1px dashed rgba(255, 255, 255, 0.1)',
                borderRadius: '12px',
              }}
            >
              <BedDouble size={36} color="rgba(255, 255, 255, 0.25)" style={{ margin: '0 auto 0.75rem auto' }} />
              <h4 style={{ fontSize: '1rem', color: '#202020', marginBottom: '0.25rem' }}>No Rooms Match Your Filter</h4>
              <p style={{ fontSize: '0.825rem', color: '#4B5563', maxWidth: '360px', margin: '0 auto' }}>
                {searchQuery
                  ? `No room matches "${searchQuery}" in ${categoryFilter.toLowerCase()} filter.`
                  : `There are currently no rooms categorized under ${categoryFilter.toLowerCase()}.`}
              </p>
            </div>
          ) : (
            filteredRooms.map((rm) => {
              const roomId = rm._id || rm.id;
              const rNum = rm.roomNumber || 'Room';
              const capacity = rm.capacity || (rm.beds && rm.beds.length) || 1;
              const occupied = rm.occupiedCount !== undefined ? rm.occupiedCount : (rm.occupiedBeds || 0);
              const available = Math.max(0, capacity - occupied);
              const percent = Math.min(100, Math.round((occupied / capacity) * 100));

              const imageSrc =
                rm.images?.[0] ||
                rm.imageSrc ||
                'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80';

              const bedsList = (rm.beds && rm.beds.length > 0)
                ? rm.beds
                : Array.from({ length: capacity }, (_, i) => ({
                    bedNumber: String.fromCharCode(65 + i),
                    status: i < occupied ? 'occupied' : 'available',
                  }));

              const rentFormatted = rm.rentPerBed
                ? `₹${Number(rm.rentPerBed).toLocaleString('en-IN')}/mo per bed`
                : (rm.priceFormatted || '₹8,500/mo per bed');

              return (
                <div
                  key={roomId}
                  style={{
                    backgroundColor: '#F9FAFB',
                    border: '1px solid #E5E5E5',
                    borderRadius: '12px',
                    padding: '1.25rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                    e.currentTarget.style.borderColor = 'rgba(96, 165, 250, 0.35)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.03)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                  }}
                >
                  {/* Top Row: Room Header, Thumbnail, Occupancy, & Actions */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1rem',
                    }}
                  >
                    {/* Thumbnail + Room Title Info */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: '1 1 280px' }}>
                      <img
                        src={imageSrc}
                        alt={`Room ${rNum}`}
                        style={{
                          width: '76px',
                          height: '62px',
                          borderRadius: '8px',
                          objectFit: 'cover',
                          border: '1px solid #E5E5E5',
                          flexShrink: 0,
                        }}
                      />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '1.15rem', fontWeight: 700, color: '#202020' }}>
                            Room {rNum}
                          </span>
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                              padding: '0.12rem 0.5rem',
                              borderRadius: '999px',
                              backgroundColor: '#F5F5F3',
                              color: '#60a5fa',
                              border: '1px solid #E5E5E5',
                            }}
                          >
                            {rm.type || 'Standard'}
                          </span>
                          <span style={{ fontSize: '0.8rem', color: '#4B5563' }}>
                            Floor {rm.floor || 1} • Block A
                          </span>
                        </div>
                        <div style={{ fontSize: '0.825rem', color: '#202020', fontWeight: 600, marginTop: '0.2rem' }}>
                          {rentFormatted}
                        </div>
                      </div>
                    </div>

                    {/* Middle: Occupancy Bar */}
                    <div style={{ flex: '1 1 200px', minWidth: '180px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.35rem' }}>
                        <span style={{ color: '#4B5563' }}>Live Occupancy</span>
                        <span style={{ color: occupied === 0 ? '#34d399' : occupied >= capacity ? '#f87171' : '#60a5fa', fontWeight: 700 }}>
                          {occupied}/{capacity} Beds ({percent}%)
                        </span>
                      </div>
                      <div
                        style={{
                          width: '100%',
                          height: '6px',
                          backgroundColor: '#F9FAFB',
                          borderRadius: '999px',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${percent}%`,
                            height: '100%',
                            backgroundColor: occupied === 0 ? '#34d399' : occupied >= capacity ? '#f87171' : '#60a5fa',
                            borderRadius: '999px',
                            transition: 'width 0.3s ease',
                          }}
                        />
                      </div>
                    </div>

                    {/* Right: Quick Management Buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => {
                          if (onSelectRoom) {
                            onSelectRoom(rm);
                          }
                        }}
                        style={{
                          padding: '0.45rem 0.85rem',
                          backgroundColor: 'rgba(96, 165, 250, 0.12)',
                          border: '1px solid #E5E5E5',
                          borderRadius: '8px',
                          color: '#60a5fa',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          transition: 'all 0.2s',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#60a5fa';
                          e.currentTarget.style.color = '#0f172a';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'rgba(96, 165, 250, 0.12)';
                          e.currentTarget.style.color = '#60a5fa';
                        }}
                        title="View and assign beds"
                      >
                        <Bed size={14} />
                        <span>Manage Beds</span>
                        <ChevronRight size={13} />
                      </button>

                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRoom(rm);
                              setEditModalOpen(true);
                            }}
                            style={{
                              padding: '0.45rem 0.65rem',
                              backgroundColor: 'rgba(32, 32, 32, 0.12)',
                              border: '1px solid #E5E5E5',
                              borderRadius: '8px',
                              color: '#202020',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                            }}
                            title="Edit room specifications"
                          >
                            <Edit3 size={13} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRoom(rm)}
                            style={{
                              padding: '0.45rem 0.65rem',
                              backgroundColor: 'rgba(239, 68, 68, 0.12)',
                              border: '1px solid #E5E5E5',
                              borderRadius: '8px',
                              color: '#f87171',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                            }}
                            title="Delete room"
                          >
                            <Trash2 size={13} />
                            <span>Delete</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Bed Allocation Layout: Structured Column Alignment */}
                  <div
                    style={{
                      backgroundColor: 'rgba(0, 0, 0, 0.25)',
                      borderRadius: '8px',
                      padding: '0.75rem 1rem',
                      border: '1px solid #E5E5E5',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#4B5563', fontWeight: 700 }}>
                        Bed Allocation Layout ({bedsList.length} Beds)
                      </span>
                      <span style={{ fontSize: '0.72rem', color: available > 0 ? '#34d399' : '#f87171', fontWeight: 600 }}>
                        {available > 0 ? `${available} bed(s) available for booking` : 'Fully occupied'}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                        gap: '0.5rem',
                      }}
                    >
                      {bedsList.map((b) => {
                        const isAvail = b.status === 'available';
                        const isOcc = b.status === 'occupied';

                        return (
                          <div
                            key={b.bedNumber}
                            style={{
                              padding: '0.45rem 0.65rem',
                              borderRadius: '6px',
                              backgroundColor: isAvail ? 'rgba(52, 211, 153, 0.08)' : isOcc ? 'rgba(239, 68, 68, 0.08)' : 'rgba(245, 158, 11, 0.08)',
                              border: `1px solid ${isAvail ? 'rgba(52, 211, 153, 0.25)' : isOcc ? 'rgba(239, 68, 68, 0.25)' : 'rgba(245, 158, 11, 0.25)'}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              fontSize: '0.75rem',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <Bed size={13} color={isAvail ? '#34d399' : isOcc ? '#f87171' : '#fbbf24'} />
                              <span style={{ fontWeight: 600, color: '#202020' }}>
                                Bed {b.bedNumber}
                              </span>
                            </div>
                            <span
                              style={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                textTransform: 'capitalize',
                                color: isAvail ? '#34d399' : isOcc ? '#f87171' : '#fbbf24',
                              }}
                            >
                              {isAvail ? 'Vacant' : isOcc ? 'Occupied' : (b.status || 'Vacant')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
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
            Showing <strong style={{ color: '#202020' }}>{filteredRooms.length}</strong> of{' '}
            <strong style={{ color: '#202020' }}>{roomsList.length}</strong> rooms ({summary.occupiedBeds} occupied beds, {summary.availableBeds} vacant beds)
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

      {/* Edit Room Modal Sub-dialog */}
      {isAdmin && editModalOpen && (
        <EditRoomModal
          isOpen={editModalOpen}
          room={editingRoom}
          onClose={() => setEditModalOpen(false)}
          onRoomUpdated={() => {
            fetchRooms();
          }}
        />
      )}
    </div>
  );
}

