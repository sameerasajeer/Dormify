import React, { useState, useEffect, useRef } from 'react';
import { X, Bed, CheckCircle2, RefreshCw, DollarSign, Layers, Upload, Camera, Trash2, Edit3, ShieldAlert } from 'lucide-react';
import { rooms } from '../services/api';

const PRESET_ROOM_IMAGES = [
  { label: 'Luxury Suite', url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80' },
  { label: 'Modern Double', url: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80' },
  { label: 'Dormitory Bunk', url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80' },
  { label: 'Cozy Single', url: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80' },
  { label: 'Executive Quad', url: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=800&q=80' }
];

const COMMON_AMENITIES = [
  'Attached Washroom & Geyser',
  'Personal Wooden Wardrobe',
  'High-Speed Wi-Fi (100 Mbps)',
  'Ergonomic Study Table & Chair',
  'Air Conditioning / Cooler',
  '24/7 Power Backup',
  'Daily Housekeeping Service',
  'Balcony View'
];

export default function EditRoomModal({ isOpen, onClose, room, onRoomUpdated }) {
  if (!isOpen || !room) return null;

  const roomId = room._id || room.id;
  const occupiedCount = (room.beds || []).filter((b) => b.status === 'occupied').length || room.occupiedBeds || 0;

  const [roomNumber, setRoomNumber] = useState(room.roomNumber || '');
  const [floor, setFloor] = useState(String(room.floor || 1));
  const [type, setType] = useState(room.type || 'double');
  const [capacity, setCapacity] = useState(Number(room.capacity || 2));
  const [rentPerBed, setRentPerBed] = useState(String(room.rentPerBed || ''));
  const [status, setStatus] = useState(room.status || 'available');
  const [description, setDescription] = useState(room.description || '');

  const initialImage = (room.images && room.images[0]) || room.imageSrc || PRESET_ROOM_IMAGES[0].url;
  const [selectedImage, setSelectedImage] = useState(initialImage);
  const fileInputRef = useRef(null);
  const [uploadedImage, setUploadedImage] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');

  const [selectedAmenities, setSelectedAmenities] = useState(
    Array.isArray(room.amenities) ? room.amenities : []
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (room) {
      setRoomNumber(room.roomNumber || '');
      setFloor(String(room.floor || 1));
      setType(room.type || 'double');
      setCapacity(Number(room.capacity || (room.beds ? room.beds.length : 2)));
      setRentPerBed(String(room.rentPerBed || ''));
      setStatus(room.status || 'available');
      setDescription(room.description || '');
      setSelectedAmenities(Array.isArray(room.amenities) ? room.amenities : []);
      const img = (room.images && room.images[0]) || room.imageSrc || PRESET_ROOM_IMAGES[0].url;
      setSelectedImage(img);
      setUploadedImage('');
      setUploadedFileName('');
      setErrorMessage('');
    }
  }, [room]);

  // Handle file upload and canvas compression
  const processImageFile = (file) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage('Image file size must be under 10MB.');
      return;
    }

    setErrorMessage('');
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1280;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);

        setUploadedImage(dataUrl);
        setUploadedFileName(file.name);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleToggleAmenity = (item) => {
    if (selectedAmenities.includes(item)) {
      setSelectedAmenities(selectedAmenities.filter((a) => a !== item));
    } else {
      setSelectedAmenities([...selectedAmenities, item]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!roomNumber.trim()) {
      setErrorMessage('Room number is required.');
      return;
    }

    if (Number(capacity) < occupiedCount) {
      setErrorMessage(`Cannot reduce capacity to ${capacity}. Room currently has ${occupiedCount} active occupant(s).`);
      return;
    }

    const finalImage = uploadedImage || selectedImage || initialImage;

    const payload = {
      roomNumber: roomNumber.trim(),
      floor: Number(floor),
      type: type.toLowerCase(),
      capacity: Number(capacity),
      rentPerBed: Number(rentPerBed || 0),
      amenities: selectedAmenities,
      status,
      description: description.trim(),
      images: [finalImage]
    };

    try {
      setSubmitting(true);
      const res = await rooms.update(roomId, payload);
      const updated = res.data?.data || res.data;
      if (onRoomUpdated) onRoomUpdated(updated);
      onClose();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || err.message || 'Failed to update room.');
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
        backgroundColor: 'rgba(23, 23, 23, 0.65)',
        backdropFilter: 'blur(10px)',
        zIndex: 10050,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.25rem',
        overflowY: 'auto',
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E5E5E5',
          borderRadius: '1.25rem',
          width: '100%',
          maxWidth: '680px',
          maxHeight: '92vh',
          boxShadow: '0 25px 65px rgba(0, 0, 0, 0.85)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid #3D3D3D',
            backgroundColor: '#202020',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '8px',
                backgroundColor: '#333333',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Edit3 size={20} color="#FFFFFF" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', color: '#FFFFFF', fontWeight: 600, margin: 0 }}>
                Edit Room {room.roomNumber}
              </h3>
              <p style={{ fontSize: '0.775rem', color: '#A3A3A3', margin: '0.15rem 0 0 0' }}>
                Update room specifications, pricing, amenities, and photos
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              backgroundColor: '#333333',
              border: '1px solid #4D4D4D',
              borderRadius: '50%',
              width: '34px',
              height: '34px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              cursor: 'pointer',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="no-scrollbar"
          style={{
            padding: '1.5rem',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
          }}
        >
          {errorMessage && (
            <div
              style={{
                padding: '0.75rem 1rem',
                backgroundColor: '#F5F5F3',
                border: '1px solid #E5E5E5',
                borderRadius: '8px',
                color: '#fca5a5',
                fontSize: '0.85rem',
              }}
            >
              {errorMessage}
            </div>
          )}

          {/* Occupancy Notice */}
          {occupiedCount > 0 && (
            <div
              style={{
                padding: '0.65rem 0.85rem',
                backgroundColor: 'rgba(32, 32, 32, 0.08)',
                border: '1px solid #E5E5E5',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.8rem',
                color: '#4B5563',
              }}
            >
              <ShieldAlert size={16} color="#737373" />
              <span>
                Room currently has <strong style={{ color: '#202020' }}>{occupiedCount} active occupant(s)</strong>. Capacity cannot be reduced below this number.
              </span>
            </div>
          )}

          {/* Row 1: Room Number & Floor */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.4rem' }}>
                Room Number / Code *
              </label>
              <input
                type="text"
                required
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  backgroundColor: '#F9FAFB',
                  border: '1px solid #E5E5E5',
                  borderRadius: '8px',
                  color: '#202020',
                  fontSize: '0.9rem',
                  outline: 'none',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.4rem' }}>
                Floor Number *
              </label>
              <select
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  backgroundColor: '#1f1f1f',
                  border: '1px solid #E5E5E5',
                  borderRadius: '8px',
                  color: '#202020',
                  fontSize: '0.9rem',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="1">Floor 1 (Ground)</option>
                <option value="2">Floor 2</option>
                <option value="3">Floor 3</option>
                <option value="4">Floor 4</option>
                <option value="5">Floor 5</option>
              </select>
            </div>
          </div>

          {/* Row 2: Room Type, Capacity & Rent */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.4rem' }}>
                Room Category *
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  backgroundColor: '#1f1f1f',
                  border: '1px solid #E5E5E5',
                  borderRadius: '8px',
                  color: '#202020',
                  fontSize: '0.9rem',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="single">Single Room</option>
                <option value="double">Double Room</option>
                <option value="triple">Triple Room</option>
                <option value="dormitory">Dormitory Suite</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.4rem' }}>
                Total Bed Capacity *
              </label>
              <input
                type="number"
                min={occupiedCount || 1}
                max={20}
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  backgroundColor: '#F9FAFB',
                  border: '1px solid #E5E5E5',
                  borderRadius: '8px',
                  color: '#202020',
                  fontSize: '0.9rem',
                  outline: 'none',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.4rem' }}>
                Rent per Bed (₹/mo) *
              </label>
              <input
                type="number"
                min="0"
                step="100"
                required
                value={rentPerBed}
                onChange={(e) => setRentPerBed(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  backgroundColor: '#F9FAFB',
                  border: '1px solid #E5E5E5',
                  borderRadius: '8px',
                  color: '#202020',
                  fontSize: '0.9rem',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          {/* Section: Amenities */}
          <div>
            <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.5rem' }}>
              Included Room Amenities & Utilities
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.5rem' }}>
              {COMMON_AMENITIES.map((am) => {
                const isSelected = selectedAmenities.includes(am);
                return (
                  <button
                    type="button"
                    key={am}
                    onClick={() => handleToggleAmenity(am)}
                    style={{
                      padding: '0.5rem 0.85rem',
                      borderRadius: '8px',
                      border: isSelected ? '1px solid #202020' : '1px solid #E5E5E5',
                      backgroundColor: isSelected ? '#202020' : '#F9FAFB',
                      color: isSelected ? '#FFFFFF' : '#374151',
                      fontSize: '0.785rem',
                      fontWeight: isSelected ? 600 : 500,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <CheckCircle2 size={14} color={isSelected ? '#FFFFFF' : '#9CA3AF'} />
                    <span>{am}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section: Room Photo Upload */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <label style={{ fontSize: '0.825rem', fontWeight: 600, color: '#202020', margin: 0 }}>
                Room Photo (Upload from Device)
              </label>
              {uploadedImage && (
                <span style={{ fontSize: '0.75rem', color: '#34d399', fontWeight: 600 }}>
                  ✓ Custom Photo Loaded
                </span>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png, image/jpeg, image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) processImageFile(file);
              }}
              style={{ display: 'none' }}
            />

            {uploadedImage ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.75rem 1rem',
                  backgroundColor: 'rgba(32, 32, 32, 0.08)',
                  border: '1.5px solid rgba(32, 32, 32, 0.5)',
                  borderRadius: '10px',
                  marginBottom: '0.75rem',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
                  <img
                    src={uploadedImage}
                    alt="Uploaded Room Preview"
                    style={{
                      width: '64px',
                      height: '48px',
                      borderRadius: '6px',
                      objectFit: 'cover',
                      border: '1px solid #E5E5E5',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        color: '#202020',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                      title={uploadedFileName}
                    >
                      {uploadedFileName || 'Uploaded Room Image'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#202020', marginTop: '0.15rem' }}>
                      Ready to save with room
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      backgroundColor: '#F9FAFB',
                      border: '1px solid #E5E5E5',
                      color: '#202020',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Change File
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadedImage('');
                      setUploadedFileName('');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    style={{
                      padding: '0.35rem 0.55rem',
                      borderRadius: '6px',
                      backgroundColor: 'rgba(239, 68, 68, 0.12)',
                      border: '1px solid #E5E5E5',
                      color: '#f87171',
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                    title="Remove uploaded image"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  padding: '1rem',
                  border: '2px dashed rgba(32, 32, 32, 0.4)',
                  borderRadius: '10px',
                  backgroundColor: '#F9FAFB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.65rem',
                  cursor: 'pointer',
                  marginBottom: '0.75rem',
                  transition: 'all 0.2s ease',
                }}
              >
                <Upload size={18} color="#737373" />
                <div style={{ fontSize: '0.825rem', color: '#202020' }}>
                  Click to upload new room image from device
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.4rem' }}>
              Room Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Quiet corner room with natural lighting..."
              style={{
                width: '100%',
                padding: '0.65rem 0.85rem',
                backgroundColor: '#F9FAFB',
                border: '1px solid #E5E5E5',
                borderRadius: '8px',
                color: '#202020',
                fontSize: '0.85rem',
                outline: 'none',
              }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem', paddingTop: '0.5rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.65rem 1.25rem',
                borderRadius: '8px',
                border: '1px solid #E5E5E5',
                backgroundColor: 'transparent',
                color: '#4B5563',
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-gold"
              style={{
                padding: '0.65rem 1.45rem',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: submitting ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              {submitting ? (
                <>
                  <RefreshCw size={15} className="animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <span>Save Room Changes</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

