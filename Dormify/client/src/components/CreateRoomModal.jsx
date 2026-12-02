import React, { useState, useRef } from 'react';
import { X, Bed, Plus, Trash2, Home, CheckCircle2, RefreshCw, DollarSign, Layers, Upload, Camera, Image as ImageIcon } from 'lucide-react';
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

export default function CreateRoomModal({ isOpen, onClose, onRoomCreated }) {
  if (!isOpen) return null;

  const [roomNumber, setRoomNumber] = useState('');
  const [floor, setFloor] = useState('1');
  const [type, setType] = useState('double');
  const [capacity, setCapacity] = useState(2);
  const [rentPerBed, setRentPerBed] = useState('8500');
  const [description, setDescription] = useState('');
  const [selectedImage, setSelectedImage] = useState(PRESET_ROOM_IMAGES[0].url);
  const fileInputRef = useRef(null);
  const [uploadedImage, setUploadedImage] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [selectedAmenities, setSelectedAmenities] = useState([
    'Attached Washroom & Geyser',
    'Personal Wooden Wardrobe',
    'High-Speed Wi-Fi (100 Mbps)',
    'Daily Housekeeping Service'
  ]);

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

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) processImageFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) processImageFile(file);
  };

  // Dynamic beds list
  const [beds, setBeds] = useState([
    { bedNumber: 'A', status: 'available' },
    { bedNumber: 'B', status: 'available' }
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Handle room type change
  const handleTypeChange = (newType) => {
    setType(newType);
    let defaultCap = 2;
    if (newType === 'single') defaultCap = 1;
    if (newType === 'double') defaultCap = 2;
    if (newType === 'triple') defaultCap = 3;
    if (newType === 'dormitory') defaultCap = 6;
    setCapacity(defaultCap);

    // regenerate beds
    const rNum = roomNumber.trim();
    const newBeds = Array.from({ length: defaultCap }, (_, i) => ({
      bedNumber: rNum ? `${rNum}-${String.fromCharCode(65 + i)}` : String.fromCharCode(65 + i),
      status: 'available'
    }));
    setBeds(newBeds);
  };

  // When roomNumber changes, update bed prefixes if following convention
  const handleRoomNumberChange = (val) => {
    setRoomNumber(val);
    const clean = val.trim();
    setBeds((prev) =>
      prev.map((b, i) => {
        const letter = String.fromCharCode(65 + i);
        return {
          ...b,
          bedNumber: clean ? `${clean}-${letter}` : letter
        };
      })
    );
  };

  // Add custom bed
  const handleAddBed = () => {
    const nextIdx = beds.length;
    const letter = String.fromCharCode(65 + nextIdx);
    const clean = roomNumber.trim();
    const newBedNum = clean ? `${clean}-${letter}` : letter;
    const updated = [...beds, { bedNumber: newBedNum, status: 'available' }];
    setBeds(updated);
    setCapacity(updated.length);
  };

  // Remove bed
  const handleRemoveBed = (idx) => {
    if (beds.length <= 1) return;
    const updated = beds.filter((_, i) => i !== idx);
    setBeds(updated);
    setCapacity(updated.length);
  };

  // Toggle amenity
  const handleToggleAmenity = (item) => {
    if (selectedAmenities.includes(item)) {
      setSelectedAmenities(selectedAmenities.filter((a) => a !== item));
    } else {
      setSelectedAmenities([...selectedAmenities, item]);
    }
  };

  // Submit form
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!roomNumber.trim()) {
      setErrorMessage('Room number is required.');
      return;
    }

    if (beds.length === 0) {
      setErrorMessage('At least one bed must be configured.');
      return;
    }

    const finalImage = uploadedImage || selectedImage || PRESET_ROOM_IMAGES[0].url;

    const payload = {
      roomNumber: roomNumber.trim(),
      floor: Number(floor),
      type: type.toLowerCase(),
      capacity: Number(capacity || beds.length),
      rentPerBed: Number(rentPerBed || 0),
      amenities: selectedAmenities,
      description: description.trim(),
      images: [finalImage],
      beds: beds.map((b) => ({
        bedNumber: b.bedNumber.trim(),
        status: 'available'
      }))
    };

    try {
      setSubmitting(true);
      const res = await rooms.create(payload);
      if (onRoomCreated) onRoomCreated(res.data?.data || res.data);
      onClose();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || err.message || 'Failed to create room. Please verify fields.');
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
          maxWidth: '720px',
          maxHeight: '92vh',
          boxShadow: '0 25px 65px rgba(0, 0, 0, 0.9)',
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
              <Home size={20} color="#FFFFFF" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem', color: '#FFFFFF', fontWeight: 600, margin: 0 }}>
                Create New Hostel Room & Beds
              </h3>
              <p style={{ fontSize: '0.785rem', color: '#A3A3A3', margin: '0.15rem 0 0 0' }}>
                Add a new room with capacity, rent, bed allocation layout, and amenities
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
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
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
                borderRadius: '8px',
                backgroundColor: '#F5F5F3',
                border: '1px solid #E5E5E5',
                color: '#f87171',
                fontSize: '0.85rem',
              }}
            >
              {errorMessage}
            </div>
          )}

          {/* Row 1: Room Number, Floor, Room Type */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.4rem' }}>
                Room Number <span style={{ color: '#f87171' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. 501, B-204"
                value={roomNumber}
                onChange={(e) => handleRoomNumberChange(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '0.7rem 0.9rem',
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
                Floor Number <span style={{ color: '#f87171' }}>*</span>
              </label>
              <select
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.7rem 0.9rem',
                  backgroundColor: '#1c1c1c',
                  border: '1px solid #E5E5E5',
                  borderRadius: '8px',
                  color: '#202020',
                  fontSize: '0.9rem',
                  outline: 'none',
                }}
              >
                {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((f) => (
                  <option key={f} value={f}>
                    Floor {f} {f === 0 ? '(Ground)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.4rem' }}>
                Room Type <span style={{ color: '#f87171' }}>*</span>
              </label>
              <select
                value={type}
                onChange={(e) => handleTypeChange(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.7rem 0.9rem',
                  backgroundColor: '#1c1c1c',
                  border: '1px solid #E5E5E5',
                  borderRadius: '8px',
                  color: '#202020',
                  fontSize: '0.9rem',
                  outline: 'none',
                  textTransform: 'capitalize',
                }}
              >
                <option value="single">Single (1 Bed)</option>
                <option value="double">Double (2 Beds)</option>
                <option value="triple">Triple (3 Beds)</option>
                <option value="dormitory">Dormitory (4-8 Beds)</option>
              </select>
            </div>
          </div>

          {/* Row 2: Monthly Rent Per Bed & Total Capacity */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.4rem' }}>
                Monthly Rent Per Bed (₹) <span style={{ color: '#f87171' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#202020', fontWeight: 700 }}>
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  placeholder="8500"
                  value={rentPerBed}
                  onChange={(e) => setRentPerBed(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '0.7rem 0.9rem 0.7rem 2rem',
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

            <div>
              <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.4rem' }}>
                Total Bed Capacity
              </label>
              <div
                style={{
                  padding: '0.7rem 1rem',
                  backgroundColor: 'rgba(32, 32, 32, 0.08)',
                  border: '1px solid #E5E5E5',
                  borderRadius: '8px',
                  color: '#202020',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>{beds.length} Beds Configured</span>
                <span style={{ fontSize: '0.75rem', color: '#34d399' }}>All Initialized as Available</span>
              </div>
            </div>
          </div>

          {/* Section: Beds Configuration */}
          <div
            style={{
              padding: '1.15rem',
              backgroundColor: '#F9FAFB',
              border: '1px solid #E5E5E5',
              borderRadius: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Bed size={18} color="#737373" />
                <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#202020' }}>
                  Bed Allocation Layout ({beds.length} Beds)
                </span>
              </div>
              <button
                type="button"
                onClick={handleAddBed}
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '6px',
                  backgroundColor: '#F5F5F3',
                  border: '1px solid #E5E5E5',
                  color: '#202020',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                }}
              >
                <Plus size={13} />
                <span>Add Another Bed</span>
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.65rem' }}>
              {beds.map((b, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.5rem 0.75rem',
                    backgroundColor: 'rgba(52, 211, 153, 0.08)',
                    border: '1px solid #E5E5E5',
                    borderRadius: '8px',
                  }}
                >
                  <Bed size={15} color="#34d399" />
                  <input
                    type="text"
                    value={b.bedNumber}
                    onChange={(e) => {
                      const updated = [...beds];
                      updated[idx].bedNumber = e.target.value;
                      setBeds(updated);
                    }}
                    style={{
                      backgroundColor: 'transparent',
                      border: 'none',
                      color: '#202020',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      width: '100%',
                      outline: 'none',
                    }}
                  />
                  {beds.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveBed(idx)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#4B5563',
                        cursor: 'pointer',
                        padding: '0.2rem',
                      }}
                      title="Remove bed"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              ))}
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
                      padding: '0.55rem 0.85rem',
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

          {/* Section: Room Photo Selection */}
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

            {/* Hidden native file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png, image/jpeg, image/webp"
              onChange={handleFileInputChange}
              style={{ display: 'none' }}
            />

            {/* Upload File Zone */}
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
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                style={{
                  padding: '1.25rem 1rem',
                  border: '2px dashed rgba(32, 32, 32, 0.4)',
                  borderRadius: '10px',
                  backgroundColor: '#F9FAFB',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  cursor: 'pointer',
                  marginBottom: '0.75rem',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(32, 32, 32, 0.06)';
                  e.currentTarget.style.borderColor = 'rgba(32, 32, 32, 0.7)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.02)';
                  e.currentTarget.style.borderColor = 'rgba(32, 32, 32, 0.4)';
                }}
              >
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: '#F5F5F3',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Upload size={18} color="#737373" />
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#202020' }}>
                    Click to upload room photo from device
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.15rem' }}>
                    Drag & drop or browse from computer (JPG, PNG, WebP)
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.4rem' }}>
              Room Description (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Spacious corner room with natural sunlight and quiet study corner..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{
                width: '100%',
                padding: '0.65rem 0.85rem',
                backgroundColor: '#F9FAFB',
                border: '1px solid #E5E5E5',
                borderRadius: '8px',
                color: '#202020',
                fontSize: '0.85rem',
                outline: 'none',
                resize: 'vertical',
                fontFamily: 'inherit',
              }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #E5E5E5' }}>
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
                padding: '0.65rem 1.5rem',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: submitting ? 'not-allowed' : 'pointer',
                opacity: submitting ? 0.6 : 1,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              {submitting ? (
                <>
                  <RefreshCw size={15} className="animate-spin" />
                  <span>Creating Room & Beds...</span>
                </>
              ) : (
                <>
                  <Plus size={16} />
                  <span>Create Room & Beds</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

