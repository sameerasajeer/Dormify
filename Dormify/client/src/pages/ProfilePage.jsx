import React, { useState, useRef } from 'react';
import { User, Mail, Phone, MapPin, Lock, ShieldCheck, CheckCircle2, AlertCircle, Camera, Upload } from 'lucide-react';
import { auth } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, login } = useAuth();
  const fileInputRef = useRef(null);

  const [profileData, setProfileData] = useState({
    name: user?.name || 'Resident User',
    email: user?.email || 'resident@dormify.com',
    phone: user?.phone || '+91 98765 43210',
    address: user?.address || 'Room 102, Block A, Dormify Hostel',
    photoUrl: user?.profilePhoto || user?.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
  });

  const [selectedFileName, setSelectedFileName] = useState('');

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [profileFeedback, setProfileFeedback] = useState(null);
  const [passwordFeedback, setPasswordFeedback] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setProfileFeedback({ type: 'error', text: 'Please select a valid image file (PNG, JPG, JPEG, WEBP).' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setProfileFeedback({ type: 'error', text: 'Image file size must be under 5MB.' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // High quality canvas compression (max 400x400)
        const canvas = document.createElement('canvas');
        const maxDim = 400;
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

        setProfileData((prev) => ({
          ...prev,
          photoUrl: dataUrl,
          profilePhoto: dataUrl,
        }));
        setSelectedFileName(file.name);
        setProfileFeedback(null);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileFeedback(null);
    try {
      const payload = {
        name: profileData.name,
        phone: profileData.phone,
        address: profileData.address,
        profilePhoto: profileData.photoUrl,
        photoUrl: profileData.photoUrl,
      };
      const res = await auth.updateProfile(payload);
      const updatedUser = res.data?.user || res.data?.data || { ...user, ...payload };
      const token = localStorage.getItem('dormify_token');
      if (token) login(token, updatedUser);
      setProfileFeedback({ type: 'success', text: 'Profile updated successfully!' });
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update profile. Please try again.';
      setProfileFeedback({ type: 'error', text: msg });
    } finally {
      setSavingProfile(false);
      setTimeout(() => setProfileFeedback(null), 5000);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordFeedback({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setChangingPassword(true);
    setPasswordFeedback(null);
    try {
      await auth.changePassword(passwordData);
      setPasswordFeedback({ type: 'success', text: 'Password changed successfully!' });
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to change password. Please verify your current password.';
      setPasswordFeedback({ type: 'error', text: msg });
    } finally {
      setChangingPassword(false);
      setTimeout(() => setPasswordFeedback(null), 5000);
    }
  };

  return (
    <div style={{ paddingTop: '5rem' }}>
      <section
        id="profile"
        style={{
          position: 'relative',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          padding: '6rem 0',
          overflow: 'hidden',
          color: '#ffffff',
        }}
      >
        {/* Background Parallax Image */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 1,
            backgroundImage: `url('https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1920&q=80')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundAttachment: 'fixed',
          }}
        >
          {/* Dark Vignette Overlay */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'rgba(12, 12, 12, 0.72)',
              backdropFilter: 'blur(4px)',
            }}
          />
        </div>

        <div className="w-content-width" style={{ position: 'relative', zIndex: 10 }}>
          <div className="contact-grid">
            {/* Left Column: User Summary Card */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
              <div className="pill-badge pill-badge-dark" style={{ width: 'fit-content' }}>
                <span style={{ color: '#202020' }}>👤</span>
                <span>My Account</span>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '1.25rem' }}>
                  <div
                    style={{ position: 'relative', cursor: 'pointer' }}
                    onClick={() => fileInputRef.current?.click()}
                    title="Click to upload profile photo"
                  >
                    <img
                      src={profileData.photoUrl}
                      alt={profileData.name}
                      style={{
                        width: '84px',
                        height: '84px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '3px solid #202020',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                        display: 'block',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '-2px',
                        right: '-2px',
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        backgroundColor: '#202020',
                        color: '#1a1a1a',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
                        border: '2px solid #1a1a1a',
                      }}
                    >
                      <Camera size={14} />
                    </div>
                  </div>
                  <div>
                    <h2
                      className="font-serif"
                      style={{
                        fontSize: 'clamp(1.75rem, 3.5vw, 2.5rem)',
                        fontWeight: 600,
                        color: '#ffffff',
                        lineHeight: 1.2,
                      }}
                    >
                      {profileData.name}
                    </h2>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.1em',
                        color: '#202020',
                      }}
                    >
                      {user?.role?.toUpperCase() || 'RESIDENT'} 
                    </span>
                  </div>
                </div>

                <p
                  style={{
                    fontSize: '1.05rem',
                    lineHeight: 1.65,
                    color: '#374151',
                    maxWidth: '520px',
                  }}
                >
                  Manage your personal contact details, emergency guardian notifications, hostel room address, and account security credentials.
                </p>
              </div>

              {/* Advisory Details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Mail size={18} color="#737373" />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#4B5563' }}>Email Address</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>{profileData.email}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Phone size={18} color="#737373" />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#4B5563' }}>Mobile Contact</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>{profileData.phone}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <MapPin size={18} color="#737373" />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#4B5563' }}>Hostel Residence</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>{profileData.address}</div>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.825rem', color: '#202020', marginTop: '0.5rem' }}>
                <ShieldCheck size={16} />
                <span>Account protected by multi-factor hostel authorization</span>
              </div>
            </div>

            {/* Right Column: Glassmorphic Forms Card */}
            <div
              style={{
                width: '100%',
                maxWidth: '560px',
                backgroundColor: '#F9FAFB',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                border: '1px solid #E5E5E5',
                borderRadius: '1.25rem',
                padding: 'clamp(2rem, 4vw, 3rem)',
                boxShadow: '0 25px 60px rgba(0, 0, 0, 0.35)',
                display: 'flex',
                flexDirection: 'column',
                gap: '2.5rem',
              }}
            >
              {/* Form 1: Profile Info */}
              <div>
                <div style={{ marginBottom: '1.25rem' }}>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: '#202020', fontWeight: 600 }}>
                    Profile Settings
                  </span>
                  <h3 className="font-serif" style={{ fontSize: '1.75rem', fontWeight: 500, color: '#ffffff', margin: '0.25rem 0' }}>
                    Edit Personal Information
                  </h3>
                </div>

                <form onSubmit={handleProfileSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      style={{
                        width: '100%',
                        height: '52px',
                        borderRadius: '8px',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        padding: '0 1.25rem',
                        fontSize: '0.95rem',
                        color: '#ffffff',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                        Email (Read Only)
                      </label>
                      <input
                        type="email"
                        disabled
                        value={profileData.email}
                        style={{
                          width: '100%',
                          height: '52px',
                          borderRadius: '8px',
                          border: '1px solid #E5E5E5',
                          backgroundColor: '#F9FAFB',
                          padding: '0 1.25rem',
                          fontSize: '0.95rem',
                          color: '#4B5563',
                          outline: 'none',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        required
                        value={profileData.phone}
                        onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                        style={{
                          width: '100%',
                          height: '52px',
                          borderRadius: '8px',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          backgroundColor: 'rgba(255, 255, 255, 0.1)',
                          padding: '0 1.25rem',
                          fontSize: '0.95rem',
                          color: '#ffffff',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                      Profile Photo (Upload Image File)
                    </label>

                    {/* Hidden Native File Input */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png, image/jpeg, image/jpg, image/webp"
                      onChange={handleFileChange}
                      style={{ display: 'none' }}
                    />

                    {/* Interactive File Upload Box */}
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        width: '100%',
                        minHeight: '64px',
                        borderRadius: '8px',
                        border: '1px dashed rgba(201, 169, 110, 0.45)',
                        backgroundColor: '#F9FAFB',
                        padding: '0.65rem 1rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.85rem',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#202020';
                        e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(201, 169, 110, 0.45)';
                        e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.06)';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', overflow: 'hidden' }}>
                        <img
                          src={profileData.photoUrl}
                          alt="Thumbnail preview"
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: '2px solid #202020',
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ overflow: 'hidden' }}>
                          <div style={{ fontSize: '0.9rem', fontWeight: 500, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {selectedFileName || 'Click to select an image from your device'}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#4B5563' }}>
                            Supports PNG, JPG, or WEBP (Max 5MB)
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          fileInputRef.current?.click();
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          backgroundColor: 'rgba(201, 169, 110, 0.15)',
                          color: '#202020',
                          border: '1px solid rgba(201, 169, 110, 0.35)',
                          borderRadius: '6px',
                          padding: '0.45rem 0.85rem',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          flexShrink: 0,
                          transition: 'all 0.2s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#202020';
                          e.currentTarget.style.color = '#1a1a1a';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'rgba(201, 169, 110, 0.15)';
                          e.currentTarget.style.color = '#202020';
                        }}
                      >
                        <Upload size={14} />
                        <span>{selectedFileName ? 'Change' : 'Browse'}</span>
                      </button>
                    </div>
                  </div>

                  {profileFeedback && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.85rem 1rem',
                        borderRadius: '8px',
                        fontSize: '0.875rem',
                        backgroundColor: profileFeedback.type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                        border: `1px solid ${profileFeedback.type === 'success' ? '#10b981' : '#ef4444'}`,
                        color: profileFeedback.type === 'success' ? '#6ee7b7' : '#fca5a5',
                      }}
                    >
                      {profileFeedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                      <span>{profileFeedback.text}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="btn-gold"
                    style={{
                      height: '52px',
                      borderRadius: '8px',
                      fontSize: '0.95rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {savingProfile ? 'Saving Changes...' : 'Save Profile Details'}
                  </button>
                </form>
              </div>

              {/* Form 2: Change Password */}
              <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.15)', paddingTop: '2rem' }}>
                <div style={{ marginBottom: '1.25rem' }}>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: '#202020', fontWeight: 600 }}>
                    Security & Credentials
                  </span>
                  <h3 className="font-serif" style={{ fontSize: '1.75rem', fontWeight: 500, color: '#ffffff', margin: '0.25rem 0' }}>
                    Change Password
                  </h3>
                </div>

                <form onSubmit={handlePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                      Current Password
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      style={{
                        width: '100%',
                        height: '52px',
                        borderRadius: '8px',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        padding: '0 1.25rem',
                        fontSize: '0.95rem',
                        color: '#ffffff',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                        New Password
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        value={passwordData.newPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                        style={{
                          width: '100%',
                          height: '52px',
                          borderRadius: '8px',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          backgroundColor: 'rgba(255, 255, 255, 0.1)',
                          padding: '0 1.25rem',
                          fontSize: '0.95rem',
                          color: '#ffffff',
                          outline: 'none',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        value={passwordData.confirmPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                        style={{
                          width: '100%',
                          height: '52px',
                          borderRadius: '8px',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          backgroundColor: 'rgba(255, 255, 255, 0.1)',
                          padding: '0 1.25rem',
                          fontSize: '0.95rem',
                          color: '#ffffff',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>

                  {passwordFeedback && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.85rem 1rem',
                        borderRadius: '8px',
                        fontSize: '0.875rem',
                        backgroundColor: passwordFeedback.type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                        border: `1px solid ${passwordFeedback.type === 'success' ? '#10b981' : '#ef4444'}`,
                        color: passwordFeedback.type === 'success' ? '#6ee7b7' : '#fca5a5',
                      }}
                    >
                      {passwordFeedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                      <span>{passwordFeedback.text}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="btn-gold"
                    style={{
                      height: '52px',
                      borderRadius: '8px',
                      fontSize: '0.95rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {changingPassword ? 'Updating Password...' : 'Update Password'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

