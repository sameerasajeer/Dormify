import React, { useState, useEffect } from 'react';
import ContactSection from '../components/ContactSection';
import { complaints, users } from '../services/api';
import { Clock, Wrench, ShieldCheck, CheckCircle2, AlertTriangle, AlertCircle, Loader2, UserCheck, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { COMPLAINT_CATEGORY_MAP, COMPLAINT_STATUS_MAP } from '../constants/enums';
import Pagination from '../components/Pagination';

export default function ComplaintsPage() {
  const [complaintItems, setComplaintItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [filter, setFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;
  const [staffList, setStaffList] = useState([]);
  const { user, isAdmin, isStaff, isResident } = useAuth();

  const loadComplaints = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = isResident ? await complaints.getMy() : await complaints.getAll();
      const data = res.data?.data || res.data;
      setComplaintItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load complaints. Please check your connection.');
      setComplaintItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
    if (isAdmin) {
      users.getAll({ role: 'staff', isActive: true }).then((res) => {
        setStaffList(res.data?.data || []);
      }).catch((e) => console.warn('Could not load staff list:', e));
    }
  }, [isResident, isAdmin]);

  const handleStatusChange = async (id, currentStatus) => {
    setActionError(null);
    const normalized = currentStatus === 'in-progress' ? 'inProgress' : currentStatus;
    let nextStatus = 'inProgress';
    if (normalized === 'pending') nextStatus = 'inProgress';
    else if (normalized === 'inProgress') nextStatus = 'resolved';
    else if (normalized === 'resolved') nextStatus = 'inProgress';

    const promptText = nextStatus === 'inProgress' && normalized === 'resolved'
      ? 'Enter remarks for reopening this resolved complaint:'
      : `Enter remarks for updating status to ${nextStatus}:`;

    const remark = window.prompt(promptText, `Updated by ${user?.name || 'Staff'}`);
    if (remark === null) return;
    if (!remark.trim()) {
      alert('Remarks are required when updating complaint status.');
      return;
    }

    try {
      await complaints.update(id, {
        status: nextStatus,
        adminNotes: remark.trim(),
      });
      await loadComplaints();
      window.dispatchEvent(new CustomEvent('dormify:refresh-inquiries'));
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update complaint status.';
      setActionError(msg);
      setTimeout(() => setActionError(null), 5000);
    }
  };

  const handleAssignStaff = async (id, staffId) => {
    if (!staffId) return;
    setActionError(null);
    try {
      await complaints.assign(id, { assignedTo: staffId });
      await loadComplaints();
      window.dispatchEvent(new CustomEvent('dormify:refresh-inquiries'));
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to assign staff to complaint.';
      setActionError(msg);
      setTimeout(() => setActionError(null), 5000);
    }
  };

  const handleCancelComplaint = async (id) => {
    setActionError(null);
    try {
      await complaints.update(id, { status: 'cancelled' });
      await loadComplaints();
      window.dispatchEvent(new CustomEvent('dormify:refresh-inquiries'));
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to cancel complaint.';
      setActionError(msg);
      setTimeout(() => setActionError(null), 5000);
    }
  };

  const filtered = complaintItems.filter((c) => {
    if (filter !== 'All') {
      const cStatus = (c.status || 'pending').toLowerCase();
      const f = filter.toLowerCase();
      if (f === 'in-progress' || f === 'in progress') {
        if (cStatus !== 'inprogress' && cStatus !== 'in-progress') return false;
      } else if (cStatus !== f) {
        return false;
      }
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchTitle = c.title?.toLowerCase().includes(q);
      const matchDesc = c.description?.toLowerCase().includes(q);
      const matchCat = c.category?.toLowerCase().includes(q);
      const matchRes = c.residentId?.name?.toLowerCase().includes(q);
      return matchTitle || matchDesc || matchCat || matchRes;
    }
    return true;
  });

  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const paginatedComplaints = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div style={{ paddingTop: '5rem' }}>
      {/* Submit Form Section (Residents only - Admins & Staff manage existing tickets) */}
      {isResident && <ContactSection onInquirySuccess={loadComplaints} />}

      {/* Complaints List Section */}
      <section
        style={{
          padding: '5rem 0',
          backgroundColor: '#faf8f5',
          borderTop: isResident ? '1px solid var(--border-subtle)' : 'none',
        }}
      >
        <div className="w-content-width" style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
            <div>
              <div className="pill-badge" style={{ marginBottom: '0.5rem' }}>
                <span style={{ color: '#202020' }}>🛠️</span>
                <span>Active Tickets</span>
              </div>
              <h2 className="font-serif" style={{ fontSize: '2.5rem', fontWeight: 600 }}>
                Maintenance Tracker
              </h2>
            </div>

            {/* Search and Filter Bar */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem' }}>
              <form
                onSubmit={(e) => { e.preventDefault(); setCurrentPage(1); }}
                style={{ position: 'relative', width: '220px' }}
              >
                <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
                <input
                  type="text"
                  placeholder="Search tickets..."
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  style={{
                    width: '100%',
                    padding: '0.45rem 0.85rem 0.45rem 2.2rem',
                    borderRadius: '9999px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: '#ffffff',
                    fontSize: '0.85rem',
                    outline: 'none',
                  }}
                />
              </form>

              <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                {['All', 'Pending', 'In-Progress', 'Resolved'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => { setFilter(tab); setCurrentPage(1); }}
                    style={{
                      padding: '0.45rem 0.85rem',
                      borderRadius: '9999px',
                      fontSize: '0.825rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: filter.toLowerCase() === tab.toLowerCase() ? '#1a1a1a' : '#ffffff',
                      color: filter.toLowerCase() === tab.toLowerCase() ? '#faf8f5' : '#666',
                      transition: 'all 0.2s',
                    }}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Error / Alert feedback */}
          {actionError && (
            <div
              style={{
                marginBottom: '1.5rem',
                padding: '1rem 1.5rem',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '0.75rem',
                color: '#991b1b',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                fontSize: '0.9rem',
              }}
            >
              <AlertCircle size={18} />
              <span>{actionError}</span>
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
                marginBottom: '1.5rem',
              }}
            >
              <p>{error}</p>
              <button onClick={loadComplaints} className="btn-primary" style={{ marginTop: '0.75rem' }}>
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#666' }}>
              <Loader2 size={36} className="animate-spin" style={{ margin: '0 auto 1rem', color: '#202020' }} />
              <p>Loading complaints...</p>
            </div>
          ) : filtered.length === 0 ? (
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
              <Wrench size={48} strokeWidth={1} style={{ margin: '0 auto 1rem', opacity: 0.5, color: '#202020' }} />
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1a1a1a', marginBottom: '0.5rem' }}>
                No complaints recorded
              </h3>
              <p style={{ fontSize: '0.95rem', maxWidth: '400px', margin: '0 auto' }}>
                There are currently no maintenance tickets matching this category filter.
              </p>
            </div>
          ) : (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
                  gap: '1.5rem',
                }}
              >
                {paginatedComplaints.map((item) => {
                const itemId = item._id || item.id;
                const rawStatus = item.status || 'pending';
                const status = rawStatus === 'inProgress' ? 'In Progress' : rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1);
                const isResolved = rawStatus === 'resolved';
                const isInProg = rawStatus === 'inProgress' || rawStatus === 'in-progress';
                const badgeBg = isResolved ? '#d1fae5' : isInProg ? '#fef3c7' : '#fee2e2';
                const badgeColor = isResolved ? '#065f46' : isInProg ? '#92400e' : '#991b1b';

                return (
                  <div
                    key={itemId}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '1rem',
                      padding: '1.5rem',
                      border: '1px solid var(--border-subtle)',
                      boxShadow: '0 4px 18px rgba(0,0,0,0.03)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '1rem',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            textTransform: 'uppercase',
                            fontWeight: 700,
                            color: '#202020',
                            letterSpacing: '0.08em',
                          }}
                        >
                          {COMPLAINT_CATEGORY_MAP[item.category] || item.category} • {(item.priority || 'medium').toUpperCase()} PRIORITY
                        </span>

                        <span
                          style={{
                            fontSize: '0.725rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            padding: '0.2rem 0.6rem',
                            borderRadius: '999px',
                            backgroundColor: badgeBg,
                            color: badgeColor,
                          }}
                        >
                          {status}
                        </span>
                      </div>

                      <h3 style={{ fontSize: '1.2rem', fontWeight: 600, color: '#1a1a1a', marginBottom: '0.5rem' }}>
                        {item.title}
                      </h3>

                      <p style={{ fontSize: '0.9rem', color: '#555', lineHeight: 1.55, marginBottom: '0.75rem' }}>
                        "{item.description}"
                      </p>

                      {/* Resident & Room info */}
                      <div style={{ fontSize: '0.785rem', color: '#777', display: 'flex', flexDirection: 'column', gap: '0.2rem', marginBottom: '0.75rem' }}>
                        <div>
                          <strong>Resident:</strong> {item.residentId?.name || 'Resident'} {item.residentId?.phone ? `(${item.residentId.phone})` : ''}
                        </div>
                        {item.residentId?.bedNumber && (
                          <div>
                            <strong>Location:</strong> Bed {item.residentId.bedNumber}
                          </div>
                        )}
                        {item.adminNotes && (
                          <div style={{ marginTop: '0.25rem', padding: '0.4rem 0.6rem', backgroundColor: '#fefce8', borderRadius: '4px', color: '#854d0e', fontSize: '0.75rem' }}>
                            <strong>Staff Remarks:</strong> {item.adminNotes}
                          </div>
                        )}
                      </div>

                      {/* Staff Assignment (Admin) */}
                      {isAdmin && (
                        <div style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
                          <label style={{ display: 'block', fontSize: '0.725rem', fontWeight: 600, color: '#666', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                            Assigned Staff Member:
                          </label>
                          <select
                            value={item.assignedTo?._id || ''}
                            onChange={(e) => handleAssignStaff(itemId, e.target.value)}
                            style={{
                              width: '100%',
                              padding: '0.4rem 0.6rem',
                              borderRadius: '6px',
                              border: '1px solid var(--border-subtle)',
                              backgroundColor: '#faf8f5',
                              fontSize: '0.8rem',
                              color: '#1a1a1a',
                              outline: 'none',
                            }}
                          >
                            <option value="">-- Unassigned --</option>
                            {staffList.map((st) => (
                              <option key={st._id} value={st._id}>
                                {st.name} ({st.email})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.75rem', borderTop: '1px solid rgba(0,0,0,0.06)', fontSize: '0.75rem', color: '#888' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Clock size={12} />
                        <span>{new Date(item.createdAt || Date.now()).toLocaleDateString()}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {(isAdmin || isStaff) && (
                          <button
                            onClick={() => handleStatusChange(itemId, rawStatus)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: rawStatus === 'resolved' ? '#60a5fa' : '#202020',
                              fontWeight: 600,
                              cursor: 'pointer',
                              fontSize: '0.8rem',
                            }}
                          >
                            {rawStatus === 'resolved' ? 'Reopen Ticket ↺' : rawStatus === 'pending' ? 'Start Work →' : 'Resolve Ticket ✔'}
                          </button>
                        )}
                        {isResident && rawStatus === 'pending' && (
                          <button
                            onClick={() => handleCancelComplaint(itemId)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#ef4444',
                              fontWeight: 600,
                              cursor: 'pointer',
                              fontSize: '0.8rem',
                            }}
                          >
                            Cancel Request
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
            />
          </>
        )}
        </div>
      </section>
    </div>
  );
}

