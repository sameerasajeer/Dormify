import React, { useState, useEffect } from 'react';
import { notices } from '../services/api';
import { Bell, Calendar, User, AlertCircle, Pin, Tag, Loader2, Plus, Edit, Trash2, Eye, EyeOff, X, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NOTICE_CATEGORY_MAP } from '../constants/enums';
import Pagination from '../components/Pagination';

export default function NoticesPage() {
  const [noticeItems, setNoticeItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;
  const { isAdmin } = useAuth();

  // Notice create/edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [formState, setFormState] = useState({
    title: '',
    content: '',
    category: 'general',
    isImportant: false,
    isPublished: true,
    expiresAt: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const categories = ['All', 'Important', 'Maintenance', 'Rules', 'Event', 'Emergency', 'General'];

  const loadNotices = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await notices.getAll();
      const data = res.data?.data || res.data;
      setNoticeItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load notices. Please check your connection.');
      setNoticeItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotices();
  }, []);

  const openCreateModal = () => {
    setEditingNotice(null);
    setFormState({
      title: '',
      content: '',
      category: 'general',
      isImportant: false,
      isPublished: true,
      expiresAt: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingNotice(item);
    setFormState({
      title: item.title || '',
      content: item.content || item.description || '',
      category: item.category || 'general',
      isImportant: Boolean(item.isImportant),
      isPublished: item.isPublished !== undefined ? Boolean(item.isPublished) : true,
      expiresAt: item.expiresAt ? item.expiresAt.split('T')[0] : '',
    });
    setModalOpen(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...formState,
        expiresAt: formState.expiresAt || null,
      };
      if (editingNotice) {
        await notices.update(editingNotice._id, payload);
      } else {
        await notices.create(payload);
      }
      setModalOpen(false);
      await loadNotices();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save announcement.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePublish = async (item) => {
    try {
      await notices.update(item._id, { isPublished: !item.isPublished });
      await loadNotices();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update notice publish status.');
    }
  };

  const handleDeleteNotice = async (id) => {
    if (!window.confirm('Are you sure you want to delete this notice?')) return;
    try {
      await notices.delete(id);
      await loadNotices();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete notice.');
    }
  };

  const filteredNotices = noticeItems.filter((item) => {
    let matchesCategory = true;
    if (filter === 'Important') {
      matchesCategory = Boolean(item.isImportant);
    } else if (filter !== 'All') {
      matchesCategory = (item.category || '').toLowerCase().includes(filter.toLowerCase());
    }

    if (!matchesCategory) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const titleMatch = (item.title || '').toLowerCase().includes(q);
      const contentMatch = (item.content || item.description || '').toLowerCase().includes(q);
      const categoryMatch = (item.category || '').toLowerCase().includes(q);
      return titleMatch || contentMatch || categoryMatch;
    }
    return true;
  });

  const totalPages = Math.ceil(filteredNotices.length / pageSize) || 1;
  const paginatedNotices = filteredNotices.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div style={{ paddingTop: '5rem' }}>
      <section
        id="notices"
        style={{
          padding: '7rem 0',
          backgroundColor: '#f5f2ec',
          borderTop: '1px solid #E5E5E5',
          minHeight: '80vh',
        }}
      >
        <div className="w-content-width" style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
          {/* Header styled matching AboutSection */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '1rem' }}>
            <div className="pill-badge">
              <span style={{ color: '#202020' }}>📢</span>
              <span>Notices</span>
            </div>

            <h2
              className="font-serif text-balance"
              style={{
                fontSize: 'clamp(2.5rem, 5vw, 4.25rem)',
                fontWeight: 500,
                lineHeight: 1.15,
                color: '#1a1a1a',
              }}
            >
              Hostel Announcements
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
              Official circulars, mess schedule updates, security advisories, and facility announcements from the hostel administration.
            </p>

            {isAdmin && (
              <button
                onClick={openCreateModal}
                className="btn-gold"
                style={{ padding: '0.65rem 1.25rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.5rem' }}
              >
                <Plus size={16} />
                <span>New Announcement</span>
              </button>
            )}
          </div>

          {/* Filter & Search Bar */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1.25rem',
              width: '100%',
              maxWidth: '850px',
              margin: '0 auto',
            }}
          >
            {/* Search Input */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                backgroundColor: '#ffffff',
                padding: '0.5rem 1rem',
                borderRadius: '9999px',
                border: '1px solid var(--border-subtle)',
                width: '100%',
                maxWidth: '420px',
                boxShadow: '0 2px 10px rgba(0, 0, 0, 0.03)',
              }}
            >
              <Search size={16} color="#999" />
              <input
                type="text"
                placeholder="Search announcements by title or content..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                style={{
                  border: 'none',
                  outline: 'none',
                  fontSize: '0.875rem',
                  backgroundColor: 'transparent',
                  width: '100%',
                  color: '#1a1a1a',
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCurrentPage(1);
                  }}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    color: '#999',
                    padding: 0,
                    display: 'flex',
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '0.5rem',
              }}
            >
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    setFilter(cat);
                    setCurrentPage(1);
                  }}
                  style={{
                    padding: '0.45rem 1.25rem',
                    borderRadius: '9999px',
                    fontSize: '0.85rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                    border: '1px solid var(--border-subtle)',
                    transition: 'all 0.25s ease',
                    backgroundColor: filter === cat ? '#1a1a1a' : '#ffffff',
                    color: filter === cat ? '#faf8f5' : '#666',
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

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
              <button onClick={loadNotices} className="btn-primary" style={{ marginTop: '0.75rem' }}>
                Retry
              </button>
            </div>
          )}

          {loading && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '5rem 0', gap: '0.75rem' }}>
              <Loader2 size={24} className="animate-spin" color="#737373" />
              <span style={{ color: '#666', fontSize: '0.95rem' }}>Fetching announcements...</span>
            </div>
          )}

          {/* Notices Grid in AboutSection Card Style */}
          {!loading && !error && (
            filteredNotices.length === 0 ? (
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
                <Bell size={48} strokeWidth={1} style={{ margin: '0 auto 1rem', opacity: 0.5, color: '#202020' }} />
                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1a1a1a', marginBottom: '0.5rem' }}>
                  No notices posted
                </h3>
                <p style={{ fontSize: '0.95rem', maxWidth: '400px', margin: '0 auto' }}>
                  There are currently no announcements matching this category filter.
                </p>
              </div>
            ) : (
              <>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
                    gap: '2rem',
                  }}
                >
                {paginatedNotices.map((item) => {
                const itemId = item._id || item.id;
                return (
                  <div
                    key={itemId}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '1rem',
                      padding: '1.75rem',
                      border: item.isImportant ? '2px solid #202020' : '1px solid var(--border-subtle)',
                      boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '1.25rem',
                      position: 'relative',
                      transition: 'transform 0.25s ease, box-shadow 0.25s ease',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            textTransform: 'uppercase',
                            fontWeight: 700,
                            letterSpacing: '0.08em',
                            color: '#202020',
                          }}
                        >
                          {item.category || 'Announcement'}
                        </span>

                        {item.isImportant && (
                          <span
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              letterSpacing: '0.05em',
                              padding: '0.2rem 0.6rem',
                              borderRadius: '999px',
                              backgroundColor: '#202020',
                              color: '#1a1a1a',
                            }}
                          >
                            Important
                          </span>
                        )}
                      </div>

                      <h3
                        className="font-serif"
                        style={{
                          fontSize: '1.4rem',
                          fontWeight: 600,
                          color: '#1a1a1a',
                          lineHeight: 1.3,
                          marginBottom: '0.75rem',
                        }}
                      >
                        {item.title}
                      </h3>

                      <p style={{ fontSize: '0.925rem', color: '#555', lineHeight: 1.65 }}>
                        {item.description || item.content}
                      </p>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderTop: '1px solid #E5E5E5',
                        paddingTop: '1rem',
                        fontSize: '0.8rem',
                        color: '#888',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Calendar size={13} color="#737373" />
                        <span>{item.date || new Date(item.createdAt || Date.now()).toLocaleDateString()}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <User size={13} />
                        <span>{item.author || item.createdBy?.name || 'Hostel Admin'}</span>
                      </div>
                    </div>

                    {isAdmin && (
                      <div style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid #E5E5E5', paddingTop: '0.75rem', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => handleTogglePublish(item)}
                          title={item.isPublished ? 'Unpublish' : 'Publish'}
                          style={{
                            padding: '0.35rem 0.65rem',
                            borderRadius: '6px',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: item.isPublished ? '#f0fdf4' : '#fefce8',
                            color: item.isPublished ? '#166534' : '#854d0e',
                            cursor: 'pointer',
                            fontSize: '0.75rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                          }}
                        >
                          {item.isPublished ? <EyeOff size={13} /> : <Eye size={13} />}
                          <span>{item.isPublished ? 'Live' : 'Draft'}</span>
                        </button>
                        <button
                          onClick={() => openEditModal(item)}
                          title="Edit Announcement"
                          style={{
                            padding: '0.35rem 0.65rem',
                            borderRadius: '6px',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: '#ffffff',
                            color: '#1a1a1a',
                            cursor: 'pointer',
                            fontSize: '0.75rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                          }}
                        >
                          <Edit size={13} />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteNotice(itemId)}
                          title="Delete Announcement"
                          style={{
                            padding: '0.35rem 0.65rem',
                            borderRadius: '6px',
                            border: '1px solid #fecaca',
                            backgroundColor: '#fff5f5',
                            color: '#991b1b',
                            cursor: 'pointer',
                            fontSize: '0.75rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                          }}
                        >
                          <Trash2 size={13} />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {filteredNotices.length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={filteredNotices.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
              />
            )}
          </>
        )
      )}
        </div>
      </section>

      {/* Notice Create/Edit Modal */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            backgroundColor: 'rgba(23, 23, 23, 0.65)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setModalOpen(false)}
        >
          <div
            style={{
              position: 'relative',
              backgroundColor: '#faf8f5',
              borderRadius: '1.25rem',
              maxWidth: '560px',
              width: '100%',
              padding: '2rem',
              color: '#1a1a1a',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setModalOpen(false)}
              style={{
                position: 'absolute',
                top: '1.25rem',
                right: '1.25rem',
                backgroundColor: 'rgba(0, 0, 0, 0.05)',
                border: 'none',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>

            <h3 className="font-serif" style={{ fontSize: '1.6rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              {editingNotice ? 'Edit Announcement' : 'Post New Announcement'}
            </h3>
            <p style={{ fontSize: '0.875rem', color: '#666', marginBottom: '1.5rem' }}>
              Broadcast hostel updates, rules, maintenance notices, and dining schedules to all residents and staff.
            </p>

            <form onSubmit={handleModalSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#444', marginBottom: '0.3rem' }}>
                  Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Scheduled Water Maintenance & Tank Cleaning"
                  value={formState.title}
                  onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: '#ffffff',
                    outline: 'none',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#444', marginBottom: '0.3rem' }}>
                  Category
                </label>
                <select
                  value={formState.category}
                  onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: '#ffffff',
                    outline: 'none',
                  }}
                >
                  <option value="general">General</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="rules">Rules & Guidelines</option>
                  <option value="event">Hostel Event</option>
                  <option value="emergency">Emergency</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#444', marginBottom: '0.3rem' }}>
                  Content / Description *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Detailed announcement content..."
                  value={formState.content}
                  onChange={(e) => setFormState({ ...formState, content: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: '#ffffff',
                    outline: 'none',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#444', marginBottom: '0.3rem' }}>
                    Expiry Date (optional)
                  </label>
                  <input
                    type="date"
                    value={formState.expiresAt}
                    onChange={(e) => setFormState({ ...formState, expiresAt: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: '#ffffff',
                      outline: 'none',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={formState.isImportant}
                      onChange={(e) => setFormState({ ...formState, isImportant: e.target.checked })}
                    />
                    <span>Mark as Important (Pinned)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={formState.isPublished}
                      onChange={(e) => setFormState({ ...formState, isPublished: e.target.checked })}
                    />
                    <span>Publish Immediately</span>
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                  style={{ flex: 1, padding: '0.75rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-gold"
                  style={{ flex: 1, padding: '0.75rem' }}
                >
                  {submitting ? 'Saving...' : editingNotice ? 'Update Announcement' : 'Publish Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

