import React, { useState, useEffect } from 'react';
import { X, Bed, Users, CheckCircle, MapPin, ShieldCheck, Home, ArrowRight, UserMinus, Plus, Trash2, Edit3 } from 'lucide-react';
import { rooms, residents } from '../services/api';
import { useAuth } from '../context/AuthContext';
import EditRoomModal from './EditRoomModal';

export default function PropertyModal({ property, onClose, onInquirySuccess, onRequestTransfer }) {
  if (!property) return null;

  const { isAdmin, isResident, user } = useAuth();
  const fallbackImage = 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80';
  const images = property.images && property.images.length > 0 ? property.images : (property.gallery && property.gallery.length > 0 ? property.gallery : [property.imageSrc || fallbackImage]);

  const [currentRoom, setCurrentRoom] = useState(property);
  const [activeImage, setActiveImage] = useState(images[0] || fallbackImage);
  const [residentOptions, setResidentOptions] = useState([]);
  const [formData, setFormData] = useState({
    residentId: '',
    bedNumber: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Fetch updated live room details
  useEffect(() => {
    const roomId = property._id || property.id;
    if (roomId && roomId !== 'resident-room') {
      rooms.getById(roomId).then((res) => {
        const roomData = res.data?.data || res.data;
        if (roomData) setCurrentRoom(roomData);
      }).catch((err) => console.warn('Could not fetch room details:', err));
    }
  }, [property._id, property.id]);

  const displayRoom = currentRoom || property;
  const capacity = displayRoom.capacity || displayRoom.bedrooms || 1;
  const occupiedBeds = displayRoom.occupiedBeds !== undefined ? displayRoom.occupiedBeds : (displayRoom.bathrooms || 0);
  const availableBeds = Math.max(0, capacity - occupiedBeds);

  const bedsList = (displayRoom.beds && displayRoom.beds.length > 0)
    ? displayRoom.beds
    : Array.from({ length: capacity }, (_, i) => ({
        bedNumber: String.fromCharCode(65 + i),
        status: i < occupiedBeds ? 'occupied' : 'available',
      }));

  const availableBedsList = bedsList.filter((b) => b.status === 'available');

  useEffect(() => {
    if (isAdmin) {
      residents.getAll().then((res) => {
        const list = res.data?.data || res.data || [];
        setResidentOptions(list);
        if (list.length > 0) {
          // Pre-select first pending resident if available, else first resident
          const pendingRes = list.find((r) => r.status === 'pending');
          setFormData((prev) => ({
            ...prev,
            residentId: pendingRes ? pendingRes._id : list[0]._id,
            bedNumber: availableBedsList.length > 0 ? availableBedsList[0].bedNumber : '',
          }));
        }
      }).catch((err) => console.warn('Could not load residents for room picker:', err));
    }
  }, [isAdmin, property._id, availableBedsList.length]);

  const rentFormatted = displayRoom.rentPerBed ? `₹${Number(displayRoom.rentPerBed).toLocaleString()}/month per bed` : (displayRoom.priceFormatted || '₹8,500/month per bed');
  const roomTitle = displayRoom.roomNumber ? `Room ${displayRoom.roomNumber}` : (displayRoom.title || 'Hostel Room');
  const roomType = (displayRoom.type || displayRoom.category || 'Standard').toUpperCase();
  const locationText = `Floor ${displayRoom.floor || 1} • Block A • ${displayRoom.type || 'Single/Shared'}`;
  const amenities = displayRoom.amenities || displayRoom.features || [
    'Attached Washroom',
    'Personal Wardrobe',
    'High-Speed Wi-Fi',
    'Study Table & Ergonomic Chair',
    'Air Conditioning / Cooler',
    'Daily Housekeeping',
  ];

  const isUserAllocatedHere =
    isResident &&
    (user?.roomNumber === displayRoom.roomNumber ||
      user?.roomId === (displayRoom._id || displayRoom.id) ||
      user?.allocatedRoom?.roomNumber === displayRoom.roomNumber ||
      user?.allocatedRoom?._id === (displayRoom._id || displayRoom.id));

  const checkIsMyBed = (bed) => {
    if (!isUserAllocatedHere) return false;
    const myBed = String(user?.bedNumber || user?.allocatedBed || '').trim().toUpperCase();
    const thisBed = String(bed.bedNumber || '').trim().toUpperCase();
    return myBed && thisBed && myBed === thisBed;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.residentId) {
      setStatusMessage({ type: 'error', text: 'Please select a resident to assign.' });
      return;
    }
    if (!formData.bedNumber) {
      setStatusMessage({ type: 'error', text: 'Please select an available bed in this room.' });
      return;
    }

    setSubmitting(true);
    setStatusMessage(null);
    try {
      const roomId = displayRoom._id || displayRoom.id;
      const res = await rooms.assign(roomId, {
        residentId: formData.residentId,
        bedNumber: formData.bedNumber,
        notes: formData.notes,
      });
      setStatusMessage({ type: 'success', text: res.data?.message || 'Resident assigned to room bed successfully!' });
      const updated = await rooms.get(roomId);
      if (updated.data?.data) setCurrentRoom(updated.data.data);
      onInquirySuccess?.();
    } catch (err) {
      const msg = err.response?.data?.message || 'Bed assignment failed. Please check bed availability.';
      setStatusMessage({ type: 'error', text: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnassign = async (residentId) => {
    if (!window.confirm('Confirm unassigning resident from this room?')) return;
    setStatusMessage(null);
    try {
      const roomId = displayRoom._id || displayRoom.id;
      await rooms.unassign(roomId, { residentId });
      setStatusMessage({ type: 'success', text: 'Resident unassigned successfully. Bed is now available.' });
      const updated = await rooms.get(roomId);
      if (updated.data?.data) setCurrentRoom(updated.data.data);
      onInquirySuccess?.();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.response?.data?.message || 'Failed to unassign resident.' });
    }
  };

  const handleAddBed = async () => {
    const nextChar = String.fromCharCode(65 + bedsList.length);
    const defaultNext = `${displayRoom.roomNumber}-${nextChar}`;
    const inputBed = window.prompt(`Enter bed number to add to Room ${displayRoom.roomNumber}:`, defaultNext);
    if (!inputBed || !inputBed.trim()) return;

    try {
      setSubmitting(true);
      const res = await rooms.addBed(displayRoom._id || displayRoom.id, { bedNumber: inputBed.trim() });
      const updated = res.data?.data || res.data;
      if (updated) setCurrentRoom(updated);
      setStatusMessage({ type: 'success', text: `Bed ${inputBed.trim()} added successfully to Room ${displayRoom.roomNumber}.` });
      onInquirySuccess?.();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.response?.data?.message || 'Failed to add bed to room.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBed = async (bedNumber) => {
    if (!window.confirm(`Are you sure you want to remove Bed ${bedNumber} from Room ${displayRoom.roomNumber}?`)) {
      return;
    }
    try {
      setSubmitting(true);
      const res = await rooms.deleteBed(displayRoom._id || displayRoom.id, bedNumber);
      const updated = res.data?.data || res.data;
      if (updated) setCurrentRoom(updated);
      setStatusMessage({ type: 'success', text: `Bed ${bedNumber} removed from Room ${displayRoom.roomNumber}.` });
      onInquirySuccess?.();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.response?.data?.message || 'Failed to delete bed from room.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditBed = async (bedNumber) => {
    const newBedName = window.prompt(`Enter new label/number for Bed ${bedNumber}:`, bedNumber);
    if (!newBedName || !newBedName.trim() || newBedName.trim().toUpperCase() === bedNumber.toUpperCase()) {
      return;
    }

    try {
      setSubmitting(true);
      const roomId = displayRoom._id || displayRoom.id;
      const res = await rooms.updateBed(roomId, bedNumber, { newBedNumber: newBedName.trim() });
      const updated = res.data?.data || res.data;
      if (updated) setCurrentRoom(updated);
      setStatusMessage({ type: 'success', text: `Bed ${bedNumber} renamed to ${newBedName.trim()}.` });
      onInquirySuccess?.();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.response?.data?.message || 'Failed to rename bed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRoom = async () => {
    const roomId = displayRoom._id || displayRoom.id;
    if (!roomId) return;

    if (occupiedBeds > 0) {
      alert(`Cannot delete Room ${roomTitle}: it currently has ${occupiedBeds} active resident(s). Please unassign or check out residents before deleting this room.`);
      return;
    }

    if (!window.confirm(`Are you sure you want to permanently delete Room ${roomTitle}? This will remove all its beds and details.`)) {
      return;
    }

    try {
      setSubmitting(true);
      await rooms.delete(roomId);
      alert(`Room ${roomTitle} has been deleted successfully.`);
      onInquirySuccess?.();
      onClose();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete room.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="no-scrollbar"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        backgroundColor: 'rgba(23, 23, 23, 0.65)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(1rem, 3vw, 2.5rem) 1rem',
        overflowY: 'auto',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
      onClick={onClose}
    >
      <div
        className="no-scrollbar"
        style={{
          position: 'relative',
          backgroundColor: '#faf8f5',
          borderRadius: '1.5rem',
          maxWidth: '1000px',
          width: '100%',
          maxHeight: '90vh',
          margin: 'auto 0',
          overflowY: 'auto',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
          border: '1px solid #E5E5E5',
          color: '#1a1a1a',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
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
            transition: 'background-color 0.2s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1a1a1a')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(26, 26, 26, 0.8)')}
        >
          <X size={20} />
        </button>

        {/* Hero Gallery */}
        <div style={{ position: 'relative', height: 'clamp(240px, 45vh, 420px)', backgroundColor: '#FFFFFF', overflow: 'hidden' }}>
          <img
            src={activeImage}
            alt={roomTitle}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '1rem',
              left: '1.5rem',
              display: 'flex',
              gap: '0.5rem',
            }}
          >
            {images.map((img, idx) => (
              <img
                key={idx}
                src={img}
                alt="Thumbnail"
                onClick={() => setActiveImage(img)}
                style={{
                  width: '60px',
                  height: '45px',
                  borderRadius: '6px',
                  objectFit: 'cover',
                  cursor: 'pointer',
                  border: activeImage === img ? '2px solid #202020' : '2px solid rgba(255,255,255,0.6)',
                  opacity: activeImage === img ? 1 : 0.7,
                }}
              />
            ))}
          </div>

          <div
            style={{
              position: 'absolute',
              top: '1.25rem',
              left: '1.5rem',
              backgroundColor: 'rgba(26, 26, 26, 0.75)',
              color: '#202020',
              padding: '0.4rem 1rem',
              borderRadius: '999px',
              fontFamily: 'var(--font-serif)',
              fontSize: '1.2rem',
              fontWeight: 600,
              backdropFilter: 'blur(8px)',
            }}
          >
            {rentFormatted}
          </div>
        </div>

        {/* Modal Content */}
        <div style={{ padding: 'clamp(1.25rem, 3vw, 2.5rem)', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Title and Specs */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
            <div>
              <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#202020', fontWeight: 600 }}>
                {roomType}
              </span>
              <h2 className="font-serif" style={{ fontSize: '2.5rem', fontWeight: 600, margin: '0.2rem 0' }}>
                {roomTitle}
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#666', fontSize: '0.95rem' }}>
                <MapPin size={16} color="#737373" />
                <span>{locationText}</span>
              </div>
            </div>

            {/* Specs row (3 boxes: Capacity, Occupied, Available) */}
            <div style={{ display: 'flex', gap: '1.5rem', backgroundColor: '#ffffff', padding: '0.9rem 1.5rem', borderRadius: '1rem', border: '1px solid var(--border-subtle)' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', fontWeight: 600 }}>
                  <Bed size={16} color="#737373" />
                  <span>{capacity}</span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Capacity Beds</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', fontWeight: 600 }}>
                  <Users size={16} color="#737373" />
                  <span>{occupiedBeds}</span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Occupied Beds</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', fontWeight: 600 }}>
                  <CheckCircle size={16} color="#737373" />
                  <span>{availableBeds}</span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Available Beds</div>
              </div>
            </div>
          </div>

          {/* Admin Controls: Edit Room & Delete Room */}
          {isAdmin && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
                padding: '0.75rem 1.25rem',
                backgroundColor: '#ffffff',
                border: '1px solid #E5E5E5',
                borderRadius: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', fontWeight: 600, color: '#1a1a1a' }}>
                <ShieldCheck size={16} color="#737373" />
                <span>Admin Room Management</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(true)}
                  className="btn-secondary"
                  style={{
                    padding: '0.4rem 0.85rem',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    cursor: 'pointer',
                  }}
                >
                  <Edit3 size={14} color="#737373" />
                  <span>Edit Room Details</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeleteRoom}
                  disabled={submitting}
                  style={{
                    padding: '0.4rem 0.85rem',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#991b1b',
                    backgroundColor: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid #E5E5E5',
                    borderRadius: '8px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    cursor: 'pointer',
                  }}
                >
                  <Trash2 size={14} color="#991b1b" />
                  <span>Delete Room</span>
                </button>
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.25rem', marginBottom: '0.5rem' }}>
              Room Overview & Policies
            </h4>
            <p style={{ lineHeight: 1.7, color: '#444' }}>
              {property.description || 'Modern, ventilated accommodation with private study desks, individual charging sockets, high-speed Wi-Fi, and 24/7 power backup.'}
            </p>
          </div>

          {/* Amenities */}
          {amenities && amenities.length > 0 && (
            <div>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.25rem', marginBottom: '0.75rem' }}>
                Included Room Amenities
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                {amenities.map((feat, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', color: '#333' }}>
                    <CheckCircle size={16} color="#737373" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bed Details Section (Visible to BOTH Residents and Admins) */}
          <div
            style={{
              backgroundColor: '#ffffff',
              padding: '1.75rem',
              borderRadius: '1.25rem',
              border: '1px solid var(--border-subtle)',
              marginTop: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <Bed size={22} color="#737373" />
                <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.35rem', margin: 0 }}>
                  Room Bed Details & Occupancy
                </h4>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '0.2rem 0.65rem',
                    borderRadius: '999px',
                    backgroundColor: '#f3f4f6',
                    color: '#374151',
                  }}
                >
                  {capacity} Total Beds
                </span>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '0.2rem 0.65rem',
                    borderRadius: '999px',
                    backgroundColor: '#dcfce7',
                    color: '#15803d',
                  }}
                >
                  {availableBeds} Available
                </span>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '0.2rem 0.65rem',
                    borderRadius: '999px',
                    backgroundColor: '#fee2e2',
                    color: '#991b1b',
                  }}
                >
                  {occupiedBeds} Occupied
                </span>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={handleAddBed}
                    disabled={submitting}
                    style={{
                      padding: '0.25rem 0.75rem',
                      borderRadius: '999px',
                      backgroundColor: '#F5F5F3',
                      border: '1px solid #E5E5E5',
                      color: '#854d0e',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                    }}
                    title="Add a new bed to this room"
                  >
                    <Plus size={13} />
                    <span>+ Add Bed</span>
                  </button>
                )}
              </div>
            </div>

            <p style={{ fontSize: '0.85rem', color: '#666', marginBottom: '1.25rem' }}>
              {isAdmin
                ? `Manage allocations for ${roomTitle}. Assign enrolled residents to free beds or unassign occupants.`
                : `Bed layout and real-time status for ${roomTitle}. Bed allocations and moves are handled exclusively by the hostel administrator.`}
            </p>

            {/* Bed Layout Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
              {bedsList.map((b) => {
                const isBedAvailable = b.status === 'available';
                const isBedOccupied = b.status === 'occupied';
                const isCurrentResidentBed = checkIsMyBed(b);

                return (
                  <div
                    key={b.bedNumber}
                    style={{
                      padding: '0.85rem 1rem',
                      borderRadius: '10px',
                      border: isCurrentResidentBed
                        ? '2px solid #202020'
                        : `1px solid ${isBedAvailable ? '#bbf7d0' : isBedOccupied ? '#fecaca' : '#fef08a'}`,
                      backgroundColor: isCurrentResidentBed
                        ? '#fffdfa'
                        : isBedAvailable
                        ? '#f0fdf4'
                        : isBedOccupied
                        ? '#fef2f2'
                        : '#fefce8',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem',
                      boxShadow: isCurrentResidentBed ? '0 4px 12px rgba(32, 32, 32, 0.2)' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <Bed size={16} color={isCurrentResidentBed ? '#202020' : '#666'} />
                        <span style={{ fontWeight: 700, fontSize: '0.925rem', color: '#1a1a1a' }}>
                          Bed {b.bedNumber}
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleEditBed(b.bedNumber)}
                            disabled={submitting}
                            title={`Edit/Rename Bed ${b.bedNumber}`}
                            style={{
                              backgroundColor: 'transparent',
                              border: 'none',
                              color: '#9ca3af',
                              cursor: 'pointer',
                              padding: '0.15rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              borderRadius: '4px',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.color = '#202020'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.color = '#9ca3af'; }}
                          >
                            <Edit3 size={13} />
                          </button>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span
                          style={{
                            fontSize: '0.725rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                            padding: '0.15rem 0.55rem',
                            borderRadius: '999px',
                            backgroundColor: isBedAvailable
                              ? '#dcfce7'
                              : isBedOccupied
                              ? '#fee2e2'
                              : '#fef08a',
                            color: isBedAvailable
                              ? '#166534'
                              : isBedOccupied
                              ? '#991b1b'
                              : '#854d0e',
                          }}
                        >
                          {b.status}
                        </span>
                        {isAdmin && isBedAvailable && (
                          <button
                            type="button"
                            onClick={() => handleDeleteBed(b.bedNumber)}
                            disabled={submitting}
                            title={`Remove vacant Bed ${b.bedNumber}`}
                            style={{
                              backgroundColor: 'transparent',
                              border: 'none',
                              color: '#9ca3af',
                              cursor: 'pointer',
                              padding: '0.2rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              borderRadius: '4px',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.color = '#ef4444'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.color = '#9ca3af'; }}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    {isCurrentResidentBed && (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          color: '#854d0e',
                          backgroundColor: '#F5F5F3',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '6px',
                          alignSelf: 'flex-start',
                        }}
                      >
                        ★ Your Allocated Bed
                      </div>
                    )}

                    {/* Unassign button (ONLY FOR ADMIN) */}
                    {isAdmin && isBedOccupied && (b.residentId || b._id) && (
                      <div style={{ marginTop: '0.25rem', paddingTop: '0.4rem', borderTop: '1px solid #E5E5E5' }}>
                        <button
                          type="button"
                          onClick={() => handleUnassign(b.residentId || b._id)}
                          title="Unassign occupant from this bed"
                          style={{
                            backgroundColor: 'transparent',
                            border: 'none',
                            color: '#991b1b',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            padding: 0,
                          }}
                        >
                          <UserMinus size={13} />
                          <span>Unassign Occupant</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* If NOT Admin: Show View-Only Policy Notice */}
            {!isAdmin && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.65rem',
                  padding: '0.85rem 1rem',
                  backgroundColor: '#faf8f5',
                  border: '1px solid #E5E5E5',
                  borderRadius: '10px',
                  marginTop: '1.25rem',
                }}
              >
                <ShieldCheck size={18} color="#737373" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontSize: '0.825rem', fontWeight: 600, color: '#1a1a1a' }}>
                    Bed Allocation Policy (View-Only Mode)
                  </div>
                  <div style={{ fontSize: '0.785rem', color: '#666', marginTop: '0.2rem', lineHeight: 1.45 }}>
                    Residents can view bed details, occupancy, and room amenities. Bed allocations and room transfers are handled strictly by the hostel administrator.
                  </div>
                </div>
              </div>
            )}

            {/* Resident Request Room Transfer Action */}
            {!isAdmin && isResident && !isUserAllocatedHere && availableBeds > 0 && onRequestTransfer && (
              <div style={{ marginTop: '1.25rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    const firstFree = bedsList.find((b) => b.status === 'available');
                    onRequestTransfer(displayRoom, firstFree?.bedNumber || '');
                  }}
                  className="btn-gold"
                  style={{
                    width: '100%',
                    padding: '0.85rem 1.25rem',
                    borderRadius: '10px',
                    fontSize: '0.925rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    cursor: 'pointer',
                  }}
                >
                  <span>Request Room Transfer</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            )}
          </div>

          {/* Admin Assignment Form (ONLY FOR ADMIN) */}
          {isAdmin && (
            <div
              style={{
                backgroundColor: '#ffffff',
                padding: '2rem',
                borderRadius: '1.25rem',
                border: '1px solid var(--border-subtle)',
                marginTop: '0.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <ShieldCheck size={20} color="#737373" />
                <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem' }}>
                  Assign Bed to Resident
                </h4>
              </div>
              <p style={{ fontSize: '0.875rem', color: '#666', marginBottom: '1.5rem' }}>
                Select an enrolled resident and an available bed in {roomTitle} to allocate.
              </p>

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#444', marginBottom: '0.3rem' }}>
                      Select Resident *
                    </label>
                    <select
                      required
                      value={formData.residentId}
                      onChange={(e) => setFormData({ ...formData, residentId: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: '#faf8f5',
                        outline: 'none',
                        fontSize: '0.9rem',
                      }}
                    >
                      {residentOptions.length === 0 ? (
                        <option value="">No residents found</option>
                      ) : (
                        residentOptions.map((res) => (
                          <option key={res._id} value={res._id}>
                            {res.name} ({res.email}) [{res.status}]
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#444', marginBottom: '0.3rem' }}>
                      Select Free Bed in {roomTitle} *
                    </label>
                    <select
                      required
                      value={formData.bedNumber}
                      onChange={(e) => setFormData({ ...formData, bedNumber: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: '#faf8f5',
                        outline: 'none',
                        fontSize: '0.9rem',
                      }}
                    >
                      {availableBedsList.length === 0 ? (
                        <option value="">No available beds in this room</option>
                      ) : (
                        availableBedsList.map((b) => (
                          <option key={b.bedNumber} value={b.bedNumber}>
                            Bed {b.bedNumber} (Status: Available)
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#444', marginBottom: '0.3rem' }}>
                    Special Allocation Notes
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Ground floor request, vegetarian roommate preference..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: '#faf8f5',
                      outline: 'none',
                      fontFamily: 'inherit',
                    }}
                  />
                </div>

                {statusMessage && (
                  <div
                    style={{
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      fontSize: '0.875rem',
                      backgroundColor: statusMessage.type === 'success' ? '#ecfdf5' : '#fef2f2',
                      color: statusMessage.type === 'success' ? '#065f46' : '#991b1b',
                      border: `1px solid ${statusMessage.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
                    }}
                  >
                    {statusMessage.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-gold"
                  style={{
                    padding: '0.85rem',
                    fontSize: '0.95rem',
                    width: '100%',
                    marginTop: '0.5rem',
                  }}
                >
                  {submitting ? 'Assigning Resident...' : 'Confirm Bed Assignment'}
                </button>
              </form>
            </div>
          )}

          {/* Resident Details View (Hostel Information) */}
          {!isAdmin && (
            <div
              style={{
                backgroundColor: '#ffffff',
                padding: '2rem',
                borderRadius: '1.25rem',
                border: '1px solid var(--border-subtle)',
                marginTop: '0.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Home size={20} color="#737373" />
                <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem' }}>
                  Hostel Living & Stay Details
                </h4>
              </div>
              <p style={{ fontSize: '0.875rem', color: '#666', marginBottom: '1.25rem' }}>
                Essential hostel information and campus protocols for {roomTitle}.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', fontSize: '0.9rem' }}>
                <div style={{ padding: '0.75rem 1rem', backgroundColor: '#faf8f5', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Warden Desk</div>
                  <div style={{ fontWeight: 600, color: '#1a1a1a', marginTop: '0.2rem' }}>Block A Office, Ext 104</div>
                </div>
                <div style={{ padding: '0.75rem 1rem', backgroundColor: '#faf8f5', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Gate Curfew</div>
                  <div style={{ fontWeight: 600, color: '#1a1a1a', marginTop: '0.2rem' }}>10:30 PM Weekdays / 11:00 PM Weekends</div>
                </div>
                <div style={{ padding: '0.75rem 1rem', backgroundColor: '#faf8f5', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#888', textTransform: 'uppercase' }}>Maintenance Schedule</div>
                  <div style={{ fontWeight: 600, color: '#1a1a1a', marginTop: '0.2rem' }}>Tuesdays & Fridays</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Admin Edit Room Modal */}
      {isAdmin && isEditModalOpen && (
        <EditRoomModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          room={displayRoom}
          onRoomUpdated={(updated) => {
            setCurrentRoom(updated);
            setStatusMessage({ type: 'success', text: `Room ${updated.roomNumber} updated successfully.` });
            onInquirySuccess?.();
          }}
        />
      )}
    </div>
  );
}
