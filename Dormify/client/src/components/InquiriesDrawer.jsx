import React, { useState, useEffect } from 'react';
import { X, Mail, Phone, Calendar, Clock, CheckCircle, Database, RefreshCw, User, Bell, Users, Wrench, AlertCircle, CheckCircle2 } from 'lucide-react';
import { complaints, visitors, notices, health } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { COMPLAINT_STATUS_MAP } from '../constants/enums';
import { getStoredReadNoticeIds, markNoticeReadInStorage, markAllNoticesReadInStorage } from '../utils/noticeTracker';

export default function InquiriesDrawer({ isOpen, onClose }) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('complaints'); // complaints | visitors | notices
  const [complaintsList, setComplaintsList] = useState([]);
  const [visitorsList, setVisitorsList] = useState([]);
  const [noticesList, setNoticesList] = useState([]);
  const [selectedNoticeModal, setSelectedNoticeModal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dbStatus, setDbStatus] = useState(null);

  const [readNoticeIds, setReadNoticeIds] = useState(() => {
    try {
      return getStoredReadNoticeIds(user);
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    try {
      const localSet = getStoredReadNoticeIds(user);
      noticesList.forEach((n) => {
        if (n?.isRead && (n._id || n.id)) {
          const nid = String(n._id || n.id);
          localSet.add(nid);
          markNoticeReadInStorage(user, nid);
        }
      });
      setReadNoticeIds(new Set(localSet));
    } catch (e) {}
  }, [user?._id, user?.id, noticesList]);

  const isNoticeRead = (n) => {
    if (!n) return true;
    const nid = String(n._id || n.id || '');
    return readNoticeIds.has(nid) || Boolean(n.isRead);
  };

  const handleOpenNoticeModal = async (not) => {
    if (!not) return;
    setSelectedNoticeModal(not);

    const nid = String(not._id || not.id || '');
    if (nid) {
      const wasUnread = !isNoticeRead(not);
      markNoticeReadInStorage(user, nid);
      setReadNoticeIds((prev) => new Set([...prev, nid]));

      // Immediately notify the app to decrement the navbar Requests count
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

  const handleMarkNoticeRead = async (not) => {
    handleOpenNoticeModal(not);
  };

  const handleMarkAllNoticesRead = async () => {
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

  const fetchAll = async () => {
    try {
      setLoading(true);
      setError(null);
      const [compRes, visRes, notRes, healthRes] = await Promise.all([
        complaints.getAll().catch((err) => {
          console.warn('[InquiriesDrawer] Complaints fetch failed:', err.message);
          return { data: [] };
        }),
        visitors.getToday().catch((err) => {
          console.warn('[InquiriesDrawer] Visitors fetch failed:', err.message);
          return { data: [] };
        }),
        notices.getAll().catch((err) => {
          console.warn('[InquiriesDrawer] Notices fetch failed:', err.message);
          return { data: [] };
        }),
        health.check().catch(() => null),
      ]);

      const cData = compRes?.data?.data || compRes?.data || [];
      const vData = visRes?.data?.data || visRes?.data || [];
      const nData = notRes?.data?.data || notRes?.data || [];

      setComplaintsList(Array.isArray(cData) ? cData : []);
      setVisitorsList(Array.isArray(vData) ? vData : []);
      setNoticesList(Array.isArray(nData) ? nData : []);
      setDbStatus(healthRes);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load live data.');
      setComplaintsList([]);
      setVisitorsList([]);
      setNoticesList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchAll();
    }
  }, [isOpen]);

  const handleStatusChange = async (id, currentStatus) => {
    const nextStatus = currentStatus === 'pending' ? 'inProgress' : currentStatus === 'inProgress' ? 'resolved' : 'pending';
    try {
      await complaints.update(id, { status: nextStatus });
      setComplaintsList((prev) =>
        prev.map((item) => ((item.id === id || item._id === id) ? { ...item, status: nextStatus } : item))
      );
      window.dispatchEvent(new CustomEvent('dormify:refresh-inquiries'));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update complaint status. Please check your permissions.');
    }
  };

  const handleVisitorCheckout = async (id) => {
    try {
      await visitors.checkOut(id);
      setVisitorsList((prev) =>
        prev.map((v) => ((v.id === id || v._id === id) ? { ...v, status: 'checked-out' } : v))
      );
      window.dispatchEvent(new CustomEvent('dormify:refresh-inquiries'));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to check out visitor.');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="no-scrollbar"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        justifyContent: 'flex-end',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
      onClick={onClose}
    >
      <div
        className="no-scrollbar"
        style={{
          width: '100%',
          maxWidth: '540px',
          height: '100%',
          backgroundColor: '#ffffff',
          color: '#1a1a1a',
          boxShadow: '-10px 0 35px rgba(0, 0, 0, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          animation: 'slideInRight 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div
          style={{
            padding: '1.5rem 1.75rem',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#faf8f5',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ color: '#202020' }}>🏠</span>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.35rem', fontWeight: 600 }}>
                Requests & Management
              </h3>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: '#666', marginTop: '0.2rem' }}>
              <Database size={12} color={dbStatus?.mongoConnected ? '#10b981' : '#f59e0b'} />
              <span>
                Backend Storage: {dbStatus?.mongoConnected ? 'Dormify DB Connected' : 'Dormify Active Store'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              onClick={fetchAll}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '0.5rem',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#666',
              }}
              title="Refresh Management Items"
            >
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            </button>

            <button
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '0.5rem',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#1a1a1a',
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Tab Controls */}
        <div
          style={{
            display: 'flex',
            gap: '0.5rem',
            padding: '0.85rem 1.5rem',
            backgroundColor: '#ffffff',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <button
            onClick={() => setActiveTab('complaints')}
            style={{
              padding: '0.4rem 1rem',
              borderRadius: '9999px',
              fontSize: '0.825rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: '1px solid var(--border-subtle)',
              backgroundColor: activeTab === 'complaints' ? '#1a1a1a' : '#faf8f5',
              color: activeTab === 'complaints' ? '#faf8f5' : '#666',
              transition: 'all 0.2s',
            }}
          >
            Complaints ({complaintsList.filter(c => c.status !== 'resolved').length} open)
          </button>
          <button
            onClick={() => setActiveTab('visitors')}
            style={{
              padding: '0.4rem 1rem',
              borderRadius: '9999px',
              fontSize: '0.825rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: '1px solid var(--border-subtle)',
              backgroundColor: activeTab === 'visitors' ? '#1a1a1a' : '#faf8f5',
              color: activeTab === 'visitors' ? '#faf8f5' : '#666',
              transition: 'all 0.2s',
            }}
          >
            Visitors ({visitorsList.length})
          </button>
          <button
            onClick={() => setActiveTab('notices')}
            style={{
              padding: '0.4rem 1rem',
              borderRadius: '9999px',
              fontSize: '0.825rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: '1px solid var(--border-subtle)',
              backgroundColor: activeTab === 'notices' ? '#1a1a1a' : '#faf8f5',
              color: activeTab === 'notices' ? '#faf8f5' : '#666',
              transition: 'all 0.2s',
            }}
          >
            Notices ({noticesList.filter(n => !isNoticeRead(n)).length} new)
          </button>
        </div>

        {/* Content List */}
        <div
          className="no-scrollbar"
          style={{
            flex: 1,
            overflowY: 'auto',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            padding: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
          }}
        >
          {/* COMPLAINTS TAB */}
          {activeTab === 'complaints' && (
            complaintsList.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#888' }}>
                <Wrench size={40} strokeWidth={1} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                <p style={{ fontSize: '1rem', fontWeight: 500 }}>No complaints recorded yet</p>
                <p style={{ fontSize: '0.85rem' }}>New resident maintenance requests will appear here in real time.</p>
              </div>
            ) : (
              complaintsList.map((item) => {
                const itemId = item.id || item._id;
                const status = item.status || 'pending';
                const statusBg =
                  status === 'resolved' ? '#d1fae5' : status === 'in-progress' ? '#fef3c7' : '#fee2e2';
                const statusColor =
                  status === 'resolved' ? '#065f46' : status === 'in-progress' ? '#92400e' : '#991b1b';

                return (
                  <div
                    key={itemId}
                    style={{
                      backgroundColor: '#faf8f5',
                      borderRadius: '1rem',
                      padding: '1.25rem',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <h4 style={{ fontSize: '1.1rem', fontWeight: 600 }}>{item.title}</h4>
                        <div style={{ fontSize: '0.8rem', color: '#202020', fontWeight: 600 }}>
                          {item.category} • Priority: {item.priority || 'Medium'}
                        </div>
                      </div>

                      <button
                        onClick={() => handleStatusChange(itemId, status)}
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          padding: '0.25rem 0.65rem',
                          borderRadius: '999px',
                          border: 'none',
                          cursor: 'pointer',
                          backgroundColor: statusBg,
                          color: statusColor,
                        }}
                      >
                        {status}
                      </button>
                    </div>

                    <p
                      style={{
                        fontSize: '0.875rem',
                        color: '#333',
                        backgroundColor: '#ffffff',
                        padding: '0.75rem',
                        borderRadius: '8px',
                        border: '1px solid #E5E5E5',
                        lineHeight: 1.45,
                      }}
                    >
                      "{item.description}"
                    </p>

                    <div style={{ fontSize: '0.72rem', color: '#999', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Clock size={11} />
                      <span>{new Date(item.createdAt || Date.now()).toLocaleString()}</span>
                    </div>
                  </div>
                );
              })
            )
          )}

          {/* VISITORS TAB */}
          {activeTab === 'visitors' && (
            visitorsList.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#888' }}>
                <Users size={40} strokeWidth={1} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                <p style={{ fontSize: '1rem', fontWeight: 500 }}>No visitors registered today</p>
                <p style={{ fontSize: '0.85rem' }}>Guest entries will be logged here with security check-in timestamps.</p>
              </div>
            ) : (
              visitorsList.map((vis) => {
                const visId = vis.id || vis._id;
                const isCheckedOut = vis.status === 'checked-out';
                return (
                  <div
                    key={visId}
                    style={{
                      backgroundColor: '#faf8f5',
                      borderRadius: '1rem',
                      padding: '1.25rem',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <h4 style={{ fontSize: '1.1rem', fontWeight: 600 }}>{vis.visitorName}</h4>
                        <div style={{ fontSize: '0.8rem', color: '#202020', fontWeight: 600 }}>
                          Visiting: {vis.residentName || 'Resident'}
                        </div>
                      </div>

                      {!isCheckedOut ? (
                        <button
                          onClick={() => handleVisitorCheckout(visId)}
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            padding: '0.25rem 0.65rem',
                            borderRadius: '999px',
                            border: 'none',
                            cursor: 'pointer',
                            backgroundColor: '#fee2e2',
                            color: '#991b1b',
                          }}
                        >
                          Check Out
                        </button>
                      ) : (
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            padding: '0.25rem 0.65rem',
                            borderRadius: '999px',
                            backgroundColor: '#e5e7eb',
                            color: '#4b5563',
                          }}
                        >
                          Completed
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: '0.85rem', color: '#444' }}>
                      Purpose: <strong>{vis.purpose}</strong>
                    </div>

                    <div style={{ fontSize: '0.75rem', color: '#666', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Clock size={12} color="#737373" />
                      <span>Entry Time: {vis.entryTime}</span>
                    </div>
                  </div>
                );
              })
            )
          )}

          {/* NOTICES TAB */}
          {activeTab === 'notices' && (
            noticesList.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#888' }}>
                <Bell size={40} strokeWidth={1} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                <p style={{ fontSize: '1rem', fontWeight: 500 }}>No notices posted</p>
                <p style={{ fontSize: '0.85rem' }}>Announcements and hostel notices will appear here.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {noticesList.filter((n) => !isNoticeRead(n)).length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.75rem 1rem',
                      borderRadius: '0.75rem',
                      backgroundColor: '#F5F5F3',
                      border: '1px solid #E5E5E5',
                    }}
                  >
                    <span style={{ fontSize: '0.8rem', color: '#8a6d3b', fontWeight: 600 }}>
                      {noticesList.filter((n) => !isNoticeRead(n)).length} unread announcement{noticesList.filter((n) => !isNoticeRead(n)).length > 1 ? 's' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={handleMarkAllNoticesRead}
                      style={{
                        background: '#1a1a1a',
                        color: '#faf8f5',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '0.35rem 0.75rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'opacity 0.2s',
                      }}
                    >
                      Mark all as read
                    </button>
                  </div>
                )}

                {noticesList.map((not) => {
                  const notId = not.id || not._id;
                  const read = isNoticeRead(not);
                  return (
                    <div
                      key={notId}
                      onClick={() => handleOpenNoticeModal(not)}
                      style={{
                        backgroundColor: read ? '#faf8f5' : '#ffffff',
                        borderRadius: '1rem',
                        padding: '1.25rem',
                        border: not.isImportant
                          ? '2px solid #202020'
                          : read
                          ? '1px solid var(--border-subtle)'
                          : '2px solid rgba(32, 32, 32, 0.5)',
                        boxShadow: read ? 'none' : '0 4px 15px rgba(32, 32, 32, 0.08)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.75rem',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                            <h4 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#1a1a1a' }}>{not.title}</h4>
                            {read ? (
                              <span style={{ fontSize: '0.7rem', color: '#10b981', fontWeight: 600, backgroundColor: '#F5F5F3', padding: '0.15rem 0.45rem', borderRadius: '4px' }}>
                                ✓ Viewed
                              </span>
                            ) : (
                              <span style={{ fontSize: '0.7rem', color: '#202020', fontWeight: 700, backgroundColor: '#F5F5F3', padding: '0.15rem 0.45rem', borderRadius: '4px' }}>
                                ● New
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: '#202020', fontWeight: 600 }}>
                            {not.category || 'Announcement'}
                          </div>
                        </div>

                        {not.isImportant && (
                          <span
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              letterSpacing: '0.05em',
                              textTransform: 'uppercase',
                              padding: '0.2rem 0.55rem',
                              borderRadius: '999px',
                              backgroundColor: '#202020',
                              color: '#1a1a1a',
                            }}
                          >
                            Important
                          </span>
                        )}
                      </div>

                      <p style={{ fontSize: '0.875rem', color: '#444', lineHeight: 1.5 }}>
                        {not.description || not.content}
                      </p>

                      <div style={{ fontSize: '0.72rem', color: '#888', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Calendar size={11} color="#737373" />
                          <span>{not.date || new Date(not.createdAt || Date.now()).toLocaleDateString()}</span>
                        </div>
                        <span style={{ color: '#202020', fontSize: '0.72rem', fontWeight: 500 }}>
                          Click to view details →
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}
        </div>
      </div>

      {/* Notice Details Modal */}
      {selectedNoticeModal && (
        <div
          className="no-scrollbar"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1250,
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
          onClick={() => setSelectedNoticeModal(null)}
        >
          <div
            className="no-scrollbar"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E5E5',
              borderRadius: '1.25rem',
              width: '100%',
              maxWidth: '580px',
              maxHeight: 'min(90vh, 720px)',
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
                    border: '1px solid #E5E5E5',
                  }}
                >
                  {selectedNoticeModal.category || 'Announcement'}
                </span>
                {selectedNoticeModal.isImportant && (
                  <span
                    style={{
                      fontSize: '0.725rem',
                      padding: '0.2rem 0.65rem',
                      borderRadius: '999px',
                      backgroundColor: '#F5F5F3',
                      color: '#f87171',
                      fontWeight: 600,
                      border: '1px solid #E5E5E5',
                    }}
                  >
                    🚨 Urgent Notice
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
                onClick={() => setSelectedNoticeModal(null)}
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
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.12)';
                  e.currentTarget.style.color = '#ffffff';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                  e.currentTarget.style.color = 'rgba(255, 255, 255, 0.7)';
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Body */}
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
                <h3 style={{ fontSize: '1.35rem', color: '#202020', fontWeight: 600, lineHeight: 1.35 }}>
                  {selectedNoticeModal.title}
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.785rem', color: '#4B5563', marginTop: '0.45rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Calendar size={13} color="#737373" />
                    <span>
                      {selectedNoticeModal.createdAt || selectedNoticeModal.date
                        ? new Date(selectedNoticeModal.createdAt || selectedNoticeModal.date).toLocaleDateString('en-IN', {
                            weekday: 'short',
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })
                        : 'Recently'}
                    </span>
                  </div>
                  {selectedNoticeModal.createdBy?.name && (
                    <>
                      <span>•</span>
                      <span>Posted by {selectedNoticeModal.createdBy.name}</span>
                    </>
                  )}
                </div>
              </div>

              <div
                style={{
                  backgroundColor: '#F9FAFB',
                  border: '1px solid #E5E5E5',
                  borderRadius: '10px',
                  padding: '1.25rem 1.35rem',
                  lineHeight: 1.7,
                  fontSize: '0.925rem',
                  color: '#374151',
                  whiteSpace: 'pre-line',
                }}
              >
                {selectedNoticeModal.content || selectedNoticeModal.description || 'No additional content provided.'}
              </div>
            </div>

            {/* Footer */}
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
                <span>Request count updated</span>
              </span>
              <button
                type="button"
                onClick={() => setSelectedNoticeModal(null)}
                className="btn-gold"
                style={{ padding: '0.5rem 1.35rem', fontSize: '0.825rem' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
