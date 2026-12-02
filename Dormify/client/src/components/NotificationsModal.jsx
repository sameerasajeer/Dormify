import React, { useState, useEffect } from 'react';
import { X, Bell, Calendar, CheckCircle2, RefreshCw, AlertCircle, Check, Users, ShieldCheck } from 'lucide-react';
import { notices, visitors } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getStoredReadNoticeIds, markNoticeReadInStorage, markAllNoticesReadInStorage } from '../utils/noticeTracker';

export default function NotificationsModal({ isOpen, onClose }) {
  const { user, isAdmin } = useAuth();
  const [noticesList, setNoticesList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [noticeFilter, setNoticeFilter] = useState('All');
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [readNoticeIds, setReadNoticeIds] = useState(() => {
    try {
      return getStoredReadNoticeIds(user);
    } catch {
      return new Set();
    }
  });

  const fetchNotices = async () => {
    try {
      setLoading(true);
      const res = await notices.getAll({ isPublished: true });
      const data = res?.data?.data || res?.data || [];
      const list = Array.isArray(data) ? data : [];
      setNoticesList(list);

      // Synchronize with storage
      const localSet = getStoredReadNoticeIds(user);
      list.forEach((n) => {
        if (n?.isRead && (n._id || n.id)) {
          const nid = String(n._id || n.id);
          localSet.add(nid);
          markNoticeReadInStorage(user, nid);
        }
      });
      setReadNoticeIds(new Set(localSet));
    } catch (err) {
      console.warn('Failed to load notices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchNotices();
    }
  }, [isOpen]);

  const isNoticeRead = (n) => {
    if (!n) return true;
    const nid = String(n._id || n.id || '');
    return readNoticeIds.has(nid) || Boolean(n.isRead);
  };

  const handleOpenNoticeDetail = async (not) => {
    if (!not) return;
    setSelectedNotice(not);

    const nid = String(not._id || not.id || '');
    if (nid) {
      const wasUnread = !isNoticeRead(not);
      markNoticeReadInStorage(user, nid);
      setReadNoticeIds((prev) => new Set([...prev, nid]));

      // Immediately notify app to decrement the navbar notifications and requests count
      window.dispatchEvent(
        new CustomEvent('dormify:refresh-inquiries', {
          detail: { decrementNotice: wasUnread, noticeId: nid },
        })
      );

      try {
        await notices.markAsRead(nid);
      } catch (err) {
        console.warn('Failed to mark notice read:', err);
      }
    }
  };

  const handleMarkAllRead = async () => {
    const ids = noticesList.map((n) => String(n._id || n.id)).filter(Boolean);
    markAllNoticesReadInStorage(user, ids);
    setReadNoticeIds((prev) => new Set([...prev, ...ids]));

    window.dispatchEvent(new CustomEvent('dormify:refresh-inquiries'));
    try {
      await notices.markAllAsRead();
    } catch (err) {
      console.warn('Failed to mark all notices read:', err);
    }
  };

  const handleApproveFromModal = async (visitorId) => {
    if (!visitorId) return;
    try {
      setActionLoading(true);
      await visitors.approve(visitorId);
      alert('Guest identity approved and digital gate pass generated successfully!');
      setSelectedNotice(null);
      await fetchNotices();
      window.dispatchEvent(new CustomEvent('dormify:refresh-inquiries'));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve guest.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectFromModal = async (visitorId) => {
    if (!visitorId) return;
    const reason = window.prompt('Please enter a reason for rejecting this guest pre-registration:', 'Identity proof verification issue');
    if (reason === null) return;
    try {
      setActionLoading(true);
      await visitors.reject(visitorId, { rejectionReason: reason });
      alert('Guest pre-registration has been rejected.');
      setSelectedNotice(null);
      await fetchNotices();
      window.dispatchEvent(new CustomEvent('dormify:refresh-inquiries'));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject guest.');
    } finally {
      setActionLoading(false);
    }
  };

  if (!isOpen) return null;

  const unreadCount = noticesList.filter((n) => !isNoticeRead(n)).length;

  const filteredNotices = noticesList.filter((n) => {
    if (noticeFilter === 'All') return true;
    return (n.category || '').toLowerCase() === noticeFilter.toLowerCase();
  });

  return (
    <>
      <div
        className="no-scrollbar"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1150,
          backgroundColor: 'rgba(23, 23, 23, 0.65)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.25rem',
          overflowY: 'auto',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
        onClick={onClose}
      >
        <div
          className="no-scrollbar"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E5E5',
            borderRadius: '1.25rem',
            width: '100%',
            maxWidth: '680px',
            maxHeight: 'min(90vh, 780px)',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            color: '#202020',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1.35rem 1.75rem',
              borderBottom: '1px solid #E5E5E5',
              backgroundColor: '#FFFFFF',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  backgroundColor: '#F5F5F3',
                  border: '1px solid #E5E5E5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Bell size={18} color="#737373" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#202020' }}>
                    Notifications & Circulars
                  </h3>
                  {unreadCount > 0 ? (
                    <span
                      style={{
                        backgroundColor: '#202020',
                        color: '#141414',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '0.12rem 0.5rem',
                        borderRadius: '999px',
                      }}
                    >
                      {unreadCount} New
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.72rem', color: '#4B5563' }}>0 Unread</span>
                  )}
                </div>
                <p style={{ fontSize: '0.775rem', color: '#4B5563', marginTop: '0.15rem' }}>
                  Official hostel announcements, mess updates, and facility notices
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={fetchNotices}
                style={{
                  background: '#F5F5F3',
                  border: '1px solid #E5E5E5',
                  color: '#4B5563',
                  cursor: 'pointer',
                  borderRadius: '8px',
                  padding: '0.45rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s',
                }}
                title="Refresh notifications"
              >
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              </button>
              <button
                type="button"
                onClick={onClose}
                style={{
                  background: '#F5F5F3',
                  border: '1px solid #E5E5E5',
                  color: '#4B5563',
                  cursor: 'pointer',
                  borderRadius: '8px',
                  padding: '0.45rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s',
                }}
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Subheader: Category Filter Pills & Mark All Read */}
          <div
            style={{
              padding: '0.75rem 1.75rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid #E5E5E5',
              backgroundColor: '#F9FAFB',
              gap: '0.75rem',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {['All', 'general', 'maintenance', 'mess', 'emergency'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setNoticeFilter(cat)}
                  style={{
                    padding: '0.3rem 0.75rem',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    borderRadius: '999px',
                    textTransform: 'capitalize',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    backgroundColor:
                      noticeFilter.toLowerCase() === cat.toLowerCase()
                        ? '#202020'
                        : 'rgba(255, 255, 255, 0.05)',
                    color: noticeFilter.toLowerCase() === cat.toLowerCase() ? '#141414' : '#ffffff',
                    border: '1px solid transparent',
                  }}
                >
                  {cat === 'All' ? 'All' : cat}
                </button>
              ))}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                style={{
                  background: 'transparent',
                  color: '#202020',
                  border: 'none',
                  fontSize: '0.775rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                <CheckCircle2 size={13} />
                <span>Mark all as viewed</span>
              </button>
            )}
          </div>

          {/* Scrollable Notification List */}
          <div
            className="no-scrollbar"
            style={{
              flex: 1,
              overflowY: 'auto',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              padding: '1.25rem 1.75rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
            }}
          >
            {loading ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: '#4B5563' }}>
                <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 0.75rem', color: '#202020' }} />
                <div style={{ fontSize: '0.9rem' }}>Loading notifications...</div>
              </div>
            ) : filteredNotices.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '3.5rem 1.5rem',
                  backgroundColor: '#F9FAFB',
                  borderRadius: '12px',
                  border: '1px dashed rgba(255, 255, 255, 0.12)',
                }}
              >
                <Bell size={36} color="rgba(255, 255, 255, 0.25)" style={{ margin: '0 auto 0.75rem' }} />
                <div style={{ fontSize: '1.05rem', fontWeight: 600, color: '#202020' }}>No Notifications Found</div>
                <p style={{ fontSize: '0.825rem', color: '#4B5563', marginTop: '0.25rem' }}>
                  There are no published circulars or notices under this category right now.
                </p>
              </div>
            ) : (
              filteredNotices.map((n) => {
                const read = isNoticeRead(n);
                return (
                  <div
                    key={n._id || n.id}
                    onClick={() => handleOpenNoticeDetail(n)}
                    style={{
                      padding: '1.15rem 1.25rem',
                      borderRadius: '10px',
                      backgroundColor: read ? 'rgba(255, 255, 255, 0.02)' : 'rgba(32, 32, 32, 0.06)',
                      border: read ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(32, 32, 32, 0.4)',
                      boxShadow: read ? 'none' : '0 4px 15px rgba(32, 32, 32, 0.08)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(32, 32, 32, 0.6)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = read
                        ? 'rgba(255, 255, 255, 0.08)'
                        : 'rgba(32, 32, 32, 0.4)';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            padding: '0.15rem 0.55rem',
                            borderRadius: '999px',
                            backgroundColor: n.isImportant ? 'rgba(239, 68, 68, 0.2)' : 'rgba(32, 32, 32, 0.15)',
                            color: n.isImportant ? '#f87171' : '#202020',
                            textTransform: 'capitalize',
                            fontWeight: 600,
                          }}
                        >
                          {n.category || 'General'}
                        </span>
                        {n.isImportant && (
                          <span style={{ fontSize: '0.68rem', color: '#f87171', fontWeight: 600 }}>🚨 Important</span>
                        )}
                        {(n.visitorId || (n.title && n.title.includes('Guest Pre-Registration'))) && (
                          <span
                            style={{
                              fontSize: '0.68rem',
                              padding: '0.15rem 0.55rem',
                              borderRadius: '999px',
                              backgroundColor: 'rgba(245, 158, 11, 0.2)',
                              color: '#fbbf24',
                              fontWeight: 700,
                            }}
                          >
                            🪪 Guest Approval Request
                          </span>
                        )}
                        <span
                          style={{
                            fontSize: '0.68rem',
                            padding: '0.12rem 0.5rem',
                            borderRadius: '999px',
                            fontWeight: 600,
                            backgroundColor: read ? 'rgba(255, 255, 255, 0.06)' : 'rgba(32, 32, 32, 0.25)',
                            color: read ? 'rgba(255, 255, 255, 0.45)' : '#202020',
                          }}
                        >
                          {read ? '✓ Viewed' : '● New'}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.725rem', color: '#4B5563' }}>
                        {n.createdAt || n.publishedAt
                          ? new Date(n.createdAt || n.publishedAt).toLocaleDateString('en-IN', {
                              month: 'short',
                              day: 'numeric',
                            })
                          : ''}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.975rem', fontWeight: 600, color: '#202020' }}>
                      {n.title}
                    </div>

                    <p
                      style={{
                        fontSize: '0.825rem',
                        color: '#4B5563',
                        lineHeight: 1.5,
                        margin: 0,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                      }}
                    >
                      {n.content || n.description || ''}
                    </p>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.2rem' }}>
                      <span style={{ fontSize: '0.72rem', color: '#202020', fontWeight: 500 }}>
                        Click to view details →
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1rem 1.75rem',
              borderTop: '1px solid #E5E5E5',
              backgroundColor: '#FFFFFF',
              flexShrink: 0,
            }}
          >
            <span style={{ fontSize: '0.75rem', color: '#4B5563' }}>
              Notifications update automatically
            </span>
            <button
              type="button"
              onClick={onClose}
              className="btn-gold"
              style={{ padding: '0.5rem 1.35rem', fontSize: '0.825rem' }}
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Nested Single Notice Detail Modal */}
      {selectedNotice && (
        <div
          className="no-scrollbar"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1250,
            backgroundColor: 'rgba(23, 23, 23, 0.65)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.25rem',
            overflowY: 'auto',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
          onClick={() => setSelectedNotice(null)}
        >
          <div
            className="no-scrollbar"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E5E5',
              borderRadius: '1.25rem',
              width: '100%',
              maxWidth: '600px',
              maxHeight: 'min(90vh, 740px)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              color: '#202020',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Detail Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1.25rem 1.75rem',
                borderBottom: '1px solid #E5E5E5',
                backgroundColor: '#FFFFFF',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: '0.725rem',
                    padding: '0.2rem 0.65rem',
                    borderRadius: '999px',
                    backgroundColor: '#F5F5F3',
                    color: '#202020',
                    textTransform: 'capitalize',
                    fontWeight: 600,
                  }}
                >
                  {selectedNotice.category || 'General'}
                </span>
                {selectedNotice.isImportant && (
                  <span
                    style={{
                      fontSize: '0.725rem',
                      padding: '0.2rem 0.65rem',
                      borderRadius: '999px',
                      backgroundColor: 'rgba(239, 68, 68, 0.2)',
                      color: '#f87171',
                      fontWeight: 600,
                    }}
                  >
                    🚨 Important
                  </span>
                )}
                <span
                  style={{
                    fontSize: '0.725rem',
                    padding: '0.2rem 0.65rem',
                    borderRadius: '999px',
                    backgroundColor: '#F5F5F3',
                    color: '#34d399',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                  }}
                >
                  <CheckCircle2 size={12} />
                  <span>Viewed</span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                style={{
                  background: '#F5F5F3',
                  border: '1px solid #E5E5E5',
                  color: '#4B5563',
                  cursor: 'pointer',
                  borderRadius: '8px',
                  padding: '0.4rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Detail Body */}
            <div
              className="no-scrollbar"
              style={{
                flex: 1,
                overflowY: 'auto',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                padding: '1.5rem 1.75rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.25rem',
              }}
            >
              <div>
                <h3 style={{ fontSize: '1.4rem', color: '#202020', fontWeight: 600, lineHeight: 1.35 }}>
                  {selectedNotice.title}
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.785rem', color: '#4B5563', marginTop: '0.45rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Calendar size={13} color="#737373" />
                    <span>
                      {selectedNotice.createdAt || selectedNotice.publishedAt
                        ? new Date(selectedNotice.createdAt || selectedNotice.publishedAt).toLocaleDateString('en-IN', {
                            weekday: 'short',
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })
                        : 'Recently'}
                    </span>
                  </div>
                  {selectedNotice.createdBy?.name && (
                    <>
                      <span>•</span>
                      <span>By {selectedNotice.createdBy.name}</span>
                    </>
                  )}
                </div>
              </div>

              <div
                style={{
                  backgroundColor: '#F9FAFB',
                  border: '1px solid #E5E5E5',
                  borderRadius: '10px',
                  padding: '1.35rem',
                  lineHeight: 1.7,
                  fontSize: '0.925rem',
                  color: '#374151',
                  whiteSpace: 'pre-line',
                }}
              >
                {selectedNotice.content || selectedNotice.description || 'No additional content provided.'}
              </div>

              {/* Guest Approval Action Card for Admin */}
              {isAdmin && (selectedNotice.visitorId || (selectedNotice.title && selectedNotice.title.includes('Guest Pre-Registration'))) && (
                <div
                  style={{
                    backgroundColor: 'rgba(32, 32, 32, 0.08)',
                    border: '1px solid #E5E5E5',
                    borderRadius: '10px',
                    padding: '1.25rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#202020', fontSize: '0.85rem', fontWeight: 600 }}>
                    <ShieldCheck size={16} />
                    <span>Administrative Guest Approval Action</span>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: '#4B5563', margin: 0 }}>
                    As Hostel Administrator, you can review the guest's identity credentials and issue the digital gate pass or reject the entry.
                  </p>
                  <div style={{ display: 'flex', gap: '0.65rem', marginTop: '0.25rem' }}>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleApproveFromModal(selectedNotice.visitorId?._id || selectedNotice.visitorId)}
                      className="btn-gold"
                      style={{ padding: '0.55rem 1.15rem', fontSize: '0.825rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}
                    >
                      <Check size={14} />
                      <span>{actionLoading ? 'Processing...' : 'Approve & Issue Gate Pass'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleRejectFromModal(selectedNotice.visitorId?._id || selectedNotice.visitorId)}
                      style={{ padding: '0.55rem 1rem', fontSize: '0.825rem', color: '#f87171', backgroundColor: '#F5F5F3', border: '1px solid #E5E5E5', borderRadius: '6px', cursor: 'pointer' }}
                    >
                      Reject Request
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Detail Footer */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1rem 1.75rem',
                borderTop: '1px solid #E5E5E5',
                backgroundColor: '#FFFFFF',
                flexShrink: 0,
              }}
            >
              <span style={{ fontSize: '0.75rem', color: '#34d399', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <CheckCircle2 size={13} />
                <span>Notice viewed & count updated</span>
              </span>
              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                className="btn-gold"
                style={{ padding: '0.5rem 1.35rem', fontSize: '0.825rem' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

