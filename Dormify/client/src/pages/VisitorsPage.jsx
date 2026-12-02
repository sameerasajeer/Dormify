import React, { useState, useEffect } from 'react';
import { visitors, residents } from '../services/api';
import {
  Users,
  Clock,
  Plus,
  CheckCircle,
  ShieldCheck,
  Search,
  Loader2,
  AlertCircle,
  X,
  Check,
  FileText,
  QrCode,
  Printer,
  ShieldAlert,
  Info,
  Calendar,
  Lock,
  IdCard,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Pagination from '../components/Pagination';

export default function VisitorsPage() {
  const [visitorList, setVisitorList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [visitorTab, setVisitorTab] = useState('today'); // 'today' or 'all'
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;
  const [residentOptions, setResidentOptions] = useState([]);
  const [formData, setFormData] = useState({
    visitorName: '',
    purpose: 'Family Visit',
    phone: '',
    entryTime: new Date().toISOString().slice(0, 16),
    expectedDeparture: '',
    residentId: '',
    idProofType: 'Aadhaar Card',
    idProofNumber: '',
    idProofDocument: '',
  });
  const [showAddForm, setShowAddForm] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Digital Gate Pass Modal
  const [passModalOpen, setPassModalOpen] = useState(false);
  const [activePassVisitor, setActivePassVisitor] = useState(null);

  // Admin Rejection Modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectingVisitor, setRejectingVisitor] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const { user, isAdmin, isStaff, isResident } = useAuth();

  const loadVisitors = async () => {
    try {
      setLoading(true);
      setError(null);
      let res;
      if (isAdmin || isStaff) {
        res = visitorTab === 'today' ? await visitors.getToday() : await visitors.getAll();
      } else {
        res = await visitors.getMy();
      }
      const data = res.data?.data || res.data;
      setVisitorList(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load visitor logs. Please check your connection.');
      setVisitorList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    loadVisitors();
  }, [isAdmin, isStaff, visitorTab]);

  useEffect(() => {
    if (isAdmin) {
      residents.getAll({ limit: 150 }).then((res) => {
        const list = res.data?.data || res.data || [];
        setResidentOptions(Array.isArray(list) ? list : []);
      }).catch((e) => console.warn('Could not load residents for visitor picker:', e));
    }
  }, [isAdmin]);

  const handleAddVisitor = async (e) => {
    e.preventDefault();
    setFeedback(null);
    if (isAdmin && !formData.residentId) {
      setFeedback({ type: 'error', text: 'Please select which resident this guest is visiting.' });
      return;
    }
    if (isResident && (!formData.idProofType || !formData.idProofNumber.trim())) {
      setFeedback({ type: 'error', text: 'Please select an Identity Card Type and enter the Identity Number.' });
      return;
    }

    try {
      let isoEntry = new Date().toISOString();
      if (formData.entryTime) {
        const parsed = new Date(formData.entryTime);
        if (!isNaN(parsed.getTime())) {
          isoEntry = parsed.toISOString();
        }
      }

      let isoExit = undefined;
      if (formData.expectedDeparture) {
        const parsedExit = new Date(formData.expectedDeparture);
        if (!isNaN(parsedExit.getTime())) {
          isoExit = parsedExit.toISOString();
        }
      }

      const payload = {
        visitorName: formData.visitorName.trim(),
        visitorPhone: formData.phone.trim(),
        purpose: formData.purpose.trim(),
        entryTime: isoEntry,
        expectedArrival: isoEntry,
        ...(isoExit ? { expectedDeparture: isoExit } : {}),
        idProofType: formData.idProofType,
        idProofNumber: formData.idProofNumber.trim(),
        idProofDocument: formData.idProofDocument.trim(),
        ...(isAdmin && formData.residentId ? { residentId: formData.residentId } : {})
      };

      await visitors.create(payload);
      await loadVisitors();
      setFeedback({
        type: 'success',
        text: isResident
          ? 'Guest pre-registered successfully! Identity details have been submitted for Admin approval. The gate pass will be generated once approved by Admin.'
          : 'Visitor entry pass registered successfully.'
      });
      setFormData({
        visitorName: '',
        purpose: 'Family Visit',
        phone: '',
        entryTime: new Date().toISOString().slice(0, 16),
        expectedDeparture: '',
        residentId: '',
        idProofType: 'Aadhaar Card',
        idProofNumber: '',
        idProofDocument: '',
      });
      setShowAddForm(false);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to register visitor pass.';
      setFeedback({ type: 'error', text: msg });
    }
    setTimeout(() => setFeedback(null), 6000);
  };

  const handleApprove = async (id) => {
    try {
      setActionLoadingId(id);
      await visitors.approve(id);
      setFeedback({ type: 'success', text: 'Guest identity approved and digital gate pass generated successfully!' });
      await loadVisitors();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to approve guest.' });
    } finally {
      setActionLoadingId(null);
      setTimeout(() => setFeedback(null), 5000);
    }
  };

  const handleOpenRejectModal = (visitor) => {
    setRejectingVisitor(visitor);
    setRejectionReason('');
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectingVisitor) return;
    try {
      setActionLoadingId(rejectingVisitor._id);
      await visitors.reject(rejectingVisitor._id, { rejectionReason });
      setFeedback({ type: 'success', text: 'Guest pre-registration request rejected.' });
      setRejectModalOpen(false);
      setRejectingVisitor(null);
      setRejectionReason('');
      await loadVisitors();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to reject guest.' });
    } finally {
      setActionLoadingId(null);
      setTimeout(() => setFeedback(null), 5000);
    }
  };

  const handleCheckOut = async (id) => {
    try {
      setActionLoadingId(id);
      await visitors.checkOut(id);
      await loadVisitors();
      setFeedback({ type: 'success', text: 'Visitor checked out successfully with timestamp logged.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to check out visitor.' });
    } finally {
      setActionLoadingId(null);
      setTimeout(() => setFeedback(null), 4000);
    }
  };

  const handleDeleteVisitor = async (id, visitorName) => {
    const confirmMsg = visitorName
      ? `Are you sure you want to delete the visitor record for "${visitorName}"?`
      : 'Are you sure you want to delete this visitor record?';
    if (!window.confirm(confirmMsg)) return;

    try {
      setActionLoadingId(id);
      await visitors.delete(id);
      if (activePassVisitor?._id === id) {
        setPassModalOpen(false);
        setActivePassVisitor(null);
      }
      setFeedback({ type: 'success', text: 'Visitor record deleted successfully.' });
      await loadVisitors();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to delete visitor record.' });
    } finally {
      setActionLoadingId(null);
      setTimeout(() => setFeedback(null), 4000);
    }
  };

  const handleOpenPass = (visitor) => {
    setActivePassVisitor(visitor);
    setPassModalOpen(true);
  };

  return (
    <div style={{ paddingTop: '5rem' }}>
      <section
        id="visitors"
        style={{
          padding: '5rem 0 7rem',
          backgroundColor: '#f5f2ec',
          borderTop: '1px solid #E5E5E5',
          minHeight: '85vh',
        }}
      >
        <div className="w-content-width" style={{ display: 'flex', flexDirection: 'column', gap: '2.25rem' }}>
          {/* Header */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '1rem' }}>
            <div className="pill-badge">
              <span style={{ color: '#202020' }}>🏠</span>
              <span>Security & Access Control</span>
            </div>

            <h2
              className="font-serif text-balance"
              style={{
                fontSize: 'clamp(2.25rem, 4.5vw, 3.75rem)',
                fontWeight: 500,
                lineHeight: 1.15,
                color: '#1a1a1a',
              }}
            >
              Visitor Gate Pass & Security Log
            </h2>

            <p
              className="text-balance"
              style={{
                fontSize: '1.05rem',
                lineHeight: 1.6,
                color: 'rgba(26, 26, 26, 0.7)',
                maxWidth: '680px',
              }}
            >
              Verify guest identification credentials, enforce administrative review before issuing gate passes, and monitor real-time entry and check-out timestamps.
            </p>

            {/* Staff Info Banner (Staff cannot register, view-only log) */}
            {isStaff && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.75rem 1.25rem',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(59, 130, 246, 0.1)',
                  border: '1px solid #E5E5E5',
                  color: '#1e40af',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  maxWidth: '740px',
                }}
              >
                <ShieldCheck size={18} color="#2563eb" />
                <span>
                  <strong>Security Staff Mode:</strong> View guest details, check-in and check-out dates/times. Guest pre-registration is initiated by residents and verified by Administration.
                </span>
              </div>
            )}

            {/* Registration Button (Visible only to Admin and Resident, Hidden for Staff) */}
            {!isStaff && (
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="btn-primary"
                style={{ marginTop: '0.5rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <Plus size={16} />
                <span>
                  {showAddForm
                    ? 'Cancel Registration'
                    : isResident
                    ? 'Pre-register Guest (Submit ID for Approval)'
                    : 'Register New Visitor'}
                </span>
              </button>
            )}
          </div>

          {/* Admin & Staff Tab Bar: Today's Gate vs All */}
          {(isAdmin || isStaff) && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', marginTop: '-0.5rem' }}>
              <button
                type="button"
                onClick={() => setVisitorTab('today')}
                style={{
                  padding: '0.5rem 1.25rem',
                  borderRadius: '999px',
                  border: '1px solid',
                  borderColor: visitorTab === 'today' ? '#202020' : 'rgba(0,0,0,0.1)',
                  backgroundColor: visitorTab === 'today' ? '#202020' : '#ffffff',
                  color: visitorTab === 'today' ? '#ffffff' : '#333333',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Today's Gate Log
              </button>
              <button
                type="button"
                onClick={() => setVisitorTab('all')}
                style={{
                  padding: '0.5rem 1.25rem',
                  borderRadius: '999px',
                  border: '1px solid',
                  borderColor: visitorTab === 'all' ? '#202020' : 'rgba(0,0,0,0.1)',
                  backgroundColor: visitorTab === 'all' ? '#202020' : '#ffffff',
                  color: visitorTab === 'all' ? '#ffffff' : '#333333',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                All Visitor History
              </button>
            </div>
          )}

          {/* Visitor Search Filter */}
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: '420px' }}>
              <Search size={16} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
              <input
                type="text"
                placeholder="Search by visitor, host resident, phone, or ID..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                style={{
                  width: '100%',
                  padding: '0.55rem 1rem 0.55rem 2.4rem',
                  borderRadius: '9999px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: '#ffffff',
                  fontSize: '0.875rem',
                  outline: 'none',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                }}
              />
            </div>
          </div>

          {feedback && (
            <div
              style={{
                padding: '1rem 1.5rem',
                backgroundColor: typeof feedback === 'object' && feedback.type === 'error' ? '#fef2f2' : '#d1fae5',
                color: typeof feedback === 'object' && feedback.type === 'error' ? '#991b1b' : '#065f46',
                borderRadius: '0.75rem',
                border: `1px solid ${typeof feedback === 'object' && feedback.type === 'error' ? '#fecaca' : '#a7f3d0'}`,
                textAlign: 'center',
                fontWeight: 500,
                fontSize: '0.9rem',
              }}
            >
              {typeof feedback === 'object' ? feedback.text : feedback}
            </div>
          )}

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
              <button onClick={loadVisitors} className="btn-primary" style={{ marginTop: '0.75rem' }}>
                Retry
              </button>
            </div>
          )}

          {loading && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '5rem 0', gap: '0.75rem' }}>
              <Loader2 size={24} className="animate-spin" color="#737373" />
              <span style={{ color: '#666', fontSize: '0.95rem' }}>Fetching visitor logs...</span>
            </div>
          )}

          {/* New Visitor / Pre-register Form Card (Admin & Resident only) */}
          {showAddForm && !isStaff && (
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '1.25rem',
                padding: '2rem 2.25rem',
                border: '1px solid var(--border-subtle)',
                boxShadow: '0 10px 30px rgba(0,0,0,0.05)',
                maxWidth: '720px',
                margin: '0 auto',
                width: '100%',
              }}
            >
              <div style={{ marginBottom: '1.25rem', borderBottom: '1px solid #E5E5E5', paddingBottom: '0.85rem' }}>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: '#1a1a1a', fontWeight: 600 }}>
                  {isResident ? 'Pre-Register Expected Guest' : 'New Visitor Entry Registration'}
                </h3>
                <p style={{ fontSize: '0.85rem', color: '#666', marginTop: '0.25rem' }}>
                  {isResident
                    ? 'Submit guest identity proof (Aadhaar, Driving Licence, PAN Card, etc.). The gate pass will be generated after Admin approval.'
                    : 'Register visitor entry with verified identity documents and authorized access duration.'}
                </p>
              </div>

              <form onSubmit={handleAddVisitor} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#333', marginBottom: '0.35rem' }}>
                      Guest Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Kumar"
                      value={formData.visitorName}
                      onChange={(e) => setFormData({ ...formData, visitorName: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: '#faf8f5',
                        outline: 'none',
                        fontSize: '0.9rem',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#333', marginBottom: '0.35rem' }}>
                      Contact Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: '#faf8f5',
                        outline: 'none',
                        fontSize: '0.9rem',
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#333', marginBottom: '0.35rem' }}>
                      Purpose of Visit *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Family Visit, Academic project, Parent arrival"
                      value={formData.purpose}
                      onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: '#faf8f5',
                        outline: 'none',
                        fontSize: '0.9rem',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#333', marginBottom: '0.35rem' }}>
                      Expected Check-in Date & Time *
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={formData.entryTime}
                      onChange={(e) => setFormData({ ...formData, entryTime: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: '#faf8f5',
                        outline: 'none',
                        fontSize: '0.9rem',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#333', marginBottom: '0.35rem' }}>
                    Expected Check-out Date & Time (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.expectedDeparture}
                    onChange={(e) => setFormData({ ...formData, expectedDeparture: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: '#faf8f5',
                      outline: 'none',
                      fontSize: '0.9rem',
                    }}
                  />
                </div>

                {/* Identity Proof Verification Section (Mandatory for Resident) */}
                <div style={{ padding: '1.25rem', borderRadius: '10px', backgroundColor: '#fdfbf7', border: '1px solid #E5E5E5' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <ShieldCheck size={18} color="#737373" />
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#1a1a1a' }}>
                      Guest Identity Card Verification *
                    </span>
                    <span style={{ fontSize: '0.75rem', padding: '0.15rem 0.5rem', borderRadius: '4px', backgroundColor: 'rgba(201, 169, 110, 0.2)', color: '#8c6b2d', fontWeight: 600 }}>
                      Requires Admin Approval
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#555', marginBottom: '0.3rem' }}>
                        ID Card Type *
                      </label>
                      <select
                        required
                        value={formData.idProofType}
                        onChange={(e) => setFormData({ ...formData, idProofType: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '0.7rem 0.9rem',
                          borderRadius: '8px',
                          border: '1px solid var(--border-subtle)',
                          backgroundColor: '#ffffff',
                          outline: 'none',
                          fontSize: '0.875rem',
                        }}
                      >
                        <option value="Aadhaar Card">Aadhaar Card</option>
                        <option value="Driving Licence">Driving Licence</option>
                        <option value="PAN Card">PAN Card</option>
                        <option value="Passport">Passport</option>
                        <option value="Voter ID">Voter ID</option>
                        <option value="Govt/College ID">Govt/College ID</option>
                        <option value="Other">Other Government ID</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.785rem', fontWeight: 600, color: '#555', marginBottom: '0.3rem' }}>
                        Identity Card Number *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 5432 1098 7654 or DL-04201100"
                        value={formData.idProofNumber}
                        onChange={(e) => setFormData({ ...formData, idProofNumber: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '0.7rem 0.9rem',
                          borderRadius: '8px',
                          border: '1px solid var(--border-subtle)',
                          backgroundColor: '#ffffff',
                          outline: 'none',
                          fontSize: '0.875rem',
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ marginTop: '0.75rem' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: '#666', marginBottom: '0.25rem' }}>
                      Additional Verification Notes / ID Details (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Physical card to be shown at gate checkpoint"
                      value={formData.idProofDocument}
                      onChange={(e) => setFormData({ ...formData, idProofDocument: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.85rem',
                        borderRadius: '6px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: '#ffffff',
                        outline: 'none',
                        fontSize: '0.825rem',
                      }}
                    />
                  </div>
                </div>

                {isAdmin && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#333', marginBottom: '0.35rem' }}>
                      Resident Being Visited (Host Resident) *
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
                      <option value="">-- Choose Host Resident --</option>
                      {residentOptions.map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.name} - Room {r.roomId?.roomNumber || 'Unassigned'} {r.bedNumber ? `(Bed ${r.bedNumber})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="btn-secondary"
                    style={{ flex: 1, padding: '0.85rem', fontSize: '0.9rem' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-gold"
                    style={{
                      flex: 2,
                      padding: '0.85rem',
                      fontSize: '0.95rem',
                      fontWeight: 600,
                    }}
                  >
                    {isResident ? 'Submit for Admin Approval & Gate Pass' : 'Confirm Gate Pass Entry'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Visitors Log Grid */}
          {!loading && !error && (() => {
            const filteredVisitors = visitorList.filter((vis) => {
              if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const matchName = vis.visitorName?.toLowerCase().includes(q);
                const matchPhone = (vis.visitorPhone || vis.phone)?.toLowerCase().includes(q);
                const matchPurpose = vis.purpose?.toLowerCase().includes(q);
                const matchHost = (vis.residentId?.name || vis.residentUserId?.name || vis.residentName)?.toLowerCase().includes(q);
                const matchIdProof = (vis.idProofNumber || vis.idProofType)?.toLowerCase().includes(q);
                const matchGatePass = vis.gatePassCode?.toLowerCase().includes(q);
                return matchName || matchPhone || matchPurpose || matchHost || matchIdProof || matchGatePass;
              }
              return true;
            });
            const totalPages = Math.ceil(filteredVisitors.length / pageSize) || 1;
            const paginatedVisitors = filteredVisitors.slice((currentPage - 1) * pageSize, currentPage * pageSize);

            return filteredVisitors.length === 0 ? (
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
                <Users size={48} strokeWidth={1} style={{ margin: '0 auto 1rem', opacity: 0.5, color: '#202020' }} />
                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1a1a1a', marginBottom: '0.5rem' }}>
                  No visitor records found
                </h3>
                <p style={{ fontSize: '0.95rem', maxWidth: '400px', margin: '0 auto' }}>
                  {isStaff
                    ? 'No visitor entries or pre-registered arrivals logged for today.'
                    : 'There are currently no gate pass entries logged matching your search.'}
                </p>
              </div>
            ) : (
              <>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
                    gap: '1.5rem',
                  }}
                >
                  {paginatedVisitors.map((vis) => {
                    const visId = vis._id || vis.id;
                    const isCheckedOut = Boolean(vis.exitTime);
                    const approvalStatus = vis.approvalStatus || (vis.approvedBy ? 'approved' : 'pending');
                    const isApproved = approvalStatus === 'approved';
                    const isPending = approvalStatus === 'pending';
                    const isRejected = approvalStatus === 'rejected';

                    const hostName = vis.residentId?.name || vis.residentUserId?.name || vis.residentName || 'Resident';
                    const hostPhone = vis.residentId?.phone || vis.residentId?.userId?.phone || '';
                    const roomStr = vis.residentId?.roomId?.roomNumber || vis.roomNumber || '-';
                    const bedStr = vis.residentId?.bedNumber ? `(Bed ${vis.residentId.bedNumber})` : '';

                    const inDateStr = vis.entryTime
                      ? new Date(vis.entryTime).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Scheduled';

                    const outDateStr = vis.exitTime
                      ? new Date(vis.exitTime).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : vis.expectedDeparture
                      ? `Expected: ${new Date(vis.expectedDeparture).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : 'Not Checked Out Yet';

                    return (
                      <div
                        key={visId}
                        style={{
                          backgroundColor: '#ffffff',
                          borderRadius: '1rem',
                          padding: '1.5rem',
                          border: isPending
                            ? '1px solid rgba(245, 158, 11, 0.4)'
                            : isApproved
                            ? '1px solid rgba(16, 185, 129, 0.3)'
                            : '1px solid var(--border-subtle)',
                          boxShadow: '0 4px 18px rgba(0,0,0,0.03)',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '1.15rem',
                          position: 'relative',
                        }}
                      >
                        <div>
                          {/* Card Top: Visitor Name & Status Badges */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.75rem' }}>
                            <div>
                              <h4 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1a1a1a', lineHeight: 1.2 }}>
                                {vis.visitorName}
                              </h4>
                              {(vis.visitorPhone || vis.phone) && (
                                <div style={{ fontSize: '0.8rem', color: '#666', marginTop: '0.2rem' }}>
                                  📞 {vis.visitorPhone || vis.phone}
                                </div>
                              )}
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.35rem' }}>
                              {/* Approval Status Badge */}
                              <span
                                style={{
                                  fontSize: '0.725rem',
                                  fontWeight: 700,
                                  textTransform: 'uppercase',
                                  padding: '0.2rem 0.65rem',
                                  borderRadius: '999px',
                                  backgroundColor: isApproved
                                    ? '#d1fae5'
                                    : isPending
                                    ? '#fef3c7'
                                    : '#fee2e2',
                                  color: isApproved
                                    ? '#065f46'
                                    : isPending
                                    ? '#92400e'
                                    : '#991b1b',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.25rem',
                                }}
                              >
                                {isApproved && '✓ Approved'}
                                {isPending && '⏳ Pending Review'}
                                {isRejected && '✕ Rejected'}
                              </span>

                              {/* Campus Status Badge */}
                              <span
                                style={{
                                  fontSize: '0.675rem',
                                  fontWeight: 600,
                                  padding: '0.15rem 0.55rem',
                                  borderRadius: '999px',
                                  backgroundColor: isCheckedOut ? '#e5e7eb' : isApproved ? '#e0f2fe' : '#f3f4f6',
                                  color: isCheckedOut ? '#4b5563' : isApproved ? '#0369a1' : '#6b7280',
                                }}
                              >
                                {isCheckedOut ? 'Checked Out' : isApproved ? 'Permitted On Campus' : 'Awaiting Gate Pass'}
                              </span>
                            </div>
                          </div>

                          {/* Host Resident & User Details (Required for staff & admin) */}
                          <div
                            style={{
                              padding: '0.75rem 0.9rem',
                              borderRadius: '8px',
                              backgroundColor: '#faf8f5',
                              border: '1px solid #E5E5E5',
                              marginBottom: '0.85rem',
                            }}
                          >
                            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#888', fontWeight: 600, letterSpacing: '0.05em' }}>
                              Host Resident Details
                            </div>
                            <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#1a1a1a', marginTop: '0.15rem' }}>
                              {hostName} <span style={{ color: '#202020', fontWeight: 500 }}>• Room {roomStr} {bedStr}</span>
                            </div>
                            {hostPhone && (
                              <div style={{ fontSize: '0.75rem', color: '#666', marginTop: '0.1rem' }}>
                                Host Phone: {hostPhone}
                              </div>
                            )}
                          </div>

                          {/* Purpose of Visit */}
                          <div style={{ fontSize: '0.85rem', color: '#444', marginBottom: '0.75rem' }}>
                            <span style={{ fontWeight: 600, color: '#222' }}>Purpose: </span>
                            {vis.purpose || 'Personal Visit'}
                          </div>

                          {/* Identity Verification Document Block */}
                          <div
                            style={{
                              padding: '0.75rem 0.9rem',
                              borderRadius: '8px',
                              backgroundColor: isApproved ? 'rgba(16, 185, 129, 0.05)' : isPending ? 'rgba(245, 158, 11, 0.05)' : '#fef2f2',
                              border: `1px solid ${isApproved ? 'rgba(16, 185, 129, 0.25)' : isPending ? 'rgba(245, 158, 11, 0.25)' : 'rgba(239, 68, 68, 0.2)'}`,
                              marginBottom: '0.85rem',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: isApproved ? '#065f46' : isPending ? '#92400e' : '#991b1b', textTransform: 'uppercase' }}>
                                🪪 Identity Card Submission
                              </span>
                              <span style={{ fontSize: '0.7rem', color: '#666', fontWeight: 500 }}>
                                {vis.idProofType || 'Govt ID Proof'}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1a1a1a', fontFamily: 'monospace' }}>
                              {vis.idProofNumber || vis.idProof || 'No ID Number provided'}
                            </div>
                            {vis.idProofDocument && (
                              <div style={{ fontSize: '0.725rem', color: '#666', marginTop: '0.2rem' }}>
                                Note: {vis.idProofDocument}
                              </div>
                            )}
                            {isApproved && (
                              <div style={{ fontSize: '0.725rem', color: '#059669', marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600 }}>
                                <Check size={12} />
                                <span>Verified & Approved by Hostel Administration</span>
                              </div>
                            )}
                            {isRejected && vis.rejectionReason && (
                              <div style={{ fontSize: '0.725rem', color: '#dc2626', marginTop: '0.3rem' }}>
                                Reason: {vis.rejectionReason}
                              </div>
                            )}
                          </div>

                          {/* Check-in Date and Check-out Date (Explicitly required for staff and logs) */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.8rem', color: '#555', backgroundColor: '#f9fafb', padding: '0.75rem', borderRadius: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              <Clock size={13} color="#059669" />
                              <span><strong>Check-in:</strong> {inDateStr}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              <Clock size={13} color={isCheckedOut ? '#4b5563' : '#d97706'} />
                              <span><strong>Check-out:</strong> {outDateStr}</span>
                            </div>
                          </div>
                        </div>

                        {/* Card Actions & Gate Pass Section */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', borderTop: '1px solid #E5E5E5', paddingTop: '0.85rem' }}>
                          {/* Admin Review Actions for Pending Guest */}
                          {isAdmin && isPending && (
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button
                                type="button"
                                disabled={actionLoadingId === visId}
                                onClick={() => handleApprove(visId)}
                                style={{
                                  flex: 1,
                                  padding: '0.55rem 0.85rem',
                                  borderRadius: '6px',
                                  backgroundColor: '#10b981',
                                  color: '#ffffff',
                                  border: 'none',
                                  fontWeight: 600,
                                  fontSize: '0.8rem',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '0.35rem',
                                }}
                              >
                                {actionLoadingId === visId ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                                <span>Approve ID & Issue Pass</span>
                              </button>
                              <button
                                type="button"
                                disabled={actionLoadingId === visId}
                                onClick={() => handleOpenRejectModal(vis)}
                                style={{
                                  padding: '0.55rem 0.85rem',
                                  borderRadius: '6px',
                                  backgroundColor: '#fee2e2',
                                  color: '#991b1b',
                                  border: '1px solid #fecaca',
                                  fontWeight: 600,
                                  fontSize: '0.8rem',
                                  cursor: 'pointer',
                                }}
                              >
                                Reject
                              </button>
                            </div>
                          )}

                          {/* Resident Gate Pass Status */}
                          {isResident && isPending && (
                            <div
                              style={{
                                padding: '0.65rem 0.85rem',
                                borderRadius: '6px',
                                backgroundColor: '#fef3c7',
                                border: '1px solid #fde68a',
                                color: '#92400e',
                                fontSize: '0.785rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.4rem',
                              }}
                            >
                              <Lock size={14} />
                              <span>Gate pass locked. Awaiting Admin verification of submitted ID card.</span>
                            </div>
                          )}

                          {/* Approved Gate Pass Display & View Button */}
                          {isApproved && (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                              <div>
                                <span style={{ fontSize: '0.7rem', color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Pass Code: </span>
                                <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#202020', fontSize: '0.9rem' }}>
                                  {vis.gatePassCode || `GP-${visId.slice(-6).toUpperCase()}`}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleOpenPass(vis)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                  padding: '0.45rem 0.9rem',
                                  borderRadius: '6px',
                                  backgroundColor: '#FFFFFF',
                                  color: '#ffffff',
                                  border: 'none',
                                  fontSize: '0.8rem',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                <QrCode size={13} color="#737373" />
                                <span>View Gate Pass</span>
                              </button>
                            </div>
                          )}

                          {/* Staff and Admin Check Out Action + Delete Action */}
                          {(isAdmin || isResident) && (
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.25rem', gap: '0.5rem', alignItems: 'center' }}>
                              {!isCheckedOut && isApproved && (isAdmin || isStaff) && (
                                <button
                                  type="button"
                                  disabled={actionLoadingId === visId}
                                  onClick={() => handleCheckOut(visId)}
                                  className="btn-secondary"
                                  style={{
                                    padding: '0.4rem 0.85rem',
                                    fontSize: '0.75rem',
                                    color: '#991b1b',
                                    cursor: 'pointer',
                                  }}
                                >
                                  {actionLoadingId === visId ? 'Recording Checkout...' : 'Record Check Out'}
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={actionLoadingId === visId}
                                onClick={() => handleDeleteVisitor(visId, vis.visitorName)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                  padding: '0.35rem 0.65rem',
                                  borderRadius: '6px',
                                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                                  border: '1px solid #E5E5E5',
                                  color: '#dc2626',
                                  fontSize: '0.75rem',
                                  fontWeight: 500,
                                  cursor: 'pointer',
                                }}
                                title="Delete visitor record"
                              >
                                <Trash2 size={12} />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}

                          {isStaff && !isAdmin && !isCheckedOut && isApproved && (
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
                              <button
                                type="button"
                                disabled={actionLoadingId === visId}
                                onClick={() => handleCheckOut(visId)}
                                className="btn-secondary"
                                style={{
                                  padding: '0.4rem 0.85rem',
                                  fontSize: '0.75rem',
                                  color: '#991b1b',
                                  cursor: 'pointer',
                                }}
                              >
                                {actionLoadingId === visId ? 'Recording Checkout...' : 'Record Check Out'}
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
                  totalPages={totalPages}
                  totalItems={filteredVisitors.length}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                />
              </>
            );
          })()}
        </div>
      </section>

      {/* DIGITAL GATE PASS MODAL */}
      {passModalOpen && activePassVisitor && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(23, 23, 23, 0.65)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1200,
            padding: '1.5rem',
          }}
          onClick={() => setPassModalOpen(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '2px solid #202020',
              borderRadius: '1.25rem',
              width: '100%',
              maxWidth: '520px',
              color: '#ffffff',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ backgroundColor: '#1d1912', padding: '1.25rem 1.75rem', borderBottom: '1px solid #E5E5E5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.7rem', letterSpacing: '0.15em', textTransform: 'uppercase', color: '#202020', fontWeight: 700 }}>
                  Hostel Security Checkpoint
                </span>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 600, color: '#ffffff', marginTop: '0.15rem' }}>
                  Official Visitor Gate Pass
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPassModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#4B5563', cursor: 'pointer', padding: '0.35rem' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Pass Body */}
            <div style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Pass Code & QR Placeholder */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(201, 169, 110, 0.08)', padding: '1rem 1.25rem', borderRadius: '10px', border: '1px dashed rgba(201, 169, 110, 0.4)' }}>
                <div>
                  <div style={{ fontSize: '0.725rem', textTransform: 'uppercase', color: '#4B5563', letterSpacing: '0.08em' }}>
                    Gate Pass Code
                  </div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 700, color: '#202020', fontFamily: 'monospace', letterSpacing: '0.05em' }}>
                    {activePassVisitor.gatePassCode || `GP-${activePassVisitor._id.slice(-6).toUpperCase()}`}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#34d399', fontWeight: 600, marginTop: '0.2rem' }}>
                    ✓ Admin Approved Pass
                  </div>
                </div>

                <div style={{ width: '72px', height: '72px', backgroundColor: '#ffffff', borderRadius: '8px', padding: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <QrCode size={58} color="#000000" />
                </div>
              </div>

              {/* Guest & Host Details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.85rem' }}>
                <div style={{ backgroundColor: '#F9FAFB', padding: '0.85rem', borderRadius: '8px' }}>
                  <span style={{ fontSize: '0.7rem', color: '#4B5563', textTransform: 'uppercase' }}>Visitor Name</span>
                  <div style={{ fontWeight: 600, color: '#ffffff', marginTop: '0.2rem', fontSize: '0.95rem' }}>{activePassVisitor.visitorName}</div>
                  <div style={{ color: '#4B5563', fontSize: '0.8rem' }}>{activePassVisitor.visitorPhone || activePassVisitor.phone || '-'}</div>
                </div>

                <div style={{ backgroundColor: '#F9FAFB', padding: '0.85rem', borderRadius: '8px' }}>
                  <span style={{ fontSize: '0.7rem', color: '#4B5563', textTransform: 'uppercase' }}>Host Resident</span>
                  <div style={{ fontWeight: 600, color: '#ffffff', marginTop: '0.2rem', fontSize: '0.95rem' }}>
                    {activePassVisitor.residentId?.name || activePassVisitor.residentUserId?.name || 'Resident'}
                  </div>
                  <div style={{ color: '#202020', fontSize: '0.8rem' }}>
                    Room {activePassVisitor.residentId?.roomId?.roomNumber || activePassVisitor.roomNumber || '-'}
                  </div>
                </div>
              </div>

              {/* Verified Identity Card Badge */}
              <div style={{ padding: '0.9rem 1.1rem', borderRadius: '8px', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid #E5E5E5' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#34d399', fontSize: '0.8rem', fontWeight: 700 }}>
                  <ShieldCheck size={16} />
                  <span>IDENTITY VERIFIED & APPROVED</span>
                </div>
                <div style={{ fontSize: '0.85rem', color: '#ffffff', marginTop: '0.3rem' }}>
                  <strong>{activePassVisitor.idProofType || 'Government ID'}:</strong>{' '}
                  <span style={{ fontFamily: 'monospace', color: '#a7f3d0' }}>
                    {activePassVisitor.idProofNumber || activePassVisitor.idProof || 'Verified on Record'}
                  </span>
                </div>
              </div>

              {/* Timings */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.825rem', color: '#4B5563', backgroundColor: '#F9FAFB', padding: '0.85rem', borderRadius: '8px' }}>
                <div>
                  <strong>Authorized Check-in:</strong>{' '}
                  {activePassVisitor.entryTime
                    ? new Date(activePassVisitor.entryTime).toLocaleString('en-IN')
                    : 'Scheduled'}
                </div>
                <div>
                  <strong>Check-out / Departure:</strong>{' '}
                  {activePassVisitor.exitTime
                    ? new Date(activePassVisitor.exitTime).toLocaleString('en-IN')
                    : activePassVisitor.expectedDeparture
                    ? new Date(activePassVisitor.expectedDeparture).toLocaleString('en-IN')
                    : 'Pending Departure'}
                </div>
              </div>

              {/* Actions: Print & Close */}
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem', borderTop: '1px solid #E5E5E5', paddingTop: '1.25rem', alignItems: 'center' }}>
                {(isAdmin || isResident) && (
                  <button
                    type="button"
                    onClick={() => handleDeleteVisitor(activePassVisitor._id, activePassVisitor.visitorName)}
                    style={{
                      padding: '0.75rem 1rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem',
                      fontSize: '0.85rem',
                      color: '#f87171',
                      backgroundColor: 'rgba(239, 68, 68, 0.12)',
                      border: '1px solid #E5E5E5',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={14} />
                    <span>Delete Record</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-secondary"
                  style={{ flex: 1, padding: '0.75rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.875rem' }}
                >
                  <Printer size={15} />
                  <span>Print Gate Pass</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPassModalOpen(false)}
                  className="btn-gold"
                  style={{ flex: 1, padding: '0.75rem', fontSize: '0.875rem', fontWeight: 600 }}
                >
                  Close Pass
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN REJECTION MODAL */}
      {rejectModalOpen && rejectingVisitor && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(23, 23, 23, 0.65)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1200,
            padding: '1.5rem',
          }}
          onClick={() => setRejectModalOpen(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #ef4444',
              borderRadius: '1rem',
              width: '100%',
              maxWidth: '460px',
              padding: '1.75rem',
              color: '#ffffff',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 600, color: '#f87171' }}>
                Reject Visitor Pre-Registration
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#4B5563', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ fontSize: '0.85rem', color: '#4B5563', marginBottom: '1rem' }}>
              Are you sure you want to reject the guest request for <strong>{rejectingVisitor.visitorName}</strong>?
            </p>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#4B5563', marginBottom: '0.35rem' }}>
                Reason for Rejection (Optional)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Invalid ID document details, visiting hours restriction..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem',
                  borderRadius: '6px',
                  backgroundColor: '#F9FAFB',
                  border: '1px solid #E5E5E5',
                  color: '#ffffff',
                  fontSize: '0.85rem',
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                className="btn-secondary"
                style={{ flex: 1, padding: '0.65rem' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoadingId === rejectingVisitor._id}
                onClick={handleConfirmReject}
                style={{
                  flex: 1,
                  padding: '0.65rem',
                  backgroundColor: '#dc2626',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                {actionLoadingId === rejectingVisitor._id ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
