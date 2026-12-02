import React, { useState, useEffect } from 'react';
import { rooms } from '../services/api';
import { Bed, Users, ShieldCheck, MapPin, ArrowUpRight, Search, Loader2, Plus, Trash2, Edit3 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Pagination from './Pagination';
import CreateRoomModal from './CreateRoomModal';
import EditRoomModal from './EditRoomModal';

export default function PropertiesSection({ onSelectProperty, onBookViewing }) {
  const [roomList, setRoomList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;
  const { isAdmin, isResident, user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState(isResident && !isAdmin ? 'My Allocated Room' : 'All');

  const handleDeleteRoomCard = async (room) => {
    const roomId = room._id || room.id;
    const rNum = room.roomNumber || 'this room';
    const occupied = room.occupiedCount || room.occupiedBeds || 0;

    if (occupied > 0) {
      alert(`Cannot delete Room ${rNum}: it currently has ${occupied} active occupant(s). Please unassign or check out residents first.`);
      return;
    }

    if (!window.confirm(`Are you sure you want to permanently delete Room ${rNum}? This action cannot be undone.`)) {
      return;
    }

    try {
      await rooms.delete(roomId);
      await loadRooms();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete room.');
    }
  };

  const categories = isResident && !isAdmin
    ? ['My Allocated Room', 'All', 'Single', 'Double', 'Triple', 'Dormitory']
    : ['All', 'Single', 'Double', 'Triple', 'Dormitory'];

  const loadRooms = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (selectedCategory !== 'All' && selectedCategory !== 'My Allocated Room') {
        params.type = selectedCategory.toLowerCase();
      }
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await rooms.getAll(params);
      const data = res.data?.data || res.data;
      setRoomList(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load rooms. Please check your connection.');
      setRoomList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    loadRooms();
  }, [selectedCategory]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    loadRooms();
  };

  return (
    <section
      id="properties"
      style={{
        padding: '7rem 0',
        backgroundColor: '#f5f2ec',
        borderTop: '1px solid rgba(26, 26, 26, 0.06)',
      }}
    >
      <div className="w-content-width" style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
        {/* Header */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '1rem' }}>

          <h2
            className="font-serif text-balance"
            style={{
              fontSize: 'clamp(2.5rem, 5vw, 4.25rem)',
              fontWeight: 500,
              lineHeight: 1.15,
              color: '#1a1a1a',
            }}
          >
            Rooms & Beds
          </h2>

          <p
            className="text-balance"
            style={{
              fontSize: '1.1rem',
              lineHeight: 1.6,
              color: 'rgba(26, 26, 26, 0.7)',
              maxWidth: '650px',
            }}
          >
            Explore available rooms and bed allocations across Block A and Block B, curated for student focus and resident comfort.
          </p>
        </div>

        {/* Filter and Search Bar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.25rem',
            padding: '1rem 1.5rem',
            backgroundColor: '#ffffff',
            borderRadius: '1rem',
            boxShadow: '0 4px 18px rgba(0, 0, 0, 0.04)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {/* Category Tabs */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '0.45rem 1.1rem',
                  borderRadius: '9999px',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  border: 'none',
                  transition: 'all 0.25s ease',
                  backgroundColor: selectedCategory === cat ? '#1a1a1a' : 'transparent',
                  color: selectedCategory === cat ? '#faf8f5' : '#666',
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Right Actions: Search Form & Admin Add Room */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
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
                width: '260px',
              }}
            >
              <Search size={16} color="#888" />
              <input
                type="text"
                placeholder="Search room number or floor..."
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

            {isAdmin && (
              <button
                type="button"
                onClick={() => setCreateModalOpen(true)}
                className="btn-gold"
                style={{
                  padding: '0.45rem 1rem',
                  borderRadius: '9999px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Plus size={16} />
                <span>+ Add Room</span>
              </button>
            )}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '5rem 0', gap: '0.75rem' }}>
            <Loader2 size={24} className="animate-spin" color="#737373" />
            <span style={{ color: '#666', fontSize: '0.95rem' }}>Fetching hostel rooms and bed allocations...</span>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div
            style={{
              padding: '1.5rem',
              backgroundColor: '#fff0f0',
              border: '1px solid #fecaca',
              borderRadius: '0.75rem',
              textAlign: 'center',
              color: '#991b1b',
            }}
          >
            <p>{error}</p>
            <button onClick={loadRooms} className="btn-primary" style={{ marginTop: '0.75rem' }}>
              Retry
            </button>
          </div>
        )}

        {/* Rooms Grid */}
        {!loading && !error && (() => {
          const filteredRooms = roomList.filter((item) => {
            if (selectedCategory === 'My Allocated Room' && isResident && !isAdmin) {
              return Boolean(
                user?.roomNumber === item.roomNumber ||
                user?.allocatedRoom?.roomNumber === item.roomNumber ||
                (user?.roomId && String(user.roomId) === String(item._id || item.id)) ||
                (user?.allocatedRoom?._id && String(user.allocatedRoom._id) === String(item._id || item.id))
              );
            }
            return true;
          });

          if (filteredRooms.length === 0) {
            return (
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
                <Bed size={48} strokeWidth={1} style={{ margin: '0 auto 1rem', opacity: 0.5, color: '#202020' }} />
                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1a1a1a', marginBottom: '0.5rem' }}>
                  {selectedCategory === 'My Allocated Room' ? 'No Allocated Room Found' : 'No rooms found'}
                </h3>
                <p style={{ fontSize: '0.95rem', maxWidth: '400px', margin: '0 auto' }}>
                  {selectedCategory === 'My Allocated Room'
                    ? 'You have not been assigned to a room yet. Your application is currently awaiting administrator room allocation.'
                    : 'There are currently no rooms matching your search criteria.'}
                </p>
              </div>
            );
          }

          return (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
                  gap: '2.5rem 2rem',
                }}
              >
                {filteredRooms.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((item) => {
              const imageSrc =
                item.images?.[0] ||
                item.imageSrc ||
                'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80';
              const title = item.title || `Room ${item.roomNumber}`;
              const category = (item.type || item.category || 'Standard').toUpperCase();
              const location = item.location || `Floor ${item.floor || 1}`;
              const priceFormatted = item.priceFormatted || `₹${Number(item.rentPerBed || item.price || 0).toLocaleString()}/bed`;
              const capacity = item.capacity || item.bedrooms || 1;
              const occupiedBeds = item.occupiedBeds !== undefined ? item.occupiedBeds : (item.bathrooms || 0);
              const availableBeds = Math.max(0, capacity - occupiedBeds);
              const status = item.status || (availableBeds > 0 ? 'Available' : 'Occupied');
              const description = item.description || item.amenities?.join(', ') || 'Fully furnished hostel room with basic utilities.';

              const normalizedItem = {
                ...item,
                imageSrc,
                title,
                category,
                location,
                priceFormatted,
                capacity,
                occupiedBeds,
                availableBeds,
                status,
                description,
              };

              const isMyAllocatedRoom =
                isResident &&
                Boolean(
                  user?.roomNumber === item.roomNumber ||
                  user?.allocatedRoom?.roomNumber === item.roomNumber ||
                  (user?.roomId && String(user.roomId) === String(item._id || item.id)) ||
                  (user?.allocatedRoom?._id && String(user.allocatedRoom._id) === String(item._id || item.id))
                );

              return (
                <div
                  key={item.id || item._id}
                  className="property-card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                    height: '100%',
                    backgroundColor: '#ffffff',
                    borderRadius: '1.25rem',
                    overflow: 'hidden',
                    padding: '1.25rem',
                    border: isMyAllocatedRoom ? '2px solid #202020' : '1px solid var(--border-subtle)',
                    boxShadow: isMyAllocatedRoom ? '0 10px 25px rgba(32, 32, 32, 0.15)' : 'none',
                  }}
                >
                  {/* Image Card Container */}
                  <div
                    style={{
                      position: 'relative',
                      aspectRatio: '16/11',
                      borderRadius: '0.85rem',
                      overflow: 'hidden',
                      backgroundColor: '#e5e0d8',
                      cursor: 'pointer',
                    }}
                    onClick={() => onSelectProperty?.(normalizedItem)}
                  >
                    <img
                      src={imageSrc}
                      alt={title}
                      className="property-image"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                      }}
                      loading="lazy"
                    />
                    {/* Category Pill on top left */}
                    <div
                      style={{
                        position: 'absolute',
                        top: '1rem',
                        left: '1rem',
                        backgroundColor: 'rgba(26, 26, 26, 0.75)',
                        backdropFilter: 'blur(8px)',
                        color: '#ffffff',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        padding: '0.3rem 0.8rem',
                        borderRadius: '999px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                      }}
                    >
                      {category}
                    </div>

                    {/* Price Tag on bottom right */}
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '1rem',
                        right: '1rem',
                        backgroundColor: '#1a1a1a',
                        color: '#202020',
                        fontFamily: 'var(--font-serif)',
                        fontSize: '1.05rem',
                        fontWeight: 600,
                        padding: '0.35rem 0.9rem',
                        borderRadius: '999px',
                        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
                      }}
                    >
                      {priceFormatted}
                    </div>
                  </div>

                  {/* Details */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', flex: 1, padding: '0.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
                      <h3
                        className="font-serif"
                        style={{
                          fontSize: '1.75rem',
                          fontWeight: 600,
                          color: '#1a1a1a',
                          cursor: 'pointer',
                          lineHeight: 1.2,
                        }}
                        onClick={() => onSelectProperty?.(normalizedItem)}
                      >
                        {title}
                      </h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.85rem', color: '#666', flexShrink: 0, marginTop: '0.25rem' }}>
                        <MapPin size={14} color="#737373" />
                        <span>{location}</span>
                      </div>
                    </div>

                    <p style={{ fontSize: '0.95rem', color: '#666', lineHeight: 1.55 }}>
                      {description}
                    </p>

                    {/* Specs Row */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1.25rem',
                        paddingTop: '0.75rem',
                        marginTop: 'auto',
                        borderTop: '1px solid rgba(26, 26, 26, 0.07)',
                        fontSize: '0.85rem',
                        color: '#444',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Bed size={16} color="#737373" />
                        <span>{capacity} Beds</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Users size={16} color="#737373" />
                        <span>{occupiedBeds} Occupied</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span
                          style={{
                            padding: '0.15rem 0.5rem',
                            borderRadius: '999px',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            backgroundColor: status === 'Available' ? '#d1fae5' : '#fee2e2',
                            color: status === 'Available' ? '#065f46' : '#991b1b',
                          }}
                        >
                          {status}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem' }}>
                      <button
                        onClick={() => onSelectProperty?.(normalizedItem)}
                        className="btn-primary"
                        style={{ flex: 1, padding: '0.65rem 1rem' }}
                      >
                        <span>View Details</span>
                        <ArrowUpRight size={15} />
                      </button>
                      <button
                        onClick={() => onBookViewing?.(normalizedItem)}
                        className="btn-secondary"
                        style={{ padding: '0.65rem 1rem', whiteSpace: 'nowrap' }}
                        title={isAdmin ? "Assign resident to an available bed" : "View bed details and occupancy"}
                      >
                        {isAdmin ? 'Assign Bed' : isMyAllocatedRoom ? 'My Bed & Room' : 'View Beds'}
                      </button>
                    </div>

                    {/* Admin Quick Room Management on Card */}
                    {isAdmin && (
                      <div
                        style={{
                          display: 'flex',
                          gap: '0.5rem',
                          marginTop: '0.65rem',
                          paddingTop: '0.65rem',
                          borderTop: '1px solid rgba(26, 26, 26, 0.08)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRoom(item);
                            setEditModalOpen(true);
                          }}
                          style={{
                            flex: 1,
                            padding: '0.45rem 0.65rem',
                            borderRadius: '8px',
                            backgroundColor: 'rgba(32, 32, 32, 0.12)',
                            border: '1px solid rgba(32, 32, 32, 0.4)',
                            color: '#854d0e',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.35rem',
                          }}
                        >
                          <Edit3 size={13} />
                          <span>Edit Room</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRoomCard(item)}
                          style={{
                            padding: '0.45rem 0.75rem',
                            borderRadius: '8px',
                            backgroundColor: 'rgba(239, 68, 68, 0.08)',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            color: '#991b1b',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.35rem',
                          }}
                          title="Delete this room"
                        >
                          <Trash2 size={13} />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={Math.ceil(filteredRooms.length / pageSize) || 1}
            totalItems={filteredRooms.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        </>
          );
        })()}
      </div>

      {/* Admin Create Room Modal */}
      {isAdmin && (
        <CreateRoomModal
          isOpen={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onRoomCreated={() => {
            loadRooms();
          }}
        />
      )}

      {/* Admin Edit Room Modal */}
      {isAdmin && editModalOpen && (
        <EditRoomModal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          room={editingRoom}
          onRoomUpdated={() => {
            loadRooms();
          }}
        />
      )}
    </section>
  );
}
