import React, { useState, useEffect } from 'react';
import { mess } from '../services/api';
import { Utensils, Coffee, Sun, Sunset, Moon, CheckCircle, ArrowUpRight, Star, Loader2, AlertCircle, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Pagination from '../components/Pagination';

const fallbackDayImages = {
  Monday: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80',
  Tuesday: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=80',
  Wednesday: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80',
  Thursday: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
  Friday: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
  Saturday: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80',
  Sunday: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
};

export default function FoodPage() {
  const [menuList, setMenuList] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [selectedDay, setSelectedDay] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedbackFeedback, setFeedbackFeedback] = useState(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackMeal, setFeedbackMeal] = useState('lunch');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [fbPage, setFbPage] = useState(1);
  const [subPage, setSubPage] = useState(1);
  const pageSize = 6;

  // Menu Modal State
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState(null);
  const [menuFormState, setMenuFormState] = useState({
    date: new Date().toISOString().split('T')[0],
    dayOfWeek: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()],
    breakfast: '',
    lunch: '',
    snacks: '',
    dinner: '',
    isVeg: true,
    specialNote: '',
  });
  const [submittingMenu, setSubmittingMenu] = useState(false);
  const [deletingMenuId, setDeletingMenuId] = useState(null);

  const { user, isAdmin, isStaff, isResident } = useAuth();
  const canManageMenu = isAdmin || (isStaff && user?.messDuty);

  const days = ['All', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [menuRes, subsRes, fbRes] = await Promise.all([
        mess.getMenu().catch((err) => {
          console.warn('[FoodPage] Menu load failed:', err.message);
          return { data: [] };
        }),
        (isAdmin || isResident) ? mess.getSubscriptions().catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
        isAdmin ? mess.getFeedback().catch(() => ({ data: { data: [], averageRating: 0 } })) : Promise.resolve({ data: { data: [], averageRating: 0 } }),
      ]);

      const mData = menuRes.data?.data || menuRes.data || [];
      const sData = subsRes.data?.data || subsRes.data || [];
      const fData = fbRes.data?.data || [];
      const avg = fbRes.data?.averageRating || 0;

      setMenuList(Array.isArray(mData) ? mData : []);
      setSubscriptions(Array.isArray(sData) ? sData : []);
      setFeedbacks(Array.isArray(fData) ? fData : []);
      setAverageRating(avg);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load mess menu schedules.');
      setMenuList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.role]);

  const openCreateMenuModal = () => {
    setEditingMenu(null);
    const today = new Date();
    const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][today.getDay()];
    setMenuFormState({
      date: today.toISOString().split('T')[0],
      dayOfWeek: dayName,
      breakfast: '',
      lunch: '',
      snacks: '',
      dinner: '',
      isVeg: true,
      specialNote: '',
    });
    setMenuModalOpen(true);
  };

  const openEditMenuModal = (item) => {
    setEditingMenu(item);
    setMenuFormState({
      date: item.date ? item.date.split('T')[0] : new Date().toISOString().split('T')[0],
      dayOfWeek: item.dayOfWeek || 'Monday',
      breakfast: item.breakfast || '',
      lunch: item.lunch || '',
      snacks: item.snacks || '',
      dinner: item.dinner || '',
      isVeg: Boolean(item.isVeg),
      specialNote: item.specialNote || '',
    });
    setMenuModalOpen(true);
  };

  const handleMenuSubmit = async (e) => {
    e.preventDefault();
    setSubmittingMenu(true);
    try {
      if (editingMenu) {
        await mess.updateMenu(editingMenu._id, menuFormState);
      } else {
        await mess.createMenu(menuFormState);
      }
      setMenuModalOpen(false);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save mess menu.');
    } finally {
      setSubmittingMenu(false);
    }
  };

  const handleDeleteMenu = async (item) => {
    if (!item?._id && !item?.id) return;
    const menuId = item._id || item.id;
    const dayName = item.dayOfWeek || item.day || 'this day';
    const confirmDelete = window.confirm(
      `Are you sure you want to delete the scheduled menu for ${dayName}? This will permanently remove it from the hostel dining schedule.`
    );
    if (!confirmDelete) return;

    setDeletingMenuId(menuId);
    try {
      await mess.deleteMenu(menuId);
      if (editingMenu && (editingMenu._id === menuId || editingMenu.id === menuId)) {
        setMenuModalOpen(false);
        setEditingMenu(null);
      }
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete mess menu.');
    } finally {
      setDeletingMenuId(null);
    }
  };

  const handleDateChange = (dateVal) => {
    const d = new Date(dateVal);
    if (!isNaN(d.getTime())) {
      const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()];
      setMenuFormState((prev) => ({ ...prev, date: dateVal, dayOfWeek: dayName }));
    } else {
      setMenuFormState((prev) => ({ ...prev, date: dateVal }));
    }
  };

  const filteredMenu = menuList.filter((m) => {
    if (selectedDay === 'All') return true;
    const day = m.dayOfWeek || m.day || '';
    return day.toLowerCase() === selectedDay.toLowerCase();
  });

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;

    setSubmittingFeedback(true);
    setFeedbackFeedback(null);
    try {
      await mess.submitFeedback({
        rating: Number(feedbackRating),
        mealType: feedbackMeal,
        comments: feedbackText.trim(),
      });
      setFeedbackFeedback({ type: 'success', text: 'Thank you! Your feedback has been sent to the Mess Committee.' });
      setFeedbackText('');
      await loadData();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to submit feedback. Residents only.';
      setFeedbackFeedback({ type: 'error', text: msg });
    } finally {
      setSubmittingFeedback(false);
      setTimeout(() => setFeedbackFeedback(null), 5000);
    }
  };

  const [selectedPlan, setSelectedPlan] = useState('fullDay');
  const [subActionLoading, setSubActionLoading] = useState(false);

  const handleSubscribe = async () => {
    try {
      setSubActionLoading(true);
      await mess.subscribe({ plan: selectedPlan });
      await loadData();
      alert('Subscribed to mess plan successfully!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to subscribe to mess.');
    } finally {
      setSubActionLoading(false);
    }
  };

  const handleUnsubscribe = async (subId) => {
    if (!window.confirm('Confirm cancelling your active mess subscription?')) return;
    try {
      setSubActionLoading(true);
      await mess.cancelSubscription(subId);
      await loadData();
      alert('Mess subscription cancelled successfully.');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel mess subscription.');
    } finally {
      setSubActionLoading(false);
    }
  };

  const activeSub = subscriptions.find((s) => s.status === 'active');

  return (
    <div style={{ paddingTop: '5rem' }}>
      <section
        id="food"
        style={{
          padding: '7rem 0',
          backgroundColor: '#f5f2ec',
          borderTop: '1px solid #E5E5E5',
          minHeight: '80vh',
        }}
      >
        <div className="w-content-width" style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
          {/* Header */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '1rem' }}>
            <div className="pill-badge">
              <span style={{ color: '#202020' }}>🍲</span>
              <span>Dorm Dining & Mess</span>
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
              Weekly Dining Schedule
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
              Fresh, nutritious, chef-prepared hygienic meals scheduled daily. Explore current menus, view meal availability, and provide feedback directly to the mess committee.
            </p>

            {canManageMenu && (
              <button
                onClick={openCreateMenuModal}
                className="btn-gold"
                style={{ padding: '0.65rem 1.25rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.5rem' }}
              >
                <Utensils size={16} />
                <span>Schedule Day Menu</span>
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '0.65rem',
            }}
          >
            {days.map((day) => (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                style={{
                  padding: '0.45rem 1.1rem',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: selectedDay.toLowerCase() === day.toLowerCase() ? '#1a1a1a' : '#ffffff',
                  color: selectedDay.toLowerCase() === day.toLowerCase() ? '#faf8f5' : '#666',
                  transition: 'all 0.25s ease',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                }}
              >
                {day}
              </button>
            ))}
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
              <button onClick={loadData} className="btn-primary" style={{ marginTop: '0.75rem' }}>
                Retry
              </button>
            </div>
          )}

          {loading && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '5rem 0', gap: '0.75rem' }}>
              <Loader2 size={24} className="animate-spin" color="#737373" />
              <span style={{ color: '#666', fontSize: '0.95rem' }}>Loading mess menu schedules...</span>
            </div>
          )}

          {/* Menu Cards Grid */}
          {!loading && !error && (
            filteredMenu.length === 0 ? (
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
                <Utensils size={48} strokeWidth={1} style={{ margin: '0 auto 1rem', opacity: 0.5, color: '#202020' }} />
                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1a1a1a', marginBottom: '0.5rem' }}>
                  No menu schedules available
                </h3>
                <p style={{ fontSize: '0.95rem', maxWidth: '400px', margin: '0 auto' }}>
                  There are currently no meal schedules posted for this selection.
                </p>
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
                  gap: '2.5rem 2rem',
                }}
              >
                {filteredMenu.map((item) => {
                  const dayName = item.dayOfWeek || item.day || 'Daily Menu';
                  const img = item.image || fallbackDayImages[dayName] || fallbackDayImages.Monday;

                  return (
                    <div
                      key={item._id || item.id || dayName}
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
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {/* Day Cover Image */}
                      <div
                        style={{
                          position: 'relative',
                          aspectRatio: '16/10',
                          borderRadius: '0.85rem',
                          overflow: 'hidden',
                        }}
                      >
                        <img
                          src={img}
                          alt={dayName}
                          className="property-image"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                          }}
                          loading="lazy"
                        />
                        <div
                          style={{
                            position: 'absolute',
                            top: '1rem',
                            left: '1rem',
                            backgroundColor: 'rgba(26, 26, 26, 0.8)',
                            backdropFilter: 'blur(8px)',
                            color: '#ffffff',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            padding: '0.35rem 0.9rem',
                            borderRadius: '999px',
                            letterSpacing: '0.05em',
                          }}
                        >
                          {dayName.toUpperCase()}
                        </div>
                        {item.isVeg && (
                          <div
                            style={{
                              position: 'absolute',
                              bottom: '1rem',
                              right: '1rem',
                              backgroundColor: '#FFFFFF',
                              color: '#10b981',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              padding: '0.3rem 0.8rem',
                              borderRadius: '999px',
                            }}
                          >
                            Pure Veg
                          </div>
                        )}
                      </div>

                      {/* Day Meals Detail */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', flex: 1, padding: '0.25rem' }}>
                        <h3 className="font-serif" style={{ fontSize: '1.75rem', fontWeight: 600, color: '#1a1a1a' }}>
                          {dayName} Menu
                        </h3>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.875rem' }}>
                          {/* Breakfast */}
                          <div style={{ display: 'flex', gap: '0.65rem' }}>
                            <Coffee size={16} color="#737373" style={{ flexShrink: 0, marginTop: '2px' }} />
                            <div>
                              <strong style={{ color: '#1a1a1a', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                                Breakfast (07:30 - 09:30):{' '}
                              </strong>
                              <span style={{ color: '#555' }}>{item.breakfast || 'Menu not updated'}</span>
                            </div>
                          </div>

                          {/* Lunch */}
                          <div style={{ display: 'flex', gap: '0.65rem' }}>
                            <Sun size={16} color="#737373" style={{ flexShrink: 0, marginTop: '2px' }} />
                            <div>
                              <strong style={{ color: '#1a1a1a', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                                Lunch (12:30 - 14:30):{' '}
                              </strong>
                              <span style={{ color: '#555' }}>{item.lunch || 'Menu not updated'}</span>
                            </div>
                          </div>

                          {/* Snacks */}
                          {item.snacks && (
                            <div style={{ display: 'flex', gap: '0.65rem' }}>
                              <Sunset size={16} color="#737373" style={{ flexShrink: 0, marginTop: '2px' }} />
                              <div>
                                <strong style={{ color: '#1a1a1a', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                                  Snacks (17:00 - 18:00):{' '}
                                </strong>
                                <span style={{ color: '#555' }}>{item.snacks}</span>
                              </div>
                            </div>
                          )}

                          {/* Dinner */}
                          <div style={{ display: 'flex', gap: '0.65rem' }}>
                            <Moon size={16} color="#737373" style={{ flexShrink: 0, marginTop: '2px' }} />
                            <div>
                              <strong style={{ color: '#1a1a1a', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                                Dinner (19:30 - 21:30):{' '}
                              </strong>
                              <span style={{ color: '#555' }}>{item.dinner || 'Menu not updated'}</span>
                            </div>
                          </div>

                          {/* Special Note */}
                          {item.specialNote && (
                            <div style={{ padding: '0.4rem 0.6rem', backgroundColor: '#fef3c7', borderRadius: '4px', color: '#92400e', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                              <strong>Special Note:</strong> {item.specialNote}
                            </div>
                          )}

                          {canManageMenu && (
                            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem', borderTop: '1px solid #E5E5E5', paddingTop: '0.5rem' }}>
                              <button
                                onClick={() => openEditMenuModal(item)}
                                className="btn-secondary"
                                style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                              >
                                Edit Menu
                              </button>
                              <button
                                onClick={() => handleDeleteMenu(item)}
                                disabled={deletingMenuId === (item._id || item.id)}
                                style={{
                                  padding: '0.35rem 0.75rem',
                                  fontSize: '0.75rem',
                                  backgroundColor: '#fee2e2',
                                  color: '#dc2626',
                                  border: '1px solid #fecaca',
                                  borderRadius: '6px',
                                  cursor: deletingMenuId === (item._id || item.id) ? 'not-allowed' : 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                  fontWeight: 500,
                                  transition: 'all 0.2s ease',
                                }}
                                title="Delete scheduled day menu"
                              >
                                <Trash2 size={13} />
                                <span>{deletingMenuId === (item._id || item.id) ? 'Deleting...' : 'Delete'}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {/* Admin Feedback Analytics & Subscriptions Sections */}
          {isAdmin && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              {/* Feedback Summary Card */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '1.25rem',
                  padding: '2rem',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem' }}>
                  <div>
                    <h3 className="font-serif" style={{ fontSize: '1.75rem', fontWeight: 600, color: '#1a1a1a' }}>
                      Resident Food Feedback & Ratings
                    </h3>
                    <p style={{ fontSize: '0.9rem', color: '#666', marginTop: '0.2rem' }}>
                      Audited reviews and meal ratings submitted by verified hostel residents.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#fef3c7', padding: '0.5rem 1rem', borderRadius: '999px', border: '1px solid #fde68a' }}>
                    <Star size={18} color="#d97706" fill="#d97706" />
                    <span style={{ fontWeight: 700, fontSize: '1.1rem', color: '#92400e' }}>
                      {averageRating > 0 ? `${averageRating} / 5.0` : 'No ratings yet'}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#b45309' }}>
                      ({feedbacks.length} reviews)
                    </span>
                  </div>
                </div>

                {feedbacks.length === 0 ? (
                  <p style={{ color: '#888', fontStyle: 'italic', textAlign: 'center', padding: '2rem 0' }}>
                    No resident dining feedback submitted yet.
                  </p>
                ) : (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                      {feedbacks.slice((fbPage - 1) * pageSize, fbPage * pageSize).map((fb) => (
                        <div key={fb._id} style={{ padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-subtle)', backgroundColor: '#faf8f5' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                            <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{fb.residentId?.name || 'Resident'}</span>
                            <span style={{ fontSize: '0.75rem', padding: '0.15rem 0.5rem', borderRadius: '4px', backgroundColor: '#e5e7eb', textTransform: 'capitalize' }}>
                              {fb.meal}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: '2px', marginBottom: '0.35rem' }}>
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                size={13}
                                color={i < fb.rating ? '#d97706' : '#d1d5db'}
                                fill={i < fb.rating ? '#d97706' : 'none'}
                              />
                            ))}
                          </div>
                          <p style={{ fontSize: '0.85rem', color: '#444', lineHeight: 1.4 }}>
                            "{fb.comment}"
                          </p>
                          <div style={{ fontSize: '0.7rem', color: '#888', marginTop: '0.5rem' }}>
                            {new Date(fb.date || fb.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      ))}
                    </div>
                    {feedbacks.length > pageSize && (
                      <Pagination
                        currentPage={fbPage}
                        totalPages={Math.ceil(feedbacks.length / pageSize)}
                        totalItems={feedbacks.length}
                        pageSize={pageSize}
                        onPageChange={setFbPage}
                      />
                    )}
                  </>
                )}
              </div>

              {/* Subscriptions Directory */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '1.25rem',
                  padding: '2rem',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
                }}
              >
                <h3 className="font-serif" style={{ fontSize: '1.75rem', fontWeight: 600, color: '#1a1a1a', marginBottom: '0.2rem' }}>
                  Resident Dining Subscriptions ({subscriptions.length})
                </h3>
                <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '1.5rem' }}>
                  Overview of active dining packages and monthly fees.
                </p>

                {subscriptions.length === 0 ? (
                  <p style={{ color: '#888', fontStyle: 'italic', textAlign: 'center', padding: '2rem 0' }}>
                    No active subscriptions recorded.
                  </p>
                ) : (
                  <>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: '#666', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                            <th style={{ padding: '0.75rem 0.5rem' }}>Resident</th>
                            <th style={{ padding: '0.75rem 0.5rem' }}>Plan</th>
                            <th style={{ padding: '0.75rem 0.5rem' }}>Monthly Fee</th>
                            <th style={{ padding: '0.75rem 0.5rem' }}>Status</th>
                            <th style={{ padding: '0.75rem 0.5rem' }}>Start Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {subscriptions.slice((subPage - 1) * pageSize, subPage * pageSize).map((sub) => (
                            <tr key={sub._id} style={{ borderBottom: '1px solid #E5E5E5' }}>
                              <td style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>{sub.residentId?.name || sub.userId?.name || 'Resident'}</td>
                              <td style={{ padding: '0.75rem 0.5rem', textTransform: 'capitalize' }}>{sub.plan}</td>
                              <td style={{ padding: '0.75rem 0.5rem' }}>₹{sub.monthlyFee}</td>
                              <td style={{ padding: '0.75rem 0.5rem' }}>
                                <span style={{ padding: '0.2rem 0.5rem', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 600, backgroundColor: sub.status === 'active' ? '#d1fae5' : '#fee2e2', color: sub.status === 'active' ? '#065f46' : '#991b1b' }}>
                                  {sub.status}
                                </span>
                              </td>
                              <td style={{ padding: '0.75rem 0.5rem', color: '#666' }}>{new Date(sub.startDate).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {subscriptions.length > pageSize && (
                      <Pagination
                        currentPage={subPage}
                        totalPages={Math.ceil(subscriptions.length / pageSize)}
                        totalItems={subscriptions.length}
                        pageSize={pageSize}
                        onPageChange={setSubPage}
                      />
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Resident's Subscription Plan Banner & Feedback Form */}
          {isResident && (
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '1.25rem',
                padding: '2.5rem',
                border: '1px solid var(--border-subtle)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1.5rem' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#202020', fontWeight: 600 }}>
                    Active Dining Plan
                  </span>
                  <h3 className="font-serif" style={{ fontSize: '1.75rem', fontWeight: 600, color: '#1a1a1a', marginTop: '0.2rem' }}>
                    {activeSub ? `Active Mess Subscription • ${activeSub.plan || 'Full Day'}` : 'Mess Facility • Daily Meal Schedules'}
                  </h3>
                  <p style={{ fontSize: '0.9rem', color: '#666', marginTop: '0.25rem' }}>
                    {activeSub
                      ? `Monthly Fee: ₹${activeSub.monthlyFee || 3500} • Vegetarian & Non-Veg options available`
                      : 'Subscribe or consult hostel administration to activate daily meal plans.'}
                  </p>
                </div>

                {activeSub ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        padding: '0.4rem 1rem',
                        backgroundColor: '#d1fae5',
                        color: '#065f46',
                        borderRadius: '999px',
                        fontSize: '0.825rem',
                        fontWeight: 600,
                      }}
                    >
                      Subscription Active
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUnsubscribe(activeSub._id)}
                      disabled={subActionLoading}
                      style={{
                        padding: '0.4rem 0.85rem',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid #E5E5E5',
                        color: '#dc2626',
                        cursor: 'pointer',
                        fontSize: '0.825rem',
                        fontWeight: 600,
                      }}
                    >
                      {subActionLoading ? 'Cancelling...' : 'Unsubscribe'}
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <select
                      value={selectedPlan}
                      onChange={(e) => setSelectedPlan(e.target.value)}
                      style={{
                        padding: '0.45rem 0.75rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: '#faf8f5',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="fullDay">Full Day (₹3,500/mo)</option>
                      <option value="breakfastDinner">Breakfast & Dinner (₹2,800/mo)</option>
                      <option value="lunchOnly">Lunch Only (₹1,800/mo)</option>
                      <option value="dinnerOnly">Dinner Only (₹1,800/mo)</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleSubscribe}
                      disabled={subActionLoading}
                      className="btn-gold"
                      style={{
                        padding: '0.45rem 1rem',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                      }}
                    >
                      {subActionLoading ? 'Subscribing...' : 'Subscribe to Mess'}
                    </button>
                  </div>
                )}
              </div>

              {/* Mess Feedback Form */}
              <div>
                <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', marginBottom: '0.5rem' }}>
                  Submit Dining Feedback / Suggestions
                </h4>
                <p style={{ fontSize: '0.875rem', color: '#666', marginBottom: '1rem' }}>
                  Help us improve food taste, hygiene, or request festive menu specials.
                </p>
                <form onSubmit={handleFeedbackSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#555', marginBottom: '0.25rem' }}>
                        Meal Type
                      </label>
                      <select
                        value={feedbackMeal}
                        onChange={(e) => setFeedbackMeal(e.target.value)}
                        style={{ padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-subtle)', backgroundColor: '#faf8f5', fontSize: '0.85rem' }}
                      >
                        <option value="breakfast">Breakfast</option>
                        <option value="lunch">Lunch</option>
                        <option value="snacks">Snacks</option>
                        <option value="dinner">Dinner</option>
                        <option value="general">General Facility</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#555', marginBottom: '0.25rem' }}>
                        Rating
                      </label>
                      <select
                        value={feedbackRating}
                        onChange={(e) => setFeedbackRating(e.target.value)}
                        style={{ padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-subtle)', backgroundColor: '#faf8f5', fontSize: '0.85rem' }}
                      >
                        <option value="5">⭐⭐⭐⭐⭐ Excellent (5/5)</option>
                        <option value="4">⭐⭐⭐⭐ Good (4/5)</option>
                        <option value="3">⭐⭐⭐ Average (3/5)</option>
                        <option value="2">⭐⭐ Needs Improvement (2/5)</option>
                        <option value="1">⭐ Poor (1/5)</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      required
                      placeholder="Share your meal feedback or menu recommendations..."
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      style={{
                        flex: '1 1 300px',
                        padding: '0.75rem 1rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: '#faf8f5',
                        outline: 'none',
                        fontSize: '0.9rem',
                      }}
                    />
                    <button
                      type="submit"
                      disabled={submittingFeedback}
                      className="btn-primary"
                      style={{ padding: '0.75rem 1.5rem', opacity: submittingFeedback ? 0.7 : 1 }}
                    >
                      {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                    </button>
                  </div>
                </form>
                {feedbackFeedback && (
                  <div
                    style={{
                      color: feedbackFeedback.type === 'error' ? '#991b1b' : '#065f46',
                      fontSize: '0.85rem',
                      marginTop: '0.5rem',
                      fontWeight: 500,
                    }}
                  >
                    {feedbackFeedback.type === 'error' ? '✖ ' : '✔ '}
                    {feedbackFeedback.text}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Menu Create/Edit Modal */}
      {menuModalOpen && (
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
          onClick={() => setMenuModalOpen(false)}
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
            <h3 className="font-serif" style={{ fontSize: '1.6rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              {editingMenu ? 'Edit Dining Menu' : 'Schedule Day Menu'}
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#666', marginBottom: '1.25rem' }}>
              Only one mess menu is allowed per calendar date (enforced unique).
            </p>

            <form onSubmit={handleMenuSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#444', marginBottom: '0.2rem' }}>
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={menuFormState.date}
                    onChange={(e) => handleDateChange(e.target.value)}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-subtle)', backgroundColor: '#ffffff', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#444', marginBottom: '0.2rem' }}>
                    Day of Week
                  </label>
                  <select
                    value={menuFormState.dayOfWeek}
                    onChange={(e) => setMenuFormState({ ...menuFormState, dayOfWeek: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-subtle)', backgroundColor: '#ffffff', outline: 'none' }}
                  >
                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#444', marginBottom: '0.2rem' }}>
                  Breakfast Menu *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Masala Dosa, Sambar, Chutney, Boiled Eggs / Banana, Tea / Coffee"
                  value={menuFormState.breakfast}
                  onChange={(e) => setMenuFormState({ ...menuFormState, breakfast: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-subtle)', backgroundColor: '#ffffff', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#444', marginBottom: '0.2rem' }}>
                  Lunch Menu *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Steamed Rice, Dal Makhani, Paneer Butter Masala, Roti, Curd"
                  value={menuFormState.lunch}
                  onChange={(e) => setMenuFormState({ ...menuFormState, lunch: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-subtle)', backgroundColor: '#ffffff', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#444', marginBottom: '0.2rem' }}>
                  Snacks Menu
                </label>
                <input
                  type="text"
                  placeholder="e.g. Samosa / Veg Cutlet, Mint Chutney, Tea"
                  value={menuFormState.snacks}
                  onChange={(e) => setMenuFormState({ ...menuFormState, snacks: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-subtle)', backgroundColor: '#ffffff', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#444', marginBottom: '0.2rem' }}>
                  Dinner Menu *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Veg Pulao, Chapati, Mixed Veg Curry, Gulab Jamun"
                  value={menuFormState.dinner}
                  onChange={(e) => setMenuFormState({ ...menuFormState, dinner: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-subtle)', backgroundColor: '#ffffff', outline: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="checkbox"
                  id="vegCheck"
                  checked={menuFormState.isVeg}
                  onChange={(e) => setMenuFormState({ ...menuFormState, isVeg: e.target.checked })}
                />
                <label htmlFor="vegCheck" style={{ fontSize: '0.85rem', cursor: 'pointer' }}>
                  Pure Vegetarian Day
                </label>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                {editingMenu && (
                  <button
                    type="button"
                    onClick={() => handleDeleteMenu(editingMenu)}
                    disabled={deletingMenuId === (editingMenu._id || editingMenu.id)}
                    style={{
                      padding: '0.65rem 1rem',
                      backgroundColor: '#fee2e2',
                      color: '#dc2626',
                      border: '1px solid #fecaca',
                      borderRadius: '8px',
                      cursor: deletingMenuId === (editingMenu._id || editingMenu.id) ? 'not-allowed' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      fontWeight: 500,
                      fontSize: '0.85rem',
                    }}
                  >
                    <Trash2 size={15} />
                    <span>Delete</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMenuModalOpen(false)}
                  className="btn-secondary"
                  style={{ flex: 1, padding: '0.65rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingMenu}
                  className="btn-gold"
                  style={{ flex: 1, padding: '0.65rem' }}
                >
                  {submittingMenu ? 'Saving...' : editingMenu ? 'Update Menu' : 'Save Day Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
