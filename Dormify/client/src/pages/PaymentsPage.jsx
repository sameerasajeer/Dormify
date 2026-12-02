import React, { useState, useEffect } from 'react';
import { payments, dashboard, residents } from '../services/api';
import {
  CreditCard,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  DollarSign,
  Filter,
  Search,
  Loader2,
  Printer,
  FileText,
  Download,
  X,
  Edit3,
  Check,
  Plus,
  QrCode,
  ShieldCheck,
  Copy,
  Building,
  Smartphone,
  RefreshCw,
  ArrowRight,
  Trash2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Pagination from '../components/Pagination';

export default function PaymentsPage() {
  const [paymentList, setPaymentList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;
  const { user, isAdmin, isResident } = useAuth();

  // Admin: Record Offline Payment Modal State
  const [recordingPayment, setRecordingPayment] = useState(null);
  const [recordForm, setRecordForm] = useState({
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'cash',
    transactionId: '',
  });

  // Resident: Online Payment Checkout Modal State
  const [payingItem, setPayingItem] = useState(null);
  const [payMethod, setPayMethod] = useState('upi'); // 'upi' | 'card' | 'bank_transfer'
  const [cardForm, setCardForm] = useState({
    nameOnCard: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
  });
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [customUtr, setCustomUtr] = useState('');
  const [processingPay, setProcessingPay] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Admin: Create Invoice / Add Charge Modal State
  const [creatingInvoice, setCreatingInvoice] = useState(false);
  const [residentsList, setResidentsList] = useState([]);
  const [loadingResidents, setLoadingResidents] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({
    residentId: '',
    type: 'rent',
    amount: '',
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    month: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`,
    description: '',
  });

  // Admin: Add Correction Modal State
  const [correctingPayment, setCorrectingPayment] = useState(null);
  const [correctionForm, setCorrectionForm] = useState({
    remark: '',
    newAmount: '',
  });

  // Official Receipt Modal State
  const [viewingReceipt, setViewingReceipt] = useState(null);
  const [generatingRent, setGeneratingRent] = useState(false);

  const statuses = ['All', 'Paid', 'Pending', 'Overdue'];

  const loadPayments = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (statusFilter !== 'All') params.status = statusFilter.toLowerCase();
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = isAdmin ? await payments.getAll(params) : await payments.getMy();
      const data = res.data?.data || res.data;
      setPaymentList(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load payments. Please check your connection.');
      setPaymentList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    loadPayments();
  }, [statusFilter]);

  // Live real-time sync listeners for payment updates
  useEffect(() => {
    const handleRefresh = () => {
      loadPayments();
    };
    const handleStorage = (e) => {
      if (e.key === 'dormify_last_payment_update') {
        loadPayments();
      }
    };
    window.addEventListener('dormify:refresh-payments', handleRefresh);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleRefresh);
    const interval = setInterval(handleRefresh, 25000);
    return () => {
      window.removeEventListener('dormify:refresh-payments', handleRefresh);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleRefresh);
      clearInterval(interval);
    };
  }, []);

  // Compute live summary statistics
  const totalPaid = paymentList
    .filter((p) => (p.status || '').toLowerCase() === 'paid')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const totalPending = paymentList
    .filter((p) => (p.status || '').toLowerCase() === 'pending')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const totalOverdue = paymentList
    .filter((p) => (p.status || '').toLowerCase() === 'overdue')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  // Admin: Monthly Rent Generation
  const handleGenerateMonthlyRent = async () => {
    const currentMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    const targetMonth = window.prompt('Generate monthly rent for billing period (YYYY-MM):', currentMonth);
    if (!targetMonth) return;

    setGeneratingRent(true);
    setActionMessage(null);
    try {
      const res = await payments.generateMonthlyRent({ month: targetMonth });
      setActionMessage({ type: 'success', text: res.data?.message || 'Monthly rent invoices generated successfully!' });
      await loadPayments();
    } catch (err) {
      setActionMessage({ type: 'error', text: err.response?.data?.message || 'Failed to generate monthly rent invoices.' });
    } finally {
      setGeneratingRent(false);
      setTimeout(() => setActionMessage(null), 6000);
    }
  };

  // Admin: Open Create Invoice Modal
  const openCreateInvoiceModal = async () => {
    setCreatingInvoice(true);
    setLoadingResidents(true);
    try {
      const res = await residents.getAll({ limit: 100 });
      const list = res.data?.data || res.data || [];
      const safeList = Array.isArray(list) ? list : [];
      setResidentsList(safeList);
      if (safeList.length > 0) {
        setInvoiceForm((prev) => ({ ...prev, residentId: safeList[0]._id }));
      }
    } catch (err) {
      console.warn('Could not load residents for invoice creation:', err);
    } finally {
      setLoadingResidents(false);
    }
  };

  // Admin: Submit New Invoice
  const handleCreateInvoiceSubmit = async (e) => {
    e.preventDefault();
    if (!invoiceForm.residentId) {
      alert('Please select a resident.');
      return;
    }
    if (!invoiceForm.amount || Number(invoiceForm.amount) <= 0) {
      alert('Please enter a valid positive amount.');
      return;
    }
    try {
      await payments.create({
        residentId: invoiceForm.residentId,
        type: invoiceForm.type,
        amount: Number(invoiceForm.amount),
        dueDate: invoiceForm.dueDate,
        month: invoiceForm.month,
        description: invoiceForm.description,
        status: 'pending',
      });
      setCreatingInvoice(false);
      setActionMessage({ type: 'success', text: 'Invoice created successfully!' });
      setInvoiceForm({
        residentId: '',
        type: 'rent',
        amount: '',
        dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
        month: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`,
        description: '',
      });
      await loadPayments();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create invoice.');
    } finally {
      setTimeout(() => setActionMessage(null), 5000);
    }
  };

  // Admin: Open Record Offline Payment Modal
  const openRecordModal = (item) => {
    setRecordingPayment(item);
    setRecordForm({
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'cash',
      transactionId: '',
    });
  };

  // Admin: Submit Offline Payment
  const handleRecordSubmit = async (e) => {
    e.preventDefault();
    const paymentId = recordingPayment?._id || recordingPayment?.id;
    if (!paymentId) {
      alert('Payment record ID is missing. Please refresh the page and try again.');
      return;
    }
    try {
      await payments.record(paymentId, recordForm);
      setRecordingPayment(null);
      setActionMessage({ type: 'success', text: 'Payment successfully recorded and saved as an official receipt.' });
      await loadPayments();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to record payment.');
    } finally {
      setTimeout(() => setActionMessage(null), 5000);
    }
  };

  // Resident: Open Online Payment Modal
  const openPayModal = (item) => {
    setPayingItem(item);
    setPayMethod('razorpay');
    setCustomUtr('');
    setCardForm({
      nameOnCard: user?.name || '',
      cardNumber: '',
      expiry: '',
      cvv: '',
    });
  };

  // Razorpay Standard Checkout Handler
  const handleRazorpayCheckout = async (itemToPay = payingItem) => {
    if (!itemToPay) return;
    setProcessingPay(true);
    try {
      if (typeof window.Razorpay === 'undefined') {
        alert('Razorpay Checkout SDK is still loading. Please check your internet connection and refresh.');
        setProcessingPay(false);
        return;
      }

      // Step 1: Create Order on Backend
      const amountPaise = Math.round(Number(itemToPay.amount) * 100);
      const targetId = itemToPay._id || itemToPay.id;
      const res = await payments.createOrder({
        amount: amountPaise,
        currency: 'INR',
        receipt: `rcpt_${targetId || Date.now()}`.slice(0, 40),
        paymentId: targetId,
      });

      const orderData = res.data;
      if (!orderData || !orderData.order_id) {
        throw new Error('Failed to generate Razorpay order from server.');
      }

      const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID || orderData.key_id;

      // Step 2: Open Razorpay Modal
      const options = {
        key: razorpayKey,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'Dormify Hostel',
        description: `${(itemToPay.type || 'Fee').toUpperCase()} Payment for ${itemToPay.month || 'Dormify'}`,
        order_id: orderData.order_id,
        prefill: {
          name: user?.name || itemToPay.residentId?.name || '',
          email: user?.email || itemToPay.residentId?.email || '',
          contact: user?.phone || itemToPay.residentId?.phone || '',
        },
        theme: {
          color: '#202020',
        },
        modal: {
          ondismiss: function () {
            setProcessingPay(false);
            setActionMessage({
              type: 'info',
              text: 'Razorpay payment cancelled.',
            });
            setTimeout(() => setActionMessage(null), 4000);
          },
        },
        handler: async function (response) {
          try {
            setProcessingPay(true);
            // Step 3: Verify Payment Signature on Backend
            const verifyRes = await payments.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              paymentId: itemToPay._id,
            });

            setPayingItem(null);
            setActionMessage({
              type: 'success',
              text: `Payment of ₹${Number(itemToPay.amount).toLocaleString('en-IN')} verified successfully! Payment Ref: ${response.razorpay_payment_id}`,
            });
            await loadPayments();
            window.dispatchEvent(new CustomEvent('dormify:refresh-payments'));
            try {
              localStorage.setItem('dormify_last_payment_update', Date.now().toString());
            } catch (_) {}
            if (verifyRes.data?.data) {
              setViewingReceipt(verifyRes.data.data);
            }
          } catch (verifyErr) {
            console.error('Signature verification error:', verifyErr);
            alert(verifyErr.response?.data?.message || 'Payment signature verification failed.');
          } finally {
            setProcessingPay(false);
            setTimeout(() => setActionMessage(null), 6000);
          }
        },
      };

      const rzpInstance = new window.Razorpay(options);
      rzpInstance.on('payment.failed', function (failRes) {
        setProcessingPay(false);
        console.error('Razorpay payment failed:', failRes.error);
        const desc = failRes.error?.description || 'Transaction unsuccessful';
        if (desc.toLowerCase().includes('international card') || desc.toLowerCase().includes('international')) {
          alert(
            `Payment Notice: ${desc}\n\n` +
            `👉 In Razorpay Test Mode:\n` +
            `• UPI (Recommended): Select "UPI" in the Razorpay popup -> click Pay -> click the green "Success" test button.\n` +
            `• NetBanking: Select any bank (HDFC/ICICI/SBI) -> click Pay -> click "Success".\n` +
            `• Domestic Test Card: Card 4111 1111 1111 1111 | Expiry: 12/30 | CVV: 123.\n` +
            `(Note: Stripe test cards starting with 4242 are US cards and rejected by Razorpay as international cards).`
          );
        } else {
          alert(`Payment Failed: ${desc}`);
        }
      });

      rzpInstance.open();
    } catch (err) {
      console.error('Razorpay checkout initialization error:', err);
      alert(err.response?.data?.message || err.message || 'Failed to initialize Razorpay checkout.');
      setProcessingPay(false);
    }
  };

  // Resident: Execute Online Payment
  const handleExecutePayment = async (e) => {
    e?.preventDefault();
    if (!payingItem) return;

    if (payMethod === 'razorpay') {
      return handleRazorpayCheckout(payingItem);
    }

    setProcessingPay(true);
    try {
      // Simulate real-time payment gateway verification (1.1s)
      await new Promise((resolve) => setTimeout(resolve, 1100));

      const txnRef = customUtr.trim() || `${payMethod.toUpperCase()}-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const targetId = payingItem._id || payingItem.id;
      const res = await payments.record(targetId, {
        paymentDate: new Date().toISOString(),
        paymentMethod: payMethod,
        transactionId: txnRef,
      });

      const updatedPayment = res.data?.data || payingItem;
      setPayingItem(null);
      setCustomUtr('');
      setActionMessage({
        type: 'success',
        text: `Payment of ₹${Number(payingItem.amount).toLocaleString('en-IN')} completed successfully! Transaction ID: ${txnRef}`,
      });
      await loadPayments();
      window.dispatchEvent(new CustomEvent('dormify:refresh-payments'));
      try {
        localStorage.setItem('dormify_last_payment_update', Date.now().toString());
      } catch (_) {}
      // Automatically present receipt
      setViewingReceipt(updatedPayment);
    } catch (err) {
      alert(err.response?.data?.message || 'Payment processing failed. Please try again.');
    } finally {
      setProcessingPay(false);
      setTimeout(() => setActionMessage(null), 6000);
    }
  };

  // Admin: Open Correction Modal
  const openCorrectionModal = (item) => {
    setCorrectingPayment(item);
    setCorrectionForm({
      remark: '',
      newAmount: item.amount,
    });
  };

  // Admin: Submit Correction
  const handleCorrectionSubmit = async (e) => {
    e.preventDefault();
    if (!correctionForm.remark.trim()) {
      alert('A correction remark is required for the audit trail.');
      return;
    }
    const paymentId = correctingPayment?._id || correctingPayment?.id;
    if (!paymentId) {
      alert('Payment record ID is missing. Please refresh the page.');
      return;
    }
    try {
      await payments.addCorrection(paymentId, {
        remark: correctionForm.remark.trim(),
        newAmount: Number(correctionForm.newAmount),
      });
      setCorrectingPayment(null);
      setActionMessage({ type: 'success', text: 'Correction entry appended to saved receipt audit trail.' });
      await loadPayments();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to add correction.');
    } finally {
      setTimeout(() => setActionMessage(null), 5000);
    }
  };

  // Admin: Delete Payment Record
  const handleDeletePayment = async (item) => {
    const itemId = item?._id || item?.id;
    if (!itemId) {
      alert('Unable to identify payment record ID. Please refresh the page.');
      return;
    }
    const resName = item.residentId?.name || item.userId?.name || item.residentName || 'Resident';
    const amountStr = Number(item.amount || 0).toLocaleString('en-IN');
    if (!window.confirm(`Are you sure you want to delete this payment record of ₹${amountStr} for ${resName}? This action cannot be undone.`)) {
      return;
    }

    try {
      await payments.delete(itemId, true);
      setActionMessage({ type: 'success', text: `Payment record of ₹${amountStr} for ${resName} deleted successfully.` });
      await loadPayments();
    } catch (err) {
      setActionMessage({ type: 'error', text: err.response?.data?.message || err.message || 'Failed to delete payment record.' });
    } finally {
      setTimeout(() => setActionMessage(null), 5000);
    }
  };

  return (
    <div style={{ paddingTop: '5rem' }}>
      <section
        id="payments"
        style={{
          padding: '5rem 0 7rem',
          backgroundColor: '#f5f2ec',
          borderTop: '1px solid rgba(26, 26, 26, 0.06)',
          minHeight: '85vh',
        }}
      >
        <div className="w-content-width" style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
          
          {/* Header */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '0.85rem' }}>
            <div className="pill-badge">
              <span style={{ color: '#202020' }}>🏠</span>
              <span>Finance & Accounts</span>
            </div>

            <h2
              className="font-serif text-balance"
              style={{
                fontSize: 'clamp(2.5rem, 5vw, 4rem)',
                fontWeight: 500,
                lineHeight: 1.15,
                color: '#1a1a1a',
              }}
            >
              Rent & Fee Records
            </h2>

            <p
              className="text-balance"
              style={{
                fontSize: '1.05rem',
                lineHeight: 1.6,
                color: 'rgba(26, 26, 26, 0.7)',
                maxWidth: '650px',
              }}
            >
              Track monthly accommodation rent, mess subscriptions, security deposits, and dues with verified digital receipts.
            </p>

            {/* Admin Action Buttons */}
            {isAdmin && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'center', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={openCreateInvoiceModal}
                  className="btn-gold"
                  style={{ padding: '0.65rem 1.25rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <Plus size={16} />
                  <span>Create Invoice / Charge</span>
                </button>
                <button
                  type="button"
                  onClick={handleGenerateMonthlyRent}
                  disabled={generatingRent}
                  className="btn-secondary"
                  style={{ padding: '0.65rem 1.25rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <Calendar size={16} />
                  <span>{generatingRent ? 'Generating...' : 'Generate Monthly Rent'}</span>
                </button>
                <a
                  href={dashboard.getReportCSVUrl('dues')}
                  download
                  className="btn-secondary"
                  style={{ padding: '0.65rem 1.25rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}
                >
                  <Download size={16} />
                  <span>Export Dues Report (CSV)</span>
                </a>
              </div>
            )}
          </div>

          {/* Action Message Feedback */}
          {actionMessage && (
            <div
              style={{
                padding: '1rem 1.5rem',
                backgroundColor: actionMessage.type === 'error' ? '#fef2f2' : '#ecfdf5',
                border: `1px solid ${actionMessage.type === 'error' ? '#fecaca' : '#a7f3d0'}`,
                borderRadius: '0.75rem',
                color: actionMessage.type === 'error' ? '#991b1b' : '#065f46',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                fontSize: '0.9rem',
              }}
            >
              {actionMessage.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
              <span>{actionMessage.text}</span>
            </div>
          )}

          {/* Financial Summary Stat Tiles */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
            <div style={{ backgroundColor: '#ffffff', borderRadius: '1rem', padding: '1.25rem 1.5rem', border: '1px solid var(--border-subtle)', boxShadow: '0 4px 18px rgba(0,0,0,0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', color: '#666', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {isAdmin ? 'Total Collected' : 'Total Paid By You'}
                </span>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'rgba(52, 211, 153, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CheckCircle2 size={16} color="#34d399" />
                </div>
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#1a1a1a', fontFamily: 'var(--font-serif)' }}>
                ₹{totalPaid.toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#059669', marginTop: '0.25rem' }}>
                Verified saved receipts
              </div>
            </div>

            <div style={{ backgroundColor: '#ffffff', borderRadius: '1rem', padding: '1.25rem 1.5rem', border: '1px solid var(--border-subtle)', boxShadow: '0 4px 18px rgba(0,0,0,0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', color: '#666', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Pending Invoices
                </span>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'rgba(32, 32, 32, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Clock size={16} color="#737373" />
                </div>
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#1a1a1a', fontFamily: 'var(--font-serif)' }}>
                ₹{totalPending.toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#d97706', marginTop: '0.25rem' }}>
                Awaiting payment completion
              </div>
            </div>

            <div style={{ backgroundColor: '#ffffff', borderRadius: '1rem', padding: '1.25rem 1.5rem', border: '1px solid var(--border-subtle)', boxShadow: '0 4px 18px rgba(0,0,0,0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', color: '#666', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Overdue Dues
                </span>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AlertCircle size={16} color="#ef4444" />
                </div>
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#1a1a1a', fontFamily: 'var(--font-serif)' }}>
                ₹{totalOverdue.toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '0.75rem', color: totalOverdue > 0 ? '#dc2626' : '#059669', marginTop: '0.25rem' }}>
                {totalOverdue > 0 ? 'Past payment due date' : 'No overdue accounts'}
              </div>
            </div>
          </div>

          {/* Filter and Search Bar */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1.25rem',
              padding: '1rem 1.5rem',
              backgroundColor: '#ffffff',
              borderRadius: '1rem',
              boxShadow: '0 4px 18px rgba(0, 0, 0, 0.04)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {/* Status Filter Tabs */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {statuses.map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  style={{
                    padding: '0.45rem 1.1rem',
                    borderRadius: '9999px',
                    fontSize: '0.85rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                    border: 'none',
                    transition: 'all 0.25s ease',
                    backgroundColor: statusFilter === st ? '#1a1a1a' : 'transparent',
                    color: statusFilter === st ? '#faf8f5' : '#666',
                  }}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadPayments();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: '#faf8f5',
                padding: '0.35rem 0.75rem',
                borderRadius: '9999px',
                border: '1px solid var(--border-subtle)',
                flex: '1',
                maxWidth: '320px',
              }}
            >
              <Search size={16} color="#888" />
              <input
                type="text"
                placeholder="Search payment, resident or UTR..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  fontSize: '0.85rem',
                  width: '100%',
                  color: '#1a1a1a',
                }}
              />
            </form>
          </div>

          {/* Error Message */}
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
              <button onClick={loadPayments} className="btn-primary" style={{ marginTop: '0.75rem' }}>
                Retry
              </button>
            </div>
          )}

          {/* Loading Indicator */}
          {loading && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '5rem 0', gap: '0.75rem' }}>
              <Loader2 size={24} className="animate-spin" color="#737373" />
              <span style={{ color: '#666', fontSize: '0.95rem' }}>Fetching payment records & dues...</span>
            </div>
          )}

          {/* Cards Grid */}
          {!loading && !error && (
            paymentList.length === 0 ? (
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
                <CreditCard size={48} strokeWidth={1} style={{ margin: '0 auto 1rem', opacity: 0.5, color: '#202020' }} />
                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1a1a1a', marginBottom: '0.5rem' }}>
                  No payment records found
                </h3>
                <p style={{ fontSize: '0.95rem', maxWidth: '400px', margin: '0 auto' }}>
                  There are currently no invoices or receipts matching this filter.
                </p>
              </div>
            ) : (
              <>
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '1rem',
                    border: '1px solid var(--border-subtle)',
                    boxShadow: '0 4px 18px rgba(0,0,0,0.03)',
                    overflow: 'hidden',
                    width: '100%',
                  }}
                >
                  <div style={{ overflowX: 'auto', width: '100%' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '760px' }}>
                      <thead>
                        <tr
                          style={{
                            backgroundColor: '#faf8f5',
                            borderBottom: '1px solid var(--border-subtle)',
                            color: '#666',
                            fontSize: '0.78rem',
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                          }}
                        >
                          <th style={{ padding: '0.95rem 1.25rem', fontWeight: 600 }}>Resident & Room</th>
                          <th style={{ padding: '0.95rem 1.25rem', fontWeight: 600 }}>Billing Cycle</th>
                          <th style={{ padding: '0.95rem 1.25rem', fontWeight: 600 }}>Amount</th>
                          <th style={{ padding: '0.95rem 1.25rem', fontWeight: 600 }}>Status</th>
                          <th style={{ padding: '0.95rem 1.25rem', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paymentList.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((item, idx) => {
                          const itemId = item.id || item._id;
                          const status = (item.status || 'pending').toLowerCase();
                          const isPaid = status === 'paid';
                          const isOverdue = status === 'overdue';

                          const badgeBg = isPaid ? '#d1fae5' : isOverdue ? '#fee2e2' : '#fef3c7';
                          const badgeColor = isPaid ? '#065f46' : isOverdue ? '#991b1b' : '#92400e';

                          const residentName = item.residentId?.name || item.userId?.name || item.residentName || 'Resident';
                          const roomNumber = item.residentId?.roomId?.roomNumber || item.roomNumber || item.residentId?.bedNumber || '101';
                          const typeLabel = item.type ? item.type.toUpperCase() : 'RENT';
                          const formattedDueDate = item.dueDate ? new Date(item.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '5 Nov 2026';
                          const paidDate = item.paidDate ? new Date(item.paidDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : null;

                          return (
                            <tr
                              key={itemId || idx}
                              style={{
                                borderBottom: '1px solid var(--border-subtle)',
                                transition: 'background-color 0.15s ease',
                                backgroundColor: '#ffffff',
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#faf8f5')}
                              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
                            >
                              {/* 1. Resident & Room */}
                              <td style={{ padding: '1rem 1.25rem', verticalAlign: 'middle' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                                  <div
                                    style={{
                                      width: '38px',
                                      height: '38px',
                                      borderRadius: '10px',
                                      backgroundColor: isPaid ? 'rgba(16, 185, 129, 0.1)' : isOverdue ? 'rgba(239, 68, 68, 0.1)' : 'rgba(32, 32, 32, 0.15)',
                                      border: `1px solid ${isPaid ? 'rgba(16, 185, 129, 0.25)' : isOverdue ? 'rgba(239, 68, 68, 0.25)' : 'rgba(32, 32, 32, 0.3)'}`,
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      flexShrink: 0,
                                    }}
                                  >
                                    <CreditCard size={18} color={isPaid ? '#059669' : isOverdue ? '#dc2626' : '#202020'} />
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#1a1a1a' }}>
                                      {residentName}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.15rem', fontSize: '0.78rem', color: '#202020', fontWeight: 600 }}>
                                      <span>{typeLabel}</span>
                                      <span style={{ color: 'rgba(0,0,0,0.25)' }}>•</span>
                                      <span>Room {roomNumber}</span>
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* 2. Billing Cycle & Due Date */}
                              <td style={{ padding: '1rem 1.25rem', verticalAlign: 'middle' }}>
                                <div style={{ fontSize: '0.85rem', color: '#1a1a1a', fontWeight: 600 }}>
                                  {item.month || '2026-11'}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: isOverdue ? '#991b1b' : '#666', marginTop: '0.15rem' }}>
                                  Due: <span style={{ fontWeight: 500 }}>{formattedDueDate}</span>
                                </div>
                                {isPaid && paidDate && (
                                  <div style={{ fontSize: '0.72rem', color: '#059669', marginTop: '0.1rem' }}>
                                    Paid: {paidDate}
                                  </div>
                                )}
                              </td>

                              {/* 3. Amount & Txn Reference */}
                              <td style={{ padding: '1rem 1.25rem', verticalAlign: 'middle' }}>
                                <div
                                  style={{
                                    fontFamily: 'var(--font-serif)',
                                    fontSize: '1.25rem',
                                    fontWeight: 700,
                                    color: '#1a1a1a',
                                    lineHeight: 1.1,
                                  }}
                                >
                                  ₹{Number(item.amount).toLocaleString('en-IN')}
                                </div>
                                {item.transactionId ? (
                                  <div style={{ fontSize: '0.72rem', color: '#666', marginTop: '0.15rem', fontFamily: 'monospace' }}>
                                    Ref: {item.transactionId}
                                  </div>
                                ) : item.description ? (
                                  <div style={{ fontSize: '0.72rem', color: '#888', marginTop: '0.15rem', fontStyle: 'italic', maxWidth: '220px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {item.description}
                                  </div>
                                ) : null}
                              </td>

                              {/* 4. Status Badge */}
                              <td style={{ padding: '1rem 1.25rem', verticalAlign: 'middle' }}>
                                <span
                                  style={{
                                    display: 'inline-block',
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    letterSpacing: '0.04em',
                                    textTransform: 'uppercase',
                                    padding: '0.2rem 0.65rem',
                                    borderRadius: '999px',
                                    backgroundColor: badgeBg,
                                    color: badgeColor,
                                  }}
                                >
                                  {item.status || 'Pending'}
                                </span>
                              </td>

                              {/* 5. Actions */}
                              <td style={{ padding: '1rem 1.25rem', verticalAlign: 'middle', textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.45rem', flexWrap: 'nowrap' }}>
                                  {isPaid ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => setViewingReceipt(item)}
                                        className="btn-primary"
                                        style={{
                                          padding: '0.45rem 0.85rem',
                                          fontSize: '0.8rem',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '0.35rem',
                                          borderRadius: '999px',
                                          backgroundColor: '#FFFFFF',
                                          color: '#202020',
                                          cursor: 'pointer',
                                          whiteSpace: 'nowrap',
                                        }}
                                      >
                                        <FileText size={13} />
                                        <span>Official Receipt</span>
                                      </button>
                                      {isAdmin && (
                                        <button
                                          type="button"
                                          onClick={() => openCorrectionModal(item)}
                                          className="btn-secondary"
                                          style={{
                                            padding: '0.45rem 0.75rem',
                                            fontSize: '0.8rem',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.3rem',
                                            borderRadius: '999px',
                                            cursor: 'pointer',
                                            whiteSpace: 'nowrap',
                                          }}
                                          title="Add Audit Correction"
                                        >
                                          <Edit3 size={13} />
                                          <span>Correction</span>
                                        </button>
                                      )}
                                    </>
                                  ) : (
                                    <>
                                      {!isAdmin && (
                                        <button
                                          type="button"
                                          onClick={() => handleRazorpayCheckout(item)}
                                          className="btn-gold"
                                          style={{
                                            padding: '0.45rem 0.95rem',
                                            fontSize: '0.8rem',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.35rem',
                                            fontWeight: 600,
                                            borderRadius: '999px',
                                            cursor: 'pointer',
                                            whiteSpace: 'nowrap',
                                          }}
                                          title="Pay securely using Razorpay"
                                        >
                                          <ShieldCheck size={14} />
                                          <span>Pay with Razorpay</span>
                                        </button>
                                      )}
                                      {isAdmin && (
                                        <button
                                          type="button"
                                          onClick={() => openRecordModal(item)}
                                          className="btn-gold"
                                          style={{
                                            padding: '0.45rem 0.95rem',
                                            fontSize: '0.8rem',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.35rem',
                                            fontWeight: 600,
                                            borderRadius: '999px',
                                            backgroundColor: '#202020',
                                            color: '#141414',
                                            border: 'none',
                                            cursor: 'pointer',
                                            whiteSpace: 'nowrap',
                                          }}
                                        >
                                          <Check size={14} />
                                          <span>Record Payment</span>
                                        </button>
                                      )}
                                    </>
                                  )}

                                  {isAdmin && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeletePayment(item)}
                                      style={{
                                        padding: '0.45rem',
                                        borderRadius: '999px',
                                        backgroundColor: 'rgba(239, 68, 68, 0.08)',
                                        border: '1px solid rgba(239, 68, 68, 0.25)',
                                        color: '#ef4444',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'pointer',
                                        transition: 'all 0.15s ease',
                                      }}
                                      title="Delete payment record"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <Pagination
                  currentPage={currentPage}
                  totalPages={Math.ceil(paymentList.length / pageSize) || 1}
                  totalItems={paymentList.length}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                />
              </>
            )
          )}
        </div>
      </section>

      {/* ========================================================= */}
      {/* 1. RESIDENT: DIGITAL CHECKOUT MODAL                       */}
      {/* ========================================================= */}
      {payingItem && (
        <div
          className="no-scrollbar"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            backgroundColor: 'rgba(10, 10, 10, 0.85)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => !processingPay && setPayingItem(null)}
        >
          <div
            className="no-scrollbar"
            style={{
              position: 'relative',
              backgroundColor: '#FFFFFF',
              border: '1px solid #3D3D3D',
              borderRadius: '1.25rem',
              maxWidth: '520px',
              width: '100%',
              maxHeight: 'min(90vh, 720px)',
              overflowY: 'auto',
              padding: '2rem',
              color: '#202020',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={processingPay}
              onClick={() => setPayingItem(null)}
              style={{
                position: 'absolute',
                top: '1.25rem',
                right: '1.25rem',
                backgroundColor: '#F9FAFB',
                border: 'none',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#202020',
              }}
            >
              <X size={16} />
            </button>

            <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#202020', fontWeight: 600 }}>
                Instant Digital Settlement
              </span>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 600, color: '#202020', marginTop: '0.25rem' }}>
                Complete Rent & Fee Payment
              </h3>
              <p style={{ fontSize: '0.85rem', color: '#4B5563', marginTop: '0.25rem' }}>
                {payingItem.type ? payingItem.type.toUpperCase() : 'RENT'} for {payingItem.month || 'Current Period'}
              </p>
            </div>

            {/* Amount Banner */}
            <div
              style={{
                backgroundColor: 'rgba(32, 32, 32, 0.1)',
                border: '1px solid rgba(32, 32, 32, 0.3)',
                borderRadius: '10px',
                padding: '1.15rem',
                textAlign: 'center',
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ fontSize: '0.8rem', color: '#e6cca0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Total Payable Amount
              </div>
              <div style={{ fontSize: '2.25rem', fontFamily: 'var(--font-serif)', fontWeight: 700, color: '#202020', margin: '0.2rem 0' }}>
                ₹{Number(payingItem.amount).toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#4B5563' }}>
                Due Date: {payingItem.dueDate ? new Date(payingItem.dueDate).toLocaleDateString('en-IN') : 'Immediate'}
              </div>
            </div>

            {/* Payment Method Selector Tabs */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.4rem', marginBottom: '1.25rem' }}>
              {[
                { id: 'razorpay', label: 'Razorpay', icon: <ShieldCheck size={15} /> },
                { id: 'upi', label: 'UPI QR', icon: <Smartphone size={15} /> },
                { id: 'card', label: 'Card', icon: <CreditCard size={15} /> },
                { id: 'bank_transfer', label: 'Net Banking', icon: <Building size={15} /> },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPayMethod(m.id)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.35rem',
                    padding: '0.75rem 0.35rem',
                    borderRadius: '8px',
                    border: '1px solid',
                    borderColor: payMethod === m.id ? '#202020' : 'rgba(255,255,255,0.1)',
                    backgroundColor: payMethod === m.id ? 'rgba(32, 32, 32, 0.15)' : 'rgba(255,255,255,0.03)',
                    color: payMethod === m.id ? '#202020' : 'rgba(255,255,255,0.6)',
                    cursor: 'pointer',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                  }}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            {/* Method Content */}
            <form onSubmit={handleExecutePayment} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              
              {payMethod === 'razorpay' && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem', padding: '1.25rem', backgroundColor: 'rgba(32, 32, 32, 0.08)', borderRadius: '10px', border: '1px solid rgba(32, 32, 32, 0.25)', textAlign: 'center' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'rgba(32, 32, 32, 0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#202020' }}>
                    <ShieldCheck size={26} />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '1rem', fontWeight: 600, color: '#202020', marginBottom: '0.2rem' }}>
                      Razorpay Standard Web Checkout
                    </h4>
                    <p style={{ fontSize: '0.8rem', color: '#4B5563', maxWidth: '340px' }}>
                      Pay safely via GPay, PhonePe, Paytm, Debit/Credit Card, Net Banking, or Wallet with instant receipt generation.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: '#34d399' }}>
                    <CheckCircle2 size={14} /> Official Razorpay Test Gateway Active
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#202020', backgroundColor: 'rgba(32, 32, 32, 0.1)', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid rgba(32, 32, 32, 0.25)', textAlign: 'left', width: '100%', lineHeight: '1.4' }}>
                    💡 <strong>Test Mode:</strong> Select <strong>UPI</strong> or <strong>NetBanking</strong> for 1-click test simulation. For card test, use <code>4111 1111 1111 1111</code> (Expiry: 12/30, CVV: 123). <em>(Cards starting with 4242 are US cards and rejected by Razorpay as international).</em>
                  </div>
                </div>
              )}
              
              {payMethod === 'upi' && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem', padding: '1rem', backgroundColor: '#F9FAFB', borderRadius: '10px', border: '1px solid #E5E5E5' }}>
                  <div style={{ width: '130px', height: '130px', backgroundColor: '#ffffff', borderRadius: '10px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.5rem', boxShadow: '0 4px 15px rgba(0,0,0,0.4)' }}>
                    <QrCode size={100} color="#1a1a1a" />
                    <span style={{ fontSize: '0.6rem', color: '#1a1a1a', fontWeight: 700 }}>SCAN WITH ANY UPI APP</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#F9FAFB', padding: '0.45rem 0.85rem', borderRadius: '6px', fontSize: '0.85rem' }}>
                    <span style={{ fontFamily: 'monospace', color: '#202020' }}>dormify.hostel@okhdfcbank</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText('dormify.hostel@okhdfcbank');
                        setCopiedUpi(true);
                        setTimeout(() => setCopiedUpi(false), 2500);
                      }}
                      style={{ background: 'transparent', border: 'none', color: copiedUpi ? '#34d399' : '#202020', cursor: 'pointer', padding: '0.2rem' }}
                      title="Copy UPI ID"
                    >
                      {copiedUpi ? <CheckCircle2 size={15} /> : <Copy size={15} />}
                    </button>
                  </div>

                  <input
                    type="text"
                    placeholder="Enter 12-digit UPI UTR / Ref (Optional)"
                    value={customUtr}
                    onChange={(e) => setCustomUtr(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.65rem 0.85rem',
                      borderRadius: '6px',
                      backgroundColor: '#F9FAFB',
                      border: '1px solid #E5E5E5',
                      color: '#202020',
                      fontSize: '0.85rem',
                      outline: 'none',
                    }}
                  />
                </div>
              )}

              {payMethod === 'card' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: '#4B5563', marginBottom: '0.3rem' }}>
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rahul Sharma"
                      value={cardForm.nameOnCard}
                      onChange={(e) => setCardForm({ ...cardForm, nameOnCard: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', color: '#202020', fontSize: '0.85rem', outline: 'none' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: '#4B5563', marginBottom: '0.3rem' }}>
                      Card Number
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="4532 •••• •••• 8890"
                      maxLength={19}
                      value={cardForm.cardNumber}
                      onChange={(e) => setCardForm({ ...cardForm, cardNumber: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', color: '#202020', fontSize: '0.85rem', outline: 'none' }}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: '#4B5563', marginBottom: '0.3rem' }}>
                        Expiry (MM/YY)
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="12/28"
                        maxLength={5}
                        value={cardForm.expiry}
                        onChange={(e) => setCardForm({ ...cardForm, expiry: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', color: '#202020', fontSize: '0.85rem', outline: 'none' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: '#4B5563', marginBottom: '0.3rem' }}>
                        CVV
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="•••"
                        maxLength={4}
                        value={cardForm.cvv}
                        onChange={(e) => setCardForm({ ...cardForm, cvv: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', color: '#202020', fontSize: '0.85rem', outline: 'none' }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {payMethod === 'bank_transfer' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#4B5563' }}>
                    Select Your Bank
                  </label>
                  {['HDFC Bank', 'State Bank of India', 'ICICI Bank', 'Axis Bank'].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setSelectedBank(b)}
                      style={{
                        padding: '0.65rem 1rem',
                        borderRadius: '8px',
                        border: '1px solid',
                        borderColor: selectedBank === b ? '#202020' : 'rgba(255,255,255,0.1)',
                        backgroundColor: selectedBank === b ? 'rgba(32, 32, 32, 0.15)' : 'rgba(255,255,255,0.03)',
                        color: '#202020',
                        textAlign: 'left',
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span>{b}</span>
                      {selectedBank === b && <CheckCircle2 size={16} color="#737373" />}
                    </button>
                  ))}
                </div>
              )}

              {/* Submit Payment CTA */}
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  disabled={processingPay}
                  onClick={() => setPayingItem(null)}
                  className="btn-secondary"
                  style={{ flex: 1, padding: '0.75rem', fontSize: '0.85rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processingPay}
                  className="btn-gold"
                  style={{ flex: 2, padding: '0.75rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontWeight: 600 }}
                >
                  {processingPay ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={18} />
                      <span>{payMethod === 'razorpay' ? `Pay ₹${Number(payingItem.amount).toLocaleString('en-IN')} with Razorpay` : `Pay ₹${Number(payingItem.amount).toLocaleString('en-IN')}`}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. ADMIN: CREATE INVOICE / ADD CHARGE MODAL               */}
      {/* ========================================================= */}
      {creatingInvoice && (
        <div
          className="no-scrollbar"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            backgroundColor: 'rgba(10, 10, 10, 0.85)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setCreatingInvoice(false)}
        >
          <div
            className="no-scrollbar"
            style={{
              position: 'relative',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E5E5',
              borderRadius: '1.25rem',
              maxWidth: '540px',
              width: '100%',
              maxHeight: 'min(90vh, 720px)',
              overflowY: 'auto',
              padding: '2rem',
              color: '#202020',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setCreatingInvoice(false)}
              style={{
                position: 'absolute',
                top: '1.25rem',
                right: '1.25rem',
                backgroundColor: '#F9FAFB',
                border: 'none',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#202020',
              }}
            >
              <X size={16} />
            </button>

            <h3 style={{ fontSize: '1.35rem', fontWeight: 600, color: '#202020', marginBottom: '0.25rem' }}>
              Create Invoice / Add Charge
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#4B5563', marginBottom: '1.5rem' }}>
              Bill accommodation rent, mess subscriptions, electricity, or security deposits to a resident.
            </p>

            <form onSubmit={handleCreateInvoiceSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', marginBottom: '0.35rem', fontWeight: 500 }}>
                  Select Resident *
                </label>
                {loadingResidents ? (
                  <div style={{ padding: '0.65rem', color: '#4B5563', fontSize: '0.85rem' }}>Loading residents...</div>
                ) : (
                  <select
                    required
                    value={invoiceForm.residentId}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, residentId: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: '#FFFFFF', border: '1px solid #E5E5E5', color: '#202020', fontSize: '0.9rem', outline: 'none' }}
                  >
                    <option value="">-- Choose Resident --</option>
                    {residentsList.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.name} ({r.email}) {r.roomId?.roomNumber ? `• Room ${r.roomId.roomNumber}` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', marginBottom: '0.35rem', fontWeight: 500 }}>
                    Fee Category *
                  </label>
                  <select
                    value={invoiceForm.type}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, type: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: '#FFFFFF', border: '1px solid #E5E5E5', color: '#202020', fontSize: '0.9rem', outline: 'none' }}
                  >
                    <option value="rent">Monthly Rent</option>
                    <option value="mess">Mess Subscription</option>
                    <option value="deposit">Security Deposit</option>
                    <option value="electricity">Electricity / Utility</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="fine">Penalty / Fine</option>
                    <option value="other">Other Charge</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', marginBottom: '0.35rem', fontWeight: 500 }}>
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 8500"
                    value={invoiceForm.amount}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, amount: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', color: '#202020', fontSize: '0.9rem', outline: 'none' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', marginBottom: '0.35rem', fontWeight: 500 }}>
                    Due Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={invoiceForm.dueDate}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', color: '#202020', fontSize: '0.9rem', outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', marginBottom: '0.35rem', fontWeight: 500 }}>
                    Billing Month (YYYY-MM)
                  </label>
                  <input
                    type="text"
                    placeholder="2026-11"
                    value={invoiceForm.month}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, month: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', color: '#202020', fontSize: '0.9rem', outline: 'none' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', marginBottom: '0.35rem', fontWeight: 500 }}>
                  Description (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Block A AC electricity surcharge"
                  value={invoiceForm.description}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, description: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', color: '#202020', fontSize: '0.9rem', outline: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setCreatingInvoice(false)}
                  className="btn-secondary"
                  style={{ flex: 1, padding: '0.75rem', fontSize: '0.85rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-gold"
                  style={{ flex: 1.5, padding: '0.75rem', fontSize: '0.9rem', fontWeight: 600 }}
                >
                  Issue Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. ADMIN: RECORD OFFLINE PAYMENT MODAL                    */}
      {/* ========================================================= */}
      {recordingPayment && (
        <div
          className="no-scrollbar"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            backgroundColor: 'rgba(10, 10, 10, 0.85)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setRecordingPayment(null)}
        >
          <div
            className="no-scrollbar"
            style={{
              position: 'relative',
              backgroundColor: '#faf8f5',
              borderRadius: '1.25rem',
              maxWidth: '500px',
              width: '100%',
              padding: '2rem',
              color: '#1a1a1a',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setRecordingPayment(null)}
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

            <h3 className="font-serif" style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Record Payment Receipt
            </h3>
            <p style={{ fontSize: '0.875rem', color: '#666', marginBottom: '1.5rem' }}>
              Recording ₹{recordingPayment.amount} for {recordingPayment.residentId?.name || recordingPayment.residentName} ({recordingPayment.month}). Once recorded, this entry is locked as a verified receipt.
            </p>

            <form onSubmit={handleRecordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#444', marginBottom: '0.3rem' }}>
                  Payment Method
                </label>
                <select
                  value={recordForm.paymentMethod}
                  onChange={(e) => setRecordForm({ ...recordForm, paymentMethod: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: '#ffffff',
                    outline: 'none',
                  }}
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI / QR Code</option>
                  <option value="card">Credit / Debit Card</option>
                  <option value="bank_transfer">Net Banking / Bank Transfer</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#444', marginBottom: '0.3rem' }}>
                  Transaction Reference / UTR (optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. UPI-99882211 or Cash Receipt #104"
                  value={recordForm.transactionId}
                  onChange={(e) => setRecordForm({ ...recordForm, transactionId: e.target.value })}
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
                  Payment Date
                </label>
                <input
                  type="date"
                  required
                  value={recordForm.paymentDate}
                  onChange={(e) => setRecordForm({ ...recordForm, paymentDate: e.target.value })}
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

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setRecordingPayment(null)}
                  className="btn-secondary"
                  style={{ flex: 1, padding: '0.75rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-gold"
                  style={{ flex: 1, padding: '0.75rem' }}
                >
                  Confirm & Save Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. ADMIN: AUDIT CORRECTION MODAL                          */}
      {/* ========================================================= */}
      {correctingPayment && (
        <div
          className="no-scrollbar"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            backgroundColor: 'rgba(10, 10, 10, 0.85)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setCorrectingPayment(null)}
        >
          <div
            className="no-scrollbar"
            style={{
              position: 'relative',
              backgroundColor: '#faf8f5',
              borderRadius: '1.25rem',
              maxWidth: '500px',
              width: '100%',
              padding: '2rem',
              color: '#1a1a1a',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setCorrectingPayment(null)}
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

            <h3 className="font-serif" style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Add Audit Correction Entry
            </h3>
            <p style={{ fontSize: '0.875rem', color: '#666', marginBottom: '1.5rem' }}>
              In accordance with financial compliance rules, paid receipts cannot be directly edited. Any modification must be recorded with an immutable audit remark.
            </p>

            <form onSubmit={handleCorrectionSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#444', marginBottom: '0.3rem' }}>
                  Adjusted Amount (₹)
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={correctionForm.newAmount}
                  onChange={(e) => setCorrectionForm({ ...correctionForm, newAmount: e.target.value })}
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
                  Correction Remark / Reason (Required for audit log) *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Corrected mess rebate adjustment of ₹500 per warden note."
                  value={correctionForm.remark}
                  onChange={(e) => setCorrectionForm({ ...correctionForm, remark: e.target.value })}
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

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setCorrectingPayment(null)}
                  className="btn-secondary"
                  style={{ flex: 1, padding: '0.75rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-gold"
                  style={{ flex: 1, padding: '0.75rem' }}
                >
                  Append Correction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. OFFICIAL PRINTABLE RECEIPT MODAL                       */}
      {/* ========================================================= */}
      {viewingReceipt && (
        <div
          className="no-scrollbar"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            backgroundColor: 'rgba(10, 10, 10, 0.85)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setViewingReceipt(null)}
        >
          <div
            className="no-scrollbar"
            style={{
              position: 'relative',
              backgroundColor: '#ffffff',
              borderRadius: '1.25rem',
              maxWidth: '600px',
              width: '100%',
              maxHeight: 'min(90vh, 760px)',
              overflowY: 'auto',
              padding: '2.5rem',
              color: '#1a1a1a',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setViewingReceipt(null)}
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

            {/* Receipt Header */}
            <div style={{ borderBottom: '2px solid #1a1a1a', paddingBottom: '1rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h2 className="font-serif" style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0, letterSpacing: '0.04em' }}>
                  DORMIFY
                </h2>
                <div style={{ fontSize: '0.8rem', color: '#666', marginTop: '0.2rem' }}>
                  Official Hostel Accommodation Receipt
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#888' }}>Receipt ID</div>
                <div style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '0.85rem' }}>
                  REC-{viewingReceipt._id?.substring(18).toUpperCase() || '001'}
                </div>
              </div>
            </div>

            {/* Receipt Details Table */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e5e5e5', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#666' }}>Resident Name:</span>
                <strong>{viewingReceipt.residentId?.name || viewingReceipt.userId?.name || viewingReceipt.residentName}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e5e5e5', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#666' }}>Allocated Room / Bed:</span>
                <span>Room {viewingReceipt.residentId?.roomId?.roomNumber || viewingReceipt.roomNumber || '101'} • Bed {viewingReceipt.residentId?.bedNumber || viewingReceipt.bedNumber || 'A'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e5e5e5', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#666' }}>Billing Period:</span>
                <span>{viewingReceipt.month || 'Current'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e5e5e5', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#666' }}>Payment Category:</span>
                <span style={{ textTransform: 'capitalize' }}>{viewingReceipt.type || 'Rent'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e5e5e5', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#666' }}>Paid Date:</span>
                <span>{viewingReceipt.paidDate ? new Date(viewingReceipt.paidDate).toLocaleDateString('en-IN') : 'Paid'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e5e5e5', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#666' }}>Payment Method:</span>
                <span style={{ textTransform: 'capitalize' }}>
                  {viewingReceipt.paymentMethod === 'bank_transfer' ? 'Net Banking / Transfer' : (viewingReceipt.paymentMethod || 'Online')}
                </span>
              </div>
              {viewingReceipt.transactionId && (
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e5e5e5', paddingBottom: '0.4rem' }}>
                  <span style={{ color: '#666' }}>Transaction / UTR:</span>
                  <span style={{ fontFamily: 'monospace' }}>{viewingReceipt.transactionId}</span>
                </div>
              )}
            </div>

            {/* Total Box */}
            <div style={{ backgroundColor: '#f5f2ec', padding: '1rem 1.25rem', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <span style={{ fontSize: '1rem', fontWeight: 600 }}>Amount Paid:</span>
              <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.75rem', fontWeight: 700, color: '#065f46' }}>
                ₹{Number(viewingReceipt.amount).toLocaleString('en-IN')}
              </span>
            </div>

            {/* Corrections Trail */}
            {viewingReceipt.corrections && viewingReceipt.corrections.length > 0 && (
              <div style={{ marginBottom: '1.5rem', padding: '0.75rem', backgroundColor: '#fef3c7', borderRadius: '6px', fontSize: '0.8rem', color: '#92400e' }}>
                <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Correction Audit Trail:</div>
                {viewingReceipt.corrections.map((c, idx) => (
                  <div key={idx}>
                    • {new Date(c.date).toLocaleDateString()}: {c.remark} (Adjusted to ₹{c.newAmount})
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-gold"
                style={{ flex: 1, padding: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              >
                <Printer size={16} />
                <span>Print Official Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingReceipt(null)}
                className="btn-secondary"
                style={{ padding: '0.75rem 1.25rem' }}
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
