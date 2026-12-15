import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboard, complaints, visitors, payments, rooms, users, mess, notices, roomTransfers, residents } from '../services/api';
import { getStoredReadNoticeIds, markNoticeReadInStorage, markAllNoticesReadInStorage } from '../utils/noticeTracker';
import PropertyModal from '../components/PropertyModal';
import CreateRoomModal from '../components/CreateRoomModal';
import EditRoomModal from '../components/EditRoomModal';
import ResidentsDirectoryModal from '../components/ResidentsDirectoryModal';
import RoomsDirectoryModal from '../components/RoomsDirectoryModal';
import {
  LayoutDashboard,
  User,
  Users,
  BedDouble,
  Bed,
  Camera,
  DollarSign,
  AlertCircle,
  Clock,
  CheckCircle2,
  Calendar,
  Utensils,
  Bell,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Wrench,
  UserCheck,
  FileText,
  Plus,
  PieChart,
  RefreshCw,
  Home,
  CheckCircle,
  Download,
  Key,
  Trash2,
  UserX,
  Check,
  X,
  ShieldAlert,
  Search,
  Edit,
  Copy,
  Star,
  QrCode,
  Printer,
  Lock,
  Maximize2,
  Filter,
  Phone,
  Mail,
  ChevronRight,
  Edit3,
  CreditCard,
  Building
} from 'lucide-react';

export default function DashboardPage() {
  const { user, isAdmin, isStaff, isResident } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [adminData, setAdminData] = useState(null);
  const [staffData, setStaffData] = useState(null);
  const [residentData, setResidentData] = useState(null);
  const [viewingRoomModal, setViewingRoomModal] = useState(null);
  const [allocatedRoomDetails, setAllocatedRoomDetails] = useState(null);
  const [selectedRoomImage, setSelectedRoomImage] = useState(null);
  const [roomImageModalOpen, setRoomImageModalOpen] = useState(false);
  const [modalActiveImage, setModalActiveImage] = useState(null);
  const [bedImageFit, setBedImageFit] = useState('contain'); // 'contain' for full uncropped bed view | 'cover' for filled frame
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferTargetRoomId, setTransferTargetRoomId] = useState('');
  const [transferTargetBed, setTransferTargetBed] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [transferSubmitting, setTransferSubmitting] = useState(false);
  const [createRoomModalOpen, setCreateRoomModalOpen] = useState(false);
  const [residentsModalOpen, setResidentsModalOpen] = useState(false);
  const [roomsModalOpen, setRoomsModalOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setRoomImageModalOpen(false);
        setTransferModalOpen(false);
      }
    };
    if (roomImageModalOpen || transferModalOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [roomImageModalOpen, transferModalOpen]);

  useEffect(() => {
    if (!isResident) return;
    const room = residentData?.allocatedRoom || residentData?.myRoom;
    const roomId =
      room?._id ||
      room?.id ||
      (typeof room === 'string' ? room : null) ||
      user?.roomId ||
      user?.allocatedRoom?._id;

    if (roomId) {
      rooms.getById(roomId).then((res) => {
        const rData = res.data?.data || res.data;
        if (rData) setAllocatedRoomDetails(rData);
      }).catch((e) => console.warn('Could not load allocated room details for tab:', e));
    }
  }, [isResident, residentData?.allocatedRoom, residentData?.myRoom, user?.roomId, user?.allocatedRoom]);

  const currentAllocatedRoom =
    allocatedRoomDetails ||
    (typeof residentData?.allocatedRoom === 'object' ? residentData.allocatedRoom : null) ||
    (typeof residentData?.myRoom === 'object' ? residentData.myRoom : null);

  const roomFallbackImage = 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80';
  const roomImages = (currentAllocatedRoom?.images && currentAllocatedRoom.images.length > 0)
    ? currentAllocatedRoom.images
    : (currentAllocatedRoom?.gallery && currentAllocatedRoom.gallery.length > 0)
      ? currentAllocatedRoom.gallery
      : [currentAllocatedRoom?.imageSrc || roomFallbackImage];

  const roomCapacity = currentAllocatedRoom?.capacity || currentAllocatedRoom?.bedrooms || 2;
  const roomOccupied = currentAllocatedRoom?.occupiedBeds !== undefined
    ? currentAllocatedRoom.occupiedBeds
    : (currentAllocatedRoom?.beds ? currentAllocatedRoom.beds.filter((b) => b.status === 'occupied').length : 1);
  const roomAvailable = Math.max(0, roomCapacity - roomOccupied);

  const roomBeds = (currentAllocatedRoom?.beds && currentAllocatedRoom.beds.length > 0)
    ? currentAllocatedRoom.beds
    : Array.from({ length: roomCapacity }, (_, i) => {
      const bedNum = String.fromCharCode(65 + i);
      const myBed = String(residentData?.allocatedBed || user?.bedNumber || 'A').trim().toUpperCase();
      return {
        bedNumber: bedNum,
        status: bedNum === myBed ? 'occupied' : (i < roomOccupied ? 'occupied' : 'available'),
      };
    });

  const checkIsMyBed = (bed) => {
    const myBed = String(residentData?.allocatedBed || user?.bedNumber || '').trim().toUpperCase();
    const thisBed = String(bed.bedNumber || '').trim().toUpperCase();
    return Boolean(myBed && thisBed && myBed === thisBed);
  };

  const handleViewBedDetails = () => {
    setResidentActiveTab('room_bed');
    setBedViewMode('my_room');
    const elem = document.getElementById('resident-content-panel');
    if (elem) elem.scrollIntoView({ behavior: 'smooth' });
  };
  const [error, setError] = useState(null);

  // Tab navigation states for role dashboards
  const [adminActiveTab, setAdminActiveTab] = useState('controls');
  const [staffActiveTab, setStaffActiveTab] = useState('overview');
  const [residentActiveTab, setResidentActiveTab] = useState('home');
  const [bedViewMode, setBedViewMode] = useState('my_room'); // 'my_room' | 'other_beds'
  const [allHostelRooms, setAllHostelRooms] = useState([]);
  const [loadingHostelRooms, setLoadingHostelRooms] = useState(false);
  const [roomVacancyScope, setRoomVacancyScope] = useState('all_vacant'); // 'all_vacant' | 'fully_vacant' | 'partially_vacant'
  const [vacancyFilterType, setVacancyFilterType] = useState('All');
  const [vacancySearch, setVacancySearch] = useState('');

  useEffect(() => {
    if (!isResident) return;
    setLoadingHostelRooms(true);
    rooms
      .getAll({ limit: 100 })
      .then((res) => {
        const rList = res.data?.data || res.data || [];
        setAllHostelRooms(Array.isArray(rList) ? rList : []);
      })
      .catch((err) => console.warn('Could not fetch hostel rooms for resident vacancies:', err))
      .finally(() => setLoadingHostelRooms(false));
  }, [isResident]);

  const myRoomId = String(
    currentAllocatedRoom?._id ||
    currentAllocatedRoom?.id ||
    residentData?.allocatedRoom?._id ||
    user?.roomId ||
    ''
  );

  const otherRoomsWithVacancies = (allHostelRooms || []).filter((rm) => {
    const rmId = String(rm._id || rm.id || '');
    if (myRoomId && rmId === myRoomId) return false;
    const cap = rm.capacity || rm.bedrooms || 1;
    const occ = rm.occupiedBeds !== undefined ? rm.occupiedBeds : (rm.occupiedCount || 0);
    const vacantCount = Math.max(0, cap - occ);
    const hasAvailableBeds = rm.beds && rm.beds.length > 0
      ? rm.beds.some((b) => b.status === 'available')
      : vacantCount > 0;
    return vacantCount > 0 || hasAvailableBeds;
  });

  const completelyVacantRooms = otherRoomsWithVacancies.filter((rm) => {
    const occ = rm.occupiedBeds !== undefined ? rm.occupiedBeds : (rm.occupiedCount || 0);
    return occ === 0;
  });

  const partiallyVacantRooms = otherRoomsWithVacancies.filter((rm) => {
    const occ = rm.occupiedBeds !== undefined ? rm.occupiedBeds : (rm.occupiedCount || 0);
    return occ > 0;
  });

  const totalOtherAvailableBeds = otherRoomsWithVacancies.reduce((acc, rm) => {
    const cap = rm.capacity || rm.bedrooms || 1;
    const occ = rm.occupiedBeds !== undefined ? rm.occupiedBeds : (rm.occupiedCount || 0);
    const availableFromBeds = rm.beds && rm.beds.length > 0
      ? rm.beds.filter((b) => b.status === 'available').length
      : Math.max(0, cap - occ);
    return acc + availableFromBeds;
  }, 0);

  const filteredVacancyRooms = otherRoomsWithVacancies.filter((rm) => {
    const occ = rm.occupiedBeds !== undefined ? rm.occupiedBeds : (rm.occupiedCount || 0);
    if (roomVacancyScope === 'fully_vacant' && occ > 0) return false;
    if (roomVacancyScope === 'partially_vacant' && occ === 0) return false;

    if (vacancyFilterType !== 'All') {
      const rmType = String(rm.type || '').toLowerCase();
      if (!rmType.includes(vacancyFilterType.toLowerCase())) return false;
    }
    if (vacancySearch.trim()) {
      const q = vacancySearch.trim().toLowerCase();
      const rmNum = String(rm.roomNumber || '').toLowerCase();
      const floorStr = `floor ${rm.floor || ''}`.toLowerCase();
      const typeStr = String(rm.type || '').toLowerCase();
      const amenitiesStr = Array.isArray(rm.amenities) ? rm.amenities.join(' ').toLowerCase() : '';
      if (!rmNum.includes(q) && !floorStr.includes(q) && !typeStr.includes(q) && !amenitiesStr.includes(q)) return false;
    }
    return true;
  });
  const [userList, setUserList] = useState([]);
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    role: 'staff',
    phone: '',
    address: '',
    messDuty: false,
    password: '',
  });
  const [tempPasswordNotice, setTempPasswordNotice] = useState(null);
  const [copiedFeedback, setCopiedFeedback] = useState('');
  const [adminActionError, setAdminActionError] = useState(null);

  // ==========================================
  // In-Page Admin Modules State & Handlers
  // ==========================================
  // 1. Residents Roster
  const [adminResidentsList, setAdminResidentsList] = useState([]);
  const [adminResidentsLoading, setAdminResidentsLoading] = useState(false);
  const [adminResidentFilter, setAdminResidentFilter] = useState('All');
  const [adminResidentSearch, setAdminResidentSearch] = useState('');
  const [adminSelectedResident, setAdminSelectedResident] = useState(null);

  // 2. Rooms & Beds Roster
  const [adminRoomsList, setAdminRoomsList] = useState([]);
  const [adminRoomsLoading, setAdminRoomsLoading] = useState(false);
  const [adminRoomSearch, setAdminRoomSearch] = useState('');
  const [adminRoomFilter, setAdminRoomFilter] = useState('All');
  const [adminEditingRoom, setAdminEditingRoom] = useState(null);

  // 3. Rent & Fees Ledger
  const [adminPaymentsList, setAdminPaymentsList] = useState([]);
  const [adminPaymentsLoading, setAdminPaymentsLoading] = useState(false);
  const [adminPaymentFilter, setAdminPaymentFilter] = useState('All');
  const [adminPaymentSearch, setAdminPaymentSearch] = useState('');
  const [adminRecordingPayment, setAdminRecordingPayment] = useState(null);
  const [adminViewingReceipt, setAdminViewingReceipt] = useState(null);
  const [adminRecordForm, setAdminRecordForm] = useState({
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'cash',
    transactionId: '',
  });
  const [residentPayProcessing, setResidentPayProcessing] = useState(false);
  const [residentActionMessage, setResidentActionMessage] = useState(null);
  const [residentPaymentStatusFilter, setResidentPaymentStatusFilter] = useState('All');

  // 4. Maintenance & Complaints
  const [adminComplaintsList, setAdminComplaintsList] = useState([]);
  const [adminComplaintsLoading, setAdminComplaintsLoading] = useState(false);
  const [adminComplaintFilter, setAdminComplaintFilter] = useState('All');
  const [adminComplaintSearch, setAdminComplaintSearch] = useState('');
  const [adminStaffList, setAdminStaffList] = useState([]);

  // 5. Visitor Gate
  const [adminVisitorsList, setAdminVisitorsList] = useState([]);
  const [adminVisitorsLoading, setAdminVisitorsLoading] = useState(false);
  const [adminVisitorFilter, setAdminVisitorFilter] = useState('all'); // 'all' | 'today' | 'pending'
  const [adminVisitorSearch, setAdminVisitorSearch] = useState('');

  // Admin Module Fetchers
  const fetchAdminResidents = async () => {
    try {
      setAdminResidentsLoading(true);
      const res = await residents.getAll({ limit: 100 });
      const data = res.data?.data || res.data || [];
      setAdminResidentsList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to load admin residents:', err);
    } finally {
      setAdminResidentsLoading(false);
    }
  };

  const fetchAdminRooms = async () => {
    try {
      setAdminRoomsLoading(true);
      const res = await rooms.getAll({ limit: 100 });
      const data = res.data?.data || res.data || [];
      setAdminRoomsList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to load admin rooms:', err);
    } finally {
      setAdminRoomsLoading(false);
    }
  };

  const fetchAdminPayments = async () => {
    try {
      setAdminPaymentsLoading(true);
      const res = await payments.getAll({ limit: 100 });
      const data = res.data?.data || res.data || [];
      setAdminPaymentsList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to load admin payments:', err);
    } finally {
      setAdminPaymentsLoading(false);
    }
  };

  const handleAdminDeletePayment = async (item) => {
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
      await fetchAdminPayments();
      await fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to delete payment record.');
    }
  };

  const fetchAdminComplaints = async () => {
    try {
      setAdminComplaintsLoading(true);
      const [resComplaints, resStaff] = await Promise.all([
        complaints.getAll({ limit: 100 }),
        users.getAll({ role: 'staff', isActive: true }).catch(() => ({ data: [] }))
      ]);
      const data = resComplaints.data?.data || resComplaints.data || [];
      setAdminComplaintsList(Array.isArray(data) ? data : []);
      const sData = resStaff.data?.data || resStaff.data || [];
      setAdminStaffList(Array.isArray(sData) ? sData : []);
    } catch (err) {
      console.warn('Failed to load admin complaints:', err);
    } finally {
      setAdminComplaintsLoading(false);
    }
  };

  const fetchAdminVisitors = async () => {
    try {
      setAdminVisitorsLoading(true);
      const res = await visitors.getAll({ limit: 100 });
      const data = res.data?.data || res.data || [];
      setAdminVisitorsList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to load admin visitors:', err);
    } finally {
      setAdminVisitorsLoading(false);
    }
  };

  // Trigger loading when admin tabs change
  useEffect(() => {
    if (!isAdmin) return;
    if (adminActiveTab === 'residents') fetchAdminResidents();
    else if (adminActiveTab === 'rooms') fetchAdminRooms();
    else if (adminActiveTab === 'payments') {
      fetchAdminPayments();
      fetchDashboardData();
    }
    else if (adminActiveTab === 'complaints') fetchAdminComplaints();
    else if (adminActiveTab === 'visitors') fetchAdminVisitors();
  }, [adminActiveTab, isAdmin]);

  // Window event listeners and live sync for admin/resident updates
  useEffect(() => {
    const handleRefresh = () => {
      fetchDashboardData();
      if (adminActiveTab === 'rooms') fetchAdminRooms();
      if (adminActiveTab === 'residents') fetchAdminResidents();
      if (adminActiveTab === 'payments') fetchAdminPayments();
      if (adminActiveTab === 'complaints') fetchAdminComplaints();
      if (adminActiveTab === 'visitors') fetchAdminVisitors();
    };

    const handleStorage = (e) => {
      if (e.key === 'dormify_last_payment_update' || e.key === 'dormify_refresh_all') {
        handleRefresh();
      }
    };

    const handleWindowFocus = () => {
      handleRefresh();
    };

    window.addEventListener('dormify:refresh-rooms', handleRefresh);
    window.addEventListener('dormify:refresh-residents', handleRefresh);
    window.addEventListener('dormify:refresh-payments', handleRefresh);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleWindowFocus);

    // Periodic live sync polling (every 20s) for active admin dashboard
    let intervalId = null;
    if (isAdmin) {
      intervalId = setInterval(() => {
        handleRefresh();
      }, 20000);
    }

    return () => {
      window.removeEventListener('dormify:refresh-rooms', handleRefresh);
      window.removeEventListener('dormify:refresh-residents', handleRefresh);
      window.removeEventListener('dormify:refresh-payments', handleRefresh);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleWindowFocus);
      if (intervalId) clearInterval(intervalId);
    };
  }, [adminActiveTab, isAdmin]);

  // Admin Module Action Handlers
  const handleAdminResidentCheckOut = async (resident) => {
    const resId = resident._id || resident.id;
    if (!window.confirm(`Check out ${resident.name}? This will free their allocated room and bed.`)) return;
    try {
      await residents.checkOut(resId);
      await fetchAdminResidents();
      fetchDashboardData();
    } catch (err) {
      if (err.response?.data?.requiresConfirmation) {
        if (window.confirm(`Resident has pending dues. Do you still want to proceed with check out?`)) {
          await residents.checkOut(resId, { confirmUnpaidDues: true });
          await fetchAdminResidents();
          fetchDashboardData();
        }
      } else {
        alert(err.response?.data?.message || 'Failed to check out resident.');
      }
    }
  };

  const handleAdminResidentApprove = async (resident) => {
    const resId = resident._id || resident.id;
    try {
      await users.approve(resId, {});
      await fetchAdminResidents();
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve resident.');
    }
  };

  const handleAdminDeleteRoom = async (rm) => {
    const occ = (rm.beds || []).filter((b) => b.status === 'occupied').length || rm.occupiedBeds || 0;
    if (occ > 0) {
      alert('Cannot delete room with active occupied beds. Please reallocate or check out residents first.');
      return;
    }
    if (!window.confirm(`Are you sure you want to permanently delete Room ${rm.roomNumber}?`)) return;
    try {
      await rooms.delete(rm._id || rm.id);
      await fetchAdminRooms();
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete room.');
    }
  };

  const handleAdminRecordPaymentSubmit = async (e) => {
    e.preventDefault();
    if (!adminRecordingPayment) return;
    const paymentId = adminRecordingPayment?._id || adminRecordingPayment?.id;
    if (!paymentId) {
      alert('Payment ID is missing. Please refresh the page.');
      return;
    }
    try {
      await payments.record(paymentId, adminRecordForm);
      setAdminRecordingPayment(null);
      await fetchAdminPayments();
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to record payment.');
    }
  };

  // Resident: Instant Razorpay Rent Payment Handler
  const handleResidentRazorpayPay = async (targetPayment = null) => {
    setResidentPayProcessing(true);
    try {
      if (typeof window.Razorpay === 'undefined') {
        alert('Razorpay Checkout SDK is loading. Please check your network and refresh.');
        setResidentPayProcessing(false);
        return;
      }

      let paymentItem = targetPayment;
      if (!paymentItem && residentData?.myPayments?.length) {
        paymentItem = residentData.myPayments.find(
          (p) => String(p.status || '').toLowerCase() !== 'paid'
        );
      }

      const amountToPay = paymentItem?.amount || residentData?.currentMonthRent || currentAllocatedRoom?.rentPerBed || 5000;
      const amountPaise = Math.round(Number(amountToPay) * 100);

      const orderPayload = {
        amount: amountPaise,
        currency: 'INR',
        receipt: paymentItem?._id ? `rcpt_${paymentItem._id}`.slice(0, 40) : `rcpt_${Date.now()}`.slice(0, 40),
        paymentId: paymentItem?._id || undefined,
      };

      const orderRes = await payments.createOrder(orderPayload);
      const orderData = orderRes.data;
      if (!orderData || !orderData.order_id) {
        throw new Error('Failed to create Razorpay payment order from server.');
      }

      const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID || orderData.key_id;

      const options = {
        key: razorpayKey,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'Dormify Hostel',
        description: `Rent Payment - Room ${currentAllocatedRoom?.roomNumber || user?.roomNumber || 'Dormitory'}`,
        order_id: orderData.order_id,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: {
          color: '#c9a96e',
        },
        modal: {
          ondismiss: function () {
            setResidentPayProcessing(false);
            setResidentActionMessage({
              type: 'info',
              text: 'Rent checkout dismissed by user.',
            });
            setTimeout(() => setResidentActionMessage(null), 4000);
          },
        },
        handler: async function (response) {
          try {
            setResidentPayProcessing(true);
            const verifyRes = await payments.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              paymentId: paymentItem?._id || undefined,
            });

            setResidentActionMessage({
              type: 'success',
              text: `Rent of ₹${Number(amountToPay).toLocaleString('en-IN')} paid successfully! Ref: ${response.razorpay_payment_id}`,
            });
            await fetchDashboardData();
            // Broadcast live update across all admin tabs and components
            window.dispatchEvent(new CustomEvent('dormify:refresh-payments'));
            try {
              localStorage.setItem('dormify_last_payment_update', Date.now().toString());
            } catch (_) { }
            if (verifyRes.data?.data) {
              setAdminViewingReceipt(verifyRes.data.data);
            }
          } catch (vErr) {
            console.error('Signature verification error:', vErr);
            alert(vErr.response?.data?.message || 'Payment signature verification failed.');
          } finally {
            setResidentPayProcessing(false);
            setTimeout(() => setResidentActionMessage(null), 6000);
          }
        },
      };

      const rzpInstance = new window.Razorpay(options);
      rzpInstance.on('payment.failed', function (fRes) {
        setResidentPayProcessing(false);
        console.error('Razorpay payment failed:', fRes.error);
        const desc = fRes.error?.description || 'Transaction unsuccessful';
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
      console.error('Rent checkout error:', err);
      alert(err.response?.data?.message || err.message || 'Failed to initiate rent payment.');
      setResidentPayProcessing(false);
    }
  };

  const handleAdminUpdateComplaint = async (complaintItem, newStatus) => {
    const remark = window.prompt(`Enter remarks for updating complaint to "${newStatus}":`, `Updated by Admin`);
    if (remark === null) return;
    try {
      await complaints.update(complaintItem._id || complaintItem.id, {
        status: newStatus,
        adminNotes: remark.trim() || 'Updated by Admin',
      });
      await fetchAdminComplaints();
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update complaint.');
    }
  };

  const handleAdminAssignStaff = async (complaintId, staffId) => {
    if (!staffId) return;
    try {
      await complaints.assign(complaintId, { assignedTo: staffId });
      await fetchAdminComplaints();
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to assign staff.');
    }
  };

  const handleAdminApproveVisitor = async (v) => {
    try {
      await visitors.approve(v._id || v.id, { adminNotes: 'Approved by Hostel Admin' });
      await fetchAdminVisitors();
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve guest pass.');
    }
  };

  const handleAdminRejectVisitor = async (v) => {
    const reason = window.prompt('Enter reason for rejecting guest pass:', 'Security policy restriction');
    if (reason === null) return;
    try {
      await visitors.reject(v._id || v.id, { rejectionReason: reason });
      await fetchAdminVisitors();
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject guest pass.');
    }
  };

  const handleAdminCheckOutVisitor = async (v) => {
    try {
      await visitors.checkOut(v._id || v.id);
      await fetchAdminVisitors();
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to check out visitor.');
    }
  };

  const formatAdminEmergencyContact = (contact) => {
    if (!contact) return '—';
    if (typeof contact === 'string') return contact;
    if (typeof contact === 'object') {
      const parts = [];
      if (contact.name) parts.push(contact.name);
      if (contact.relation) parts.push(`(${contact.relation})`);
      if (contact.phone) parts.push(contact.phone);
      return parts.length > 0 ? parts.join(' • ') : '—';
    }
    return '—';
  };

  const getAdminGuardianName = (res) => {
    if (!res) return '—';
    if (res.guardianName) return res.guardianName;
    if (res.emergencyContact && typeof res.emergencyContact === 'object' && res.emergencyContact.name) {
      return res.emergencyContact.name;
    }
    return '—';
  };

  // Mess Menu In-Page States & Handlers
  const [weeklyMenuModalOpen, setWeeklyMenuModalOpen] = useState(false);
  const [weeklyMenus, setWeeklyMenus] = useState([]);
  const [weeklyLoading, setWeeklyLoading] = useState(false);
  const [selectedWeeklyDay, setSelectedWeeklyDay] = useState('Monday');
  const [menuDetailModalOpen, setMenuDetailModalOpen] = useState(false);
  const [detailMenuData, setDetailMenuData] = useState(null);
  const [menuEditModalOpen, setMenuEditModalOpen] = useState(false);
  const [editingMenuId, setEditingMenuId] = useState(null);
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
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [feedbackMeal, setFeedbackMeal] = useState('lunch');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // Resident Visitor & Notice In-Page States
  const [visitorDetailModalOpen, setVisitorDetailModalOpen] = useState(false);
  const [selectedVisitor, setSelectedVisitor] = useState(null);
  const [preRegisterModalOpen, setPreRegisterModalOpen] = useState(false);
  const [visitorForm, setVisitorForm] = useState({
    visitorName: '',
    phone: '',
    purpose: '',
    expectedArrival: '',
    expectedDeparture: '',
    idProofType: 'Aadhaar Card',
    idProofNumber: '',
    idProofDocument: '',
  });
  const [submittingVisitor, setSubmittingVisitor] = useState(false);

  const [noticeDetailModalOpen, setNoticeDetailModalOpen] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [allNoticesModalOpen, setAllNoticesModalOpen] = useState(false);
  const [allNoticesList, setAllNoticesList] = useState([]);
  const [allNoticesLoading, setAllNoticesLoading] = useState(false);
  const [noticeFilter, setNoticeFilter] = useState('All');

  const handleOpenVisitorDetail = (visitor) => {
    setSelectedVisitor(visitor);
    setVisitorDetailModalOpen(true);
  };

  const handleOpenPreRegister = () => {
    setVisitorForm({
      visitorName: '',
      phone: '',
      purpose: '',
      expectedArrival: '',
      expectedDeparture: '',
      idProofType: 'Aadhaar Card',
      idProofNumber: '',
      idProofDocument: '',
    });
    setPreRegisterModalOpen(true);
  };

  const handleSaveVisitor = async (e) => {
    e.preventDefault();
    if (!visitorForm.idProofType || !visitorForm.idProofNumber.trim()) {
      alert('Please specify the ID Card Type and enter the Identity Number.');
      return;
    }
    setSubmittingVisitor(true);
    try {
      await visitors.create({
        visitorName: visitorForm.visitorName.trim(),
        visitorPhone: visitorForm.phone.trim(),
        purpose: visitorForm.purpose.trim(),
        entryTime: visitorForm.expectedArrival || new Date().toISOString(),
        expectedArrival: visitorForm.expectedArrival || new Date().toISOString(),
        ...(visitorForm.expectedDeparture ? { expectedDeparture: visitorForm.expectedDeparture } : {}),
        idProofType: visitorForm.idProofType,
        idProofNumber: visitorForm.idProofNumber.trim(),
        idProofDocument: visitorForm.idProofDocument.trim(),
      });
      setPreRegisterModalOpen(false);
      await fetchDashboardData();
      alert('Guest pre-registered successfully! Your guest identity proof has been submitted for Admin approval. The gate pass will unlock once approved by Admin.');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to pre-register guest.');
    } finally {
      setSubmittingVisitor(false);
    }
  };

  const handleDeleteVisitor = async (id, visitorName) => {
    const confirmMsg = visitorName
      ? `Are you sure you want to delete the visitor record for "${visitorName}" from your history?`
      : 'Are you sure you want to delete this visitor record?';
    if (!window.confirm(confirmMsg)) return;

    try {
      await visitors.delete(id);
      if (selectedVisitor?._id === id) {
        setVisitorDetailModalOpen(false);
        setSelectedVisitor(null);
      }
      await fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete visitor record.');
    }
  };

  const handleClearAllVisitors = async () => {
    if (!window.confirm('Are you sure you want to clear your entire guest and visitor history? This action cannot be undone.')) {
      return;
    }

    try {
      await visitors.clearMyAll();
      setVisitorDetailModalOpen(false);
      setSelectedVisitor(null);
      await fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to clear visitor history.');
    }
  };

  const handleApproveGuestFromNotice = async (visitorId) => {
    if (!visitorId) return;
    try {
      await visitors.approve(visitorId);
      alert('Guest identity approved and digital gate pass generated successfully!');
      if (noticeDetailModalOpen) setNoticeDetailModalOpen(false);
      await fetchDashboardData();
      window.dispatchEvent(new CustomEvent('dormify:refresh-inquiries'));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve guest.');
    }
  };

  const handleRejectGuestFromNotice = async (visitorId) => {
    if (!visitorId) return;
    const reason = window.prompt('Please enter a reason for rejecting this guest pre-registration:', 'Identity proof verification issue');
    if (reason === null) return;
    try {
      await visitors.reject(visitorId, { rejectionReason: reason });
      alert('Guest pre-registration has been rejected.');
      if (noticeDetailModalOpen) setNoticeDetailModalOpen(false);
      await fetchDashboardData();
      window.dispatchEvent(new CustomEvent('dormify:refresh-inquiries'));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject guest.');
    }
  };

  const handleSubmitTransfer = async (e) => {
    e.preventDefault();
    if (!transferTargetRoomId || !transferTargetBed || !transferReason.trim()) {
      alert('Please select a destination room, target bed, and enter your reason for the transfer.');
      return;
    }
    try {
      setTransferSubmitting(true);
      await roomTransfers.create({
        toRoomId: transferTargetRoomId,
        toBedNumber: transferTargetBed,
        reason: transferReason.trim()
      });
      alert('Room transfer request submitted successfully! The hostel administrator will review your request.');
      setTransferModalOpen(false);
      setTransferTargetRoomId('');
      setTransferTargetBed('');
      setTransferReason('');
      await fetchDashboardData();
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message || 'Failed to submit room transfer request. Please verify server connection.';
      alert(errMsg);
    } finally {
      setTransferSubmitting(false);
    }
  };

  const handleApproveTransfer = async (transferId) => {
    if (!transferId) return;
    if (!window.confirm('Are you sure you want to approve this room transfer? The resident will be immediately moved to the target room and their previous bed will be released.')) {
      return;
    }
    try {
      const res = await roomTransfers.approve(transferId);
      alert(res.data?.message || 'Room transfer approved successfully!');
      await fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve room transfer.');
    }
  };

  const handleRejectTransfer = async (transferId) => {
    if (!transferId) return;
    const note = window.prompt('Please provide a reason or note for rejecting this transfer (optional):', 'Declined due to hostel occupancy requirements.');
    if (note === null) return;
    try {
      await roomTransfers.reject(transferId, { adminNotes: note });
      alert('Room transfer request rejected.');
      await fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject room transfer.');
    }
  };

  // Read / Viewed notifications tracker (persisted per user in localStorage)
  const [readNoticeIds, setReadNoticeIds] = useState(() => {
    try {
      return getStoredReadNoticeIds(user);
    } catch {
      return new Set();
    }
  });

  // Sync read status whenever notices change or user changes
  useEffect(() => {
    try {
      const localSet = getStoredReadNoticeIds(user);

      const serverNotices = [
        ...(adminData?.notices || []),
        ...(residentData?.latestNotices || []),
        ...(staffData?.latestNotices || []),
      ];

      serverNotices.forEach((n) => {
        if (n && n.isRead && (n._id || n.id)) {
          const nid = String(n._id || n.id);
          localSet.add(nid);
          markNoticeReadInStorage(user, nid);
        }
      });

      setReadNoticeIds(new Set(localSet));
    } catch (e) {
      console.warn('Failed syncing read notices', e);
    }
  }, [user?._id, user?.id, adminData?.notices, residentData?.latestNotices, staffData?.latestNotices]);

  const isNoticeRead = (n) => {
    if (!n) return true;
    const nid = String(n._id || n.id || '');
    return readNoticeIds.has(nid) || Boolean(n.isRead);
  };

  const getActiveNotices = () => {
    if (isAdmin) return adminData?.notices || [];
    if (isStaff) return staffData?.latestNotices || [];
    if (isResident) return residentData?.latestNotices || [];
    return [];
  };

  const activeNoticesList = getActiveNotices();
  const unreadNoticesCount = activeNoticesList.filter((n) => !isNoticeRead(n)).length;

  const handleOpenNoticeDetail = async (notice) => {
    if (!notice) return;
    setSelectedNotice(notice);
    setNoticeDetailModalOpen(true);

    const nid = String(notice._id || notice.id || '');
    if (nid) {
      const wasUnread = !readNoticeIds.has(nid) && !notice.isRead;
      markNoticeReadInStorage(user, nid);
      setReadNoticeIds((prev) => new Set([...prev, nid]));

      // Update the Requests button count in Navbar immediately
      window.dispatchEvent(
        new CustomEvent('dormify:refresh-inquiries', {
          detail: { decrementNotice: wasUnread, noticeId: nid },
        })
      );

      try {
        await notices.markAsRead(nid);
      } catch (err) {
        console.warn('Failed to mark notice as read on server:', err);
      }
    }
  };

  const handleMarkAllNoticesRead = async () => {
    const ids = activeNoticesList.map((n) => String(n._id || n.id)).filter(Boolean);
    markAllNoticesReadInStorage(user, ids);
    setReadNoticeIds((prev) => new Set([...prev, ...ids]));

    window.dispatchEvent(new CustomEvent('dormify:refresh-inquiries'));
    try {
      await notices.markAllAsRead();
    } catch (err) {
      console.warn('Failed to mark all notices as read:', err);
    }
  };

  const handleOpenAllNotices = async () => {
    setAllNoticesModalOpen(true);
    setAllNoticesLoading(true);
    try {
      const res = await notices.getAll({ isPublished: true });
      const list = res.data?.data || res.data || [];
      setAllNoticesList(list);
    } catch (err) {
      console.warn('Failed to load notices:', err);
      setAllNoticesList(activeNoticesList || []);
    } finally {
      setAllNoticesLoading(false);
    }
  };

  const fetchWeeklyMenus = async () => {
    setWeeklyLoading(true);
    try {
      const res = await mess.getMenu();
      const list = res.data?.data || res.data || [];
      setWeeklyMenus(list);
    } catch (err) {
      console.warn('Failed to load weekly mess menus:', err);
    } finally {
      setWeeklyLoading(false);
    }
  };

  const handleOpenWeeklySchedule = async (initialDay) => {
    const todayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()];
    setSelectedWeeklyDay(initialDay || todayName);
    setWeeklyMenuModalOpen(true);
    await fetchWeeklyMenus();
  };

  const handleOpenMenuDetail = (menu) => {
    setDetailMenuData(menu);
    setMenuDetailModalOpen(true);
  };

  const handleOpenCreateMenu = (presetDay) => {
    const today = new Date();
    const todayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][today.getDay()];
    setMenuFormState({
      date: today.toISOString().split('T')[0],
      dayOfWeek: presetDay || todayName,
      breakfast: '',
      lunch: '',
      snacks: '',
      dinner: '',
      isVeg: true,
      specialNote: '',
    });
    setEditingMenuId(null);
    setMenuEditModalOpen(true);
  };

  const handleOpenEditMenu = (menu) => {
    if (!menu) return handleOpenCreateMenu();
    setMenuFormState({
      date: menu.date ? new Date(menu.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      dayOfWeek: menu.dayOfWeek || ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()],
      breakfast: menu.breakfast || '',
      lunch: menu.lunch || '',
      snacks: menu.snacks || '',
      dinner: menu.dinner || '',
      isVeg: menu.isVeg !== undefined ? menu.isVeg : true,
      specialNote: menu.specialNote || '',
    });
    setEditingMenuId(menu._id || menu.id);
    setMenuEditModalOpen(true);
  };

  const handleSaveMenu = async (e) => {
    e.preventDefault();
    setSubmittingMenu(true);
    try {
      if (editingMenuId) {
        await mess.updateMenu(editingMenuId, menuFormState);
      } else {
        await mess.createMenu(menuFormState);
      }
      setMenuEditModalOpen(false);
      await fetchDashboardData();
      if (weeklyMenuModalOpen) await fetchWeeklyMenus();
      alert('Mess menu saved successfully!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save menu.');
    } finally {
      setSubmittingMenu(false);
    }
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    setSubmittingFeedback(true);
    try {
      await mess.submitFeedback({
        mealType: feedbackMeal,
        rating: Number(feedbackRating),
        comment: feedbackText,
      });
      setFeedbackModalOpen(false);
      setFeedbackText('');
      alert('Thank you! Your dining feedback has been received.');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit feedback.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const fetchUsersAndAudit = async () => {
    if (!isAdmin) return;
    try {
      const [uRes, aRes] = await Promise.all([
        users.getAll().catch(() => ({ data: { data: [] } })),
        dashboard.getAuditLogs({ limit: 20 }).catch(() => ({ data: { data: [] } })),
      ]);
      setUserList(uRes.data?.data || []);
      setAuditLogs(aRes.data?.data || []);
    } catch (err) {
      console.warn('Could not load users or audit logs:', err);
    }
  };

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (isAdmin) {
        const res = await dashboard.getAdmin();
        setAdminData(res.data?.data || res.data || {});
        await fetchUsersAndAudit();
        fetchAdminPayments();
      } else if (isStaff) {
        const res = await dashboard.getStaff();
        setStaffData(res.data?.data || res.data || {});
      } else {
        const res = await dashboard.getResident();
        setResidentData(res.data?.data || res.data || {});
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user?.role]);

  const handleOpenCreateUser = () => {
    setEditingUser(null);
    setAdminActionError(null);
    setUserForm({
      name: '',
      email: '',
      role: 'staff',
      phone: '',
      address: '',
      messDuty: false,
      password: '',
    });
    setUserModalOpen(true);
  };

  const handleOpenEditUser = (u) => {
    setEditingUser(u);
    setAdminActionError(null);
    setUserForm({
      name: u.name,
      email: u.email,
      role: u.role,
      phone: u.phone || '',
      address: u.address || '',
      messDuty: Boolean(u.messDuty),
      password: '',
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setAdminActionError(null);
    try {
      if (editingUser) {
        const payload = {
          name: userForm.name.trim(),
          phone: userForm.phone.trim(),
          address: userForm.address.trim(),
          role: userForm.role,
          messDuty: userForm.role === 'staff' ? userForm.messDuty : false,
        };
        await users.update(editingUser._id, payload);
      } else {
        const res = await users.create(userForm);
        const creds = res.data?.credentials || {};
        const passwordToShow = res.data?.temporaryPassword || creds.password || userForm.password;
        if (passwordToShow) {
          setTempPasswordNotice({
            name: creds.name || userForm.name,
            email: creds.email || userForm.email,
            role: creds.role || userForm.role,
            password: passwordToShow,
            messDuty: creds.messDuty ?? userForm.messDuty,
            isStaff: (creds.role || userForm.role) === 'staff',
            isReset: false,
          });
        }
      }
      setUserModalOpen(false);
      await fetchUsersAndAudit();
    } catch (err) {
      setAdminActionError(err.response?.data?.message || 'Failed to save user.');
    }
  };

  const handleResetUserPassword = async (targetUser) => {
    if (!window.confirm(`Generate new login credentials for ${targetUser.name} (${targetUser.role})?`)) return;
    try {
      const res = await users.update(targetUser._id, { resetPassword: true });
      if (res.data?.temporaryPassword) {
        setTempPasswordNotice({
          name: targetUser.name,
          email: targetUser.email,
          role: targetUser.role,
          password: res.data.temporaryPassword,
          messDuty: targetUser.messDuty,
          isStaff: targetUser.role === 'staff',
          isReset: true,
        });
      } else {
        alert('Password reset successfully.');
      }
      await fetchUsersAndAudit();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reset password.');
    }
  };

  const handleCopyAllCredentials = () => {
    if (!tempPasswordNotice) return;
    const loginLink = `${window.location.origin}/login`;
    const formatted = [
      '========================================',
      `🏨 DORMIFY - ${tempPasswordNotice.isStaff ? 'STAFF' : 'USER'} LOGIN CREDENTIALS`,
      '========================================',
      `Name         : ${tempPasswordNotice.name || 'User'}`,
      `Role         : ${tempPasswordNotice.role === 'staff' ? 'Staff Member' : tempPasswordNotice.role}${tempPasswordNotice.messDuty ? ' (Mess Duty Assigned)' : ''}`,
      `Login Email  : ${tempPasswordNotice.email}`,
      `Password     : ${tempPasswordNotice.password}`,
      `Login Portal : ${loginLink}`,
      '========================================',
      'Admin Note: Please provide these credentials to the user. They will be prompted to update their password upon first signing in.',
    ].join('\n');

    navigator.clipboard.writeText(formatted);
    setCopiedFeedback('all');
    setTimeout(() => setCopiedFeedback(''), 3000);
  };

  const handleCopyPassword = () => {
    if (!tempPasswordNotice?.password) return;
    navigator.clipboard.writeText(tempPasswordNotice.password);
    setCopiedFeedback('password');
    setTimeout(() => setCopiedFeedback(''), 3000);
  };

  const handleCopyEmail = () => {
    if (!tempPasswordNotice?.email) return;
    navigator.clipboard.writeText(tempPasswordNotice.email);
    setCopiedFeedback('email');
    setTimeout(() => setCopiedFeedback(''), 3000);
  };

  const handleToggleUserActive = async (targetUser) => {
    const nextState = !targetUser.isActive;
    const actionLabel = nextState ? 'activate' : 'deactivate';
    if (!window.confirm(`Are you sure you want to ${actionLabel} ${targetUser.name}?`)) return;
    try {
      await users.update(targetUser._id, { isActive: nextState });
      await fetchUsersAndAudit();
    } catch (err) {
      alert(err.response?.data?.message || `Failed to ${actionLabel} user.`);
    }
  };

  const handleDeleteUser = async (targetUser) => {
    if (!window.confirm(`Are you sure you want to permanently delete user ${targetUser.name}?`)) return;
    try {
      await users.delete(targetUser._id);
      await fetchUsersAndAudit();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete user.');
    }
  };

  const handleDeleteAuditLog = async (logId) => {
    if (!window.confirm('Are you sure you want to delete this audit log entry?')) return;
    try {
      await dashboard.deleteAuditLog(logId);
      setAuditLogs((prev) => prev.filter((log) => log._id !== logId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete audit log.');
    }
  };

  const handleClearAuditTrail = async () => {
    if (!window.confirm('Are you sure you want to delete all activity audit logs? This action is permanent and cannot be undone.')) return;
    try {
      await dashboard.clearAuditLogs();
      setAuditLogs([]);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to clear audit trail.');
    }
  };

  const handleDownloadReport = async (type) => {
    try {
      const res = await dashboard.downloadReportCSV(type);
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}-report-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.response?.data?.message || 'Error exporting CSV report');
    }
  };

  const filteredUsers = userList.filter((u) => {
    if (userRoleFilter !== 'All' && u.role?.toLowerCase() !== userRoleFilter.toLowerCase()) return false;
    if (userSearchQuery.trim()) {
      const q = userSearchQuery.toLowerCase();
      return (
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.phone?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Shared card style (Dormify Charcoal & White Theme)
  const cardStyle = {
    backgroundcolor: '#202020',
    border: '1px solid #E5E5E5',
    borderRadius: '1rem',
    padding: '1.75rem',
    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)',
  };

  // Stat tile style
  const statTile = (label, value, icon, color = '#202020', subtitle = '', onClick = null, actionButton = null) => (
    <div
      onClick={onClick || undefined}
      className="stat-card-forest"
      style={{
        ...cardStyle,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      onMouseEnter={onClick ? (e) => {
        e.currentTarget.style.borderColor = '#202020';
        e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.08)';
        e.currentTarget.style.transform = 'translateY(-2px)';
      } : undefined}
      onMouseLeave={onClick ? (e) => {
        e.currentTarget.style.borderColor = '#E5E5E5';
        e.currentTarget.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.04)';
        e.currentTarget.style.transform = 'translateY(0)';
      } : undefined}
    >
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: '0.78rem', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.35rem', fontWeight: 600 }}>
          {label}
        </div>
        <div style={{ fontSize: 'clamp(1.35rem, 1.8vw, 1.85rem)', fontWeight: 700, color: '#202020', lineHeight: 1.15, wordBreak: 'break-word' }}>
          {value}
        </div>
        {subtitle && (
          <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.35rem' }}>
            {subtitle}
          </div>
        )}
        {actionButton && (
          <div style={{ marginTop: '0.65rem' }}>
            {actionButton}
          </div>
        )}
      </div>
      <div
        style={{
          width: '52px',
          height: '52px',
          borderRadius: '12px',
          backgroundColor: '#F5F5F3',
          border: '1px solid #E5E5E5',
          color: '#202020',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
    </div>
  );


  return (
    <div className="dashboard-theme-forest" style={{ minHeight: '100vh', paddingTop: '70px', backgroundColor: '#F5F5F3' }}>
      <div style={{ width: '100%', minHeight: 'calc(100vh - 70px)' }}>
        {error && (
          <div style={{ padding: '1rem 1.5rem', borderRadius: '8px', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        {/* ========================================================= */}
        {/* 1. ADMIN DASHBOARD VIEW (/admin/dashboard)                */}
        {/* ========================================================= */}
        {isAdmin && (
          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'stretch', width: '100%', minHeight: 'calc(100vh - 70px)' }}>
            {/* Left Sidebar (Charcoal Black #202020) */}
            <div
              className="dashboard-forest-sidebar"
              style={{
                flex: '0 0 260px',
                width: '260px',
                maxWidth: '280px',
                minWidth: '240px',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem',
                backgroundColor: '#202020',
                borderRight: '1px solid #3D3D3D',
                borderTop: 'none',
                borderLeft: 'none',
                borderBottom: 'none',
                borderRadius: 0,
                padding: '1.25rem 0.85rem',
                boxShadow: 'none',
                position: 'sticky',
                top: '70px',
                height: 'calc(100vh - 70px)',
                overflowY: 'auto',
                scrollbarWidth: 'none',
              }}
            >
              {[
                {
                  id: 'controls',
                  label: 'Dashboard',
                  icon: <LayoutDashboard size={18} />,
                },
                {
                  id: 'residents',
                  label: 'Residents',
                  icon: <UserCheck size={18} />,
                },
                {
                  id: 'rooms',
                  label: 'Beds',
                  icon: <BedDouble size={18} />,
                },
                {
                  id: 'payments',
                  label: 'Rent',
                  icon: <DollarSign size={18} />,
                },
                {
                  id: 'complaints',
                  label: 'Complaints',
                  icon: <Wrench size={18} />,
                },
                {
                  id: 'visitors',
                  label: 'Visitors',
                  icon: <Users size={18} />,
                },
                {
                  id: 'menu',
                  label: "Mess Menu",
                  icon: <Utensils size={18} />,
                },
                {
                  id: 'announcements',
                  label: 'Notices',
                  icon: <Bell size={18} />,
                },
                {
                  id: 'reports',
                  label: 'Reports',
                  icon: <Download size={18} />,
                },
                {
                  id: 'accounts',
                  label: 'Users',
                  icon: <ShieldCheck size={18} />,
                },
              ].map((item) => {
                const isActive = adminActiveTab === item.id;
                const itemContent = (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', color: isActive ? '#FFFFFF' : '#A3A3A3' }}>
                      {item.icon}
                    </div>
                    <div style={{ fontSize: '0.865rem', fontWeight: isActive ? 600 : 500, color: isActive ? '#FFFFFF' : '#A3A3A3' }}>
                      {item.label}
                    </div>
                  </div>
                );

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAdminActiveTab(item.id)}
                    className={isActive ? 'active-sidebar-tab' : ''}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      padding: '0.65rem 0.85rem',
                      borderRadius: '8px',
                      border: '1px solid transparent',
                      backgroundColor: isActive ? '#333333' : 'transparent',
                      color: isActive ? '#FFFFFF' : '#A3A3A3',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = '#292929';
                        e.currentTarget.style.color = '#FFFFFF';
                        const svgs = e.currentTarget.querySelectorAll('svg');
                        svgs.forEach(s => s.style.color = '#FFFFFF');
                        const labels = e.currentTarget.querySelectorAll('div');
                        labels.forEach(l => l.style.color = '#FFFFFF');
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.color = '#A3A3A3';
                        const svgs = e.currentTarget.querySelectorAll('svg');
                        svgs.forEach(s => s.style.color = '#A3A3A3');
                        const labels = e.currentTarget.querySelectorAll('div');
                        labels.forEach(l => l.style.color = '#A3A3A3');
                      }
                    }}
                  >
                    {itemContent}
                  </button>
                );
              })}
            </div>

            {/* Right Main Content Area */}
            <div style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2rem', padding: '1.75rem 2.25rem', backgroundColor: '#F5F5F3' }}>

              {/* Right Content Panel */}
              <div id="admin-content-panel" className="dashboard-content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* 1. ADMIN QUICK MODULE CONTROLS */}
                {adminActiveTab === 'controls' && (
                  <>
                    {/* Welcome Header */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                      <div>
                        <h1 className="font-serif" style={{ fontSize: 'clamp(2rem, 3.5vw, 2.75rem)', color: '#202020', fontWeight: 600 }}>
                          Welcome back, <span style={{ color: '#202020', fontWeight: 700 }}>{user?.name || 'Admin'}</span>
                        </h1>
                        <p style={{ color: '#4B5563', fontSize: '0.95rem' }}>
                          Overview of residents, occupancy, financials, maintenance tickets, and daily hostel logistics.
                        </p>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <button
                          onClick={fetchDashboardData}
                          className="btn-secondary"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.65rem 1.25rem',
                            fontSize: '0.85rem',
                            cursor: 'pointer',
                            backgroundcolor: '#202020',
                            color: '#202020',
                            border: '1px solid #E8E5DC',
                            borderRadius: '9999px',
                            fontWeight: 600,
                          }}
                        >
                          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                          <span>Refresh Stats</span>
                        </button>
                      </div>
                    </div>

                    {/* Top Stat Tiles for Admin */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
                      {statTile('Total Residents', adminData?.totalResidents ?? 0, <Users size={24} color="#202020" />, '#244B3B', 'Active residents in hostel (click for roster)', () => setResidentsModalOpen(true))}
                      {statTile('Rooms & Capacity', `${adminData?.totalRooms ?? 0} Rooms`, <Home size={24} color="#47745C" />, '#47745C', `${adminData?.occupiedBeds ?? 0} Occupied / ${adminData?.availableBeds ?? 0} Available Beds (click for roster)`, () => setRoomsModalOpen(true))}
                      {statTile('Rent Collected (Month)', `₹${(adminData?.totalRentCollectedThisMonth ?? 0).toLocaleString('en-IN')}`, <DollarSign size={24} color="#202020" />, '#244B3B', 'Total paid rent this month')}
                      {statTile('Pending Dues', `₹${(adminData?.pendingDues ?? 0).toLocaleString('en-IN')}`, <AlertCircle size={24} color="#dc2626" />, '#dc2626', 'Pending & overdue payments')}
                    </div>
                    {/* Guest Approval Notification Banner for Admin */}
                    {adminData?.pendingGuestApprovals?.length > 0 && (
                      <div
                        style={{
                          backgroundColor: 'rgba(201, 169, 110, 0.08)',
                          border: '1px solid rgba(201, 169, 110, 0.45)',
                          borderRadius: '12px',
                          padding: '1.25rem 1.5rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '1rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <div style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: 'rgba(201, 169, 110, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Bell size={18} color="#c9a96e" />
                            </div>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <h4 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#202020' }}>
                                  Guest Pre-Registration Approval Notifications
                                </h4>
                                <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: '#c9a96e', color: '#141414' }}>
                                  {adminData.pendingGuestApprovals.length} Pending
                                </span>
                              </div>
                              <p style={{ fontSize: '0.8rem', color: '#4B5563', marginTop: '0.15rem' }}>
                                Residents have submitted guest verification requests. Gate passes are locked until your approval.
                              </p>
                            </div>
                          </div>

                          <Link
                            to="/visitors"
                            style={{
                              fontSize: '0.8rem',
                              color: '#c9a96e',
                              textDecoration: 'none',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                            }}
                          >
                            <span>Open Visitor Gate Log</span>
                            <ArrowRight size={14} />
                          </Link>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                          {adminData.pendingGuestApprovals.map((req) => (
                            <div
                              key={req._id}
                              style={{
                                backgroundColor: '#F9FAFB',
                                border: '1px solid #E5E5E5',
                                borderRadius: '8px',
                                padding: '1rem',
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '1rem',
                              }}
                            >
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                                  <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#202020' }}>{req.visitorName}</span>
                                  {req.visitorPhone && <span style={{ fontSize: '0.75rem', color: '#4B5563' }}>• {req.visitorPhone}</span>}
                                  <span style={{ fontSize: '0.68rem', padding: '0.15rem 0.5rem', borderRadius: '999px', backgroundColor: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', fontWeight: 600 }}>
                                    Awaiting ID Approval
                                  </span>
                                </div>
                                <div style={{ fontSize: '0.8rem', color: '#4B5563' }}>
                                  Host: <strong style={{ color: '#202020' }}>{req.residentId?.name || 'Resident'}</strong> (Room {req.residentId?.roomId?.roomNumber || '-'}) • Purpose: {req.purpose}
                                </div>
                                <div style={{ fontSize: '0.775rem', color: '#c9a96e', marginTop: '0.25rem', fontFamily: 'monospace' }}>
                                  🪪 {req.idProofType || 'Govt ID'}: {req.idProofNumber || 'Submitted'}
                                </div>
                              </div>

                              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                <button
                                  type="button"
                                  onClick={() => handleApproveGuestFromNotice(req._id)}
                                  className="btn-gold"
                                  style={{ padding: '0.45rem 0.95rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                                >
                                  <Check size={14} />
                                  <span>Approve & Issue Pass</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRejectGuestFromNotice(req._id)}
                                  style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem', color: '#f87171', backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: '6px', cursor: 'pointer' }}
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Room & Bed Relocation Requests Approval Banner for Admin */}
                    {adminData?.pendingRoomTransfers?.length > 0 && (
                      <div
                        style={{
                          backgroundColor: 'rgba(201, 169, 110, 0.08)',
                          border: '1px solid rgba(201, 169, 110, 0.45)',
                          borderRadius: '12px',
                          padding: '1rem 1.25rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.75rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.65rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(201, 169, 110, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <BedDouble size={16} color="#c9a96e" />
                            </div>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <h4 style={{ fontSize: '0.975rem', fontWeight: 600, color: '#202020', margin: 0 }}>
                                  Room & Bed Relocation Requests
                                </h4>
                                <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.12rem 0.5rem', borderRadius: '999px', backgroundColor: '#c9a96e', color: '#141414' }}>
                                  {adminData.pendingRoomTransfers.length} Pending
                                </span>
                              </div>
                              <p style={{ fontSize: '0.775rem', color: '#4B5563', margin: '0.15rem 0 0 0' }}>
                                Residents have submitted formal room exchange requests. Approving will automatically reallocate the resident and release their previous bed.
                              </p>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                          {adminData.pendingRoomTransfers.map((req) => (
                            <div
                              key={req._id}
                              style={{
                                backgroundColor: '#F9FAFB',
                                border: '1px solid #E5E5E5',
                                borderRadius: '8px',
                                padding: '0.9rem 1rem',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.65rem',
                              }}
                            >
                              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                                    <span style={{ fontSize: '1rem', fontWeight: 700, color: '#202020' }}>
                                      {req.residentId?.name || req.userId?.name || 'Resident'}
                                    </span>
                                    {req.residentId?.phone && (
                                      <span style={{ fontSize: '0.75rem', color: '#4B5563' }}>
                                        • {req.residentId.phone}
                                      </span>
                                    )}
                                    {req.isTargetBedAvailable ? (
                                      <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: 'rgba(52, 211, 153, 0.15)', color: '#34d399', border: '1px solid rgba(52, 211, 153, 0.35)' }}>
                                        ● Target Bed Available
                                      </span>
                                    ) : (
                                      <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: 'rgba(248, 113, 113, 0.15)', color: '#f87171', border: '1px solid rgba(248, 113, 113, 0.35)' }}>
                                        ● Bed Unavailable ({req.targetBedCurrentStatus})
                                      </span>
                                    )}
                                  </div>

                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', fontSize: '0.85rem', color: '#374151' }}>
                                    <span>
                                      Current: <strong style={{ color: '#202020' }}>Room {req.fromRoomId?.roomNumber || '...'} (Bed {req.fromBedNumber})</strong>
                                    </span>
                                    <span style={{ color: '#c9a96e' }}>➜</span>
                                    <span>
                                      Requested: <strong style={{ color: '#c9a96e' }}>Room {req.toRoomId?.roomNumber || '...'} (Bed {req.toBedNumber})</strong>
                                    </span>
                                    <span style={{ fontSize: '0.75rem', color: '#4B5563' }}>
                                      (Floor {req.toRoomId?.floor || '1'} • ₹{Number(req.toRoomId?.rentPerBed || 0).toLocaleString('en-IN')}/mo)
                                    </span>
                                  </div>
                                </div>

                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveTransfer(req._id)}
                                    disabled={!req.isTargetBedAvailable}
                                    className="btn-gold"
                                    style={{
                                      padding: '0.45rem 1rem',
                                      fontSize: '0.8rem',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '0.35rem',
                                      cursor: req.isTargetBedAvailable ? 'pointer' : 'not-allowed',
                                      opacity: req.isTargetBedAvailable ? 1 : 0.45,
                                    }}
                                    title={req.isTargetBedAvailable ? 'Approve and relocate resident immediately' : 'Target bed is not available in destination room'}
                                  >
                                    <Check size={14} />
                                    <span>Approve & Relocate Resident</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRejectTransfer(req._id)}
                                    style={{
                                      padding: '0.45rem 0.85rem',
                                      fontSize: '0.8rem',
                                      color: '#f87171',
                                      backgroundColor: 'rgba(239,68,68,0.1)',
                                      border: '1px solid rgba(239,68,68,0.25)',
                                      borderRadius: '6px',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    Reject
                                  </button>
                                </div>
                              </div>

                              <div
                                style={{
                                  padding: '0.65rem 0.85rem',
                                  backgroundColor: '#F9FAFB',
                                  border: '1px solid #E5E5E5',
                                  borderRadius: '6px',
                                  fontSize: '0.8rem',
                                  color: '#4B5563',
                                }}
                              >
                                <strong style={{ color: '#202020' }}>Resident's Reason:</strong> "{req.reason}"
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}



                    {/* Middle Row: Complaints by Status & Visitors */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
                      {/* Complaints Status Breakdown */}
                      <div style={cardStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                          <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                            <Wrench size={18} color="#D9B978" />
                            <span>Complaints by Status</span>
                          </h3>
                          <Link to="/complaints" style={{ color: '#4B5563', fontSize: '0.8rem', textDecoration: 'none', fontWeight: 500 }}>
                            View All →
                          </Link>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', textAlign: 'center' }}>
                          <div style={{ padding: '1rem', borderRadius: '8px', backgroundColor: '#FEE2E2', border: '1px solid #FECACA' }}>
                            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#EF4444' }}>
                              {adminData?.complaintsByStatus?.pending ?? 0}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.25rem', fontWeight: 500 }}>Pending</div>
                          </div>
                          <div style={{ padding: '1rem', borderRadius: '8px', backgroundColor: '#FEF3C7', border: '1px solid #FDE68A' }}>
                            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#D97706' }}>
                              {adminData?.complaintsByStatus?.inProgress ?? 0}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.25rem', fontWeight: 500 }}>In Progress</div>
                          </div>
                          <div style={{ padding: '1rem', borderRadius: '8px', backgroundColor: '#DCFCE7', border: '1px solid #BBF7D0' }}>
                            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#10B981' }}>
                              {adminData?.complaintsByStatus?.resolved ?? 0}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.25rem', fontWeight: 500 }}>Resolved</div>
                          </div>
                        </div>

                        {/* Recent Complaints List */}
                        {adminData?.recentComplaints && adminData.recentComplaints.length > 0 && (
                          <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            {adminData.recentComplaints.slice(0, 3).map((cmp) => (
                              <div key={cmp._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem', borderRadius: '8px', backgroundColor: '#F5F3EE', border: '1px solid #E8E5DC' }}>
                                <div>
                                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#202020' }}>{cmp.title}</div>
                                  <div style={{ fontSize: '0.75rem', color: '#4B5563' }}>
                                    {cmp.residentId?.name || 'Resident'} • {cmp.category}
                                  </div>
                                </div>
                                <span style={{
                                  fontSize: '0.7rem',
                                  padding: '0.2rem 0.6rem',
                                  borderRadius: '999px',
                                  fontWeight: 600,
                                  backgroundColor: cmp.status === 'resolved' ? '#DCFCE7' : cmp.status === 'in_progress' ? '#FEF3C7' : '#FEE2E2',
                                  color: cmp.status === 'resolved' ? '#166534' : cmp.status === 'in_progress' ? '#B45309' : '#B91C1C',
                                }}>
                                  {cmp.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Total Revenue Breakdown (Pie Chart) */}
                      {(() => {
                        const paidTotalFromList = adminPaymentsList
                          .filter((p) => String(p.status || '').toLowerCase() === 'paid')
                          .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
                        const pendingTotalFromList = adminPaymentsList
                          .filter((p) => String(p.status || '').toLowerCase() === 'pending')
                          .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
                        const overdueTotalFromList = adminPaymentsList
                          .filter((p) => String(p.status || '').toLowerCase() === 'overdue')
                          .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

                        const collected = adminData?.totalRentCollected !== undefined
                          ? Number(adminData.totalRentCollected)
                          : (adminData?.totalRentCollectedThisMonth !== undefined ? Number(adminData.totalRentCollectedThisMonth) : paidTotalFromList);

                        const pendingFromData = Number(adminData?.pendingDues ?? 0);
                        const pending = pendingTotalFromList > 0 ? pendingTotalFromList : (overdueTotalFromList > 0 ? 0 : pendingFromData);
                        const overdue = overdueTotalFromList;

                        const totalRevenue = collected + pending + overdue;
                        const collectionRate = totalRevenue > 0 ? Math.round((collected / totalRevenue) * 100) : 100;

                        // Slices calculation for solid SVG Pie Chart
                        const cx = 75;
                        const cy = 75;
                        const R = 64;

                        const rawSlices = [
                          { id: 'collected', label: 'Collected Rent', amount: collected, color: '#202020', badgeBg: '#DCFCE7', badgeColor: '#166534' },
                          { id: 'pending', label: 'Pending Dues', amount: pending, color: '#D9B978', badgeBg: '#FEF3C7', badgeColor: '#B45309' },
                          ...(overdue > 0 ? [{ id: 'overdue', label: 'Overdue Dues', amount: overdue, color: '#EF4444', badgeBg: '#FEE2E2', badgeColor: '#B91C1C' }] : [])
                        ];

                        const activeSlices = rawSlices.filter((s) => s.amount > 0);

                        let pieSlices = [];
                        if (activeSlices.length === 1) {
                          pieSlices = [{
                            ...activeSlices[0],
                            percentage: 100,
                            isFullCircle: true,
                          }];
                        } else if (activeSlices.length > 1) {
                          let currentAngle = -Math.PI / 2; // Start at 12 o'clock
                          activeSlices.forEach((slice) => {
                            const fraction = totalRevenue > 0 ? slice.amount / totalRevenue : 0;
                            const sliceAngle = fraction * 2 * Math.PI;
                            const endAngle = currentAngle + sliceAngle;

                            const x1 = cx + R * Math.cos(currentAngle);
                            const y1 = cy + R * Math.sin(currentAngle);
                            const x2 = cx + R * Math.cos(endAngle);
                            const y2 = cy + R * Math.sin(endAngle);

                            const largeArcFlag = fraction > 0.5 ? 1 : 0;
                            const pathData = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${R} ${R} 0 ${largeArcFlag} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;

                            pieSlices.push({
                              ...slice,
                              percentage: Math.round(fraction * 100),
                              pathData,
                              isFullCircle: false,
                            });

                            currentAngle = endAngle;
                          });
                        }

                        // For the legend cards
                        const legendSlices = rawSlices.map((slice) => {
                          const percentage = totalRevenue > 0 ? Math.round((slice.amount / totalRevenue) * 100) : 0;
                          return {
                            ...slice,
                            percentage,
                          };
                        });

                        return (
                          <div style={cardStyle}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                              <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                                <PieChart size={18} color="#202020" />
                                <span>Total Revenue Breakdown</span>
                              </h3>
                              <button
                                type="button"
                                onClick={() => setAdminActiveTab('payments')}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  padding: 0,
                                  color: '#4B5563',
                                  fontSize: '0.8rem',
                                  textDecoration: 'none',
                                  fontWeight: 500,
                                  cursor: 'pointer',
                                }}
                              >
                                View Rent & Fees →
                              </button>
                            </div>

                            {totalRevenue === 0 && collected === 0 && pending === 0 ? (
                              <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#4B5563' }}>
                                <DollarSign size={36} color="#CBD5E1" style={{ margin: '0 auto 0.75rem auto' }} />
                                <div style={{ fontSize: '0.95rem', color: '#202020', fontWeight: 600 }}>No Revenue Records</div>
                                <p style={{ fontSize: '0.8rem', color: '#4B5563', margin: '0.25rem 0 0 0' }}>
                                  No room rent payments or outstanding dues recorded yet.
                                </p>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', flexWrap: 'wrap', gap: '1.5rem' }}>
                                  {/* Solid SVG Pie Chart */}
                                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                                    <svg
                                      viewBox="0 0 150 150"
                                      width="150"
                                      height="150"
                                      style={{ overflow: 'visible', filter: 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.08))' }}
                                    >
                                      {/* Background circle if zero */}
                                      {totalRevenue === 0 && (
                                        <circle cx={cx} cy={cy} r={R} fill="#E5E5E5" />
                                      )}

                                      {/* Single 100% Solid Circle */}
                                      {pieSlices.length === 1 && pieSlices[0].isFullCircle && (
                                        <circle
                                          cx={cx}
                                          cy={cy}
                                          r={R}
                                          fill={pieSlices[0].color}
                                          stroke="#FFFFFF"
                                          strokeWidth="2"
                                          style={{ transition: 'opacity 0.2s ease', cursor: 'pointer' }}
                                        >
                                          <title>{`${pieSlices[0].label}: ₹${pieSlices[0].amount.toLocaleString('en-IN')} (100%)`}</title>
                                        </circle>
                                      )}

                                      {/* Multi-slice Pie Paths */}
                                      {pieSlices.length > 1 && pieSlices.map((slice) => (
                                        <path
                                          key={slice.id}
                                          d={slice.pathData}
                                          fill={slice.color}
                                          stroke="#FFFFFF"
                                          strokeWidth="2"
                                          strokeLinejoin="round"
                                          style={{
                                            transition: 'opacity 0.2s ease, transform 0.2s ease',
                                            cursor: 'pointer',
                                          }}
                                          onMouseEnter={(e) => {
                                            e.currentTarget.style.opacity = '0.85';
                                          }}
                                          onMouseLeave={(e) => {
                                            e.currentTarget.style.opacity = '1';
                                          }}
                                        >
                                          <title>{`${slice.label}: ₹${slice.amount.toLocaleString('en-IN')} (${slice.percentage}%)`}</title>
                                        </path>
                                      ))}
                                    </svg>

                                    {/* Total Summary beneath Pie Chart */}
                                    <div style={{ textAlign: 'center', marginTop: '0.65rem' }}>
                                      <div style={{ fontSize: '0.72rem', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                                        Total Revenue
                                      </div>
                                      <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#202020', fontFamily: 'serif', lineHeight: 1.2, marginTop: '2px' }}>
                                        ₹{totalRevenue >= 100000 ? `${(totalRevenue / 1000).toFixed(1)}k` : totalRevenue.toLocaleString('en-IN')}
                                      </div>
                                      <span style={{ display: 'inline-block', fontSize: '0.7rem', color: '#059669', fontWeight: 600, marginTop: '2px', backgroundColor: '#DCFCE7', padding: '0.1rem 0.5rem', borderRadius: '999px' }}>
                                        {collectionRate}% Collected
                                      </span>
                                    </div>
                                  </div>

                                  {/* Legend & Breakdown Details */}
                                  <div style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                                    {legendSlices.map((slice) => (
                                      <div
                                        key={slice.id}
                                        style={{
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'space-between',
                                          padding: '0.65rem 0.9rem',
                                          borderRadius: '8px',
                                          backgroundColor: '#F9FAFB',
                                          border: '1px solid #E5E5E5',
                                        }}
                                      >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                                          <span
                                            style={{
                                              width: '10px',
                                              height: '10px',
                                              borderRadius: '50%',
                                              backgroundColor: slice.color,
                                              display: 'inline-block',
                                              flexShrink: 0,
                                            }}
                                          />
                                          <div>
                                            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#202020' }}>
                                              {slice.label}
                                            </div>
                                            <div style={{ fontSize: '0.7rem', color: '#4B5563' }}>
                                              {slice.percentage}% of total
                                            </div>
                                          </div>
                                        </div>

                                        <div style={{ textAlign: 'right' }}>
                                          <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#202020', fontFamily: 'serif' }}>
                                            ₹{slice.amount.toLocaleString('en-IN')}
                                          </div>
                                          <span
                                            style={{
                                              fontSize: '0.65rem',
                                              padding: '0.1rem 0.45rem',
                                              borderRadius: '999px',
                                              fontWeight: 600,
                                              backgroundColor: slice.badgeBg,
                                              color: slice.badgeColor,
                                            }}
                                          >
                                            {slice.percentage}%
                                          </span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                {/* Progress Bar / Collection Efficiency */}
                                <div style={{ paddingTop: '0.85rem', borderTop: '1px solid #E5E5E5' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.35rem' }}>
                                    <span style={{ color: '#4B5563', fontWeight: 500 }}>Collection Efficiency</span>
                                    <span style={{ color: '#202020', fontWeight: 700 }}>{collectionRate}% Collected</span>
                                  </div>
                                  <div style={{ width: '100%', height: '7px', borderRadius: '999px', backgroundColor: '#E5E5E5', overflow: 'hidden' }}>
                                    <div
                                      style={{
                                        width: `${Math.min(100, Math.max(0, collectionRate))}%`,
                                        height: '100%',
                                        borderRadius: '999px',
                                        backgroundColor: '#202020',
                                        transition: 'width 0.4s ease',
                                      }}
                                    />
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </>
                )}

                {/* 2. ADMIN RESIDENTS ROSTER & DIRECTORY */}
                {adminActiveTab === 'residents' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {/* Header Card */}
                    <div style={cardStyle}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
                        <div>
                          <h3 style={{ fontSize: '1.25rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            <UserCheck size={20} color="#c9a96e" />
                            <span>Residents Roster & Directory</span>
                          </h3>
                          <p style={{ fontSize: '0.825rem', color: '#4B5563', marginTop: '0.25rem' }}>
                            Real-time hostel residents list, room & bed allocations, contact details, and admission status.
                          </p>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => setResidentsModalOpen(true)}
                            className="btn-secondary"
                            style={{
                              padding: '0.5rem 0.85rem',
                              fontSize: '0.8rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              borderRadius: '8px',
                            }}
                          >
                            <Maximize2 size={14} />
                            <span>Directory Modal</span>
                          </button>
                          <button
                            type="button"
                            onClick={fetchAdminResidents}
                            className="btn-secondary"
                            style={{
                              padding: '0.5rem 0.85rem',
                              fontSize: '0.8rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              borderRadius: '8px',
                            }}
                            title="Refresh residents"
                          >
                            <RefreshCw size={14} className={adminResidentsLoading ? 'animate-spin' : ''} />
                            <span>Refresh</span>
                          </button>
                        </div>
                      </div>

                      {/* Search & Status Filters */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', padding: '0.75rem', backgroundColor: '#F9FAFB', borderRadius: '8px', border: '1px solid #E5E5E5' }}>
                        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: '220px' }}>
                          <Search size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#4B5563' }} />
                          <input
                            type="text"
                            value={adminResidentSearch}
                            onChange={(e) => setAdminResidentSearch(e.target.value)}
                            placeholder="Search by resident name, room, bed, phone..."
                            style={{
                              width: '100%',
                              padding: '0.55rem 0.85rem 0.55rem 2.25rem',
                              backgroundColor: 'rgba(20,20,20,0.8)',
                              border: '1px solid #E5E5E5',
                              borderRadius: '6px',
                              color: '#202020',
                              fontSize: '0.825rem',
                              outline: 'none',
                            }}
                          />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          {['All', 'Active', 'Pending', 'Checked Out'].map((filterTab) => (
                            <button
                              key={filterTab}
                              type="button"
                              onClick={() => setAdminResidentFilter(filterTab)}
                              style={{
                                padding: '0.35rem 0.75rem',
                                borderRadius: '6px',
                                fontSize: '0.75rem',
                                fontWeight: 500,
                                cursor: 'pointer',
                                border: adminResidentFilter === filterTab ? '1px solid rgba(201, 169, 110, 0.5)' : '1px solid rgba(255,255,255,0.08)',
                                backgroundColor: adminResidentFilter === filterTab ? 'rgba(201, 169, 110, 0.15)' : 'rgba(255,255,255,0.03)',
                                color: adminResidentFilter === filterTab ? '#c9a96e' : 'rgba(255,255,255,0.7)',
                              }}
                            >
                              {filterTab}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Residents List */}
                    {adminResidentsLoading ? (
                      <div style={{ ...cardStyle, textAlign: 'center', padding: '3rem 1rem', color: '#4B5563' }}>
                        <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 0.75rem', color: '#c9a96e' }} />
                        <p style={{ fontSize: '0.9rem' }}>Loading residents roster...</p>
                      </div>
                    ) : adminResidentsList.length === 0 ? (
                      <div style={{ ...cardStyle, textAlign: 'center', padding: '3rem 1rem', color: '#4B5563' }}>
                        <Users size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
                        <p style={{ fontSize: '0.95rem', color: '#4B5563' }}>No residents found in database.</p>
                      </div>
                    ) : (() => {
                      const filteredResidents = adminResidentsList.filter((res) => {
                        if (adminResidentFilter !== 'All') {
                          const s = String(res.status || '').toLowerCase();
                          if (adminResidentFilter === 'Active' && s !== 'active') return false;
                          if (adminResidentFilter === 'Pending' && s !== 'pending') return false;
                          if (adminResidentFilter === 'Checked Out' && s !== 'checkedout' && s !== 'checked_out') return false;
                        }
                        if (adminResidentSearch.trim()) {
                          const q = adminResidentSearch.trim().toLowerCase();
                          const name = String(res.name || '').toLowerCase();
                          const rm = String(res.roomNumber || res.roomId?.roomNumber || '').toLowerCase();
                          const bed = String(res.bedNumber || '').toLowerCase();
                          const phone = String(res.phone || '').toLowerCase();
                          const email = String(res.email || '').toLowerCase();
                          if (!name.includes(q) && !rm.includes(q) && !bed.includes(q) && !phone.includes(q) && !email.includes(q)) return false;
                        }
                        return true;
                      });

                      if (filteredResidents.length === 0) {
                        return (
                          <div style={{ ...cardStyle, textAlign: 'center', padding: '3rem 1rem', color: '#4B5563' }}>
                            <Users size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
                            <p style={{ fontSize: '0.95rem', color: '#4B5563' }}>No residents match the selected filter or search.</p>
                          </div>
                        );
                      }

                      return (
                        <div style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
                          <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                              <thead>
                                <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E5E5', color: '#374151', textTransform: 'uppercase', fontSize: '0.72rem', letterSpacing: '0.05em' }}>
                                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '220px' }}>Resident</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '160px', whiteSpace: 'nowrap' }}>Room & Bed</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '150px', whiteSpace: 'nowrap' }}>Contact Info</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '140px' }}>Guardian</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '120px', whiteSpace: 'nowrap' }}>Status</th>
                                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600, verticalAlign: 'middle', textAlign: 'right', minWidth: '180px', whiteSpace: 'nowrap' }}>Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {filteredResidents.map((res, index) => {
                                  const resStatus = String(res.status || 'active').toLowerCase();
                                  const isPending = resStatus === 'pending';
                                  const isCheckedOut = resStatus === 'checkedout' || resStatus === 'checked_out';
                                  const roomNum = res.roomNumber || res.roomId?.roomNumber || '—';
                                  const bedNum = res.bedNumber || '—';

                                  return (
                                    <tr
                                      key={res._id || res.id}
                                      style={{
                                        borderBottom: index === filteredResidents.length - 1 ? 'none' : '1px solid #E5E5E5',
                                        transition: 'background-color 0.15s ease',
                                        backgroundColor: '#FFFFFF',
                                      }}
                                      onMouseEnter={(e) => {
                                        e.currentTarget.style.backgroundColor = '#F9FAFB';
                                      }}
                                      onMouseLeave={(e) => {
                                        e.currentTarget.style.backgroundColor = '#FFFFFF';
                                      }}
                                    >
                                      {/* Resident: Initials Avatar + Full Name + Email */}
                                      <td style={{ padding: '0.85rem 1.25rem', verticalAlign: 'middle' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                          <div
                                            style={{
                                              width: '36px',
                                              height: '36px',
                                              borderRadius: '50%',
                                              backgroundColor: '#F5F5F3',
                                              border: '1px solid #E5E5E5',
                                              color: '#202020',
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'center',
                                              fontSize: '0.9rem',
                                              fontWeight: 700,
                                              flexShrink: 0,
                                            }}
                                          >
                                            {(res.name || 'R').charAt(0).toUpperCase()}
                                          </div>
                                          <div>
                                            <div style={{ fontWeight: 600, color: '#202020', fontSize: '0.875rem' }}>
                                              {res.name}
                                            </div>
                                            {res.email && (
                                              <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>
                                                {res.email}
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      </td>

                                      {/* Room & Bed */}
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#202020', fontWeight: 500, fontSize: '0.825rem' }}>
                                          <BedDouble size={14} color="#6B7280" />
                                          <span>Room {roomNum}</span>
                                          <span style={{ color: '#9CA3AF' }}>•</span>
                                          <span>Bed {bedNum}</span>
                                        </div>
                                      </td>

                                      {/* Contact Phone */}
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', color: '#374151', fontSize: '0.825rem', whiteSpace: 'nowrap' }}>
                                        {res.phone ? (
                                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                                            <span>📞</span>
                                            <span>{res.phone}</span>
                                          </span>
                                        ) : (
                                          <span style={{ color: '#9CA3AF' }}>—</span>
                                        )}
                                      </td>

                                      {/* Guardian */}
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', color: '#374151', fontSize: '0.825rem' }}>
                                        {getAdminGuardianName(res) || '—'}
                                      </td>

                                      {/* Status Badge */}
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                                        <span
                                          style={{
                                            fontSize: '0.7rem',
                                            padding: '0.2rem 0.6rem',
                                            borderRadius: '999px',
                                            fontWeight: 600,
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.04em',
                                            backgroundColor: isPending
                                              ? '#FEF3C7'
                                              : isCheckedOut
                                                ? '#F3F4F6'
                                                : '#DCFCE7',
                                            color: isPending
                                              ? '#B45309'
                                              : isCheckedOut
                                                ? '#4B5563'
                                                : '#166534',
                                            border: isPending
                                              ? '1px solid #FDE68A'
                                              : isCheckedOut
                                                ? '1px solid #E5E7EB'
                                                : '1px solid #BBF7D0',
                                          }}
                                        >
                                          {isPending ? 'Pending' : isCheckedOut ? 'Checked Out' : 'Active'}
                                        </span>
                                      </td>

                                      {/* Actions */}
                                      <td style={{ padding: '0.85rem 1.25rem', verticalAlign: 'middle', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', justifyContent: 'flex-end' }}>
                                          <button
                                            type="button"
                                            onClick={() => setAdminSelectedResident(res)}
                                            style={{
                                              padding: '0.4rem 0.8rem',
                                              borderRadius: '6px',
                                              backgroundColor: '#FFFFFF',
                                              border: '1px solid #E5E5E5',
                                              color: '#202020',
                                              fontSize: '0.78rem',
                                              cursor: 'pointer',
                                              fontWeight: 500,
                                              transition: 'all 0.15s ease',
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.backgroundColor = '#F9FAFB';
                                              e.currentTarget.style.borderColor = '#202020';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.backgroundColor = '#FFFFFF';
                                              e.currentTarget.style.borderColor = '#E5E5E5';
                                            }}
                                          >
                                            View Profile
                                          </button>

                                          {isPending && (
                                            <button
                                              type="button"
                                              onClick={() => handleAdminResidentApprove(res)}
                                              style={{
                                                padding: '0.4rem 0.8rem',
                                                borderRadius: '6px',
                                                backgroundColor: '#DCFCE7',
                                                border: '1px solid #BBF7D0',
                                                color: '#166534',
                                                fontSize: '0.78rem',
                                                cursor: 'pointer',
                                                fontWeight: 600,
                                              }}
                                            >
                                              Approve
                                            </button>
                                          )}

                                          {!isPending && !isCheckedOut && (
                                            <button
                                              type="button"
                                              onClick={() => handleAdminResidentCheckOut(res)}
                                              style={{
                                                padding: '0.4rem 0.8rem',
                                                borderRadius: '6px',
                                                backgroundColor: '#FEE2E2',
                                                border: '1px solid #FECACA',
                                                color: '#DC2626',
                                                fontSize: '0.78rem',
                                                cursor: 'pointer',
                                                fontWeight: 500,
                                              }}
                                            >
                                              Check Out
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
                      );
                    })()}
                  </div>
                )}

                {/* 3. ADMIN ROOMS & BEDS ROSTER */}
                {adminActiveTab === 'rooms' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {/* Header Card */}
                    <div style={cardStyle}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
                        <div>
                          <h3 style={{ fontSize: '1.25rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            <BedDouble size={20} color="#60a5fa" />
                            <span>Rooms & Bed Allocations</span>
                          </h3>
                          <p style={{ fontSize: '0.825rem', color: '#4B5563', marginTop: '0.25rem' }}>
                            Manage hostel room occupancy, bed allocations, room rates, and bed statuses.
                          </p>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => setCreateRoomModalOpen(true)}
                            className="btn-primary"
                            style={{
                              padding: '0.5rem 0.95rem',
                              fontSize: '0.8rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              borderRadius: '8px',
                            }}
                          >
                            <Plus size={15} />
                            <span>Add New Room</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRoomsModalOpen(true)}
                            className="btn-secondary"
                            style={{
                              padding: '0.5rem 0.85rem',
                              fontSize: '0.8rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              borderRadius: '8px',
                            }}
                          >
                            <Maximize2 size={14} />
                            <span>Rooms Directory</span>
                          </button>
                          <button
                            type="button"
                            onClick={fetchAdminRooms}
                            className="btn-secondary"
                            style={{
                              padding: '0.5rem 0.85rem',
                              fontSize: '0.8rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              borderRadius: '8px',
                            }}
                            title="Refresh rooms"
                          >
                            <RefreshCw size={14} className={adminRoomsLoading ? 'animate-spin' : ''} />
                            <span>Refresh</span>
                          </button>
                        </div>
                      </div>

                      {/* Search & Filter Bar */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', padding: '0.75rem', backgroundColor: '#F9FAFB', borderRadius: '8px', border: '1px solid #E5E5E5' }}>
                        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: '220px' }}>
                          <Search size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#4B5563' }} />
                          <input
                            type="text"
                            value={adminRoomSearch}
                            onChange={(e) => setAdminRoomSearch(e.target.value)}
                            placeholder="Search rooms by number, floor, type..."
                            style={{
                              width: '100%',
                              padding: '0.55rem 0.85rem 0.55rem 2.25rem',
                              backgroundColor: 'rgba(20,20,20,0.8)',
                              border: '1px solid #E5E5E5',
                              borderRadius: '6px',
                              color: '#202020',
                              fontSize: '0.825rem',
                              outline: 'none',
                            }}
                          />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          {['All', 'Available', 'Full', 'Maintenance'].map((f) => (
                            <button
                              key={f}
                              type="button"
                              onClick={() => setAdminRoomFilter(f)}
                              style={{
                                padding: '0.35rem 0.75rem',
                                borderRadius: '6px',
                                fontSize: '0.75rem',
                                fontWeight: 500,
                                cursor: 'pointer',
                                border: adminRoomFilter === f ? '1px solid rgba(96, 165, 250, 0.5)' : '1px solid rgba(255,255,255,0.08)',
                                backgroundColor: adminRoomFilter === f ? 'rgba(96, 165, 250, 0.15)' : 'rgba(255,255,255,0.03)',
                                color: adminRoomFilter === f ? '#60a5fa' : 'rgba(255,255,255,0.7)',
                              }}
                            >
                              {f}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Rooms List */}
                    {adminRoomsLoading ? (
                      <div style={{ ...cardStyle, textAlign: 'center', padding: '3rem 1rem', color: '#4B5563' }}>
                        <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 0.75rem', color: '#202020' }} />
                        <p style={{ fontSize: '0.9rem' }}>Loading rooms and beds data...</p>
                      </div>
                    ) : adminRoomsList.length === 0 ? (
                      <div style={{ ...cardStyle, textAlign: 'center', padding: '3rem 1rem', color: '#4B5563' }}>
                        <BedDouble size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
                        <p style={{ fontSize: '0.95rem', color: '#4B5563' }}>No rooms configured yet.</p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {adminRoomsList
                          .filter((rm) => {
                            const cap = rm.capacity || (rm.beds && rm.beds.length) || 1;
                            const occ = (rm.beds || []).filter((b) => b.status === 'occupied').length || rm.occupiedBeds || rm.occupiedCount || 0;
                            if (adminRoomFilter === 'Available' && (occ >= cap || rm.status === 'maintenance')) return false;
                            if (adminRoomFilter === 'Full' && occ < cap) return false;
                            if (adminRoomFilter === 'Maintenance' && rm.status !== 'maintenance') return false;
                            if (adminRoomSearch.trim()) {
                              const q = adminRoomSearch.trim().toLowerCase();
                              const rmNum = String(rm.roomNumber || '').toLowerCase();
                              const floorStr = `floor ${rm.floor || ''}`.toLowerCase();
                              const typeStr = String(rm.type || '').toLowerCase();
                              if (!rmNum.includes(q) && !floorStr.includes(q) && !typeStr.includes(q)) return false;
                            }
                            return true;
                          })
                          .map((rm) => {
                            const cap = rm.capacity || (rm.beds && rm.beds.length) || 1;
                            const occ = (rm.beds || []).filter((b) => b.status === 'occupied').length || rm.occupiedBeds || rm.occupiedCount || 0;
                            const pct = Math.min(100, Math.round((occ / cap) * 100));

                            return (
                              <div
                                key={rm._id || rm.id}
                                style={{
                                  ...cardStyle,
                                  padding: '1.25rem',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '1rem',
                                  borderLeft: rm.status === 'maintenance'
                                    ? '4px solid #ef4444'
                                    : occ >= cap
                                      ? '4px solid #f59e0b'
                                      : '4px solid #34d399',
                                }}
                              >
                                {/* Room Top Row */}
                                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                                    <div
                                      style={{
                                        width: '42px',
                                        height: '42px',
                                        borderRadius: '10px',
                                        backgroundColor: 'rgba(96, 165, 250, 0.15)',
                                        border: '1px solid rgba(96, 165, 250, 0.3)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: '#202020',
                                      }}
                                    >
                                      <BedDouble size={20} />
                                    </div>
                                    <div>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                        <h4 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#202020', margin: 0 }}>
                                          Room {rm.roomNumber}
                                        </h4>
                                        <span style={{ fontSize: '0.72rem', padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: '#F9FAFB', color: '#4B5563', textTransform: 'capitalize' }}>
                                          {rm.type || 'Standard'} • Floor {rm.floor || 1}
                                        </span>
                                      </div>
                                      <div style={{ fontSize: '0.8rem', color: '#374151', fontWeight: 600, marginTop: '0.15rem' }}>
                                        ₹{Number(rm.rentPerBed || 6000).toLocaleString('en-IN')}{' '}
                                        <span style={{ fontSize: '0.72rem', color: '#4B5563', fontWeight: 400 }}>/ mo per bed</span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Occupancy Indicator */}
                                  <div style={{ minWidth: '180px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.35rem' }}>
                                      <span style={{ color: '#4B5563' }}>Occupancy</span>
                                      <span style={{ color: occ >= cap ? '#f59e0b' : '#34d399', fontWeight: 600 }}>
                                        {occ} / {cap} Beds ({pct}%)
                                      </span>
                                    </div>
                                    <div style={{ width: '100%', height: '6px', borderRadius: '999px', backgroundColor: '#F9FAFB', overflow: 'hidden' }}>
                                      <div
                                        style={{
                                          width: `${pct}%`,
                                          height: '100%',
                                          backgroundColor: occ >= cap ? '#f59e0b' : '#34d399',
                                          borderRadius: '999px',
                                          transition: 'width 0.3s ease',
                                        }}
                                      />
                                    </div>
                                  </div>
                                </div>

                                {/* Beds Chips Container */}
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', padding: '0.75rem', backgroundColor: '#F9FAFB', borderRadius: '8px', border: '1px solid #E5E5E5' }}>
                                  {(rm.beds && rm.beds.length > 0) ? (
                                    rm.beds.map((b) => {
                                      const isOcc = b.status === 'occupied';
                                      const isMaint = b.status === 'maintenance';
                                      return (
                                        <div
                                          key={b.bedNumber}
                                          style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.45rem',
                                            padding: '0.4rem 0.75rem',
                                            borderRadius: '6px',
                                            backgroundColor: isOcc
                                              ? 'rgba(96, 165, 250, 0.12)'
                                              : isMaint
                                                ? 'rgba(239, 68, 68, 0.12)'
                                                : 'rgba(52, 211, 153, 0.12)',
                                            border: `1px solid ${isOcc
                                                ? 'rgba(96, 165, 250, 0.3)'
                                                : isMaint
                                                  ? 'rgba(239, 68, 68, 0.3)'
                                                  : 'rgba(52, 211, 153, 0.3)'
                                              }`,
                                            fontSize: '0.78rem',
                                          }}
                                        >
                                          <Bed size={13} color={isOcc ? '#60a5fa' : isMaint ? '#f87171' : '#34d399'} />
                                          <span style={{ fontWeight: 600, color: '#202020' }}>Bed {b.bedNumber}</span>
                                          <span style={{ fontSize: '0.7rem', color: isOcc ? '#93c5fd' : isMaint ? '#fca5a5' : '#86efac' }}>
                                            {isOcc ? `• ${b.occupiedBy?.name || 'Occupied'}` : isMaint ? '• Maintenance' : '• Available'}
                                          </span>
                                        </div>
                                      );
                                    })
                                  ) : (
                                    <div style={{ fontSize: '0.75rem', color: '#4B5563' }}>
                                      No individual beds created yet. Click "Manage Beds" to initialize beds.
                                    </div>
                                  )}
                                </div>

                                {/* Room Action Buttons */}
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', borderTop: '1px solid #E5E5E5', paddingTop: '0.75rem' }}>
                                  {/* Manage Beds Button - EXACTLY matching user screenshot */}
                                  <button
                                    type="button"
                                    onClick={() => setViewingRoomModal(rm)}
                                    style={{
                                      padding: '0.45rem 0.95rem',
                                      borderRadius: '8px',
                                      backgroundColor: 'rgba(96, 165, 250, 0.1)',
                                      border: '1px solid rgba(96, 165, 250, 0.4)',
                                      color: '#202020',
                                      fontSize: '0.825rem',
                                      fontWeight: 600,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '0.45rem',
                                      cursor: 'pointer',
                                      transition: 'all 0.15s ease',
                                    }}
                                  >
                                    <BedDouble size={14} />
                                    <span>Manage Beds &gt;</span>
                                  </button>

                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                    <button
                                      type="button"
                                      onClick={() => setAdminEditingRoom(rm)}
                                      style={{
                                        padding: '0.45rem 0.85rem',
                                        borderRadius: '6px',
                                        backgroundColor: '#F9FAFB',
                                        border: '1px solid #E5E5E5',
                                        color: '#202020',
                                        fontSize: '0.78rem',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.35rem',
                                      }}
                                    >
                                      <Edit3 size={13} />
                                      <span>Edit Room</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleAdminDeleteRoom(rm)}
                                      style={{
                                        padding: '0.45rem 0.85rem',
                                        borderRadius: '6px',
                                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                                        border: '1px solid rgba(239, 68, 68, 0.25)',
                                        color: '#f87171',
                                        fontSize: '0.78rem',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.35rem',
                                      }}
                                    >
                                      <Trash2 size={13} />
                                      <span>Delete</span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                )}

                {/* 4. ADMIN RENT & FEES PAYMENT LEDGER */}
                {adminActiveTab === 'payments' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {/* Header Card */}
                    <div style={cardStyle}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
                        <div>
                          <h3 style={{ fontSize: '1.25rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            <DollarSign size={20} color="#34d399" />
                            <span>Rent & Fee Records</span>
                          </h3>
                          <p style={{ fontSize: '0.825rem', color: '#4B5563', marginTop: '0.25rem' }}>
                            Real-time fee ledger, offline payment recording, dues status, and official receipts.
                          </p>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => {
                              const pendingItem = adminPaymentsList.find(
                                (p) => ['pending', 'overdue'].includes(String(p.status || '').toLowerCase())
                              );
                              if (pendingItem) {
                                setAdminRecordingPayment(pendingItem);
                                setAdminRecordForm({
                                  paymentDate: new Date().toISOString().split('T')[0],
                                  paymentMethod: 'cash',
                                  transactionId: '',
                                });
                              } else {
                                navigate('/payments');
                              }
                            }}
                            className="btn-gold"
                            style={{
                              padding: '0.5rem 0.95rem',
                              fontSize: '0.8rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              fontWeight: 600,
                            }}
                            title="Record or collect resident rent payment"
                          >
                            <CreditCard size={14} />
                            <span>Record / Collect Rent</span>
                          </button>
                          <Link
                            to="/payments"
                            className="btn-secondary"
                            style={{
                              padding: '0.5rem 0.85rem',
                              fontSize: '0.8rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              borderRadius: '8px',
                              textDecoration: 'none',
                            }}
                          >
                            <Maximize2 size={14} />
                            <span>Full Ledger Page</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              fetchAdminPayments();
                              fetchDashboardData();
                            }}
                            className="btn-secondary"
                            style={{
                              padding: '0.5rem 0.85rem',
                              fontSize: '0.8rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              borderRadius: '8px',
                            }}
                            title="Refresh payments"
                          >
                            <RefreshCw size={14} className={adminPaymentsLoading ? 'animate-spin' : ''} />
                            <span>Refresh</span>
                          </button>
                        </div>
                      </div>

                      {/* Summary Metrics */}
                      {(() => {
                        const paidTotal = adminPaymentsList
                          .filter((p) => String(p.status || '').toLowerCase() === 'paid')
                          .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
                        const duesTotal = adminPaymentsList
                          .filter((p) => ['pending', 'overdue'].includes(String(p.status || '').toLowerCase()))
                          .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
                        const collectedAmount = adminData?.totalRentCollected !== undefined
                          ? adminData.totalRentCollected
                          : (adminData?.totalRentCollectedThisMonth !== undefined ? adminData.totalRentCollectedThisMonth : paidTotal);
                        const pendingAmount = adminData?.pendingDues !== undefined ? adminData.pendingDues : duesTotal;

                        return (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem', marginBottom: '1rem' }}>
                            <div style={{ padding: '0.85rem 1rem', borderRadius: '8px', backgroundColor: 'rgba(52, 211, 153, 0.08)', border: '1px solid rgba(52, 211, 153, 0.25)' }}>
                              <div style={{ fontSize: '0.75rem', color: '#34d399', fontWeight: 600, textTransform: 'uppercase' }}>Total Rent Collected</div>
                              <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#202020', marginTop: '0.2rem' }}>
                                ₹{Number(collectedAmount || 0).toLocaleString('en-IN')}
                              </div>
                            </div>
                            <div style={{ padding: '0.85rem 1rem', borderRadius: '8px', backgroundColor: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)' }}>
                              <div style={{ fontSize: '0.75rem', color: '#f87171', fontWeight: 600, textTransform: 'uppercase' }}>Pending Dues</div>
                              <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#202020', marginTop: '0.2rem' }}>
                                ₹{Number(pendingAmount || 0).toLocaleString('en-IN')}
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Search & Status Filters */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', padding: '0.75rem', backgroundColor: '#F9FAFB', borderRadius: '8px', border: '1px solid #E5E5E5' }}>
                        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: '220px' }}>
                          <Search size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#4B5563' }} />
                          <input
                            type="text"
                            value={adminPaymentSearch}
                            onChange={(e) => setAdminPaymentSearch(e.target.value)}
                            placeholder="Search payments by resident name, room, txn ID..."
                            style={{
                              width: '100%',
                              padding: '0.55rem 0.85rem 0.55rem 2.25rem',
                              backgroundColor: 'rgba(20,20,20,0.8)',
                              border: '1px solid #E5E5E5',
                              borderRadius: '6px',
                              color: '#202020',
                              fontSize: '0.825rem',
                              outline: 'none',
                            }}
                          />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          {['All', 'Paid', 'Pending', 'Overdue'].map((s) => {
                            const count = s === 'All'
                              ? adminPaymentsList.length
                              : adminPaymentsList.filter(p => String(p.status || '').toLowerCase() === s.toLowerCase()).length;
                            return (
                              <button
                                key={s}
                                type="button"
                                onClick={() => setAdminPaymentFilter(s)}
                                style={{
                                  padding: '0.35rem 0.75rem',
                                  borderRadius: '6px',
                                  fontSize: '0.75rem',
                                  fontWeight: 500,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                  border: adminPaymentFilter === s ? '1px solid rgba(52, 211, 153, 0.5)' : '1px solid rgba(255,255,255,0.08)',
                                  backgroundColor: adminPaymentFilter === s ? 'rgba(52, 211, 153, 0.15)' : 'rgba(255,255,255,0.03)',
                                  color: adminPaymentFilter === s ? '#34d399' : 'rgba(255,255,255,0.7)',
                                }}
                              >
                                <span>{s}</span>
                                <span style={{ fontSize: '0.7rem', opacity: 0.75 }}>({count})</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Payments List Organised by Paid & Overdue Sections */}
                    {adminPaymentsLoading ? (
                      <div style={{ ...cardStyle, textAlign: 'center', padding: '3rem 1rem', color: '#4B5563' }}>
                        <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 0.75rem', color: '#34d399' }} />
                        <p style={{ fontSize: '0.9rem' }}>Loading payments ledger...</p>
                      </div>
                    ) : adminPaymentsList.length === 0 ? (
                      <div style={{ ...cardStyle, textAlign: 'center', padding: '3rem 1rem', color: '#4B5563' }}>
                        <DollarSign size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
                        <p style={{ fontSize: '0.95rem', color: '#4B5563' }}>No payment records found.</p>
                      </div>
                    ) : (() => {
                      const filteredPayments = adminPaymentsList.filter((p) => {
                        if (adminPaymentSearch.trim()) {
                          const q = adminPaymentSearch.trim().toLowerCase();
                          const resName = String(p.residentId?.name || p.userId?.name || '').toLowerCase();
                          const rmNum = String(p.residentId?.roomId?.roomNumber || p.roomNumber || '').toLowerCase();
                          const txnId = String(p.transactionId || '').toLowerCase();
                          if (!resName.includes(q) && !rmNum.includes(q) && !txnId.includes(q)) return false;
                        }
                        return true;
                      });

                      const overdueList = filteredPayments.filter(p => String(p.status || '').toLowerCase() === 'overdue');
                      const pendingList = filteredPayments.filter(p => String(p.status || '').toLowerCase() === 'pending');
                      const paidList = filteredPayments.filter(p => String(p.status || '').toLowerCase() === 'paid');

                      const overdueSum = overdueList.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
                      const pendingSum = pendingList.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
                      const paidSum = paidList.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);

                      const showOverdue = adminPaymentFilter === 'All' || adminPaymentFilter === 'Overdue';
                      const showPending = adminPaymentFilter === 'All' || adminPaymentFilter === 'Pending';
                      const showPaid = adminPaymentFilter === 'All' || adminPaymentFilter === 'Paid';

                      const renderPaymentTable = (items, emptyTitle, emptySubtitle) => {
                        if (items.length === 0) {
                          return (
                            <div style={{ textAlign: 'center', padding: '2rem 1rem', color: '#4B5563', backgroundColor: '#F9FAFB', borderRadius: '10px' }}>
                              <CheckCircle2 size={26} color="#34d399" style={{ margin: '0 auto 0.4rem', opacity: 0.8 }} />
                              <p style={{ fontSize: '0.9rem', color: '#4B5563', margin: 0, fontWeight: 500 }}>{emptyTitle}</p>
                              {emptySubtitle && (
                                <p style={{ fontSize: '0.8rem', color: '#4B5563', marginTop: '0.2rem' }}>{emptySubtitle}</p>
                              )}
                            </div>
                          );
                        }

                        return (
                          <div style={{ overflowX: 'auto', borderRadius: '12px', border: '1px solid #E5E5E5' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.825rem' }}>
                              <thead>
                                <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E5E5', color: '#374151', textTransform: 'uppercase', fontSize: '0.72rem', letterSpacing: '0.05em' }}>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '180px' }}>Resident & Room</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '140px', whiteSpace: 'nowrap' }}>Due / Cycle</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '110px', whiteSpace: 'nowrap' }}>Amount</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '110px', whiteSpace: 'nowrap' }}>Status</th>
                                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600, verticalAlign: 'middle', textAlign: 'right', minWidth: '130px', whiteSpace: 'nowrap' }}>Action</th>
                                </tr>
                              </thead>
                              <tbody>
                                {items.map((item) => {
                                  const isPaid = String(item.status || '').toLowerCase() === 'paid';
                                  const isOverdue = String(item.status || '').toLowerCase() === 'overdue';
                                  const residentName = item.residentId?.name || item.userId?.name || 'Resident';
                                  const roomName = item.residentId?.roomId?.roomNumber || item.residentId?.bedNumber || item.roomNumber || '101';
                                  const formattedDueDate = item.dueDate ? new Date(item.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '5 Nov 2026';

                                  return (
                                    <tr
                                      key={item._id}
                                      style={{
                                        borderBottom: '1px solid #E5E5E5',
                                        backgroundColor: '#FFFFFF',
                                        transition: 'background-color 0.15s ease',
                                      }}
                                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F9FAFB')}
                                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
                                    >
                                      {/* Resident & Room */}
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle' }}>
                                        <div style={{ fontWeight: 600, color: '#202020', fontSize: '0.88rem' }}>
                                          {residentName}
                                        </div>
                                        <div style={{ fontSize: '0.72rem', color: '#4B5563', fontWeight: 500, marginTop: '0.1rem' }}>
                                          Room {roomName} {item.transactionId ? `• ${item.transactionId}` : ''}
                                        </div>
                                      </td>

                                      {/* Due Date & Billing Month */}
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                                        <div style={{ color: isOverdue ? '#DC2626' : '#202020', fontWeight: isOverdue ? 600 : 500, fontSize: '0.825rem' }}>
                                          {formattedDueDate}
                                        </div>
                                        <div style={{ fontSize: '0.72rem', color: '#6B7280' }}>
                                          Cycle: {item.month || '2026-11'}
                                        </div>
                                      </td>

                                      {/* Amount */}
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                                        <span style={{ fontSize: '1rem', fontWeight: 700, color: '#202020' }}>
                                          ₹{Number(item.amount).toLocaleString('en-IN')}
                                        </span>
                                      </td>

                                      {/* Status */}
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                                        <span
                                          style={{
                                            fontSize: '0.68rem',
                                            fontWeight: 700,
                                            padding: '0.2rem 0.55rem',
                                            borderRadius: '999px',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.04em',
                                            backgroundColor: isPaid
                                              ? '#DCFCE7'
                                              : isOverdue
                                                ? '#FEE2E2'
                                                : '#FEF3C7',
                                            color: isPaid ? '#166534' : isOverdue ? '#DC2626' : '#B45309',
                                            border: isPaid
                                              ? '1px solid #BBF7D0'
                                              : isOverdue
                                                ? '1px solid #FECACA'
                                                : '1px solid #FDE68A',
                                            whiteSpace: 'nowrap',
                                          }}
                                        >
                                          {item.status || 'Pending'}
                                        </span>
                                      </td>

                                      {/* Action */}
                                      <td style={{ padding: '0.85rem 1.25rem', verticalAlign: 'middle', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', justifyContent: 'flex-end' }}>
                                          {isPaid ? (
                                            <button
                                              type="button"
                                              onClick={() => setAdminViewingReceipt(item)}
                                              style={{
                                                padding: '0.35rem 0.75rem',
                                                borderRadius: '6px',
                                                backgroundColor: '#FFFFFF',
                                                color: '#202020',
                                                border: '1px solid #E5E5E5',
                                                fontSize: '0.75rem',
                                                fontWeight: 600,
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '0.35rem',
                                                cursor: 'pointer',
                                                whiteSpace: 'nowrap',
                                                transition: 'all 0.15s ease',
                                              }}
                                              title="View Official Receipt"
                                            >
                                              <FileText size={12} />
                                              <span>Receipt</span>
                                            </button>
                                          ) : (
                                            <>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setAdminRecordingPayment(item);
                                                  setAdminRecordForm({
                                                    paymentDate: new Date().toISOString().split('T')[0],
                                                    paymentMethod: 'cash',
                                                    transactionId: '',
                                                  });
                                                }}
                                                style={{
                                                  padding: '0.35rem 0.85rem',
                                                  borderRadius: '6px',
                                                  backgroundColor: '#c9a96e',
                                                  color: '#141414',
                                                  border: 'none',
                                                  fontSize: '0.75rem',
                                                  fontWeight: 700,
                                                  display: 'inline-flex',
                                                  alignItems: 'center',
                                                  gap: '0.35rem',
                                                  cursor: 'pointer',
                                                  whiteSpace: 'nowrap',
                                                  transition: 'all 0.15s ease',
                                                }}
                                                title="Record Offline Payment"
                                              >
                                                <Check size={12} />
                                                <span>Record</span>
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleResidentRazorpayPay(item)}
                                                disabled={residentPayProcessing}
                                                style={{
                                                  padding: '0.35rem 0.75rem',
                                                  borderRadius: '6px',
                                                  backgroundColor: 'rgba(52, 211, 153, 0.12)',
                                                  border: '1px solid rgba(52, 211, 153, 0.35)',
                                                  color: '#34d399',
                                                  fontSize: '0.75rem',
                                                  fontWeight: 600,
                                                  display: 'inline-flex',
                                                  alignItems: 'center',
                                                  gap: '0.35rem',
                                                  cursor: residentPayProcessing ? 'not-allowed' : 'pointer',
                                                  whiteSpace: 'nowrap',
                                                }}
                                                title="Pay rent online with Razorpay"
                                              >
                                                <CreditCard size={12} />
                                                <span>Pay Online</span>
                                              </button>
                                            </>
                                          )}

                                          <button
                                            type="button"
                                            onClick={() => handleAdminDeletePayment(item)}
                                            style={{
                                              padding: '0.35rem 0.5rem',
                                              borderRadius: '6px',
                                              backgroundColor: 'rgba(239, 68, 68, 0.12)',
                                              border: '1px solid rgba(239, 68, 68, 0.25)',
                                              color: '#f87171',
                                              display: 'inline-flex',
                                              alignItems: 'center',
                                              justifyContent: 'center',
                                              cursor: 'pointer',
                                              transition: 'all 0.15s ease',
                                            }}
                                            title="Delete payment record"
                                          >
                                            <Trash2 size={13} />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        );
                      };

                      return (
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '1.5rem',
                            width: '100%',
                          }}
                        >
                          {/* SECTION 1: OVERDUE RECORDS (ROW 1) */}
                          {showOverdue && (
                            <div style={{ ...cardStyle, borderLeft: '4px solid #ef4444', padding: '1.25rem', width: '100%' }}>
                              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid #E5E5E5' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                  <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                                    <AlertCircle size={18} color="#f87171" />
                                  </div>
                                  <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                      <h4 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#202020', margin: 0 }}>
                                        Overdue Records
                                      </h4>
                                      <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '0.12rem 0.5rem', borderRadius: '999px', backgroundColor: 'rgba(239, 68, 68, 0.2)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                                        {overdueList.length} Overdue
                                      </span>
                                    </div>
                                    <p style={{ fontSize: '0.78rem', color: '#4B5563', margin: '0.1rem 0 0 0' }}>
                                      Unsettled dues past deadline.
                                    </p>
                                  </div>
                                </div>

                                <div style={{ textAlign: 'right' }}>
                                  <div style={{ fontSize: '0.7rem', color: '#f87171', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                                    Due Total
                                  </div>
                                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#202020' }}>
                                    ₹{overdueSum.toLocaleString('en-IN')}
                                  </div>
                                </div>
                              </div>

                              {renderPaymentTable(overdueList, 'No overdue records found', 'All residents are caught up on payments.')}
                            </div>
                          )}

                          {/* SECTION 2: PAID RECORDS (ROW 2) */}
                          {showPaid && (
                            <div style={{ ...cardStyle, borderLeft: '4px solid #10b981', padding: '1.25rem', width: '100%' }}>
                              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid #E5E5E5' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                  <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                                    <CheckCircle2 size={18} color="#34d399" />
                                  </div>
                                  <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                      <h4 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#202020', margin: 0 }}>
                                        Paid Records
                                      </h4>
                                      <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '0.12rem 0.5rem', borderRadius: '999px', backgroundColor: 'rgba(16, 185, 129, 0.2)', color: '#a7f3d0', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                                        {paidList.length} Settled
                                      </span>
                                    </div>
                                    <p style={{ fontSize: '0.78rem', color: '#4B5563', margin: '0.1rem 0 0 0' }}>
                                      Verified successful transactions.
                                    </p>
                                  </div>
                                </div>

                                <div style={{ textAlign: 'right' }}>
                                  <div style={{ fontSize: '0.7rem', color: '#34d399', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                                    Collected
                                  </div>
                                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#202020' }}>
                                    ₹{paidSum.toLocaleString('en-IN')}
                                  </div>
                                </div>
                              </div>

                              {renderPaymentTable(paidList, 'No paid records found', 'No payments matching the current search criteria.')}
                            </div>
                          )}

                          {/* SECTION 3: PENDING INVOICES (if any or filter active) */}
                          {showPending && (pendingList.length > 0 || adminPaymentFilter === 'Pending') && (
                            <div style={{ ...cardStyle, borderLeft: '4px solid #f59e0b', padding: '1.25rem', width: '100%' }}>
                              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid #E5E5E5' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                  <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: 'rgba(245, 158, 11, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                                    <Clock size={18} color="#fbbf24" />
                                  </div>
                                  <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                      <h4 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#202020', margin: 0 }}>
                                        Pending Invoices
                                      </h4>
                                      <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '0.12rem 0.5rem', borderRadius: '999px', backgroundColor: 'rgba(245, 158, 11, 0.2)', color: '#fde68a', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                                        {pendingList.length} Pending
                                      </span>
                                    </div>
                                    <p style={{ fontSize: '0.78rem', color: '#4B5563', margin: '0.1rem 0 0 0' }}>
                                      Current cycle invoices awaiting completion.
                                    </p>
                                  </div>
                                </div>

                                <div style={{ textAlign: 'right' }}>
                                  <div style={{ fontSize: '0.7rem', color: '#fbbf24', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                                    Pending Total
                                  </div>
                                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#202020' }}>
                                    ₹{pendingSum.toLocaleString('en-IN')}
                                  </div>
                                </div>
                              </div>

                              {renderPaymentTable(pendingList, 'No pending invoices found', 'No invoices are currently pending before their due date.')}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* 5. ADMIN MAINTENANCE & COMPLAINTS DESK */}
                {adminActiveTab === 'complaints' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {/* Header Card */}
                    <div style={cardStyle}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
                        <div>
                          <h3 style={{ fontSize: '1.25rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            <Wrench size={20} color="#f59e0b" />
                            <span>Maintenance & Complaints Desk</span>
                          </h3>
                          <p style={{ fontSize: '0.825rem', color: '#4B5563', marginTop: '0.25rem' }}>
                            Track resident maintenance tickets, assign tasks to hostel staff, and monitor resolution.
                          </p>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                          <Link
                            to="/complaints"
                            className="btn-secondary"
                            style={{
                              padding: '0.5rem 0.85rem',
                              fontSize: '0.8rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              borderRadius: '8px',
                              textDecoration: 'none',
                            }}
                          >
                            <Maximize2 size={14} />
                            <span>Complaints Page</span>
                          </Link>
                          <button
                            type="button"
                            onClick={fetchAdminComplaints}
                            className="btn-secondary"
                            style={{
                              padding: '0.5rem 0.85rem',
                              fontSize: '0.8rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              borderRadius: '8px',
                            }}
                            title="Refresh complaints"
                          >
                            <RefreshCw size={14} className={adminComplaintsLoading ? 'animate-spin' : ''} />
                            <span>Refresh</span>
                          </button>
                        </div>
                      </div>

                      {/* Search & Filters */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', padding: '0.75rem', backgroundColor: '#F9FAFB', borderRadius: '8px', border: '1px solid #E5E5E5' }}>
                        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: '220px' }}>
                          <Search size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#4B5563' }} />
                          <input
                            type="text"
                            value={adminComplaintSearch}
                            onChange={(e) => setAdminComplaintSearch(e.target.value)}
                            placeholder="Search by title, description, resident, room..."
                            style={{
                              width: '100%',
                              padding: '0.55rem 0.85rem 0.55rem 2.25rem',
                              backgroundColor: 'rgba(20,20,20,0.8)',
                              border: '1px solid #E5E5E5',
                              borderRadius: '6px',
                              color: '#202020',
                              fontSize: '0.825rem',
                              outline: 'none',
                            }}
                          />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          {['All', 'Pending', 'In Progress', 'Resolved'].map((cTab) => (
                            <button
                              key={cTab}
                              type="button"
                              onClick={() => setAdminComplaintFilter(cTab)}
                              style={{
                                padding: '0.35rem 0.75rem',
                                borderRadius: '6px',
                                fontSize: '0.75rem',
                                fontWeight: 500,
                                cursor: 'pointer',
                                border: adminComplaintFilter === cTab ? '1px solid rgba(245, 158, 11, 0.5)' : '1px solid rgba(255,255,255,0.08)',
                                backgroundColor: adminComplaintFilter === cTab ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255,255,255,0.03)',
                                color: adminComplaintFilter === cTab ? '#f59e0b' : 'rgba(255,255,255,0.7)',
                              }}
                            >
                              {cTab}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Complaints List */}
                    {adminComplaintsLoading ? (
                      <div style={{ ...cardStyle, textAlign: 'center', padding: '3rem 1rem', color: '#4B5563' }}>
                        <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 0.75rem', color: '#f59e0b' }} />
                        <p style={{ fontSize: '0.9rem' }}>Loading complaints tickets...</p>
                      </div>
                    ) : adminComplaintsList.length === 0 ? (
                      <div style={{ ...cardStyle, textAlign: 'center', padding: '3rem 1rem', color: '#4B5563' }}>
                        <Wrench size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
                        <p style={{ fontSize: '0.95rem', color: '#4B5563' }}>No maintenance complaints filed.</p>
                      </div>
                    ) : (() => {
                      const filteredComplaints = adminComplaintsList.filter((c) => {
                        const rawStatus = String(c.status || '').toLowerCase();
                        const normStatus = rawStatus === 'inprogress' || rawStatus === 'in-progress' ? 'in progress' : rawStatus;
                        if (adminComplaintFilter !== 'All') {
                          if (adminComplaintFilter.toLowerCase() !== normStatus) return false;
                        }
                        if (adminComplaintSearch.trim()) {
                          const q = adminComplaintSearch.trim().toLowerCase();
                          const title = String(c.title || '').toLowerCase();
                          const desc = String(c.description || '').toLowerCase();
                          const resName = String(c.residentId?.name || '').toLowerCase();
                          const cat = String(c.category || '').toLowerCase();
                          if (!title.includes(q) && !desc.includes(q) && !resName.includes(q) && !cat.includes(q)) return false;
                        }
                        return true;
                      });

                      if (filteredComplaints.length === 0) {
                        return (
                          <div style={{ ...cardStyle, textAlign: 'center', padding: '3rem 1rem', color: '#4B5563' }}>
                            <Wrench size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
                            <p style={{ fontSize: '0.95rem', color: '#4B5563' }}>No complaints match the selected filter or search.</p>
                          </div>
                        );
                      }

                      return (
                        <div style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
                          <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                              <thead>
                                <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E5E5', color: '#374151', textTransform: 'uppercase', fontSize: '0.72rem', letterSpacing: '0.05em' }}>
                                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '260px' }}>Ticket & Issue</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '150px', whiteSpace: 'nowrap' }}>Resident & Room</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '110px', whiteSpace: 'nowrap' }}>Filed Date</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '130px', whiteSpace: 'nowrap' }}>Status</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '160px', whiteSpace: 'nowrap' }}>Assigned Staff</th>
                                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600, verticalAlign: 'middle', textAlign: 'right', minWidth: '140px', whiteSpace: 'nowrap' }}>Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {filteredComplaints.map((c, index) => {
                                  const rawStatus = String(c.status || 'pending').toLowerCase();
                                  const isPending = rawStatus === 'pending';
                                  const isInProgress = rawStatus === 'inprogress' || rawStatus === 'in-progress';
                                  const isResolved = rawStatus === 'resolved';

                                  const priorityStyle =
                                    c.priority === 'urgent'
                                      ? { bg: '#FEE2E2', color: '#DC2626', border: '#FECACA' }
                                      : c.priority === 'high'
                                        ? { bg: '#FEF3C7', color: '#B45309', border: '#FDE68A' }
                                        : { bg: '#EFF6FF', color: '#2563EB', border: '#BFDBFE' };

                                  const statusStyle = isPending
                                    ? { bg: '#FEF3C7', color: '#B45309', border: '#FDE68A', label: 'Pending' }
                                    : isInProgress
                                      ? { bg: '#DBEAFE', color: '#1D4ED8', border: '#BFDBFE', label: 'In Progress' }
                                      : { bg: '#DCFCE7', color: '#166534', border: '#BBF7D0', label: 'Resolved' };

                                  return (
                                    <tr
                                      key={c._id}
                                      style={{
                                        borderBottom: index === filteredComplaints.length - 1 ? 'none' : '1px solid #E5E5E5',
                                        transition: 'background-color 0.15s ease',
                                        backgroundColor: '#FFFFFF',
                                      }}
                                      onMouseEnter={(e) => {
                                        e.currentTarget.style.backgroundColor = '#F9FAFB';
                                      }}
                                      onMouseLeave={(e) => {
                                        e.currentTarget.style.backgroundColor = '#FFFFFF';
                                      }}
                                    >
                                      {/* Ticket & Issue */}
                                      <td style={{ padding: '0.85rem 1.25rem', verticalAlign: 'middle', maxWidth: '320px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
                                          <span
                                            style={{
                                              fontSize: '0.68rem',
                                              padding: '0.12rem 0.45rem',
                                              borderRadius: '4px',
                                              backgroundColor: '#F5F5F3',
                                              border: '1px solid #E5E5E5',
                                              color: '#374151',
                                              fontWeight: 600,
                                              textTransform: 'capitalize',
                                            }}
                                          >
                                            {c.category || 'General'}
                                          </span>
                                          <span
                                            style={{
                                              fontSize: '0.68rem',
                                              padding: '0.12rem 0.45rem',
                                              borderRadius: '4px',
                                              backgroundColor: priorityStyle.bg,
                                              border: `1px solid ${priorityStyle.border}`,
                                              color: priorityStyle.color,
                                              fontWeight: 700,
                                              textTransform: 'uppercase',
                                            }}
                                          >
                                            {c.priority || 'Normal'}
                                          </span>
                                        </div>
                                        <div style={{ fontWeight: 600, color: '#202020', fontSize: '0.875rem', lineHeight: 1.3 }}>
                                          {c.title}
                                        </div>
                                        {c.description && (
                                          <div
                                            style={{
                                              fontSize: '0.78rem',
                                              color: '#6B7280',
                                              marginTop: '0.2rem',
                                              lineHeight: 1.4,
                                              display: '-webkit-box',
                                              WebkitLineClamp: 2,
                                              WebkitBoxOrient: 'vertical',
                                              overflow: 'hidden',
                                            }}
                                            title={c.description}
                                          >
                                            {c.description}
                                          </div>
                                        )}
                                      </td>

                                      {/* Resident & Room */}
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                                        <div style={{ fontWeight: 600, color: '#202020', fontSize: '0.825rem' }}>
                                          {c.residentId?.name || 'Resident'}
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '0.15rem' }}>
                                          Room {c.residentId?.roomId?.roomNumber || c.roomNumber || '—'}
                                        </div>
                                      </td>

                                      {/* Filed Date */}
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', fontSize: '0.8rem', color: '#4B5563', whiteSpace: 'nowrap' }}>
                                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : 'Recently'}
                                      </td>

                                      {/* Status */}
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                                        <span
                                          style={{
                                            fontSize: '0.7rem',
                                            padding: '0.2rem 0.6rem',
                                            borderRadius: '999px',
                                            fontWeight: 600,
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.04em',
                                            backgroundColor: statusStyle.bg,
                                            border: `1px solid ${statusStyle.border}`,
                                            color: statusStyle.color,
                                          }}
                                        >
                                          {statusStyle.label}
                                        </span>
                                      </td>

                                      {/* Assigned Staff */}
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                                        <select
                                          value={c.assignedTo?._id || c.assignedTo || ''}
                                          onChange={(e) => handleAdminAssignStaff(c._id, e.target.value)}
                                          style={{
                                            padding: '0.35rem 0.65rem',
                                            borderRadius: '6px',
                                            backgroundColor: '#FFFFFF',
                                            border: '1px solid #D1D5DB',
                                            color: '#202020',
                                            fontSize: '0.78rem',
                                            outline: 'none',
                                            cursor: 'pointer',
                                            maxWidth: '140px',
                                          }}
                                        >
                                          <option value="">Unassigned</option>
                                          {adminStaffList.map((st) => (
                                            <option key={st._id} value={st._id}>
                                              {st.name}
                                            </option>
                                          ))}
                                        </select>
                                      </td>

                                      {/* Actions */}
                                      <td style={{ padding: '0.85rem 1.25rem', verticalAlign: 'middle', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', justifyContent: 'flex-end' }}>
                                          {isPending && (
                                            <button
                                              type="button"
                                              onClick={() => handleAdminUpdateComplaint(c, 'inProgress')}
                                              style={{
                                                padding: '0.4rem 0.8rem',
                                                borderRadius: '6px',
                                                backgroundColor: '#DBEAFE',
                                                border: '1px solid #BFDBFE',
                                                color: '#1D4ED8',
                                                fontSize: '0.78rem',
                                                fontWeight: 600,
                                                cursor: 'pointer',
                                              }}
                                            >
                                              Start Work
                                            </button>
                                          )}

                                          {isInProgress && (
                                            <button
                                              type="button"
                                              onClick={() => handleAdminUpdateComplaint(c, 'resolved')}
                                              style={{
                                                padding: '0.4rem 0.8rem',
                                                borderRadius: '6px',
                                                backgroundColor: '#DCFCE7',
                                                border: '1px solid #BBF7D0',
                                                color: '#166534',
                                                fontSize: '0.78rem',
                                                fontWeight: 600,
                                                cursor: 'pointer',
                                              }}
                                            >
                                              Resolve
                                            </button>
                                          )}

                                          {isResolved && (
                                            <button
                                              type="button"
                                              onClick={() => handleAdminUpdateComplaint(c, 'inProgress')}
                                              style={{
                                                padding: '0.4rem 0.8rem',
                                                borderRadius: '6px',
                                                backgroundColor: '#FFFFFF',
                                                border: '1px solid #E5E5E5',
                                                color: '#374151',
                                                fontSize: '0.78rem',
                                                fontWeight: 500,
                                                cursor: 'pointer',
                                                transition: 'all 0.15s ease',
                                              }}
                                              onMouseEnter={(e) => {
                                                e.currentTarget.style.backgroundColor = '#F9FAFB';
                                                e.currentTarget.style.borderColor = '#202020';
                                              }}
                                              onMouseLeave={(e) => {
                                                e.currentTarget.style.backgroundColor = '#FFFFFF';
                                                e.currentTarget.style.borderColor = '#E5E5E5';
                                              }}
                                            >
                                              Reopen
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
                      );
                    })()}
                  </div>
                )}

                {/* 6. ADMIN VISITOR GATE & PRE-REGISTRATION */}
                {adminActiveTab === 'visitors' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {/* Header Card */}
                    <div style={cardStyle}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
                        <div>
                          <h3 style={{ fontSize: '1.25rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            <Users size={20} color="#8b5cf6" />
                            <span>Visitor Gate Pass & Pre-Registration</span>
                          </h3>
                          <p style={{ fontSize: '0.825rem', color: '#4B5563', marginTop: '0.25rem' }}>
                            Review visitor check-in logs, approve resident guest pre-registrations, and manage digital gate passes.
                          </p>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                          <Link
                            to="/visitors"
                            className="btn-secondary"
                            style={{
                              padding: '0.5rem 0.85rem',
                              fontSize: '0.8rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              borderRadius: '8px',
                              textDecoration: 'none',
                            }}
                          >
                            <Maximize2 size={14} />
                            <span>Visitor Gate Console</span>
                          </Link>
                          <button
                            type="button"
                            onClick={fetchAdminVisitors}
                            className="btn-secondary"
                            style={{
                              padding: '0.5rem 0.85rem',
                              fontSize: '0.8rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              borderRadius: '8px',
                            }}
                            title="Refresh visitors"
                          >
                            <RefreshCw size={14} className={adminVisitorsLoading ? 'animate-spin' : ''} />
                            <span>Refresh</span>
                          </button>
                        </div>
                      </div>

                      {/* Search & Filter Bar */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', padding: '0.75rem', backgroundColor: '#F9FAFB', borderRadius: '8px', border: '1px solid #E5E5E5' }}>
                        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: '220px' }}>
                          <Search size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#4B5563' }} />
                          <input
                            type="text"
                            value={adminVisitorSearch}
                            onChange={(e) => setAdminVisitorSearch(e.target.value)}
                            placeholder="Search by visitor name, phone, resident, purpose..."
                            style={{
                              width: '100%',
                              padding: '0.55rem 0.85rem 0.55rem 2.25rem',
                              backgroundColor: 'rgba(20,20,20,0.8)',
                              border: '1px solid #E5E5E5',
                              borderRadius: '6px',
                              color: '#202020',
                              fontSize: '0.825rem',
                              outline: 'none',
                            }}
                          />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          {[
                            { id: 'all', label: 'All Visitors' },
                            { id: 'today', label: "Today's Log" },
                            { id: 'pending', label: 'Pending Approvals' },
                          ].map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setAdminVisitorFilter(t.id)}
                              style={{
                                padding: '0.35rem 0.75rem',
                                borderRadius: '6px',
                                fontSize: '0.75rem',
                                fontWeight: 500,
                                cursor: 'pointer',
                                border: adminVisitorFilter === t.id ? '1px solid rgba(139, 92, 246, 0.5)' : '1px solid rgba(255,255,255,0.08)',
                                backgroundColor: adminVisitorFilter === t.id ? 'rgba(139, 92, 246, 0.15)' : 'rgba(255,255,255,0.03)',
                                color: adminVisitorFilter === t.id ? '#a78bfa' : 'rgba(255,255,255,0.7)',
                              }}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Pending Approvals Callout Banner */}
                    {adminData?.pendingGuestApprovals && adminData.pendingGuestApprovals.length > 0 && (
                      <div
                        style={{
                          backgroundColor: 'rgba(201, 169, 110, 0.08)',
                          border: '1px solid rgba(201, 169, 110, 0.4)',
                          borderRadius: '12px',
                          padding: '1.25rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                          <Bell size={18} color="#c9a96e" />
                          <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: '#202020', margin: 0 }}>
                            Pending Guest Pre-Registration Approvals ({adminData.pendingGuestApprovals.length})
                          </h4>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                          {adminData.pendingGuestApprovals.map((g) => (
                            <div
                              key={g._id}
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.75rem',
                                padding: '0.75rem 1rem',
                                borderRadius: '8px',
                                backgroundColor: 'rgba(20,20,20,0.6)',
                                border: '1px solid rgba(201, 169, 110, 0.2)',
                              }}
                            >
                              <div>
                                <div style={{ fontWeight: 600, color: '#202020', fontSize: '0.9rem' }}>
                                  {g.visitorName}{' '}
                                  <span style={{ fontSize: '0.75rem', color: '#c9a96e', fontWeight: 400 }}>({g.purpose || 'Visit'})</span>
                                </div>
                                <div style={{ fontSize: '0.78rem', color: '#4B5563', marginTop: '0.15rem' }}>
                                  Visiting: {g.residentId?.name || 'Resident'} • ID: {g.idProofType || 'Aadhaar'} ({g.idProofNumber || '—'})
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <button
                                  type="button"
                                  onClick={() => handleAdminApproveVisitor(g)}
                                  style={{
                                    padding: '0.35rem 0.75rem',
                                    borderRadius: '6px',
                                    backgroundColor: 'rgba(52, 211, 153, 0.2)',
                                    border: '1px solid rgba(52, 211, 153, 0.4)',
                                    color: '#34d399',
                                    fontSize: '0.75rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                  }}
                                >
                                  Approve Pass
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAdminRejectVisitor(g)}
                                  style={{
                                    padding: '0.35rem 0.75rem',
                                    borderRadius: '6px',
                                    backgroundColor: 'rgba(239, 68, 68, 0.15)',
                                    border: '1px solid rgba(239, 68, 68, 0.3)',
                                    color: '#f87171',
                                    fontSize: '0.75rem',
                                    cursor: 'pointer',
                                  }}
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Visitors List */}
                    {adminVisitorsLoading ? (
                      <div style={{ ...cardStyle, textAlign: 'center', padding: '3rem 1rem', color: '#4B5563' }}>
                        <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 0.75rem', color: '#8b5cf6' }} />
                        <p style={{ fontSize: '0.9rem' }}>Loading visitor logs...</p>
                      </div>
                    ) : adminVisitorsList.length === 0 ? (
                      <div style={{ ...cardStyle, textAlign: 'center', padding: '3rem 1rem', color: '#4B5563' }}>
                        <Users size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
                        <p style={{ fontSize: '0.95rem', color: '#4B5563' }}>No visitor records found.</p>
                      </div>
                    ) : (() => {
                      const filteredVisitors = adminVisitorsList.filter((v) => {
                        if (adminVisitorFilter === 'pending') {
                          return v.isPreRegistered && v.preRegStatus === 'pending_approval';
                        }
                        if (adminVisitorFilter === 'today') {
                          const todayStr = new Date().toISOString().split('T')[0];
                          const entryStr = v.entryTime ? new Date(v.entryTime).toISOString().split('T')[0] : '';
                          if (entryStr !== todayStr) return false;
                        }
                        if (adminVisitorSearch.trim()) {
                          const q = adminVisitorSearch.trim().toLowerCase();
                          const name = String(v.visitorName || '').toLowerCase();
                          const phone = String(v.phone || v.visitorPhone || '').toLowerCase();
                          const resName = String(v.residentId?.name || '').toLowerCase();
                          const purpose = String(v.purpose || '').toLowerCase();
                          if (!name.includes(q) && !phone.includes(q) && !resName.includes(q) && !purpose.includes(q)) return false;
                        }
                        return true;
                      });

                      if (filteredVisitors.length === 0) {
                        return (
                          <div style={{ ...cardStyle, textAlign: 'center', padding: '3rem 1rem', color: '#4B5563' }}>
                            <Users size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
                            <p style={{ fontSize: '0.95rem', color: '#4B5563' }}>No visitors match the selected filter or search.</p>
                          </div>
                        );
                      }

                      return (
                        <div style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
                          <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                              <thead>
                                <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E5E5', color: '#374151', textTransform: 'uppercase', fontSize: '0.72rem', letterSpacing: '0.05em' }}>
                                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '180px' }}>Visitor</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '110px', whiteSpace: 'nowrap' }}>Purpose</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '150px', whiteSpace: 'nowrap' }}>Visiting Resident</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '170px', whiteSpace: 'nowrap' }}>Contact & ID</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '110px', whiteSpace: 'nowrap' }}>Entry Time</th>
                                  <th style={{ padding: '0.85rem 1rem', fontWeight: 600, verticalAlign: 'middle', minWidth: '130px', whiteSpace: 'nowrap' }}>Status</th>
                                  <th style={{ padding: '0.85rem 1.25rem', fontWeight: 600, verticalAlign: 'middle', textAlign: 'right', minWidth: '140px', whiteSpace: 'nowrap' }}>Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {filteredVisitors.map((vis, index) => {
                                  const isInside = !vis.exitTime && !vis.departureTime;
                                  return (
                                    <tr
                                      key={vis._id}
                                      style={{
                                        borderBottom: index === filteredVisitors.length - 1 ? 'none' : '1px solid #E5E5E5',
                                        transition: 'background-color 0.15s ease',
                                        backgroundColor: '#FFFFFF',
                                      }}
                                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#F9FAFB'; }}
                                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FFFFFF'; }}
                                    >
                                      <td style={{ padding: '0.85rem 1.25rem', verticalAlign: 'middle' }}>
                                        <div style={{ fontWeight: 600, color: '#202020', fontSize: '0.875rem' }}>
                                          {vis.visitorName}
                                        </div>
                                      </td>
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                                        <span style={{ fontSize: '0.72rem', padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: '#F5F5F3', border: '1px solid #E5E5E5', color: '#374151', fontWeight: 500 }}>
                                          {vis.purpose || 'Visit'}
                                        </span>
                                      </td>
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', fontSize: '0.825rem', color: '#202020', fontWeight: 500, whiteSpace: 'nowrap' }}>
                                        {vis.residentId?.name || 'Resident'}
                                      </td>
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', fontSize: '0.8rem', color: '#4B5563', whiteSpace: 'nowrap' }}>
                                        {vis.phone && (
                                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                                            <span>📞</span>
                                            <span>{vis.phone}</span>
                                          </div>
                                        )}
                                        {vis.idProofType && (
                                          <div style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '0.15rem' }}>
                                            🪪 {vis.idProofType}: {vis.idProofNumber || 'Verified'}
                                          </div>
                                        )}
                                      </td>
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', fontSize: '0.8rem', color: '#4B5563', whiteSpace: 'nowrap' }}>
                                        {vis.entryTime ? new Date(vis.entryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                                      </td>
                                      <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                                        <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.6rem', borderRadius: '999px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', backgroundColor: isInside ? '#DCFCE7' : '#F3F4F6', color: isInside ? '#166534' : '#4B5563', border: isInside ? '1px solid #BBF7D0' : '1px solid #E5E7EB' }}>
                                          {isInside ? 'Inside Hostel' : 'Checked Out'}
                                        </span>
                                      </td>
                                      <td style={{ padding: '0.85rem 1.25rem', verticalAlign: 'middle', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                        {isInside ? (
                                          <button
                                            type="button"
                                            onClick={() => handleAdminCheckOutVisitor(vis)}
                                            style={{
                                              padding: '0.4rem 0.8rem',
                                              borderRadius: '6px',
                                              backgroundColor: '#FEE2E2',
                                              border: '1px solid #FECACA',
                                              color: '#DC2626',
                                              fontSize: '0.78rem',
                                              cursor: 'pointer',
                                              fontWeight: 600,
                                            }}
                                          >
                                            Check Out Gate
                                          </button>
                                        ) : (
                                          <span style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>Departed</span>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* ADMIN: TODAY'S MESS MENU */}
                {adminActiveTab === 'menu' && (
                  <div style={cardStyle}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem' }}>
                      <div>
                        <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Utensils size={18} color="#ec4899" />
                          <span>Today's Mess Menu</span>
                          {adminData?.todayMenu?.isVeg && (
                            <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.6rem', borderRadius: '999px', backgroundColor: 'rgba(52, 211, 153, 0.15)', color: '#34d399', fontWeight: 600 }}>
                              🌱 Pure Veg
                            </span>
                          )}
                        </h3>
                        <p style={{ fontSize: '0.8rem', color: '#4B5563', marginTop: '0.2rem' }}>
                          Dining preparations and kitchen meal schedules across breakfast, lunch, snacks, and dinner. Click any meal to view full details.
                        </p>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenWeeklySchedule()}
                          className="btn-secondary"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 1rem', fontSize: '0.825rem', cursor: 'pointer' }}
                        >
                          <Calendar size={15} />
                          <span>Weekly Schedule</span>
                        </button>
                      </div>
                    </div>

                    {adminData?.todayMenu ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
                        {/* Breakfast */}
                        <div
                          onClick={() => handleOpenMenuDetail(adminData.todayMenu)}
                          style={{ padding: '1.25rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', display: 'flex', flexDirection: 'column', gap: '0.75rem', cursor: 'pointer', transition: 'all 0.2s ease' }}
                          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201, 169, 110, 0.4)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', color: '#c9a96e', textTransform: 'uppercase' }}>
                              🍳 Breakfast
                            </span>
                            <span style={{ fontSize: '0.725rem', color: '#4B5563' }}>7:30 AM – 9:30 AM</span>
                          </div>
                          <div style={{ fontSize: '0.925rem', color: '#202020', lineHeight: 1.55 }}>
                            {adminData.todayMenu.breakfast}
                          </div>
                        </div>

                        {/* Lunch */}
                        <div
                          onClick={() => handleOpenMenuDetail(adminData.todayMenu)}
                          style={{ padding: '1.25rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', display: 'flex', flexDirection: 'column', gap: '0.75rem', cursor: 'pointer', transition: 'all 0.2s ease' }}
                          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201, 169, 110, 0.4)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', color: '#202020', textTransform: 'uppercase' }}>
                              🍛 Lunch
                            </span>
                            <span style={{ fontSize: '0.725rem', color: '#4B5563' }}>12:30 PM – 2:30 PM</span>
                          </div>
                          <div style={{ fontSize: '0.925rem', color: '#202020', lineHeight: 1.55 }}>
                            {adminData.todayMenu.lunch}
                          </div>
                        </div>

                        {/* Snacks */}
                        <div
                          onClick={() => handleOpenMenuDetail(adminData.todayMenu)}
                          style={{ padding: '1.25rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', display: 'flex', flexDirection: 'column', gap: '0.75rem', cursor: 'pointer', transition: 'all 0.2s ease' }}
                          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201, 169, 110, 0.4)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', color: '#fbbf24', textTransform: 'uppercase' }}>
                              ☕ Snacks
                            </span>
                            <span style={{ fontSize: '0.725rem', color: '#4B5563' }}>4:30 PM – 6:00 PM</span>
                          </div>
                          <div style={{ fontSize: '0.925rem', color: '#202020', lineHeight: 1.55 }}>
                            {adminData.todayMenu.snacks || 'Tea & Biscuits'}
                          </div>
                        </div>

                        {/* Dinner */}
                        <div
                          onClick={() => handleOpenMenuDetail(adminData.todayMenu)}
                          style={{ padding: '1.25rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', display: 'flex', flexDirection: 'column', gap: '0.75rem', cursor: 'pointer', transition: 'all 0.2s ease' }}
                          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201, 169, 110, 0.4)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', color: '#ec4899', textTransform: 'uppercase' }}>
                              🍲 Dinner
                            </span>
                            <span style={{ fontSize: '0.725rem', color: '#4B5563' }}>7:30 PM – 9:30 PM</span>
                          </div>
                          <div style={{ fontSize: '0.925rem', color: '#202020', lineHeight: 1.55 }}>
                            {adminData.todayMenu.dinner}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '3rem 1.5rem', color: '#4B5563' }}>
                        <Utensils size={40} color="rgba(255,255,255,0.2)" style={{ marginBottom: '1rem' }} />
                        <div style={{ fontSize: '1rem', color: '#202020', fontWeight: 600, marginBottom: '0.35rem' }}>No Menu Published For Today</div>
                        <p style={{ fontSize: '0.85rem', color: '#4B5563', maxWidth: '420px', margin: '0 auto 1.5rem auto' }}>
                          No dining menu has been entered for today's date yet. Daily and weekly menus are scheduled by authorized staff on mess duty.
                        </p>
                        <button
                          type="button"
                          onClick={() => handleOpenWeeklySchedule()}
                          className="btn-secondary"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem 1.25rem', fontSize: '0.85rem', cursor: 'pointer' }}
                        >
                          <Calendar size={15} />
                          <span>View Weekly Schedule</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. ACTIVE ANNOUNCEMENTS */}
                {adminActiveTab === 'announcements' && (
                  <div style={cardStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                      <div>
                        <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Bell size={18} color="#c9a96e" />
                          <span>Active Announcements</span>
                          {unreadNoticesCount > 0 && (
                            <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: 'rgba(201, 169, 110, 0.2)', color: '#374151', fontWeight: 600 }}>
                              {unreadNoticesCount} Unread
                            </span>
                          )}
                        </h3>
                        <p style={{ fontSize: '0.8rem', color: '#4B5563', marginTop: '0.2rem' }}>
                          Official broadcast notices visible to residents and staff members. Click any notice to view details.
                        </p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        {unreadNoticesCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllNoticesRead}
                            className="btn-secondary"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1rem', fontSize: '0.825rem', cursor: 'pointer' }}
                          >
                            <CheckCircle2 size={14} color="#34d399" />
                            <span>Mark All as Read</span>
                          </button>
                        )}
                        <Link to="/notices" className="btn-gold" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none', padding: '0.55rem 1.1rem', fontSize: '0.85rem' }}>
                          <Plus size={16} />
                          <span>Manage & Create Notices</span>
                        </Link>
                      </div>
                    </div>

                    {(!adminData?.notices || adminData.notices.length === 0) ? (
                      <div style={{ textAlign: 'center', padding: '3rem 1.5rem', color: '#4B5563' }}>
                        <Bell size={40} color="rgba(255,255,255,0.2)" style={{ marginBottom: '1rem' }} />
                        <div style={{ fontSize: '1rem', color: '#202020', fontWeight: 600, marginBottom: '0.35rem' }}>No Active Announcements</div>
                        <p style={{ fontSize: '0.85rem', color: '#4B5563', maxWidth: '400px', margin: '0 auto 1.5rem auto' }}>
                          There are currently no active public announcements published for residents or staff.
                        </p>
                        <Link
                          to="/notices"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            textDecoration: 'none',
                            padding: '0.65rem 1.25rem',
                            fontSize: '0.85rem',
                            backgroundColor: '#F9FAFB',
                            border: '1px solid #E5E5E5',
                            borderRadius: '8px',
                            color: '#202020',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          <Plus size={15} />
                          <span>Publish First Notice</span>
                        </Link>
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                        {adminData.notices.map((n) => {
                          const read = isNoticeRead(n);
                          return (
                            <div
                              key={n._id}
                              onClick={() => handleOpenNoticeDetail(n)}
                              style={{
                                padding: '1.25rem',
                                borderRadius: '10px',
                                backgroundColor: read ? 'rgba(255,255,255,0.02)' : 'rgba(201, 169, 110, 0.05)',
                                border: read ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(201, 169, 110, 0.35)',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = 'rgba(201, 169, 110, 0.5)';
                                e.currentTarget.style.transform = 'translateY(-2px)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = read ? 'rgba(255,255,255,0.06)' : 'rgba(201, 169, 110, 0.35)';
                                e.currentTarget.style.transform = 'translateY(0)';
                              }}
                            >
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                    <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.6rem', borderRadius: '999px', backgroundColor: n.isImportant ? 'rgba(239,68,68,0.2)' : 'rgba(201,169,110,0.15)', color: n.isImportant ? '#f87171' : '#c9a96e', textTransform: 'capitalize', fontWeight: 600 }}>
                                      {n.category || 'General'}
                                    </span>
                                    {n.isImportant && (
                                      <span style={{ fontSize: '0.7rem', color: '#f87171', fontWeight: 600 }}>Important</span>
                                    )}
                                    {(n.visitorId || (n.title && n.title.includes('Guest Pre-Registration'))) && (
                                      <span style={{ fontSize: '0.68rem', padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', fontWeight: 700 }}>
                                        🪪 Guest Approval Request
                                      </span>
                                    )}
                                  </div>
                                  <span
                                    style={{
                                      fontSize: '0.68rem',
                                      padding: '0.15rem 0.55rem',
                                      borderRadius: '999px',
                                      fontWeight: 600,
                                      backgroundColor: read ? 'rgba(255,255,255,0.06)' : 'rgba(201, 169, 110, 0.25)',
                                      color: read ? 'rgba(255,255,255,0.45)' : '#c9a96e',
                                    }}
                                  >
                                    {read ? '✓ Viewed' : '● Unread'}
                                  </span>
                                </div>
                                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#202020', marginBottom: '0.4rem' }}>{n.title}</div>
                                <p style={{ fontSize: '0.825rem', color: '#4B5563', lineHeight: 1.55 }}>
                                  {n.content || n.description || ''}
                                </p>
                              </div>
                              <div style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #E5E5E5', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.725rem', color: '#4B5563' }}>
                                <span>{n.createdAt ? new Date(n.createdAt).toLocaleDateString('en-IN') : ''}</span>
                                <span style={{ color: '#c9a96e', fontWeight: 500 }}>Click to View Details →</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* 3. HOSTEL REPORTS & ANALYTICS */}
                {adminActiveTab === 'reports' && (
                  <div style={cardStyle}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem' }}>
                      <div>
                        <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Download size={18} color="#c9a96e" />
                          <span>Hostel Reports & Analytics (CSV Export)</span>
                        </h3>
                        <p style={{ fontSize: '0.825rem', color: '#4B5563', marginTop: '0.2rem' }}>
                          Generate and download real-time operational data spreadsheets for financial reconciliation, occupancy audits, and maintenance reporting.
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
                      {/* Dues Report Card */}
                      <div style={{ padding: '1.25rem', borderRadius: '8px', backgroundColor: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                            <DollarSign size={20} color="#f87171" />
                            <div style={{ fontWeight: 600, fontSize: '0.95rem', color: '#202020' }}>Outstanding Dues Report</div>
                          </div>
                          <p style={{ fontSize: '0.775rem', color: '#4B5563', lineHeight: 1.5, marginBottom: '1rem' }}>
                            Exports resident names, room/bed numbers, outstanding balance, overdue invoice dates, and emergency contact details.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadReport('dues')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.5rem',
                            padding: '0.65rem 1.25rem',
                            fontSize: '0.85rem',
                            width: '100%',
                            backgroundColor: 'rgba(239, 68, 68, 0.1)',
                            border: '1px solid rgba(239, 68, 68, 0.25)',
                            borderRadius: '8px',
                            color: '#202020',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          <Download size={15} color="#f87171" />
                          <span>Export Dues CSV</span>
                        </button>
                      </div>

                      {/* Occupancy Report Card */}
                      <div style={{ padding: '1.25rem', borderRadius: '8px', backgroundColor: 'rgba(96, 165, 250, 0.05)', border: '1px solid rgba(96, 165, 250, 0.2)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                            <Home size={20} color="#60a5fa" />
                            <div style={{ fontWeight: 600, fontSize: '0.95rem', color: '#202020' }}>Hostel Occupancy Report</div>
                          </div>
                          <p style={{ fontSize: '0.775rem', color: '#4B5563', lineHeight: 1.5, marginBottom: '1rem' }}>
                            Breakdown of room types, bed capacities, occupied vs available beds, current tenants, and vacancy rates.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadReport('occupancy')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.5rem',
                            padding: '0.65rem 1.25rem',
                            fontSize: '0.85rem',
                            width: '100%',
                            backgroundColor: 'rgba(96, 165, 250, 0.1)',
                            border: '1px solid rgba(96, 165, 250, 0.25)',
                            borderRadius: '8px',
                            color: '#202020',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          <Download size={15} color="#60a5fa" />
                          <span>Export Occupancy CSV</span>
                        </button>
                      </div>

                      {/* Complaints Report Card */}
                      <div style={{ padding: '1.25rem', borderRadius: '8px', backgroundColor: 'rgba(245, 158, 11, 0.05)', border: '1px solid rgba(245, 158, 11, 0.2)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                            <Wrench size={20} color="#fbbf24" />
                            <div style={{ fontWeight: 600, fontSize: '0.95rem', color: '#202020' }}>Maintenance & Complaints</div>
                          </div>
                          <p style={{ fontSize: '0.775rem', color: '#4B5563', lineHeight: 1.5, marginBottom: '1rem' }}>
                            Full maintenance tickets log, category breakdown, assigned staff member, resolution status, and turnaround times.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadReport('complaints')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.5rem',
                            padding: '0.65rem 1.25rem',
                            fontSize: '0.85rem',
                            width: '100%',
                            backgroundColor: 'rgba(245, 158, 11, 0.1)',
                            border: '1px solid rgba(245, 158, 11, 0.25)',
                            borderRadius: '8px',
                            color: '#202020',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          <Download size={15} color="#fbbf24" />
                          <span>Export Complaints CSV</span>
                        </button>
                      </div>
                    </div>

                    <div style={{ padding: '1rem 1.25rem', borderRadius: '8px', backgroundColor: 'rgba(201, 169, 110, 0.05)', border: '1px solid rgba(201, 169, 110, 0.15)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <ShieldCheck size={20} color="#c9a96e" style={{ flexShrink: 0 }} />
                      <div style={{ fontSize: '0.8rem', color: '#4B5563' }}>
                        All generated CSV reports stream direct from the MongoDB database with real-time audit consistency, suitable for external accounting spreadsheets and management review.
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. HOSTEL ACCOUNTS AND ROLE MANAGEMENT */}
                {adminActiveTab === 'accounts' && (
                  <>
                    {/* Hostel Accounts & User Management Table */}
                    <div style={cardStyle}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem' }}>
                        <div>
                          <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Users size={18} color="#c9a96e" />
                            <span>Hostel Accounts & Role Management</span>
                          </h3>
                          <p style={{ fontSize: '0.8rem', color: '#4B5563', marginTop: '0.2rem' }}>
                            Create staff/resident profiles, reset passwords, toggle access, and manage mess duties.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handleOpenCreateUser}
                          className="btn-gold"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.2rem', fontSize: '0.85rem' }}
                        >
                          <Plus size={16} />
                          <span>Add Staff / Resident</span>
                        </button>
                      </div>

                      {/* Filter & Search Bar */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {['All', 'Admin', 'Staff', 'Resident'].map((r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => setUserRoleFilter(r)}
                              style={{
                                padding: '0.4rem 0.85rem',
                                borderRadius: '999px',
                                fontSize: '0.8rem',
                                fontWeight: 500,
                                border: '1px solid',
                                borderColor: userRoleFilter === r ? '#c9a96e' : 'rgba(255,255,255,0.1)',
                                backgroundColor: userRoleFilter === r ? 'rgba(201, 169, 110, 0.15)' : 'transparent',
                                color: userRoleFilter === r ? '#c9a96e' : 'rgba(255,255,255,0.7)',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              {r} {r === 'All' ? `(${userList.length})` : `(${userList.filter(u => u.role === r.toLowerCase()).length})`}
                            </button>
                          ))}
                        </div>

                        <div style={{ position: 'relative', minWidth: '240px' }}>
                          <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#4B5563' }} />
                          <input
                            type="text"
                            value={userSearchQuery}
                            onChange={(e) => setUserSearchQuery(e.target.value)}
                            placeholder="Search by name, email or phone..."
                            style={{
                              width: '100%',
                              padding: '0.45rem 0.75rem 0.45rem 2.25rem',
                              borderRadius: '8px',
                              backgroundColor: '#F9FAFB',
                              border: '1px solid #E5E5E5',
                              color: '#202020',
                              fontSize: '0.85rem',
                              outline: 'none',
                            }}
                          />
                        </div>
                      </div>

                      {/* User List Table */}
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                          <thead>
                            <tr style={{ borderBottom: '1px solid #E5E5E5', color: '#4B5563' }}>
                              <th style={{ padding: '0.75rem' }}>User</th>
                              <th style={{ padding: '0.75rem' }}>Role</th>
                              <th style={{ padding: '0.75rem' }}>Contact</th>
                              <th style={{ padding: '0.75rem' }}>Mess Duty</th>
                              <th style={{ padding: '0.75rem' }}>Status</th>
                              <th style={{ padding: '0.75rem', textAlign: 'right' }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredUsers.length === 0 ? (
                              <tr>
                                <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#4B5563' }}>
                                  No accounts found matching your filter.
                                </td>
                              </tr>
                            ) : (
                              filteredUsers.map((u) => {
                                const isSelf = user?._id === u._id || user?.id === u._id;
                                return (
                                  <tr
                                    key={u._id}
                                    style={{
                                      borderBottom: '1px solid #E5E5E5',
                                      transition: 'background 0.15s ease',
                                    }}
                                  >
                                    <td style={{ padding: '0.75rem' }}>
                                      <div style={{ fontWeight: 600, color: '#202020' }}>{u.name} {isSelf && <span style={{ fontSize: '0.7rem', color: '#c9a96e' }}>(You)</span>}</div>
                                      <div style={{ fontSize: '0.75rem', color: '#4B5563' }}>{u.email}</div>
                                    </td>
                                    <td style={{ padding: '0.75rem' }}>
                                      <span
                                        style={{
                                          display: 'inline-block',
                                          padding: '0.2rem 0.6rem',
                                          borderRadius: '999px',
                                          fontSize: '0.75rem',
                                          fontWeight: 500,
                                          textTransform: 'capitalize',
                                          backgroundColor:
                                            u.role === 'admin'
                                              ? 'rgba(201, 169, 110, 0.2)'
                                              : u.role === 'staff'
                                                ? 'rgba(96, 165, 250, 0.2)'
                                                : 'rgba(52, 211, 153, 0.2)',
                                          color:
                                            u.role === 'admin'
                                              ? '#c9a96e'
                                              : u.role === 'staff'
                                                ? '#93c5fd'
                                                : '#6ee7b7',
                                        }}
                                      >
                                        {u.role}
                                      </span>
                                    </td>
                                    <td style={{ padding: '0.75rem', color: '#4B5563' }}>
                                      <div>{u.phone || '—'}</div>
                                      {u.address && <div style={{ fontSize: '0.7rem', color: '#4B5563' }}>{u.address}</div>}
                                    </td>
                                    <td style={{ padding: '0.75rem' }}>
                                      {u.role === 'staff' ? (
                                        <span
                                          style={{
                                            fontSize: '0.75rem',
                                            color: u.messDuty ? '#34d399' : 'rgba(255,255,255,0.4)',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.3rem',
                                          }}
                                        >
                                          {u.messDuty ? <CheckCircle size={13} /> : <X size={13} />}
                                          {u.messDuty ? 'Assigned' : 'None'}
                                        </span>
                                      ) : (
                                        <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.75rem' }}>N/A</span>
                                      )}
                                    </td>
                                    <td style={{ padding: '0.75rem' }}>
                                      <span
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '0.35rem',
                                          fontSize: '0.75rem',
                                          color: u.isActive !== false ? '#34d399' : '#f87171',
                                        }}
                                      >
                                        <span
                                          style={{
                                            width: '6px',
                                            height: '6px',
                                            borderRadius: '50%',
                                            backgroundColor: u.isActive !== false ? '#34d399' : '#f87171',
                                          }}
                                        />
                                        {u.isActive !== false ? 'Active' : 'Inactive'}
                                      </span>
                                    </td>
                                    <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                        <button
                                          type="button"
                                          onClick={() => handleOpenEditUser(u)}
                                          title="Edit User"
                                          style={{
                                            padding: '0.35rem 0.6rem',
                                            borderRadius: '6px',
                                            backgroundColor: '#F9FAFB',
                                            border: '1px solid #E5E5E5',
                                            color: '#202020',
                                            cursor: 'pointer',
                                          }}
                                        >
                                          <Edit size={13} />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleResetUserPassword(u)}
                                          title="Reset Password (Generates Temp Password)"
                                          style={{
                                            padding: '0.35rem 0.6rem',
                                            borderRadius: '6px',
                                            backgroundColor: 'rgba(201, 169, 110, 0.1)',
                                            border: '1px solid rgba(201, 169, 110, 0.25)',
                                            color: '#c9a96e',
                                            cursor: 'pointer',
                                          }}
                                        >
                                          <Key size={13} />
                                        </button>
                                        {!isSelf && (
                                          <>
                                            <button
                                              type="button"
                                              onClick={() => handleToggleUserActive(u)}
                                              title={u.isActive !== false ? 'Deactivate User' : 'Activate User'}
                                              style={{
                                                padding: '0.35rem 0.6rem',
                                                borderRadius: '6px',
                                                backgroundColor: u.isActive !== false ? 'rgba(239, 68, 68, 0.1)' : 'rgba(52, 211, 153, 0.1)',
                                                border: `1px solid ${u.isActive !== false ? 'rgba(239, 68, 68, 0.25)' : 'rgba(52, 211, 153, 0.25)'}`,
                                                color: u.isActive !== false ? '#f87171' : '#34d399',
                                                cursor: 'pointer',
                                              }}
                                            >
                                              {u.isActive !== false ? <UserX size={13} /> : <Check size={13} />}
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteUser(u)}
                                              title="Delete User"
                                              style={{
                                                padding: '0.35rem 0.6rem',
                                                borderRadius: '6px',
                                                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                                                border: '1px solid rgba(239, 68, 68, 0.25)',
                                                color: '#f87171',
                                                cursor: 'pointer',
                                              }}
                                            >
                                              <Trash2 size={13} />
                                            </button>
                                          </>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* System Audit Trail (Activity History) */}
                    <div style={cardStyle}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                        <div>
                          <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <ShieldCheck size={18} color="#c9a96e" />
                            <span>Hostel Activity Audit Trail</span>
                          </h3>
                          <p style={{ fontSize: '0.8rem', color: '#4B5563', marginTop: '0.2rem' }}>
                            Tamper-evident logs of administrative actions, bed moves, payments, and role changes.
                          </p>
                        </div>
                        {auditLogs.length > 0 && (
                          <button
                            type="button"
                            onClick={handleClearAuditTrail}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.45rem',
                              padding: '0.5rem 0.9rem',
                              borderRadius: '8px',
                              backgroundColor: 'rgba(239, 68, 68, 0.12)',
                              border: '1px solid rgba(239, 68, 68, 0.3)',
                              color: '#f87171',
                              fontSize: '0.8rem',
                              fontWeight: 500,
                              cursor: 'pointer',
                              transition: 'all 0.2s ease',
                            }}
                            title="Delete all audit logs in trail"
                          >
                            <Trash2 size={14} />
                            <span>Delete Audit Trail</span>
                          </button>
                        )}
                      </div>

                      {auditLogs.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '2rem 1rem', color: '#4B5563', fontSize: '0.85rem' }}>
                          No audit logs recorded yet.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                          {auditLogs.slice(0, 15).map((log) => (
                            <div
                              key={log._id}
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.75rem',
                                padding: '0.75rem 1rem',
                                borderRadius: '8px',
                                backgroundColor: '#F9FAFB',
                                border: '1px solid #E5E5E5',
                                fontSize: '0.825rem',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <span
                                  style={{
                                    padding: '0.2rem 0.55rem',
                                    borderRadius: '4px',
                                    backgroundColor: 'rgba(201, 169, 110, 0.15)',
                                    color: '#c9a96e',
                                    fontWeight: 600,
                                    fontSize: '0.7rem',
                                    letterSpacing: '0.04em',
                                  }}
                                >
                                  {log.action}
                                </span>
                                <div>
                                  <span style={{ color: '#202020', fontWeight: 500 }}>
                                    {log.performedBy?.name || 'Admin'}
                                  </span>
                                  <span style={{ color: '#4B5563', marginLeft: '0.4rem' }}>
                                    ({log.entityType})
                                  </span>
                                  {log.details && (
                                    <div style={{ color: '#4B5563', fontSize: '0.75rem', marginTop: '0.15rem' }}>
                                      {typeof log.details === 'string'
                                        ? log.details
                                        : typeof log.details === 'object'
                                          ? Object.entries(log.details)
                                            .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
                                            .join(' • ')
                                          : String(log.details)}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <div style={{ color: '#4B5563', fontSize: '0.75rem' }}>
                                  {log.createdAt ? new Date(log.createdAt).toLocaleString('en-IN') : ''}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAuditLog(log._id)}
                                  title="Delete this audit log"
                                  style={{
                                    padding: '0.35rem 0.55rem',
                                    borderRadius: '6px',
                                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                                    border: '1px solid rgba(239, 68, 68, 0.25)',
                                    color: '#f87171',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'all 0.15s ease',
                                  }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* 2. STAFF DASHBOARD VIEW (/staff/dashboard)                */}
        {/* ========================================================= */}
        {isStaff && (
          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'stretch', width: '100%', minHeight: 'calc(100vh - 70px)' }}>
            {/* Left Sidebar (Charcoal Black #202020) */}
            <div
              className="dashboard-forest-sidebar"
              style={{
                flex: '0 0 260px',
                width: '260px',
                maxWidth: '280px',
                minWidth: '240px',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem',
                backgroundColor: '#202020',
                borderRight: '1px solid #3D3D3D',
                borderTop: 'none',
                borderBottom: 'none',
                borderLeft: 'none',
                borderRadius: 0,
                padding: '1.25rem 0.85rem',
                position: 'sticky',
                top: '70px',
                height: 'calc(100vh - 70px)',
                overflowY: 'auto',
                scrollbarWidth: 'none',
              }}
            >
              {[
                {
                  id: 'overview',
                  label: 'Dashboard',
                  description: 'Operations summary, stats & duty status',
                  icon: <LayoutDashboard size={18} />,
                },
                {
                  id: 'tasks',
                  label: 'Maintenance',
                  description: 'Repair queue & resolution actions',
                  icon: <Wrench size={18} />,
                },
                {
                  id: 'visitors',
                  label: 'Visitors',
                  description: 'Campus entries, passes & checkouts',
                  icon: <Users size={18} />,
                },
                {
                  id: 'menu',
                  label: "Mess Menu",
                  description: 'Breakfast, lunch, snacks & dinner',
                  icon: <Utensils size={18} />,
                },
                {
                  id: 'notices',
                  label: 'Notices',
                  description: 'Campus circulars & announcements',
                  icon: <Bell size={18} />,
                },
              ].map((item) => {
                const isActive = staffActiveTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStaffActiveTab(item.id)}
                    className={isActive ? 'active-sidebar-tab' : ''}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      padding: '0.65rem 0.85rem',
                      borderRadius: '8px',
                      border: '1px solid transparent',
                      backgroundColor: isActive ? '#333333' : 'transparent',
                      color: isActive ? '#FFFFFF' : '#A3A3A3',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = '#292929';
                        e.currentTarget.style.color = '#FFFFFF';
                        const svgs = e.currentTarget.querySelectorAll('svg');
                        svgs.forEach(s => s.style.color = '#FFFFFF');
                        const labels = e.currentTarget.querySelectorAll('div');
                        labels.forEach(l => l.style.color = '#FFFFFF');
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.color = '#A3A3A3';
                        const svgs = e.currentTarget.querySelectorAll('svg');
                        svgs.forEach(s => s.style.color = '#A3A3A3');
                        const labels = e.currentTarget.querySelectorAll('div');
                        labels.forEach(l => l.style.color = '#A3A3A3');
                      }
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ color: isActive ? '#FFFFFF' : '#A3A3A3', display: 'flex', alignItems: 'center' }}>
                        {item.icon}
                      </div>
                      <div>
                        <div style={{ fontSize: '0.865rem', fontWeight: isActive ? 600 : 500, color: isActive ? '#FFFFFF' : '#A3A3A3' }}>
                          {item.label}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Main Content Area */}
            <div style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2rem', padding: '1.75rem 2.25rem', backgroundColor: '#F5F5F3' }}>
              <div id="staff-content-panel" className="dashboard-content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* 0. STAFF DASHBOARD OVERVIEW */}
                {staffActiveTab === 'overview' && (
                  <>
                    {/* Welcome Header */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                      <div>
                        <h1 className="font-serif" style={{ fontSize: 'clamp(2rem, 3.5vw, 2.75rem)', color: '#202020', fontWeight: 600 }}>
                          Welcome back, <span>{user?.name || 'Staff Member'}</span>
                        </h1>
                        <p style={{ color: '#4B5563', fontSize: '0.95rem' }}>
                          Your active maintenance assignments, today’s visitor arrivals, and daily hostel logistics.
                        </p>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <button
                          onClick={fetchDashboardData}
                          className="btn-secondary"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.65rem 1.25rem',
                            fontSize: '0.85rem',
                            cursor: 'pointer',
                            backgroundcolor: '#202020',
                            color: '#202020',
                            border: '1px solid #E8E5DC',
                            borderRadius: '9999px',
                            fontWeight: 600,
                          }}
                        >
                          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                          <span>Refresh Stats</span>
                        </button>
                      </div>
                    </div>

                    {/* Top Stat Tiles for Staff */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
                      {statTile('Assigned Complaints', (staffData?.assignedComplaints?.length ?? 0), <Wrench size={24} color="#202020" />, '#244B3B', 'Pending or In-Progress', () => setStaffActiveTab('tasks'))}
                      {statTile('Resolved Today', staffData?.resolvedToday ?? 0, <CheckCircle2 size={24} color="#47745C" />, '#47745C', 'Resolved by you today')}
                      {statTile('Today Visitors at Gate', staffData?.todayVisitors?.length ?? 0, <Users size={24} color="#202020" />, '#244B3B', 'Gate entry log', () => setStaffActiveTab('visitors'))}
                      {statTile('Mess Duty Status', staffData?.messDuty ? 'Active' : 'Not Assigned', <Utensils size={24} color="#D9B978" />, '#D9B978', staffData?.messDuty ? 'Authorized to update menu' : 'Read-only menu', () => setStaffActiveTab('menu'))}
                    </div>

                    {/* Staff Overview 2-Column Row */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
                      {/* Left: Quick Tasks Summary */}
                      <div style={cardStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                          <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                            <Wrench size={18} color="#D9B978" />
                            <span>My Maintenance Queue</span>
                          </h3>
                          <button
                            type="button"
                            onClick={() => setStaffActiveTab('tasks')}
                            style={{ background: 'none', border: 'none', color: '#4B5563', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 500 }}
                          >
                            View All Tasks →
                          </button>
                        </div>

                        {(!staffData?.assignedComplaints || staffData.assignedComplaints.length === 0) ? (
                          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#4B5563' }}>
                            <CheckCircle size={36} color="#10B981" style={{ margin: '0 auto 0.75rem auto' }} />
                            <div style={{ fontSize: '0.95rem', color: '#202020', fontWeight: 600 }}>All Caught Up!</div>
                            <p style={{ fontSize: '0.8rem', color: '#4B5563', margin: '0.25rem 0 0 0' }}>No pending repair tasks assigned to you.</p>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            {staffData.assignedComplaints.slice(0, 3).map((cmp) => (
                              <div
                                key={cmp._id}
                                style={{
                                  padding: '0.85rem 1rem',
                                  borderRadius: '8px',
                                  backgroundColor: '#F5F3EE',
                                  border: '1px solid #E8E5DC',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: '0.75rem',
                                }}
                              >
                                <div>
                                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#202020' }}>{cmp.title}</div>
                                  <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.15rem' }}>
                                    Room {cmp.residentId?.roomId?.roomNumber || cmp.roomNumber || '—'} • {cmp.residentId?.name || 'Resident'}
                                  </div>
                                </div>
                                <span
                                  style={{
                                    fontSize: '0.7rem',
                                    padding: '0.2rem 0.55rem',
                                    borderRadius: '999px',
                                    fontWeight: 600,
                                    backgroundColor: cmp.status === 'resolved' ? '#DCFCE7' : '#FEF3C7',
                                    color: cmp.status === 'resolved' ? '#166534' : '#B45309',
                                  }}
                                >
                                  {cmp.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Right: Quick Gate Visitors */}
                      <div style={cardStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                          <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                            <Users size={18} color="#47745C" />
                            <span>Today's Gate Visitors</span>
                          </h3>
                          <button
                            type="button"
                            onClick={() => setStaffActiveTab('visitors')}
                            style={{ background: 'none', border: 'none', color: '#4B5563', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 500 }}
                          >
                            Open Gate Log →
                          </button>
                        </div>

                        {(!staffData?.todayVisitors || staffData.todayVisitors.length === 0) ? (
                          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#4B5563' }}>
                            <Users size={36} color="#CBD5E1" style={{ margin: '0 auto 0.75rem auto' }} />
                            <div style={{ fontSize: '0.95rem', color: '#202020', fontWeight: 600 }}>No Gate Visitors Yet</div>
                            <p style={{ fontSize: '0.8rem', color: '#4B5563', margin: '0.25rem 0 0 0' }}>No visitors checked in at gate security today.</p>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            {staffData.todayVisitors.slice(0, 3).map((vis) => (
                              <div
                                key={vis._id}
                                style={{
                                  padding: '0.85rem 1rem',
                                  borderRadius: '8px',
                                  backgroundColor: '#F5F3EE',
                                  border: '1px solid #E8E5DC',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: '0.75rem',
                                }}
                              >
                                <div>
                                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#202020' }}>{vis.visitorName}</div>
                                  <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.15rem' }}>
                                    Visiting: {vis.residentId?.name || 'Resident'}
                                  </div>
                                </div>
                                <span
                                  style={{
                                    fontSize: '0.7rem',
                                    padding: '0.2rem 0.55rem',
                                    borderRadius: '999px',
                                    fontWeight: 600,
                                    backgroundColor: vis.exitTime ? '#F3F4F6' : '#DCFCE7',
                                    color: vis.exitTime ? '#6B7280' : '#166534',
                                  }}
                                >
                                  {vis.exitTime ? 'Checked Out' : 'Active'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* 1. MY ASSIGNED MAINTENANCE TASKS */}
                {staffActiveTab === 'tasks' && (
                  <div style={cardStyle}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
                      <div>
                        <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                          <Wrench size={18} color="#D9B978" />
                          <span>My Assigned Maintenance Tasks</span>
                        </h3>
                        <p style={{ fontSize: '0.825rem', color: '#4B5563', margin: '0.25rem 0 0 0' }}>
                          Review complaints assigned to you, inspect resident rooms, and update status with remarks.
                        </p>
                      </div>

                      <Link
                        to="/complaints"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          fontSize: '0.85rem',
                          color: '#202020',
                          textDecoration: 'none',
                          fontWeight: 600,
                        }}
                      >
                        <span>Open Full Tracker</span>
                        <ArrowRight size={14} />
                      </Link>
                    </div>

                    {(!staffData?.assignedComplaints || staffData.assignedComplaints.length === 0) ? (
                      <div style={{ textAlign: 'center', padding: '3rem 1.5rem', color: '#4B5563' }}>
                        <CheckCircle size={40} color="#10B981" style={{ margin: '0 auto 1rem auto' }} />
                        <div style={{ fontSize: '1rem', color: '#202020', fontWeight: 600, marginBottom: '0.35rem' }}>No Pending Tasks Assigned!</div>
                        <p style={{ fontSize: '0.85rem', color: '#4B5563' }}>
                          You are completely caught up with your maintenance queue. New assignments will appear here automatically.
                        </p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {staffData.assignedComplaints.map((cmp) => (
                          <div
                            key={cmp._id}
                            style={{
                              padding: '1.25rem',
                              borderRadius: '8px',
                              backgroundColor: '#F5F3EE',
                              border: '1px solid #E8E5DC',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '0.85rem',
                            }}
                          >
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                <span
                                  style={{
                                    fontSize: '0.7rem',
                                    padding: '0.2rem 0.55rem',
                                    borderRadius: '4px',
                                    backgroundColor: 'rgba(217, 185, 120, 0.25)',
                                    color: '#9E7E38',
                                    fontWeight: 600,
                                    textTransform: 'uppercase',
                                  }}
                                >
                                  {cmp.category}
                                </span>
                                <span
                                  style={{
                                    fontSize: '0.7rem',
                                    padding: '0.2rem 0.55rem',
                                    borderRadius: '4px',
                                    backgroundColor: cmp.priority === 'high' ? '#FEE2E2' : '#FEF3C7',
                                    color: cmp.priority === 'high' ? '#DC2626' : '#D97706',
                                    fontWeight: 600,
                                    textTransform: 'capitalize',
                                  }}
                                >
                                  Priority: {cmp.priority}
                                </span>
                                <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#202020' }}>
                                  {cmp.title}
                                </span>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <span
                                  style={{
                                    fontSize: '0.725rem',
                                    padding: '0.2rem 0.65rem',
                                    borderRadius: '999px',
                                    fontWeight: 600,
                                    backgroundColor:
                                      cmp.status === 'resolved'
                                        ? '#DCFCE7'
                                        : '#FEF3C7',
                                    color:
                                      cmp.status === 'resolved'
                                        ? '#166534'
                                        : '#B45309',
                                    textTransform: 'capitalize',
                                  }}
                                >
                                  {cmp.status}
                                </span>
                                <Link
                                  to="/complaints"
                                  className="btn-gold"
                                  style={{ padding: '0.45rem 0.95rem', fontSize: '0.8rem', textDecoration: 'none' }}
                                >
                                  Update Status
                                </Link>
                              </div>
                            </div>

                            {cmp.description && (
                              <p style={{ fontSize: '0.825rem', color: '#4B5563', lineHeight: 1.55 }}>
                                {cmp.description}
                              </p>
                            )}

                            <div style={{ paddingTop: '0.65rem', borderTop: '1px solid #E8E5DC', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', fontSize: '0.75rem', color: '#4B5563' }}>
                              <div>
                                Resident: <span style={{ color: '#202020', fontWeight: 600 }}>{cmp.residentId?.name || 'Resident'}</span>
                                {cmp.residentId?.phone && ` • Phone: ${cmp.residentId.phone}`}
                                {cmp.residentId?.bedNumber && ` • Bed: ${cmp.residentId.bedNumber}`}
                              </div>
                              <div>
                                Logged: {cmp.createdAt ? new Date(cmp.createdAt).toLocaleDateString('en-IN') : ''}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 2. GATE VISITOR LOG TODAY */}
                {staffActiveTab === 'visitors' && (
                  <div style={cardStyle}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
                      <div>
                        <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                          <Users size={18} color="#47745C" />
                          <span>Gate Visitor Log Today</span>
                        </h3>
                        <p style={{ fontSize: '0.825rem', color: '#4B5563', margin: '0.25rem 0 0 0' }}>
                          Monitor today's physical entries, guest check-ins, and security checkout timestamps.
                        </p>
                      </div>

                      <Link
                        to="/visitors"
                        className="btn-gold"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none', padding: '0.55rem 1.15rem', fontSize: '0.85rem' }}
                      >
                        <Plus size={16} />
                        <span>Record Visitor Entry</span>
                      </Link>
                    </div>

                    {(!staffData?.todayVisitors || staffData.todayVisitors.length === 0) ? (
                      <div style={{ textAlign: 'center', padding: '3rem 1.5rem', color: '#4B5563' }}>
                        <Users size={40} color="#CBD5E1" style={{ margin: '0 auto 1rem auto' }} />
                        <div style={{ fontSize: '1rem', color: '#202020', fontWeight: 600, marginBottom: '0.35rem' }}>No Visitors Checked In Today</div>
                        <p style={{ fontSize: '0.85rem', color: '#4B5563', maxWidth: '420px', margin: '0 auto 1.5rem auto' }}>
                          No visitor arrivals have been recorded at the security gate today.
                        </p>
                        <Link
                          to="/visitors"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            textDecoration: 'none',
                            padding: '0.65rem 1.25rem',
                            fontSize: '0.85rem',
                            backgroundcolor: '#202020',
                            border: '1px solid #E8E5DC',
                            borderRadius: '8px',
                            color: '#202020',
                            fontWeight: 600,
                          }}
                        >
                          <Plus size={15} />
                          <span>Record First Visitor</span>
                        </Link>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                        {staffData.todayVisitors.map((vis) => (
                          <div
                            key={vis._id}
                            style={{
                              padding: '1.15rem',
                              borderRadius: '8px',
                              backgroundColor: '#F5F3EE',
                              border: '1px solid #E8E5DC',
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '1rem',
                            }}
                          >
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                                <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#202020' }}>{vis.visitorName}</span>
                                {vis.phone && (
                                  <span style={{ fontSize: '0.75rem', color: '#4B5563' }}>• {vis.phone}</span>
                                )}
                              </div>
                              <div style={{ fontSize: '0.8rem', color: '#4B5563' }}>
                                Visiting: <span style={{ color: '#202020', fontWeight: 600 }}>{vis.residentId?.name || 'Resident'}</span>
                                {vis.purpose && ` • Purpose: ${vis.purpose}`}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.25rem' }}>
                                Entry: {vis.entryTime ? new Date(vis.entryTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Scheduled'}
                                {vis.exitTime && ` • Checkout: ${new Date(vis.exitTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`}
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <span
                                style={{
                                  display: 'inline-block',
                                  fontSize: '0.75rem',
                                  padding: '0.3rem 0.85rem',
                                  borderRadius: '999px',
                                  fontWeight: 600,
                                  backgroundColor: vis.exitTime ? '#F3F4F6' : '#DCFCE7',
                                  color: vis.exitTime ? '#6B7280' : '#166534',
                                }}
                              >
                                {vis.exitTime ? 'Checked Out' : 'Active On Campus'}
                              </span>
                              <Link
                                to="/visitors"
                                style={{
                                  fontSize: '0.8rem',
                                  color: '#202020',
                                  fontWeight: 600,
                                  textDecoration: 'none',
                                }}
                              >
                                Manage →
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 3. TODAY'S MESS MENU */}
                {staffActiveTab === 'menu' && (
                  <div style={cardStyle}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem' }}>
                      <div>
                        <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                          <Utensils size={18} color="#47745C" />
                          <span>Today's Mess Menu</span>
                        </h3>
                        <p style={{ fontSize: '0.825rem', color: '#4B5563', margin: '0.25rem 0 0 0' }}>
                          Dining preparations and service schedules across breakfast, lunch, snacks, and dinner.
                        </p>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenWeeklySchedule()}
                          className="btn-secondary"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 1rem', fontSize: '0.825rem', cursor: 'pointer' }}
                        >
                          <Calendar size={15} />
                          <span>Weekly Schedule</span>
                        </button>
                        {staffData?.messDuty && (
                          <button
                            type="button"
                            onClick={() => handleOpenEditMenu(staffData?.todayMenu)}
                            className="btn-gold"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 1.15rem', fontSize: '0.825rem', cursor: 'pointer' }}
                          >
                            <Utensils size={15} />
                            <span>{staffData?.todayMenu ? "Edit Today's Menu" : "Schedule Today's Menu"}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Mess Duty Status Notification */}
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '1rem',
                        padding: '1rem 1.25rem',
                        borderRadius: '8px',
                        backgroundColor: staffData?.messDuty ? '#ECFDF5' : '#F5F3EE',
                        border: staffData?.messDuty ? '1px solid #A7F3D0' : '1px solid #E8E5DC',
                        marginBottom: '1.5rem',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#202020' }}>
                          Mess Duty Assignment: <span style={{ color: staffData?.messDuty ? '#166534' : '#4B5563' }}>{staffData?.messDuty ? 'Authorized / Active' : 'Not Assigned'}</span>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.15rem' }}>
                          {staffData?.messDuty
                            ? 'You have administrative permission to create, update, and manage weekly dining menus.'
                            : 'Menu modifications are restricted to staff assigned to mess duty by the administrator.'}
                        </div>
                      </div>
                      {staffData?.messDuty && (
                        <button
                          type="button"
                          onClick={() => handleOpenEditMenu(staffData?.todayMenu)}
                          style={{
                            fontSize: '0.8rem',
                            color: '#166534',
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            cursor: 'pointer',
                            fontWeight: 600,
                          }}
                        >
                          Update Menu Schedule →
                        </button>
                      )}
                    </div>

                    {staffData?.todayMenu ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
                        {/* Breakfast */}
                        <div
                          onClick={() => handleOpenMenuDetail(staffData.todayMenu)}
                          style={{ padding: '1.25rem', borderRadius: '10px', backgroundcolor: '#202020', border: '1px solid #E8E5DC', display: 'flex', flexDirection: 'column', gap: '0.75rem', cursor: 'pointer', transition: 'all 0.2s ease', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}
                          onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#D9B978'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#E8E5DC'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', color: '#B45309', textTransform: 'uppercase' }}>
                              🍳 Breakfast
                            </span>
                            <span style={{ fontSize: '0.725rem', color: '#4B5563' }}>7:30 AM – 9:30 AM</span>
                          </div>
                          <div style={{ fontSize: '0.925rem', color: '#202020', lineHeight: 1.55 }}>
                            {staffData.todayMenu.breakfast}
                          </div>
                        </div>

                        {/* Lunch */}
                        <div
                          onClick={() => handleOpenMenuDetail(staffData.todayMenu)}
                          style={{ padding: '1.25rem', borderRadius: '10px', backgroundcolor: '#202020', border: '1px solid #E8E5DC', display: 'flex', flexDirection: 'column', gap: '0.75rem', cursor: 'pointer', transition: 'all 0.2s ease', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}
                          onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#D9B978'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#E8E5DC'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', color: '#2563EB', textTransform: 'uppercase' }}>
                              🍛 Lunch
                            </span>
                            <span style={{ fontSize: '0.725rem', color: '#4B5563' }}>12:30 PM – 2:30 PM</span>
                          </div>
                          <div style={{ fontSize: '0.925rem', color: '#202020', lineHeight: 1.55 }}>
                            {staffData.todayMenu.lunch}
                          </div>
                        </div>

                        {/* Snacks */}
                        <div
                          onClick={() => handleOpenMenuDetail(staffData.todayMenu)}
                          style={{ padding: '1.25rem', borderRadius: '10px', backgroundcolor: '#202020', border: '1px solid #E8E5DC', display: 'flex', flexDirection: 'column', gap: '0.75rem', cursor: 'pointer', transition: 'all 0.2s ease', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}
                          onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#D9B978'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#E8E5DC'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', color: '#D97706', textTransform: 'uppercase' }}>
                              ☕ Snacks
                            </span>
                            <span style={{ fontSize: '0.725rem', color: '#4B5563' }}>4:30 PM – 6:00 PM</span>
                          </div>
                          <div style={{ fontSize: '0.925rem', color: '#202020', lineHeight: 1.55 }}>
                            {staffData.todayMenu.snacks || 'Tea & Biscuits'}
                          </div>
                        </div>

                        {/* Dinner */}
                        <div
                          onClick={() => handleOpenMenuDetail(staffData.todayMenu)}
                          style={{ padding: '1.25rem', borderRadius: '10px', backgroundcolor: '#202020', border: '1px solid #E8E5DC', display: 'flex', flexDirection: 'column', gap: '0.75rem', cursor: 'pointer', transition: 'all 0.2s ease', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}
                          onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#D9B978'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#E8E5DC'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', color: '#9333EA', textTransform: 'uppercase' }}>
                              🍲 Dinner
                            </span>
                            <span style={{ fontSize: '0.725rem', color: '#4B5563' }}>7:30 PM – 9:30 PM</span>
                          </div>
                          <div style={{ fontSize: '0.925rem', color: '#202020', lineHeight: 1.55 }}>
                            {staffData.todayMenu.dinner}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '3rem 1.5rem', color: '#4B5563' }}>
                        <Utensils size={40} color="#CBD5E1" style={{ margin: '0 auto 1rem auto' }} />
                        <div style={{ fontSize: '1rem', color: '#202020', fontWeight: 600, marginBottom: '0.35rem' }}>No Menu Published For Today</div>
                        <p style={{ fontSize: '0.85rem', color: '#4B5563', maxWidth: '420px', margin: '0 auto 1.5rem auto' }}>
                          No dining menu has been entered for today's date yet.
                        </p>
                        <button
                          type="button"
                          onClick={() => staffData?.messDuty ? handleOpenCreateMenu() : handleOpenWeeklySchedule()}
                          className="btn-gold"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.65rem 1.25rem',
                            fontSize: '0.85rem',
                            cursor: 'pointer',
                          }}
                        >
                          <Utensils size={15} />
                          <span>{staffData?.messDuty ? 'Create Daily Menu' : 'View Weekly Schedule'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 4. HOSTEL NOTICES */}
                {staffActiveTab === 'notices' && (
                  <div style={cardStyle}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
                      <div>
                        <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                          <Bell size={18} color="#47745C" />
                          <span>Hostel Notices</span>
                          {unreadNoticesCount > 0 && (
                            <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: '#DCFCE7', color: '#166534', border: '1px solid #BBF7D0', fontWeight: 600 }}>
                              {unreadNoticesCount} Unread
                            </span>
                          )}
                        </h3>
                        <p style={{ fontSize: '0.825rem', color: '#4B5563', margin: '0.25rem 0 0 0' }}>
                          Important community alerts, staff circulars, maintenance schedules, and administrative notices. Click any notice to view full details.
                        </p>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        {unreadNoticesCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllNoticesRead}
                            className="btn-secondary"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1rem', fontSize: '0.825rem', cursor: 'pointer' }}
                          >
                            <CheckCircle2 size={14} color="#166534" />
                            <span>Mark All as Read</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleOpenAllNotices}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.45rem',
                            fontSize: '0.85rem',
                            color: '#202020',
                            background: 'none',
                            border: 'none',
                            padding: '0.35rem 0.65rem',
                            borderRadius: '6px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <span>Notice Board Hub</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>

                    {(!staffData?.latestNotices || staffData.latestNotices.length === 0) ? (
                      <div style={{ textAlign: 'center', padding: '3rem 1.5rem', color: '#4B5563' }}>
                        <Bell size={40} color="#CBD5E1" style={{ margin: '0 auto 1rem auto' }} />
                        <div style={{ fontSize: '1rem', color: '#202020', fontWeight: 600, marginBottom: '0.35rem' }}>No Active Announcements</div>
                        <p style={{ fontSize: '0.85rem', color: '#4B5563', maxWidth: '420px', margin: '0 auto 1.5rem auto' }}>
                          There are currently no public announcements or circulars posted by the hostel warden.
                        </p>
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                        {staffData.latestNotices.map((n) => {
                          const read = isNoticeRead(n);
                          return (
                            <div
                              key={n._id}
                              onClick={() => handleOpenNoticeDetail(n)}
                              style={{
                                padding: '1.25rem',
                                borderRadius: '10px',
                                backgroundcolor: '#202020',
                                border: read ? '1px solid #E8E5DC' : '1px solid #47745C',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: '1rem',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = '#244B3B';
                                e.currentTarget.style.transform = 'translateY(-2px)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = read ? '#E8E5DC' : '#47745C';
                                e.currentTarget.style.transform = 'translateY(0)';
                              }}
                            >
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                    <span
                                      style={{
                                        fontSize: '0.7rem',
                                        padding: '0.2rem 0.6rem',
                                        borderRadius: '999px',
                                        backgroundColor: n.isImportant ? '#FEE2E2' : '#F5F3EE',
                                        color: n.isImportant ? '#DC2626' : '#244B3B',
                                        textTransform: 'capitalize',
                                        fontWeight: 600,
                                      }}
                                    >
                                      {n.category || 'General'}
                                    </span>
                                    {n.isImportant && (
                                      <span style={{ fontSize: '0.7rem', color: '#DC2626', fontWeight: 600 }}>Important</span>
                                    )}
                                    {(n.visitorId || (n.title && n.title.includes('Guest Pre-Registration'))) && (
                                      <span style={{ fontSize: '0.68rem', padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: '#FEF3C7', color: '#B45309', fontWeight: 700 }}>
                                        🪪 Guest Approval Request
                                      </span>
                                    )}
                                  </div>
                                  <span
                                    style={{
                                      fontSize: '0.68rem',
                                      padding: '0.15rem 0.55rem',
                                      borderRadius: '999px',
                                      fontWeight: 600,
                                      backgroundColor: read ? '#F5F3EE' : '#DCFCE7',
                                      color: read ? '#4B5563' : '#166534',
                                    }}
                                  >
                                    {read ? '✓ Viewed' : '● Unread'}
                                  </span>
                                </div>
                                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#202020', marginBottom: '0.4rem' }}>{n.title}</div>
                                <p style={{ fontSize: '0.825rem', color: '#4B5563', lineHeight: 1.55 }}>
                                  {n.content || n.description || ''}
                                </p>
                              </div>
                              <div style={{ marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid #E8E5DC', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.725rem', color: '#4B5563' }}>
                                <span>{n.createdAt ? new Date(n.createdAt).toLocaleDateString('en-IN') : ''}</span>
                                <span style={{ color: '#202020', fontWeight: 600 }}>Click to View Details →</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* 3. RESIDENT DASHBOARD VIEW (/resident/dashboard)          */}
        {/* ========================================================= */}
        {isResident && (
          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'stretch', width: '100%', minHeight: 'calc(100vh - 70px)' }}>
            {/* Left Sidebar (Charcoal Black #202020) */}
            <div
              className="dashboard-forest-sidebar"
              style={{
                flex: '0 0 260px',
                width: '260px',
                maxWidth: '280px',
                minWidth: '240px',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem',
                backgroundColor: '#202020',
                borderRight: '1px solid #3D3D3D',
                borderTop: 'none',
                borderLeft: 'none',
                borderBottom: 'none',
                borderRadius: 0,
                padding: '1.25rem 0.85rem',
                boxShadow: 'none',
                position: 'sticky',
                top: '70px',
                height: 'calc(100vh - 70px)',
                overflowY: 'auto',
                scrollbarWidth: 'none',
              }}
            >
              {[
                {
                  id: 'home',
                  label: 'Dashboard',
                  description: 'Overview, room & dues summary',
                  icon: <LayoutDashboard size={18} />,
                },
                {
                  id: 'room_bed',
                  label: 'Room',
                  description: 'View bed layout, status & amenities',
                  icon: <BedDouble size={18} />,
                },
                {
                  id: 'payments',
                  label: 'Rent',
                  description: 'Pay room rent, settle dues & view official receipts',
                  icon: <CreditCard size={18} />,
                },
                {
                  id: 'available_rooms',
                  label: 'Other Rooms',
                  description: 'Browse vacant rooms & open beds across campus',
                  icon: <Building size={18} />,
                },
                {
                  id: 'complaints',
                  label: 'Complaints',
                  description: 'Track room issues & maintenance',
                  icon: <Wrench size={18} />,
                },
                {
                  id: 'visitors',
                  label: 'Visitor',
                  description: 'Pre-registered passes & gate logs',
                  icon: <Users size={18} />,
                },
                {
                  id: 'dining',
                  label: "Mess Menu",
                  description: 'Daily meals & mess subscription',
                  icon: <Utensils size={18} />,
                },
                {
                  id: 'notices',
                  label: 'Notices',
                  description: 'Campus circulars & announcements',
                  icon: <Bell size={18} />,
                },
              ].map((item) => {
                const isActive =
                  residentActiveTab === item.id ||
                  (item.id === 'room_bed' && residentActiveTab === 'room_bed' && bedViewMode === 'my_room') ||
                  (item.id === 'available_rooms' && (residentActiveTab === 'available_rooms' || (residentActiveTab === 'room_bed' && bedViewMode === 'other_beds')));
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'available_rooms') {
                        setResidentActiveTab('available_rooms');
                        setBedViewMode('other_beds');
                      } else if (item.id === 'room_bed') {
                        setResidentActiveTab('room_bed');
                        setBedViewMode('my_room');
                      } else {
                        setResidentActiveTab(item.id);
                      }
                    }}
                    className={isActive ? 'active-sidebar-tab' : ''}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      padding: '0.65rem 0.85rem',
                      borderRadius: '8px',
                      border: '1px solid transparent',
                      backgroundColor: isActive ? '#333333' : 'transparent',
                      color: isActive ? '#FFFFFF' : '#A3A3A3',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = '#292929';
                        e.currentTarget.style.color = '#FFFFFF';
                        const svgs = e.currentTarget.querySelectorAll('svg');
                        svgs.forEach(s => s.style.color = '#FFFFFF');
                        const labels = e.currentTarget.querySelectorAll('div');
                        labels.forEach(l => l.style.color = '#FFFFFF');
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.color = '#A3A3A3';
                        const svgs = e.currentTarget.querySelectorAll('svg');
                        svgs.forEach(s => s.style.color = '#A3A3A3');
                        const labels = e.currentTarget.querySelectorAll('div');
                        labels.forEach(l => l.style.color = '#A3A3A3');
                      }
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ color: isActive ? '#FFFFFF' : '#A3A3A3', display: 'flex', alignItems: 'center' }}>
                        {item.icon}
                      </div>
                      <div>
                        <div style={{ fontSize: '0.865rem', fontWeight: isActive ? 600 : 500, color: isActive ? '#FFFFFF' : '#A3A3A3' }}>
                          {item.label}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Main Content Area */}
            <div style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2rem', padding: '1.75rem 2.25rem', backgroundColor: '#F5F5F3' }}>
              {/* HOME VIEW: Welcome Header, Stat Tiles, and 2-Column Breakdown */}
              {residentActiveTab === 'home' && (
                <>
                  {/* Welcome Header matching Admin Dashboard */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                    <div>
                      <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', color: '#202020', fontWeight: 700, margin: 0, letterSpacing: '-0.02em' }}>
                        Welcome back, {user?.name || 'Resident'}
                      </h1>
                      <p style={{ color: '#4B5563', fontSize: '0.925rem', margin: '0.35rem 0 0 0' }}>
                        Overview of your room allocation, rent dues, maintenance requests, gate visitors, and mess menu.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={fetchDashboardData}
                      className="btn-secondary"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.6rem 1.2rem',
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        backgroundColor: '#FFFFFF',
                        color: '#202020',
                        border: '1px solid #E5E5E5',
                        borderRadius: '9999px',
                        fontWeight: 600,
                        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
                      }}
                    >
                      <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                      <span>Refresh Stats</span>
                    </button>
                  </div>

                  {/* Top Stat Tiles for Resident */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
                    {statTile(
                      'Allocated Room & Bed',
                      residentData?.allocatedRoom?.roomNumber ? `Room ${residentData.allocatedRoom.roomNumber}` : 'Pending Allocation',
                      <Home size={24} color="#202020" />,
                      '#244B3B',
                      residentData?.allocatedBed ? `Bed: ${residentData.allocatedBed} (Floor ${residentData.allocatedRoom?.floor || '1'})` : 'Awaiting room assignment',
                      handleViewBedDetails
                    )}
                    {statTile(
                      'Current Monthly Rent',
                      `₹${(residentData?.currentMonthRent ?? 0).toLocaleString('en-IN')}`,
                      <DollarSign size={24} color="#47745C" />,
                      '#47745C',
                      'Click to view & pay rent',
                      () => setResidentActiveTab('payments')
                    )}
                    {statTile(
                      'Pending Dues',
                      `₹${(residentData?.pendingDues ?? 0).toLocaleString('en-IN')}`,
                      <AlertCircle size={24} color={residentData?.pendingDues > 0 ? '#dc2626' : '#244B3B'} />,
                      residentData?.pendingDues > 0 ? '#dc2626' : '#244B3B',
                      residentData?.pendingDues > 0 ? 'Click to pay outstanding dues' : 'All clear / No dues',
                      () => setResidentActiveTab('payments')
                    )}
                    {statTile(
                      'Mess Subscription',
                      residentData?.messSubscriptionStatus || (residentData?.mySubscription ? 'Active' : 'Not Subscribed'),
                      <Utensils size={24} color="#D9B978" />,
                      '#D9B978',
                      'Click to view today\'s menu',
                      () => setResidentActiveTab('dining')
                    )}
                  </div>

                  {/* Middle Row: 2-Column Admin-Style Grid (My Complaints by Status + Profile & Quick Actions) */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
                    {/* Left Card: My Complaints by Status */}
                    {(() => {
                      const myComplaints = residentData?.myComplaints || residentData?.recentComplaints || [];
                      const pendingCount = myComplaints.filter((c) => c.status === 'pending').length;
                      const inProgressCount = myComplaints.filter((c) => c.status === 'inProgress' || c.status === 'in_progress').length;
                      const resolvedCount = myComplaints.filter((c) => c.status === 'resolved').length;

                      return (
                        <div style={cardStyle}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                            <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                              <Wrench size={18} color="#D9B978" />
                              <span>Complaints by Status</span>
                            </h3>
                            <button
                              type="button"
                              onClick={() => setResidentActiveTab('complaints')}
                              style={{ background: 'none', border: 'none', color: '#4B5563', fontSize: '0.8rem', fontWeight: 500, cursor: 'pointer', padding: 0 }}
                            >
                              View All →
                            </button>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', textAlign: 'center' }}>
                            <div style={{ padding: '1rem', borderRadius: '8px', backgroundColor: '#FEE2E2', border: '1px solid #FECACA' }}>
                              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#EF4444' }}>
                                {pendingCount}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.25rem', fontWeight: 500 }}>Pending</div>
                            </div>
                            <div style={{ padding: '1rem', borderRadius: '8px', backgroundColor: '#FEF3C7', border: '1px solid #FDE68A' }}>
                              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#D97706' }}>
                                {inProgressCount}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.25rem', fontWeight: 500 }}>In Progress</div>
                            </div>
                            <div style={{ padding: '1rem', borderRadius: '8px', backgroundColor: '#DCFCE7', border: '1px solid #BBF7D0' }}>
                              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#10B981' }}>
                                {resolvedCount}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.25rem', fontWeight: 500 }}>Resolved</div>
                            </div>
                          </div>

                          {myComplaints.length > 0 && (
                            <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                              {myComplaints.slice(0, 3).map((cmp) => (
                                <div key={cmp._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem', borderRadius: '8px', backgroundColor: '#F5F3EE', border: '1px solid #E8E5DC' }}>
                                  <div>
                                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#202020' }}>{cmp.title}</div>
                                    <div style={{ fontSize: '0.75rem', color: '#4B5563' }}>
                                      {cmp.category} • {cmp.priority || 'medium'}
                                    </div>
                                  </div>
                                  <span style={{
                                    fontSize: '0.7rem',
                                    padding: '0.2rem 0.6rem',
                                    borderRadius: '999px',
                                    fontWeight: 600,
                                    backgroundColor: cmp.status === 'resolved' ? '#DCFCE7' : (cmp.status === 'inProgress' || cmp.status === 'in_progress') ? '#FEF3C7' : '#FEE2E2',
                                    color: cmp.status === 'resolved' ? '#166534' : (cmp.status === 'inProgress' || cmp.status === 'in_progress') ? '#B45309' : '#B91C1C',
                                  }}>
                                    {cmp.status}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Right Card: Total Payment Breakdown (Matching Admin Total Revenue Breakdown) */}
                    {(() => {
                      const myPayments = residentData?.myPayments || [];
                      const paid = myPayments
                        .filter((p) => String(p.status || '').toLowerCase() === 'paid')
                        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
                      const pendingFromList = myPayments
                        .filter((p) => String(p.status || '').toLowerCase() === 'pending')
                        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
                      const overdue = myPayments
                        .filter((p) => String(p.status || '').toLowerCase() === 'overdue')
                        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
                      const pending = pendingFromList > 0 ? pendingFromList : (overdue > 0 ? 0 : Number(residentData?.pendingDues ?? 0));
                      const totalAmount = paid + pending + overdue;

                      const cx = 75;
                      const cy = 75;
                      const R = 64;
                      const rawSlices = [
                        { id: 'paid', label: 'Paid Rent', amount: paid, color: '#202020' },
                        { id: 'pending', label: 'Pending Dues', amount: pending, color: '#D9B978' },
                        ...(overdue > 0 ? [{ id: 'overdue', label: 'Overdue Dues', amount: overdue, color: '#EF4444' }] : []),
                      ];
                      const activeSlices = rawSlices.filter((s) => s.amount > 0);
                      let pieSlices = [];
                      if (activeSlices.length === 1) {
                        pieSlices = [{ ...activeSlices[0], percentage: 100, isFullCircle: true }];
                      } else if (activeSlices.length > 1) {
                        let currentAngle = -Math.PI / 2;
                        activeSlices.forEach((slice) => {
                          const fraction = totalAmount > 0 ? slice.amount / totalAmount : 0;
                          const sliceAngle = fraction * 2 * Math.PI;
                          const endAngle = currentAngle + sliceAngle;
                          const x1 = cx + R * Math.cos(currentAngle);
                          const y1 = cy + R * Math.sin(currentAngle);
                          const x2 = cx + R * Math.cos(endAngle);
                          const y2 = cy + R * Math.sin(endAngle);
                          const largeArcFlag = fraction > 0.5 ? 1 : 0;
                          pieSlices.push({
                            ...slice,
                            percentage: Math.round(fraction * 100),
                            pathData: `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${R} ${R} 0 ${largeArcFlag} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`,
                            isFullCircle: false,
                          });
                          currentAngle = endAngle;
                        });
                      }

                      return (
                        <div style={cardStyle}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                            <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                              <PieChart size={18} color="#202020" />
                              <span>Total Payment Breakdown</span>
                            </h3>
                            <button
                              type="button"
                              onClick={() => setResidentActiveTab('payments')}
                              style={{ background: 'none', border: 'none', color: '#4B5563', fontSize: '0.8rem', fontWeight: 500, cursor: 'pointer', padding: 0 }}
                            >
                              View Rent & Fees →
                            </button>
                          </div>

                          {totalAmount === 0 ? (
                            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#4B5563' }}>
                              <DollarSign size={36} color="#CBD5E1" style={{ margin: '0 auto 0.75rem auto' }} />
                              <div style={{ fontSize: '0.95rem', color: '#202020', fontWeight: 600 }}>No Payment Records</div>
                              <p style={{ fontSize: '0.8rem', color: '#4B5563', margin: '0.25rem 0 0 0' }}>
                                No room rent payments or outstanding dues recorded yet.
                              </p>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', flexWrap: 'wrap', gap: '1.5rem' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                                <svg viewBox="0 0 150 150" width="150" height="150" style={{ overflow: 'visible', filter: 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.08))' }}>
                                  {pieSlices.length === 1 && pieSlices[0].isFullCircle && (
                                    <circle cx={cx} cy={cy} r={R} fill={pieSlices[0].color} stroke="#FFFFFF" strokeWidth="2">
                                      <title>{`${pieSlices[0].label}: ₹${pieSlices[0].amount.toLocaleString('en-IN')} (100%)`}</title>
                                    </circle>
                                  )}
                                  {pieSlices.length > 1 && pieSlices.map((slice) => (
                                    <path key={slice.id} d={slice.pathData} fill={slice.color} stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round">
                                      <title>{`${slice.label}: ₹${slice.amount.toLocaleString('en-IN')} (${slice.percentage}%)`}</title>
                                    </path>
                                  ))}
                                </svg>
                                <div style={{ textAlign: 'center', marginTop: '0.65rem' }}>
                                  <div style={{ fontSize: '0.72rem', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                                    Total Billed
                                  </div>
                                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#202020', lineHeight: 1.2, marginTop: '2px' }}>
                                    ₹{totalAmount.toLocaleString('en-IN')}
                                  </div>
                                </div>
                              </div>

                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', minWidth: '170px', flex: 1 }}>
                                {rawSlices.map((slice) => {
                                  const pct = totalAmount > 0 ? Math.round((slice.amount / totalAmount) * 100) : 0;
                                  return (
                                    <div key={slice.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0.85rem', borderRadius: '8px', backgroundColor: '#F5F3EE', border: '1px solid #E8E5DC' }}>
                                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', fontWeight: 600, color: '#202020' }}>
                                        <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: slice.color }} />
                                        {slice.label}
                                      </span>
                                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#202020' }}>
                                        ₹{slice.amount.toLocaleString('en-IN')} ({pct}%)
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </>
              )}

              {/* MODULE VIEW: Sub-route content */}
              {residentActiveTab !== 'home' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {/* Right Content Panel */}
                  <div id="resident-content-panel" className="dashboard-content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    {/* 0. ROOM ALLOCATION & AMENITIES OR AVAILABLE ROOMS */}
                    {(residentActiveTab === 'room_bed' || residentActiveTab === 'available_rooms') && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {/* SUBVIEW 1: MY ALLOCATED ROOM OR PENDING ROOM REQUEST */}
                        {(residentActiveTab === 'room_bed' || (bedViewMode === 'my_room' && residentActiveTab !== 'available_rooms')) && (
                          (user?.isPending || residentData?.isPending || residentData?.profileSummary?.status === 'pending' || !residentData?.allocatedRoom) ? (
                            <div style={{ ...cardStyle, textAlign: 'center', padding: '3.5rem 2rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                              <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: '#F5F5F3', border: '1px solid #E5E5E5', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem' }}>
                                <Clock size={40} color="#c9a96e" />
                              </div>

                              <div className="pill-badge pill-badge-dark" style={{ width: 'fit-content', marginBottom: '1rem' }}>
                                <span style={{ color: '#c9a96e' }}>⏳</span>
                                <span>Application Under Review</span>
                              </div>

                              <h2 className="font-serif" style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.5rem)', color: '#202020', fontWeight: 600, marginBottom: '1rem' }}>
                                Waiting for Room Allocation & Approval
                              </h2>

                              <p style={{ color: '#4B5563', fontSize: '1.05rem', lineHeight: 1.6, maxWidth: '640px', margin: '0 auto 2rem auto' }}>
                                Welcome to Dormify, <strong style={{ color: '#202020' }}>{user?.name}</strong>! Your resident registration has been recorded and is currently in queue. Hostel administration is reviewing your details and will assign your room and bed shortly.
                              </p>

                              <div style={{
                                width: '100%',
                                maxWidth: '560px',
                                backgroundColor: '#F9FAFB',
                                border: '1px solid #E5E5E5',
                                borderRadius: '12px',
                                padding: '1.5rem',
                                textAlign: 'left',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.85rem',
                                marginBottom: '2rem'
                              }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #E5E5E5', paddingBottom: '0.6rem' }}>
                                  <span style={{ color: '#4B5563', fontSize: '0.875rem' }}>Account Name:</span>
                                  <span style={{ color: '#202020', fontWeight: 500, fontSize: '0.875rem' }}>{user?.name}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #E5E5E5', paddingBottom: '0.6rem' }}>
                                  <span style={{ color: '#4B5563', fontSize: '0.875rem' }}>Registered Email:</span>
                                  <span style={{ color: '#202020', fontWeight: 500, fontSize: '0.875rem' }}>{user?.email}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #E5E5E5', paddingBottom: '0.6rem' }}>
                                  <span style={{ color: '#4B5563', fontSize: '0.875rem' }}>Contact Phone:</span>
                                  <span style={{ color: '#202020', fontWeight: 500, fontSize: '0.875rem' }}>{user?.phone || 'Not provided'}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #E5E5E5', paddingBottom: '0.6rem' }}>
                                  <span style={{ color: '#4B5563', fontSize: '0.875rem' }}>Status:</span>
                                  <span style={{ color: '#f59e0b', fontWeight: 600, fontSize: '0.875rem' }}>Pending Approval</span>
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                                <button
                                  type="button"
                                  onClick={() => setResidentActiveTab('home')}
                                  className="btn-secondary"
                                  style={{ padding: '0.75rem 1.5rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                                >
                                  <ArrowRight size={14} style={{ transform: 'rotate(180deg)' }} />
                                  <span>Back to Dashboard</span>
                                </button>
                                <Link to="/profile" className="btn-gold" style={{ padding: '0.75rem 1.75rem', fontSize: '0.9rem', textDecoration: 'none' }}>
                                  Edit My Profile
                                </Link>
                                <button
                                  type="button"
                                  onClick={fetchDashboardData}
                                  className="btn-secondary"
                                  style={{ padding: '0.75rem 1.5rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                                >
                                  <RefreshCw size={14} />
                                  <span>Check Status Refresh</span>
                                </button>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: '#4B5563', marginTop: '2.5rem' }}>
                                <ShieldCheck size={16} color="#c9a96e" />
                                <span>Hostel operations (payments, room details, gate passes, complaints, and food schedules) activate automatically upon room assignment.</span>
                              </div>
                            </div>
                          ) : (
                          <div style={cardStyle}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem', paddingBottom: '1.25rem', borderBottom: '1px solid #E5E5E5' }}>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                                  <BedDouble size={20} color="#c9a96e" />
                                  <h3 style={{ fontSize: '1.35rem', color: '#202020', fontWeight: 600, margin: 0 }}>
                                    Room Allocation & Amenities
                                  </h3>
                                </div>
                                <p style={{ fontSize: '0.85rem', color: '#4B5563', margin: 0 }}>
                                  Your assigned living quarters, real-time bed layouts, occupancy, and room utilities.
                                </p>
                              </div>

                              {/* Room Identity Badges */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  onClick={() => setResidentActiveTab('home')}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.45rem',
                                    padding: '0.35rem 0.85rem',
                                    borderRadius: '9999px',
                                    backgroundcolor: '#202020',
                                    border: '1px solid #E8E5DC',
                                    color: '#202020',
                                    fontSize: '0.825rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
                                    transition: 'all 0.2s ease',
                                  }}
                                >
                                  <ArrowRight size={14} style={{ transform: 'rotate(180deg)' }} />
                                  <span>Back to Home</span>
                                </button>
                                <span
                                  style={{
                                    padding: '0.35rem 0.85rem',
                                    borderRadius: '999px',
                                    backgroundColor: 'rgba(201, 169, 110, 0.15)',
                                    border: '1px solid rgba(201, 169, 110, 0.4)',
                                    color: '#c9a96e',
                                    fontSize: '0.825rem',
                                    fontWeight: 600,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.35rem',
                                  }}
                                >
                                  <Home size={13} />
                                  <span>Room {currentAllocatedRoom?.roomNumber || user?.roomNumber || 'Allocated'}</span>
                                </span>
                                <span
                                  style={{
                                    padding: '0.35rem 0.85rem',
                                    borderRadius: '999px',
                                    backgroundColor: '#F9FAFB',
                                    border: '1px solid #E5E5E5',
                                    color: '#4B5563',
                                    fontSize: '0.825rem',
                                  }}
                                >
                                  Floor {currentAllocatedRoom?.floor || '1'} • Block A
                                </span>
                                <span
                                  style={{
                                    padding: '0.35rem 0.85rem',
                                    borderRadius: '999px',
                                    backgroundColor: '#F9FAFB',
                                    border: '1px solid #E5E5E5',
                                    color: '#c9a96e',
                                    fontSize: '0.825rem',
                                    textTransform: 'uppercase',
                                    fontWeight: 500,
                                  }}
                                >
                                  {currentAllocatedRoom?.type || 'Standard'} Room
                                </span>
                              </div>
                            </div>

                            {/* Room Image Gallery Banner (Clickable to open full image & amenities modal) */}
                            <div
                              onClick={() => {
                                setModalActiveImage(selectedRoomImage || roomImages[0] || roomFallbackImage);
                                setRoomImageModalOpen(true);
                              }}
                              style={{
                                position: 'relative',
                                borderRadius: '14px',
                                overflow: 'hidden',
                                height: '270px',
                                marginBottom: '1.75rem',
                                backgroundColor: '#FFFFFF',
                                border: '1px solid #E5E5E5',
                                boxShadow: '0 8px 30px rgba(0, 0, 0, 0.35)',
                                cursor: 'pointer',
                                transition: 'border-color 0.2s ease, transform 0.2s ease',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = 'rgba(201, 169, 110, 0.6)';
                                e.currentTarget.style.boxShadow = '0 12px 35px rgba(201, 169, 110, 0.15)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.12)';
                                e.currentTarget.style.boxShadow = '0 8px 30px rgba(0, 0, 0, 0.35)';
                              }}
                              title="Click to view full room photo & included amenities"
                            >
                              <img
                                src={selectedRoomImage || roomImages[0] || roomFallbackImage}
                                alt={`Room ${currentAllocatedRoom?.roomNumber || user?.roomNumber || ''}`}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                  transition: 'opacity 0.3s ease',
                                }}
                              />
                              {/* Gradient overlay */}
                              <div
                                style={{
                                  position: 'absolute',
                                  inset: 0,
                                  background: 'linear-gradient(to top, rgba(18, 18, 18, 0.9) 0%, rgba(18, 18, 18, 0.25) 55%, transparent 100%)',
                                }}
                              />
                              {/* Image Floating Badge */}
                              <div
                                style={{
                                  position: 'absolute',
                                  top: '1rem',
                                  left: '1rem',
                                  backgroundColor: '#F5F5F3',
                                  backdropFilter: 'blur(8px)',
                                  color: '#202020',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  padding: '0.35rem 0.85rem',
                                  borderRadius: '999px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.45rem',
                                  border: '1px solid #E5E5E5',
                                }}
                              >
                                <Camera size={14} color="#c9a96e" />
                                <span>Room Living Quarters Photo</span>
                              </div>

                              {/* Click to Enlarge Floating Badge */}
                              <div
                                style={{
                                  position: 'absolute',
                                  top: '1rem',
                                  right: '1rem',
                                  backgroundColor: '#F5F5F3',
                                  backdropFilter: 'blur(8px)',
                                  color: '#c9a96e',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  padding: '0.35rem 0.85rem',
                                  borderRadius: '999px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.45rem',
                                  border: '1px solid rgba(201, 169, 110, 0.45)',
                                  boxShadow: '0 4px 15px rgba(0, 0, 0, 0.4)',
                                  zIndex: 2,
                                  pointerEvents: 'none',
                                }}
                              >
                                <Maximize2 size={13} color="#c9a96e" />
                                <span>Click to View Full Photo & Amenities</span>
                              </div>

                              {/* Thumbnails on bottom if multiple images */}
                              {roomImages.length > 1 && (
                                <div
                                  style={{
                                    position: 'absolute',
                                    bottom: '1rem',
                                    left: '1.25rem',
                                    display: 'flex',
                                    gap: '0.5rem',
                                    zIndex: 2,
                                  }}
                                >
                                  {roomImages.slice(0, 4).map((img, idx) => (
                                    <img
                                      key={idx}
                                      src={img}
                                      alt={`Thumbnail ${idx + 1}`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedRoomImage(img);
                                      }}
                                      style={{
                                        width: '56px',
                                        height: '40px',
                                        borderRadius: '6px',
                                        objectFit: 'cover',
                                        cursor: 'pointer',
                                        border: (selectedRoomImage || roomImages[0]) === img ? '2px solid #c9a96e' : '1px solid rgba(255, 255, 255, 0.5)',
                                        opacity: (selectedRoomImage || roomImages[0]) === img ? 1 : 0.7,
                                        transition: 'all 0.2s',
                                      }}
                                    />
                                  ))}
                                </div>
                              )}

                              {/* Bottom Right Room Title & Bed Tag */}
                              <div
                                style={{
                                  position: 'absolute',
                                  bottom: '1rem',
                                  right: '1.25rem',
                                  textAlign: 'right',
                                  zIndex: 2,
                                }}
                              >
                                <div style={{ color: '#ffffff', fontSize: '1.15rem', fontWeight: 600, textShadow: '0 2px 10px rgba(0,0,0,0.8)' }}>
                                  Room {currentAllocatedRoom?.roomNumber || user?.roomNumber || 'Allocated Room'}
                                </div>
                                <div style={{ color: '#FFFFFF', fontSize: '0.825rem', fontWeight: 500, textShadow: '0 2px 10px rgba(0,0,0,0.8)' }}>
                                  Assigned Bed {residentData?.allocatedBed || user?.bedNumber || 'A'} • Floor {currentAllocatedRoom?.floor || '1'}
                                </div>
                              </div>
                            </div>

                            {/* Key Allocation Overview Highlights (4 Stat Blocks) */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
                              <div style={{ padding: '1.15rem 1.25rem', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', borderRadius: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '110px' }}>
                                <div>
                                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#374151', fontWeight: 600 }}>
                                    Your Assigned Bed
                                  </div>
                                  <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#202020', marginTop: '0.35rem', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {(() => {
                                      const rawBed = residentData?.allocatedBed || user?.bedNumber || 'A';
                                      return String(rawBed).toLowerCase().startsWith('bed') ? rawBed : `Bed ${rawBed}`;
                                    })()}
                                  </div>
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.35rem' }}>
                                  Exclusive personal space
                                </div>
                              </div>

                              <div style={{ padding: '1.15rem 1.25rem', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', borderRadius: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '110px' }}>
                                <div>
                                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#374151', fontWeight: 600 }}>
                                    Monthly Bed Rent
                                  </div>
                                  <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#202020', marginTop: '0.35rem', lineHeight: 1.2 }}>
                                    ₹{Number(residentData?.currentMonthRent || currentAllocatedRoom?.rentPerBed || 8500).toLocaleString('en-IN')}
                                  </div>
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.35rem' }}>
                                  Per month inclusive utilities
                                </div>
                              </div>

                              <div style={{ padding: '1.15rem 1.25rem', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', borderRadius: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '110px' }}>
                                <div>
                                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#374151', fontWeight: 600 }}>
                                    Room Capacity & Status
                                  </div>
                                  <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#202020', marginTop: '0.35rem', lineHeight: 1.2 }}>
                                    {roomCapacity} Beds
                                  </div>
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600, marginTop: '0.35rem' }}>
                                  {roomOccupied} Occupied • {roomAvailable} Free
                                </div>
                              </div>

                              <div style={{ padding: '1.15rem 1.25rem', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', borderRadius: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '110px' }}>
                                <div>
                                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#374151', fontWeight: 600 }}>
                                    Check-in Date
                                  </div>
                                  <div style={{ fontSize: '1.3rem', fontWeight: 600, color: '#202020', marginTop: '0.35rem', lineHeight: 1.2 }}>
                                    {residentData?.checkInDate ? new Date(residentData.checkInDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Term Verified'}
                                  </div>
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.35rem' }}>
                                  Residential validity: Active
                                </div>
                              </div>
                            </div>

                            {/* Administrative Guidelines & Contact */}
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                                gap: '1rem',
                                paddingTop: '1.25rem',
                                borderTop: '1px solid #E5E5E5',
                              }}
                            >
                              <div style={{ padding: '0.85rem', backgroundColor: '#F9FAFB', borderRadius: '8px', border: '1px solid #E5E5E5' }}>
                                <div style={{ fontSize: '0.75rem', color: '#374151', fontWeight: 600, textTransform: 'uppercase' }}>Warden Desk</div>
                                <div style={{ fontSize: '0.875rem', color: '#202020', fontWeight: 500, marginTop: '0.2rem' }}>Block A Ground Office, Ext 104</div>
                                <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.15rem' }}>Available 8:00 AM - 9:00 PM</div>
                              </div>

                              <div style={{ padding: '0.85rem', backgroundColor: '#F9FAFB', borderRadius: '8px', border: '1px solid #E5E5E5' }}>
                                <div style={{ fontSize: '0.75rem', color: '#374151', fontWeight: 600, textTransform: 'uppercase' }}>Gate Curfew Protocol</div>
                                <div style={{ fontSize: '0.875rem', color: '#202020', fontWeight: 500, marginTop: '0.2rem' }}>10:30 PM (Weekdays) / 11:00 PM (Sat-Sun)</div>
                                <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.15rem' }}>Biometric gate check-in required</div>
                              </div>

                              <div style={{ padding: '0.85rem', backgroundColor: '#F9FAFB', borderRadius: '8px', border: '1px solid #E5E5E5' }}>
                                <div style={{ fontSize: '0.75rem', color: '#374151', fontWeight: 600, textTransform: 'uppercase' }}>Room Maintenance</div>
                                <div style={{ fontSize: '0.875rem', color: '#202020', fontWeight: 500, marginTop: '0.2rem' }}>Tuesdays & Fridays (Routine)</div>
                                <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.15rem' }}>Use "My Complaints" for repairs</div>
                              </div>
                            </div>



                            {/* Discovery Callout: Switch to Available Beds */}
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '1rem',
                                flexWrap: 'wrap',
                                padding: '1rem 1.25rem',
                                backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', borderRadius: '10px', marginTop: '1.25rem'
                              }}>
                              <div>
                                <div style={{ fontSize: '0.9rem', color: '#202020', fontWeight: 600 }}>
                                  Looking to check other vacancies or request a room shift?
                                </div>
                                <div style={{ fontSize: '0.775rem', color: '#4B5563', marginTop: '0.2rem' }}>
                                  There are {totalOtherAvailableBeds} vacant beds across {otherRoomsWithVacancies.length} rooms available in the hostel directory.
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setResidentActiveTab('available_rooms');
                                  setBedViewMode('other_beds');
                                }}
                                style={{
                                  padding: '0.55rem 1.15rem',
                                  borderRadius: '8px',
                                  backgroundColor: 'rgba(201, 169, 110, 0.15)',
                                  border: '1px solid rgba(201, 169, 110, 0.4)',
                                  color: '#c9a96e',
                                  fontSize: '0.825rem',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.45rem',
                                }}
                              >
                                <span>Explore Other Available Beds</span>
                                <ArrowRight size={15} />
                              </button>
                            </div>
                          </div>
                          )
                        )}

                        {/* SUBVIEW 2: OTHER AVAILABLE BEDS DIRECTORY */}
                        {(residentActiveTab === 'available_rooms' || (bedViewMode === 'other_beds' && residentActiveTab !== 'room_bed')) && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                            {/* Directory Header Card */}
                            <div style={cardStyle}>
                              {/* Top Row: Title & Subtitle (Left) + Back to Home (Right) */}
                              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1.25rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
                                <div style={{ flex: '1 1 300px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                                    <Home size={22} color="#202020" />
                                    <h3 style={{ fontSize: '1.35rem', color: '#202020', fontWeight: 600, margin: 0 }}>
                                      Other Available Rooms & Vacancies
                                    </h3>
                                  </div>
                                  <p style={{ fontSize: '0.85rem', color: '#4B5563', margin: 0 }}>
                                    Browse all available hostel rooms across campus. Inspect live occupancy, vacant bed layouts, amenities, and room pricing.
                                  </p>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                                  <button
                                    type="button"
                                    onClick={() => setResidentActiveTab('home')}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '0.45rem',
                                      padding: '0.45rem 1rem',
                                      borderRadius: '9999px',
                                      backgroundcolor: '#202020',
                                      border: '1px solid #E8E5DC',
                                      color: '#202020',
                                      fontSize: '0.825rem',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                      boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
                                      transition: 'all 0.15s ease',
                                    }}
                                  >
                                    <ArrowRight size={14} style={{ transform: 'rotate(180deg)' }} />
                                    <span>Back to Home</span>
                                  </button>
                                </div>
                              </div>

                              {/* Second Row: Vacancy Scope Controls (Left) & Status Badges (Right) */}
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: '1rem',
                                  flexWrap: 'wrap',
                                  paddingBottom: '1rem',
                                  marginBottom: '1rem',
                                  borderBottom: '1px solid #E8E5DC',
                                }}
                              >
                                {/* Scope Buttons */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                  <span style={{ fontSize: '0.75rem', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, marginRight: '0.25rem' }}>
                                    Scope:
                                  </span>
                                  {[
                                    { id: 'all_vacant', label: 'All Available Rooms', count: otherRoomsWithVacancies.length },
                                    { id: 'fully_vacant', label: 'Entirely Vacant Rooms', count: completelyVacantRooms.length },
                                    { id: 'partially_vacant', label: 'Shared / Partially Open', count: partiallyVacantRooms.length },
                                  ].map((scope) => {
                                    const isSelected = roomVacancyScope === scope.id;
                                    return (
                                      <button
                                        key={scope.id}
                                        type="button"
                                        onClick={() => setRoomVacancyScope(scope.id)}
                                        style={{
                                          padding: '0.35rem 0.85rem',
                                          borderRadius: '999px',
                                          fontSize: '0.8rem',
                                          fontWeight: isSelected ? 600 : 500,
                                          cursor: 'pointer',
                                          border: isSelected ? '1px solid #244B3B' : '1px solid #E8E5DC',
                                          backgroundColor: isSelected ? '#244B3B' : '#F5F3EE',
                                          color: isSelected ? '#FFFFFF' : '#29332D',
                                          transition: 'all 0.15s ease',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '0.35rem',
                                        }}
                                      >
                                        <span>{scope.label}</span>
                                        <span style={{ opacity: isSelected ? 0.9 : 0.65 }}>({scope.count})</span>
                                      </button>
                                    );
                                  })}
                                </div>

                                {/* Status Badges */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                  <span
                                    style={{
                                      padding: '0.3rem 0.75rem',
                                      borderRadius: '999px',
                                      backgroundColor: '#DCFCE7',
                                      border: '1px solid #BBF7D0',
                                      color: '#166534',
                                      fontSize: '0.775rem',
                                      fontWeight: 600,
                                    }}
                                  >
                                    ● {otherRoomsWithVacancies.length} Rooms Available
                                  </span>
                                  <span
                                    style={{
                                      padding: '0.3rem 0.75rem',
                                      borderRadius: '999px',
                                      backgroundColor: '#FEF3C7',
                                      border: '1px solid #FDE68A',
                                      color: '#92400E',
                                      fontSize: '0.775rem',
                                      fontWeight: 600,
                                    }}
                                  >
                                    ● {completelyVacantRooms.length} Fully Vacant
                                  </span>
                                  <span
                                    style={{
                                      padding: '0.3rem 0.75rem',
                                      borderRadius: '999px',
                                      backgroundColor: '#F3F4F6',
                                      border: '1px solid #E5E7EB',
                                      color: '#374151',
                                      fontSize: '0.775rem',
                                      fontWeight: 600,
                                    }}
                                  >
                                    {totalOtherAvailableBeds} Open Beds
                                  </span>
                                </div>
                              </div>

                              {/* Third Row: Search Input & Category Filter Bar */}
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: '1rem',
                                  flexWrap: 'wrap',
                                }}
                              >
                                {/* Search Input (Clean single border, no nested wrappers) */}
                                <div style={{ position: 'relative', flex: '1 1 280px', minWidth: '240px' }}>
                                  <Search
                                    size={15}
                                    style={{
                                      position: 'absolute',
                                      left: '0.85rem',
                                      top: '50%',
                                      transform: 'translateY(-50%)',
                                      color: '#4B5563',
                                      pointerEvents: 'none',
                                    }}
                                  />
                                  <input
                                    type="text"
                                    placeholder="Search by room number, floor, or amenity..."
                                    value={vacancySearch}
                                    onChange={(e) => setVacancySearch(e.target.value)}
                                    style={{
                                      width: '100%',
                                      paddingLeft: '2.4rem',
                                      paddingRight: vacancySearch ? '2.2rem' : '1rem',
                                      paddingTop: '0.55rem',
                                      paddingBottom: '0.55rem',
                                      fontSize: '0.85rem',
                                      backgroundcolor: '#202020',
                                      border: '1px solid #E8E5DC',
                                      borderRadius: '8px',
                                      color: '#202020',
                                      boxSizing: 'border-box',
                                      outline: 'none',
                                    }}
                                  />
                                  {vacancySearch && (
                                    <button
                                      type="button"
                                      onClick={() => setVacancySearch('')}
                                      style={{
                                        position: 'absolute',
                                        right: '0.75rem',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        background: 'transparent',
                                        border: 'none',
                                        color: '#4B5563',
                                        cursor: 'pointer',
                                        padding: 0,
                                        display: 'flex',
                                        alignItems: 'center',
                                      }}
                                    >
                                      <X size={14} />
                                    </button>
                                  )}
                                </div>

                                {/* Type Filter Buttons */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                                  {['All', 'Single', 'Double', 'Triple', 'Dormitory'].map((type) => {
                                    const isSelected = vacancyFilterType === type;
                                    return (
                                      <button
                                        key={type}
                                        type="button"
                                        onClick={() => setVacancyFilterType(type)}
                                        style={{
                                          padding: '0.5rem 0.95rem',
                                          borderRadius: '8px',
                                          fontSize: '0.8rem',
                                          fontWeight: isSelected ? 600 : 500,
                                          cursor: 'pointer',
                                          border: isSelected ? '1px solid #244B3B' : '1px solid #E8E5DC',
                                          backgroundColor: isSelected ? '#244B3B' : '#FFFFFF',
                                          color: isSelected ? '#FFFFFF' : '#4B5563',
                                          transition: 'all 0.15s ease',
                                        }}
                                      >
                                        {type}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>

                            {/* Rooms Directory Grid */}
                            {loadingHostelRooms ? (
                              <div style={{ ...cardStyle, textAlign: 'center', padding: '3.5rem 1.5rem', color: '#4B5563' }}>
                                <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 1rem auto', color: '#D9B978' }} />
                                <div>Loading available rooms and beds across hostel...</div>
                              </div>
                            ) : filteredVacancyRooms.length === 0 ? (
                              <div style={{ ...cardStyle, textAlign: 'center', padding: '3.5rem 1.5rem', color: '#4B5563' }}>
                                <Home size={40} color="#D9B978" style={{ margin: '0 auto 1rem auto' }} />
                                <div style={{ fontSize: '1.1rem', color: '#202020', fontWeight: 600, marginBottom: '0.35rem' }}>
                                  No Available Rooms Matching Filter
                                </div>
                                <p style={{ fontSize: '0.85rem', color: '#4B5563', maxWidth: '440px', margin: '0 auto 1.25rem auto' }}>
                                  No rooms meet the current scope ({roomVacancyScope.replace('_', ' ')}) or search criteria. Try choosing "All Available Rooms" or resetting your search.
                                </p>
                                {(vacancyFilterType !== 'All' || vacancySearch || roomVacancyScope !== 'all_vacant') && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRoomVacancyScope('all_vacant');
                                      setVacancyFilterType('All');
                                      setVacancySearch('');
                                    }}
                                    style={{
                                      padding: '0.5rem 1rem',
                                      borderRadius: '6px',
                                      backgroundcolor: '#202020',
                                      border: '1px solid #E8E5DC',
                                      color: '#202020',
                                      fontSize: '0.825rem',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    Reset Scope & Filters
                                  </button>
                                )}
                              </div>
                            ) : (
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
                                {filteredVacancyRooms.map((rm) => {
                                  const rmCap = rm.capacity || rm.bedrooms || 1;
                                  const rmOcc = rm.occupiedBeds !== undefined ? rm.occupiedBeds : (rm.occupiedCount || 0);
                                  const rmBeds = (rm.beds && rm.beds.length > 0)
                                    ? rm.beds
                                    : Array.from({ length: rmCap }, (_, i) => ({
                                      bedNumber: String.fromCharCode(65 + i),
                                      status: i < rmOcc ? 'occupied' : 'available',
                                    }));
                                  const availableBeds = rmBeds.filter((b) => b.status === 'available');
                                  const vacantCount = availableBeds.length > 0 ? availableBeds.length : Math.max(0, rmCap - rmOcc);
                                  const isCompletelyEmpty = rmOcc === 0;
                                  const occupancyPercent = Math.min(100, Math.round((rmOcc / rmCap) * 100));
                                  const rmImg = (rm.images && rm.images.length > 0)
                                    ? rm.images[0]
                                    : (rm.gallery && rm.gallery.length > 0 ? rm.gallery[0] : (rm.imageSrc || roomFallbackImage));

                                  return (
                                    <div
                                      key={rm._id || rm.id}
                                      style={{
                                        backgroundcolor: '#202020',
                                        borderRadius: '14px',
                                        border: isCompletelyEmpty ? '1.5px solid #D9B978' : '1px solid #E8E5DC',
                                        overflow: 'hidden',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                                        boxShadow: '0 4px 16px rgba(41, 51, 45, 0.06)',
                                      }}
                                    >
                                      {/* Card Image Banner */}
                                      <div style={{ position: 'relative', height: '175px', backgroundColor: '#FFFFFF', overflow: 'hidden' }}>
                                        <img
                                          src={rmImg}
                                          alt={`Room ${rm.roomNumber}`}
                                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                        />
                                        <div
                                          style={{
                                            position: 'absolute',
                                            inset: 0,
                                            background: 'linear-gradient(to top, rgba(0, 0, 0, 0.85) 0%, rgba(0, 0, 0, 0.25) 50%, transparent 100%)',
                                          }}
                                        />
                                        {/* Room Type Tag */}
                                        <div style={{ position: 'absolute', top: '0.75rem', left: '0.75rem' }}>
                                          <span
                                            className="banner-text-gold"
                                            style={{
                                              padding: '0.25rem 0.65rem',
                                              borderRadius: '999px',
                                              backgroundColor: 'rgba(0, 0, 0, 0.65)',
                                              backdropFilter: 'blur(6px)',
                                              border: '1px solid rgba(217, 185, 120, 0.35)',
                                              color: '#D9B978 !important',
                                              fontSize: '0.75rem',
                                              fontWeight: 600,
                                              textTransform: 'uppercase',
                                              letterSpacing: '0.04em',
                                            }}
                                          >
                                            {rm.type || 'Standard'} Room
                                          </span>
                                        </div>

                                        {/* Vacancy Badge */}
                                        <div style={{ position: 'absolute', top: '0.75rem', right: '0.75rem' }}>
                                          {isCompletelyEmpty ? (
                                            <span
                                              style={{
                                                padding: '0.25rem 0.65rem',
                                                borderRadius: '999px',
                                                backgroundColor: '#D9B978',
                                                color: '#1E2922',
                                                fontSize: '0.75rem',
                                                fontWeight: 700,
                                                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '0.3rem',
                                              }}
                                            >
                                              <Home size={13} color="#1E2922" />
                                              <span>Entire Room Vacant ({rmCap} Beds)</span>
                                            </span>
                                          ) : (
                                            <span
                                              style={{
                                                padding: '0.25rem 0.65rem',
                                                borderRadius: '999px',
                                                backgroundColor: '#10B981',
                                                color: '#202020',
                                                fontSize: '0.75rem',
                                                fontWeight: 700,
                                                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '0.3rem',
                                              }}
                                            >
                                              <Bed size={13} color="#FFFFFF" />
                                              <span>{vacantCount} of {rmCap} Beds Open</span>
                                            </span>
                                          )}
                                        </div>

                                        {/* Room Number & Floor on image */}
                                        <div style={{ position: 'absolute', bottom: '0.75rem', left: '1rem', right: '1rem', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                                          <div>
                                            <span className="banner-text-white" style={{ fontSize: '1.25rem', fontWeight: 700, color: '#FFFFFF !important', textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
                                              Room {rm.roomNumber}
                                            </span>
                                            <span className="banner-text-white" style={{ fontSize: '0.8rem', color: 'rgba(255, 255, 255, 0.85) !important', marginLeft: '0.5rem', textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
                                              Floor {rm.floor || 1} • Block A
                                            </span>
                                          </div>
                                          <div style={{ textAlign: 'right' }}>
                                            <div className="banner-text-gold" style={{ fontSize: '0.95rem', fontWeight: 700, color: '#D9B978 !important', textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
                                              ₹{(rm.rentPerBed || 6000).toLocaleString()}<span className="banner-text-white" style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.8) !important', fontWeight: 400 }}>/mo per bed</span>
                                            </div>
                                          </div>
                                        </div>
                                      </div>

                                      {/* Card Body */}
                                      <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.85rem', flex: 1 }}>
                                        {/* Occupancy Progress Meter */}
                                        <div>
                                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem', color: '#4B5563', marginBottom: '0.4rem' }}>
                                            <span style={{ fontWeight: 500 }}>Live Occupancy</span>
                                            <span style={{ color: isCompletelyEmpty ? '#166534' : '#29332D', fontWeight: 700 }}>
                                              {rmOcc}/{rmCap} Beds ({occupancyPercent}%)
                                            </span>
                                          </div>
                                          <div style={{ width: '100%', height: '7px', backgroundColor: '#E8E5DC', borderRadius: '999px', overflow: 'hidden' }}>
                                            <div
                                              style={{
                                                width: `${occupancyPercent}%`,
                                                height: '100%',
                                                backgroundColor: occupancyPercent === 0 ? 'transparent' : (occupancyPercent >= 75 ? '#D97706' : '#244B3B'),
                                                borderRadius: '999px',
                                                transition: 'width 0.3s ease',
                                              }}
                                            />
                                          </div>
                                        </div>

                                        {/* Bed Distribution Chips */}
                                        <div>
                                          <div style={{ fontSize: '0.72rem', color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700, marginBottom: '0.45rem' }}>
                                            Bed Allocation Layout
                                          </div>
                                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                                            {rmBeds.map((b, bIdx) => {
                                              const isFree = b.status === 'available';
                                              return (
                                                <span
                                                  key={bIdx}
                                                  style={{
                                                    fontSize: '0.75rem',
                                                    padding: '0.3rem 0.65rem',
                                                    borderRadius: '6px',
                                                    backgroundColor: isFree ? '#DCFCE7' : '#F3F4F6',
                                                    border: isFree ? '1px solid #86EFAC' : '1px solid #E5E7EB',
                                                    color: isFree ? '#166534' : '#6B7280',
                                                    fontWeight: 600,
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '0.35rem',
                                                  }}
                                                >
                                                  <Bed size={12} color={isFree ? '#166534' : '#9CA3AF'} />
                                                  <span>Bed {b.bedNumber}: {isFree ? 'Vacant' : 'Occupied'}</span>
                                                </span>
                                              );
                                            })}
                                          </div>
                                        </div>

                                        {/* Key Amenities */}
                                        {rm.amenities && rm.amenities.length > 0 && (
                                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', paddingTop: '0.5rem', borderTop: '1px solid #E8E5DC' }}>
                                            {rm.amenities.slice(0, 3).map((am, amIdx) => (
                                              <span
                                                key={amIdx}
                                                style={{
                                                  fontSize: '0.725rem',
                                                  color: '#202020',
                                                  backgroundColor: '#F5F3EE',
                                                  border: '1px solid #E8E5DC',
                                                  padding: '0.2rem 0.55rem',
                                                  borderRadius: '6px',
                                                  fontWeight: 500,
                                                }}
                                              >
                                                ✓ {am}
                                              </span>
                                            ))}
                                            {rm.amenities.length > 3 && (
                                              <span style={{ fontSize: '0.725rem', color: '#9E7E38', padding: '0.2rem 0.4rem', fontWeight: 600 }}>
                                                +{rm.amenities.length - 3} more
                                              </span>
                                            )}
                                          </div>
                                        )}

                                        {/* Action Buttons: View Room & Bed Layout + Request Room Transfer */}
                                        <div style={{ marginTop: 'auto', paddingTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                          <button
                                            type="button"
                                            onClick={() => setViewingRoomModal(rm)}
                                            style={{
                                              width: '100%',
                                              padding: '0.65rem 1rem',
                                              borderRadius: '8px',
                                              backgroundcolor: '#202020',
                                              border: '1px solid #E8E5DC',
                                              color: '#202020',
                                              fontSize: '0.85rem',
                                              fontWeight: 600,
                                              cursor: 'pointer',
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'center',
                                              gap: '0.5rem',
                                              transition: 'all 0.2s ease',
                                              boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.backgroundColor = '#F5F3EE';
                                              e.currentTarget.style.borderColor = '#D9B978';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.backgroundColor = '#FFFFFF';
                                              e.currentTarget.style.borderColor = '#E8E5DC';
                                            }}
                                          >
                                            <BedDouble size={16} color="#202020" />
                                            <span>View Room & Bed Layout</span>
                                            <ArrowRight size={14} color="#202020" />
                                          </button>

                                          {/* Request Room / Transfer Button under Room Bed Details & Occupancy */}
                                          {vacantCount > 0 && (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                if (user?.isPending || residentData?.isPending || residentData?.profileSummary?.status === 'pending' || !residentData?.allocatedRoom) {
                                                  setResidentActiveTab('room_bed');
                                                  setBedViewMode('my_room');
                                                  return;
                                                }
                                                setTransferTargetRoomId(rm._id);
                                                const firstFree = rmBeds.find((b) => b.status === 'available');
                                                setTransferTargetBed(firstFree ? firstFree.bedNumber : '');
                                                setTransferModalOpen(true);
                                              }}
                                              className="btn-gold"
                                              style={{
                                                width: '100%',
                                                padding: '0.65rem 1rem',
                                                borderRadius: '8px',
                                                fontSize: '0.85rem',
                                                fontWeight: 700,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '0.45rem',
                                                cursor: 'pointer',
                                                boxShadow: '0 2px 6px rgba(217, 185, 120, 0.3)',
                                                transition: 'all 0.15s ease',
                                              }}
                                            >
                                              <span>
                                                {(user?.isPending || residentData?.isPending || residentData?.profileSummary?.status === 'pending' || !residentData?.allocatedRoom)
                                                  ? 'Request Room'
                                                  : 'Request Room Transfer'}
                                              </span>
                                              <ArrowRight size={15} />
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}



                            {/* Resident Live Room Transfer Request Status */}
                            {residentData?.myRoomTransfer && residentData.myRoomTransfer.status === 'pending' && (
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'flex-start',
                                  justifyContent: 'space-between',
                                  gap: '1rem',
                                  flexWrap: 'wrap',
                                  padding: '1rem 1.25rem',
                                  backgroundColor: 'rgba(245, 158, 11, 0.1)',
                                  border: '1px solid rgba(245, 158, 11, 0.35)',
                                  borderRadius: '10px',
                                  marginTop: '0.75rem',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
                                  <Clock size={18} color="#fbbf24" style={{ flexShrink: 0, marginTop: '2px' }} />
                                  <div>
                                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#fbbf24' }}>
                                      Room Transfer Request Pending Admin Review
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: '#374151', marginTop: '0.2rem' }}>
                                      Requested Transfer: <strong>Room {residentData.myRoomTransfer.toRoomId?.roomNumber || '...'} (Bed {residentData.myRoomTransfer.toBedNumber})</strong> • Floor {residentData.myRoomTransfer.toRoomId?.floor || '1'}
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.2rem', fontStyle: 'italic' }}>
                                      Reason: "{residentData.myRoomTransfer.reason}"
                                    </div>
                                  </div>
                                </div>
                                <span
                                  style={{
                                    fontSize: '0.725rem',
                                    fontWeight: 700,
                                    padding: '0.2rem 0.65rem',
                                    borderRadius: '999px',
                                    backgroundColor: 'rgba(245, 158, 11, 0.25)',
                                    color: '#fbbf24',
                                    border: '1px solid rgba(245, 158, 11, 0.4)',
                                  }}
                                >
                                  Pending Approval
                                </span>
                              </div>
                            )}

                            {residentData?.myRoomTransfer && residentData.myRoomTransfer.status === 'approved' && (
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.65rem',
                                  padding: '0.85rem 1.15rem',
                                  backgroundColor: 'rgba(52, 211, 153, 0.1)',
                                  border: '1px solid rgba(52, 211, 153, 0.35)',
                                  borderRadius: '10px',
                                  marginTop: '0.75rem',
                                }}
                              >
                                <CheckCircle size={18} color="#34d399" style={{ flexShrink: 0 }} />
                                <div style={{ fontSize: '0.825rem', color: 'rgba(255, 255, 255, 0.9)' }}>
                                  <strong style={{ color: '#34d399' }}>Room Transfer Approved:</strong> You have been officially relocated to <strong>Room {currentAllocatedRoom?.roomNumber || user?.roomNumber} (Bed {residentData?.allocatedBed || user?.bedNumber})</strong>. Your previous allocation has been released.
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 5. RENT & PAYMENTS SETTLEMENT */}
                    {residentActiveTab === 'payments' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {/* Top Action Banner / Status Alert */}
                        {residentActionMessage && (
                          <div
                            style={{
                              padding: '1rem 1.25rem',
                              borderRadius: '10px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '1rem',
                              backgroundColor:
                                residentActionMessage.type === 'success'
                                  ? '#ECFDF5'
                                  : residentActionMessage.type === 'error'
                                    ? '#FEF2F2'
                                    : '#F5F3EE',
                              border: `1px solid ${residentActionMessage.type === 'success'
                                  ? '#A7F3D0'
                                  : residentActionMessage.type === 'error'
                                    ? '#FECACA'
                                    : '#E8E5DC'
                                }`,
                              color:
                                residentActionMessage.type === 'success'
                                  ? '#166534'
                                  : residentActionMessage.type === 'error'
                                    ? '#DC2626'
                                    : '#244B3B',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                              {residentActionMessage.type === 'success' ? (
                                <CheckCircle2 size={18} />
                              ) : residentActionMessage.type === 'error' ? (
                                <AlertCircle size={18} />
                              ) : (
                                <CreditCard size={18} />
                              )}
                              <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                                {residentActionMessage.text}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setResidentActionMessage(null)}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'inherit',
                                cursor: 'pointer',
                                opacity: 0.7,
                              }}
                            >
                              <X size={16} />
                            </button>
                          </div>
                        )}

                        {/* Section Header Card */}
                        <div style={cardStyle}>
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '1rem',
                              marginBottom: '1.5rem',
                            }}
                          >
                            <div>
                              <h3
                                style={{
                                  fontSize: '1.25rem',
                                  color: '#202020',
                                  fontWeight: 600,
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.55rem',
                                  margin: 0,
                                }}
                              >
                                <CreditCard size={20} color="#47745C" />
                                <span>Rent & Payments Settlement</span>
                              </h3>
                              <p style={{ fontSize: '0.825rem', color: '#4B5563', margin: '0.25rem 0 0 0' }}>
                                Pay room rent online via Razorpay, clear dues, and download official receipts.
                              </p>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                onClick={() => handleResidentRazorpayPay()}
                                disabled={residentPayProcessing}
                                className="btn-gold"
                                style={{
                                  padding: '0.65rem 1.4rem',
                                  fontSize: '0.85rem',
                                  fontWeight: 600,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.5rem',
                                  cursor: residentPayProcessing ? 'not-allowed' : 'pointer',
                                  boxShadow: '0 4px 14px rgba(201, 169, 110, 0.35)',
                                  opacity: residentPayProcessing ? 0.7 : 1,
                                }}
                              >
                                <CreditCard size={16} />
                                <span>
                                  {residentPayProcessing
                                    ? 'Processing Payment...'
                                    : residentData?.pendingDues > 0
                                      ? `Pay Dues (₹${Number(residentData.pendingDues).toLocaleString('en-IN')})`
                                      : `Pay Rent (₹${Number(residentData?.currentMonthRent || currentAllocatedRoom?.rentPerBed || 5000).toLocaleString('en-IN')})`}
                                </span>
                              </button>
                            </div>
                          </div>

                          {/* 3 Overview Stat Tiles */}
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                              gap: '1rem',
                              marginBottom: '1.5rem',
                            }}
                          >
                            {/* 1. Monthly Rent Rate */}
                            <div
                              style={{
                                backgroundColor: '#F5F3EE',
                                border: '1px solid #E8E5DC',
                                borderRadius: '10px',
                                padding: '1.15rem',
                              }}
                            >
                              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#4B5563', marginBottom: '0.35rem', fontWeight: 600 }}>
                                Current Monthly Rent
                              </div>
                              <div style={{ fontSize: '1.65rem', fontWeight: 700, color: '#202020', fontFamily: 'serif' }}>
                                ₹{Number(residentData?.currentMonthRent || currentAllocatedRoom?.rentPerBed || 5000).toLocaleString('en-IN')}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#47745C', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 500 }}>
                                <Calendar size={13} />
                                <span>Due by 5th of each month</span>
                              </div>
                            </div>

                            {/* 2. Outstanding Dues */}
                            <div
                              style={{
                                backgroundColor: '#F5F3EE',
                                border: `1px solid ${residentData?.pendingDues > 0 ? '#FECACA' : '#E8E5DC'}`,
                                borderRadius: '10px',
                                padding: '1.15rem',
                              }}
                            >
                              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#4B5563', marginBottom: '0.35rem', fontWeight: 600 }}>
                                Outstanding Dues
                              </div>
                              <div
                                style={{
                                  fontSize: '1.65rem',
                                  fontWeight: 700,
                                  color: residentData?.pendingDues > 0 ? '#DC2626' : '#166534',
                                  fontFamily: 'serif',
                                }}
                              >
                                ₹{Number(residentData?.pendingDues || 0).toLocaleString('en-IN')}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: residentData?.pendingDues > 0 ? '#DC2626' : '#166534', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 500 }}>
                                {residentData?.pendingDues > 0 ? <AlertCircle size={13} /> : <CheckCircle2 size={13} />}
                                <span>{residentData?.pendingDues > 0 ? 'Payment required' : 'No dues pending'}</span>
                              </div>
                            </div>

                            {/* 3. Secure Razorpay Checkout */}
                            <div
                              style={{
                                backgroundColor: '#F5F3EE',
                                border: '1px solid #E8E5DC',
                                borderRadius: '10px',
                                padding: '1.15rem',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                              }}
                            >
                              <div>
                                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#202020', fontWeight: 600, marginBottom: '0.35rem' }}>
                                  Instant Checkout
                                </div>
                                <div style={{ fontSize: '0.8rem', color: '#4B5563', lineHeight: 1.4 }}>
                                  UPI, Cards & NetBanking via Razorpay with instant receipt.
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleResidentRazorpayPay()}
                                disabled={residentPayProcessing}
                                style={{
                                  marginTop: '0.75rem',
                                  width: '100%',
                                  padding: '0.55rem 0.85rem',
                                  borderRadius: '6px',
                                  backgroundColor: '#244B3B',
                                  color: '#202020',
                                  border: 'none',
                                  fontSize: '0.8rem',
                                  fontWeight: 600,
                                  cursor: residentPayProcessing ? 'not-allowed' : 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '0.4rem',
                                }}
                              >
                                <ShieldCheck size={14} />
                                <span>{residentPayProcessing ? 'Opening Gateway...' : 'Pay Online Now'}</span>
                              </button>
                            </div>
                          </div>

                          {/* Invoices and Payments Records */}
                          <div style={{ borderTop: '1px solid #E8E5DC', paddingTop: '1.25rem' }}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1rem' }}>
                              <h4 style={{ fontSize: '0.95rem', color: '#202020', fontWeight: 600, margin: 0 }}>
                                Payment Records & Invoices
                              </h4>
                              <div style={{ display: 'flex', gap: '0.4rem' }}>
                                {['All', 'Paid', 'Pending', 'Overdue'].map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => setResidentPaymentStatusFilter(st)}
                                    style={{
                                      padding: '0.35rem 0.75rem',
                                      borderRadius: '999px',
                                      fontSize: '0.75rem',
                                      cursor: 'pointer',
                                      border:
                                        residentPaymentStatusFilter === st
                                          ? '1px solid #244B3B'
                                          : '1px solid #E8E5DC',
                                      backgroundColor:
                                        residentPaymentStatusFilter === st
                                          ? '#244B3B'
                                          : '#FFFFFF',
                                      color: residentPaymentStatusFilter === st ? '#FFFFFF' : '#4B5563',
                                      fontWeight: residentPaymentStatusFilter === st ? 600 : 400,
                                    }}
                                  >
                                    {st}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Payment Records List / Table */}
                            {(() => {
                              const records = (residentData?.myPayments || []).filter((p) => {
                                if (residentPaymentStatusFilter === 'All') return true;
                                return String(p.status || '').toLowerCase() === residentPaymentStatusFilter.toLowerCase();
                              });

                              if (records.length === 0) {
                                return (
                                  <div
                                    style={{
                                      padding: '2.5rem 1.5rem',
                                      textAlign: 'center',
                                      backgroundColor: '#F5F3EE',
                                      borderRadius: '8px',
                                      border: '1px dashed #E8E5DC',
                                    }}
                                  >
                                    <CreditCard size={32} color="#CBD5E1" style={{ margin: '0 auto 0.75rem' }} />
                                    <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#202020', marginBottom: '0.35rem' }}>
                                      {residentPaymentStatusFilter === 'All' ? 'No Payment Invoices Recorded' : `No ${residentPaymentStatusFilter} Payments`}
                                    </div>
                                    <p style={{ fontSize: '0.8rem', color: '#4B5563', maxWidth: '420px', margin: '0 auto 1.25rem' }}>
                                      You can directly pay your room rent online. An official receipt will be generated automatically.
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => handleResidentRazorpayPay()}
                                      className="btn-gold"
                                      style={{
                                        padding: '0.6rem 1.25rem',
                                        fontSize: '0.825rem',
                                        fontWeight: 600,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.45rem',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      <CreditCard size={15} />
                                      <span>Pay Current Rent Online</span>
                                    </button>
                                  </div>
                                );
                              }

                              return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                  {records.map((pmt) => {
                                    const st = String(pmt.status || 'pending').toLowerCase();
                                    const isPaid = st === 'paid';
                                    const isOverdue = st === 'overdue';
                                    return (
                                      <div
                                        key={pmt._id || pmt.id}
                                        style={{
                                          backgroundcolor: '#202020',
                                          border: '1px solid #E8E5DC',
                                          borderRadius: '10px',
                                          padding: '1rem 1.25rem',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'space-between',
                                          flexWrap: 'wrap',
                                          gap: '1rem',
                                          transition: 'all 0.15s ease',
                                          boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                                        }}
                                      >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', minWidth: '220px' }}>
                                          <div
                                            style={{
                                              width: '42px',
                                              height: '42px',
                                              borderRadius: '8px',
                                              backgroundColor: isPaid
                                                ? '#DCFCE7'
                                                : isOverdue
                                                  ? '#FEE2E2'
                                                  : '#FEF3C7',
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'center',
                                              color: isPaid ? '#166534' : isOverdue ? '#DC2626' : '#B45309',
                                            }}
                                          >
                                            <CreditCard size={20} />
                                          </div>
                                          <div>
                                            <div style={{ fontSize: '0.925rem', fontWeight: 600, color: '#202020', textTransform: 'capitalize' }}>
                                              {pmt.type || 'Rent'} • {pmt.month || 'Billing Cycle'}
                                            </div>
                                            <div style={{ fontSize: '0.775rem', color: '#4B5563', marginTop: '0.2rem' }}>
                                              Due Date: {pmt.dueDate ? new Date(pmt.dueDate).toLocaleDateString('en-IN') : 'N/A'}
                                              {pmt.transactionId && ` • Ref: ${pmt.transactionId}`}
                                            </div>
                                          </div>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
                                          <div style={{ textAlign: 'right' }}>
                                            <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#202020', fontFamily: 'serif' }}>
                                              ₹{Number(pmt.amount || 0).toLocaleString('en-IN')}
                                            </div>
                                            <span
                                              style={{
                                                display: 'inline-block',
                                                fontSize: '0.675rem',
                                                fontWeight: 700,
                                                padding: '0.15rem 0.55rem',
                                                borderRadius: '999px',
                                                textTransform: 'uppercase',
                                                backgroundColor: isPaid
                                                  ? '#DCFCE7'
                                                  : isOverdue
                                                    ? '#FEE2E2'
                                                    : '#FEF3C7',
                                                color: isPaid ? '#166534' : isOverdue ? '#DC2626' : '#B45309',
                                                marginTop: '0.2rem',
                                              }}
                                            >
                                              {pmt.status || 'Pending'}
                                            </span>
                                          </div>

                                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            {isPaid ? (
                                              <button
                                                type="button"
                                                onClick={() => setAdminViewingReceipt(pmt)}
                                                style={{
                                                  padding: '0.5rem 1rem',
                                                  borderRadius: '6px',
                                                  backgroundcolor: '#202020',
                                                  border: '1px solid #E8E5DC',
                                                  color: '#202020',
                                                  fontSize: '0.775rem',
                                                  fontWeight: 600,
                                                  display: 'inline-flex',
                                                  alignItems: 'center',
                                                  gap: '0.4rem',
                                                  cursor: 'pointer',
                                                }}
                                                title="View and print official payment receipt"
                                              >
                                                <FileText size={14} color="#47745C" />
                                                <span>Official Receipt</span>
                                              </button>
                                            ) : (
                                              <button
                                                type="button"
                                                onClick={() => handleResidentRazorpayPay(pmt)}
                                                disabled={residentPayProcessing}
                                                className="btn-gold"
                                                style={{
                                                  padding: '0.5rem 1rem',
                                                  fontSize: '0.775rem',
                                                  fontWeight: 600,
                                                  display: 'inline-flex',
                                                  alignItems: 'center',
                                                  gap: '0.4rem',
                                                  cursor: residentPayProcessing ? 'not-allowed' : 'pointer',
                                                }}
                                              >
                                                <CreditCard size={14} />
                                                <span>Pay with Razorpay</span>
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 1. MY COMPLAINTS & SERVICE REQUESTS */}
                    {residentActiveTab === 'complaints' && (
                      <div style={cardStyle}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
                          <div>
                            <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <Wrench size={18} color="#f59e0b" />
                              <span>My Complaints & Service Requests</span>
                            </h3>
                            <p style={{ fontSize: '0.8rem', color: '#4B5563', marginTop: '0.2rem' }}>
                              Track real-time maintenance status, technician assignments, and remarks for your room.
                            </p>
                          </div>

                          <Link
                            to="/complaints"
                            className="btn-gold"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none', padding: '0.55rem 1.15rem', fontSize: '0.85rem' }}
                          >
                            <Plus size={16} />
                            <span>Submit New Request</span>
                          </Link>
                        </div>

                        {(!residentData?.myComplaints || residentData.myComplaints.length === 0) ? (
                          <div style={{ textAlign: 'center', padding: '3rem 1.5rem', color: '#4B5563' }}>
                            <Wrench size={40} color="rgba(255,255,255,0.2)" style={{ marginBottom: '1rem' }} />
                            <div style={{ fontSize: '1rem', color: '#202020', fontWeight: 600, marginBottom: '0.35rem' }}>No Service Complaints Logged</div>
                            <p style={{ fontSize: '0.85rem', color: '#4B5563', maxWidth: '420px', margin: '0 auto 1.5rem auto' }}>
                              Everything looks in order! If you ever face plumbing, electrical, Wi-Fi or room repair issues, submit a ticket for prompt resolution.
                            </p>
                            <Link
                              to="/complaints"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                textDecoration: 'none',
                                padding: '0.65rem 1.25rem',
                                fontSize: '0.85rem',
                                backgroundColor: '#F9FAFB',
                                border: '1px solid #E5E5E5',
                                borderRadius: '8px',
                                color: '#202020',
                              }}
                            >
                              <Plus size={15} />
                              <span>Submit First Request</span>
                            </Link>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {residentData.myComplaints.map((c) => (
                              <div
                                key={c._id}
                                style={{
                                  padding: '1.25rem',
                                  borderRadius: '8px',
                                  backgroundColor: '#F9FAFB',
                                  border: '1px solid #E5E5E5',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '0.75rem',
                                }}
                              >
                                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                    <span
                                      style={{
                                        fontSize: '0.725rem',
                                        padding: '0.2rem 0.6rem',
                                        borderRadius: '999px',
                                        backgroundColor: 'rgba(201, 169, 110, 0.15)',
                                        color: '#c9a96e',
                                        textTransform: 'capitalize',
                                        fontWeight: 600,
                                      }}
                                    >
                                      {c.category || 'General'}
                                    </span>
                                    <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#202020' }}>
                                      {c.title}
                                    </span>
                                  </div>

                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <span
                                      style={{
                                        fontSize: '0.725rem',
                                        padding: '0.25rem 0.75rem',
                                        borderRadius: '999px',
                                        fontWeight: 600,
                                        textTransform: 'capitalize',
                                        backgroundColor:
                                          c.status === 'resolved'
                                            ? 'rgba(16, 185, 129, 0.2)'
                                            : c.status === 'inProgress' || c.status === 'in-progress'
                                              ? 'rgba(245, 158, 11, 0.2)'
                                              : c.status === 'cancelled'
                                                ? 'rgba(255, 255, 255, 0.1)'
                                                : 'rgba(239, 68, 68, 0.2)',
                                        color:
                                          c.status === 'resolved'
                                            ? '#6ee7b7'
                                            : c.status === 'inProgress' || c.status === 'in-progress'
                                              ? '#fbbf24'
                                              : c.status === 'cancelled'
                                                ? '#9ca3af'
                                                : '#f87171',
                                      }}
                                    >
                                      {c.status}
                                    </span>
                                    <span style={{ fontSize: '0.75rem', color: '#4B5563' }}>
                                      {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : ''}
                                    </span>
                                  </div>
                                </div>

                                {c.description && (
                                  <p style={{ fontSize: '0.825rem', color: '#4B5563', lineHeight: 1.55 }}>
                                    {c.description}
                                  </p>
                                )}

                                {c.adminNotes && (
                                  <div style={{ padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: 'rgba(201, 169, 110, 0.08)', border: '1px solid rgba(201, 169, 110, 0.2)', fontSize: '0.775rem', color: '#374151' }}>
                                    <span style={{ fontWeight: 600, color: '#c9a96e' }}>Staff / Admin Remarks: </span>
                                    {c.adminNotes}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 2. MY GUEST & VISITOR HISTORY */}
                    {residentActiveTab === 'visitors' && (
                      <div style={cardStyle}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
                          <div>
                            <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <Users size={18} color="#60a5fa" />
                              <span>My Guest & Visitor History</span>
                            </h3>
                            <p style={{ fontSize: '0.8rem', color: '#4B5563', marginTop: '0.2rem' }}>
                              Pre-registered guest logs, arrival security passes, and departure timestamps at the hostel gate. Click any guest to view full pass details.
                            </p>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                            {residentData?.myVisitors?.length > 0 && (
                              <button
                                type="button"
                                onClick={handleClearAllVisitors}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.4rem',
                                  padding: '0.55rem 0.95rem',
                                  fontSize: '0.8rem',
                                  cursor: 'pointer',
                                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                                  border: '1px solid rgba(239, 68, 68, 0.3)',
                                  color: '#f87171',
                                  borderRadius: '8px',
                                  fontWeight: 500,
                                  transition: 'all 0.15s ease',
                                }}
                                title="Clear entire visitor history"
                              >
                                <Trash2 size={14} />
                                <span>Clear All History</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={handleOpenPreRegister}
                              className="btn-gold"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 1.15rem', fontSize: '0.85rem', cursor: 'pointer' }}
                            >
                              <Plus size={16} />
                              <span>Pre-register Guest</span>
                            </button>
                          </div>
                        </div>

                        {(!residentData?.myVisitors || residentData.myVisitors.length === 0) ? (
                          <div style={{ textAlign: 'center', padding: '3rem 1.5rem', color: '#4B5563' }}>
                            <Users size={40} color="rgba(255,255,255,0.2)" style={{ marginBottom: '1rem' }} />
                            <div style={{ fontSize: '1rem', color: '#202020', fontWeight: 600, marginBottom: '0.35rem' }}>No Visitor History Recorded</div>
                            <p style={{ fontSize: '0.85rem', color: '#4B5563', maxWidth: '420px', margin: '0 auto 1.5rem auto' }}>
                              Expecting a parent, sibling or friend? Pre-register their arrival details for instant security gate clearance.
                            </p>
                            <button
                              type="button"
                              onClick={handleOpenPreRegister}
                              className="btn-gold"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '0.65rem 1.25rem',
                                fontSize: '0.85rem',
                                cursor: 'pointer',
                              }}
                            >
                              <Plus size={15} />
                              <span>Pre-register a Visitor</span>
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {residentData.myVisitors.map((v) => {
                              const isApproved = v.approvalStatus === 'approved';
                              const isPending = !v.approvalStatus || v.approvalStatus === 'pending';
                              const isRejected = v.approvalStatus === 'rejected';

                              return (
                                <div
                                  key={v._id}
                                  onClick={() => handleOpenVisitorDetail(v)}
                                  style={{
                                    padding: '1.25rem',
                                    borderRadius: '8px',
                                    backgroundColor: '#F9FAFB',
                                    border: isPending
                                      ? '1px solid rgba(245, 158, 11, 0.3)'
                                      : isApproved
                                        ? '1px solid rgba(16, 185, 129, 0.25)'
                                        : '1px solid rgba(255,255,255,0.06)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '1rem',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease',
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.borderColor = 'rgba(201, 169, 110, 0.5)';
                                    e.currentTarget.style.transform = 'translateY(-2px)';
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.borderColor = isPending
                                      ? 'rgba(245, 158, 11, 0.3)'
                                      : isApproved
                                        ? 'rgba(16, 185, 129, 0.25)'
                                        : 'rgba(255,255,255,0.06)';
                                    e.currentTarget.style.transform = 'translateY(0)';
                                  }}
                                >
                                  <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                                      <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#202020' }}>{v.visitorName}</span>
                                      {v.phone && (
                                        <span style={{ fontSize: '0.75rem', color: '#4B5563' }}>• {v.phone}</span>
                                      )}
                                      <span
                                        style={{
                                          fontSize: '0.7rem',
                                          padding: '0.15rem 0.55rem',
                                          borderRadius: '999px',
                                          fontWeight: 600,
                                          backgroundColor: isApproved
                                            ? 'rgba(16, 185, 129, 0.2)'
                                            : isPending
                                              ? 'rgba(245, 158, 11, 0.2)'
                                              : 'rgba(239, 68, 68, 0.2)',
                                          color: isApproved ? '#34d399' : isPending ? '#fbbf24' : '#f87171',
                                        }}
                                      >
                                        {isApproved ? '✓ Approved' : isPending ? '⏳ Awaiting Admin Approval' : '✕ Rejected'}
                                      </span>
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: '#4B5563' }}>
                                      Purpose: <span style={{ color: '#202020' }}>{v.purpose || 'Personal Visit'}</span>
                                      {(v.idProofType || v.idProofNumber) && (
                                        <span style={{ marginLeft: '0.5rem', color: '#c9a96e' }}>
                                          • 🪪 {v.idProofType || 'ID'}: {v.idProofNumber || v.idProof || 'Submitted'}
                                        </span>
                                      )}
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.25rem' }}>
                                      Entry: {v.entryTime ? new Date(v.entryTime).toLocaleString('en-IN') : 'Scheduled'}
                                      {v.exitTime && ` • Departed: ${new Date(v.exitTime).toLocaleString('en-IN')}`}
                                    </div>
                                  </div>

                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                    <span
                                      style={{
                                        display: 'inline-block',
                                        fontSize: '0.75rem',
                                        padding: '0.3rem 0.85rem',
                                        borderRadius: '999px',
                                        fontWeight: 600,
                                        backgroundColor: v.exitTime
                                          ? 'rgba(255,255,255,0.08)'
                                          : isApproved
                                            ? 'rgba(16, 185, 129, 0.2)'
                                            : 'rgba(245, 158, 11, 0.15)',
                                        color: v.exitTime ? '#9ca3af' : isApproved ? '#34d399' : '#fbbf24',
                                      }}
                                    >
                                      {v.exitTime ? 'Departed' : isApproved ? 'Approved for Gate' : 'Pending Review'}
                                    </span>
                                    <span style={{ fontSize: '0.75rem', color: isApproved ? '#c9a96e' : '#fbbf24', fontWeight: 600 }}>
                                      {isApproved ? 'View Gate Pass →' : 'Review Status →'}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteVisitor(v._id, v.visitorName);
                                      }}
                                      title="Delete guest record from history"
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '0.3rem',
                                        padding: '0.35rem 0.65rem',
                                        borderRadius: '6px',
                                        backgroundColor: 'rgba(239, 68, 68, 0.12)',
                                        border: '1px solid rgba(239, 68, 68, 0.3)',
                                        color: '#f87171',
                                        fontSize: '0.75rem',
                                        fontWeight: 500,
                                        cursor: 'pointer',
                                        transition: 'all 0.15s ease',
                                      }}
                                      onMouseEnter={(e) => {
                                        e.currentTarget.style.backgroundColor = '#ef4444';
                                        e.currentTarget.style.color = '#ffffff';
                                      }}
                                      onMouseLeave={(e) => {
                                        e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.12)';
                                        e.currentTarget.style.color = '#f87171';
                                      }}
                                    >
                                      <Trash2 size={13} />
                                      <span>Delete</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3. TODAY'S DINING MENU */}
                    {residentActiveTab === 'dining' && (
                      <div style={cardStyle}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem' }}>
                          <div>
                            <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <Utensils size={18} color="#ec4899" />
                              <span>Today's Mess Menu</span>
                              {residentData?.todayMenu?.isVeg && (
                                <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.6rem', borderRadius: '999px', backgroundColor: 'rgba(52, 211, 153, 0.15)', color: '#34d399', fontWeight: 600 }}>
                                  🌱 Pure Veg
                                </span>
                              )}
                            </h3>
                            <p style={{ fontSize: '0.8rem', color: '#4B5563', marginTop: '0.2rem' }}>
                              Fresh meals prepared daily by the hostel kitchen team with dietary standards. Click any meal to view full details.
                            </p>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              onClick={() => handleOpenWeeklySchedule()}
                              className="btn-gold"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 1.15rem', fontSize: '0.85rem', cursor: 'pointer' }}
                            >
                              <Calendar size={15} />
                              <span>Weekly Schedule</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setFeedbackModalOpen(true)}
                              className="btn-secondary"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 1rem', fontSize: '0.825rem', cursor: 'pointer' }}
                            >
                              <Star size={14} color="#f59e0b" />
                              <span>Rate Meals</span>
                            </button>
                          </div>
                        </div>

                        {/* Mess Subscription Banner */}
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '1rem',
                            padding: '1rem 1.25rem',
                            borderRadius: '8px',
                            backgroundColor: 'rgba(236, 72, 153, 0.08)',
                            border: '1px solid rgba(236, 72, 153, 0.2)',
                            marginBottom: '1.5rem',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#202020' }}>
                              Mess Subscription Status: <span style={{ color: '#ec4899', textTransform: 'capitalize' }}>{residentData?.messSubscriptionStatus || (residentData?.mySubscription ? 'Active' : 'Not Subscribed')}</span>
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#4B5563', marginTop: '0.15rem' }}>
                              Covers all daily meals (Breakfast, Lunch, and Dinner) prepared at the hostel dining facility.
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenWeeklySchedule()}
                            style={{
                              fontSize: '0.8rem',
                              color: '#ec4899',
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              cursor: 'pointer',
                              fontWeight: 600,
                            }}
                          >
                            View Full Schedule →
                          </button>
                        </div>

                        {residentData?.todayMenu ? (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
                            {/* Breakfast Card */}
                            <div
                              onClick={() => handleOpenMenuDetail(residentData.todayMenu)}
                              style={{ padding: '1.25rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', display: 'flex', flexDirection: 'column', gap: '0.75rem', cursor: 'pointer', transition: 'all 0.2s ease' }}
                              onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201, 169, 110, 0.4)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', color: '#c9a96e', textTransform: 'uppercase' }}>
                                  🍳 Breakfast
                                </span>
                                <span style={{ fontSize: '0.725rem', color: '#4B5563' }}>7:30 AM – 9:30 AM</span>
                              </div>
                              <div style={{ fontSize: '0.925rem', color: '#202020', lineHeight: 1.55 }}>
                                {residentData.todayMenu.breakfast}
                              </div>
                            </div>

                            {/* Lunch Card */}
                            <div
                              onClick={() => handleOpenMenuDetail(residentData.todayMenu)}
                              style={{ padding: '1.25rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', display: 'flex', flexDirection: 'column', gap: '0.75rem', cursor: 'pointer', transition: 'all 0.2s ease' }}
                              onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201, 169, 110, 0.4)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', color: '#202020', textTransform: 'uppercase' }}>
                                  🍛 Lunch
                                </span>
                                <span style={{ fontSize: '0.725rem', color: '#4B5563' }}>12:30 PM – 2:30 PM</span>
                              </div>
                              <div style={{ fontSize: '0.925rem', color: '#202020', lineHeight: 1.55 }}>
                                {residentData.todayMenu.lunch}
                              </div>
                            </div>

                            {/* Dinner Card */}
                            <div
                              onClick={() => handleOpenMenuDetail(residentData.todayMenu)}
                              style={{ padding: '1.25rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', display: 'flex', flexDirection: 'column', gap: '0.75rem', cursor: 'pointer', transition: 'all 0.2s ease' }}
                              onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(201, 169, 110, 0.4)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', color: '#ec4899', textTransform: 'uppercase' }}>
                                  🍲 Dinner
                                </span>
                                <span style={{ fontSize: '0.725rem', color: '#4B5563' }}>7:30 PM – 9:30 PM</span>
                              </div>
                              <div style={{ fontSize: '0.925rem', color: '#202020', lineHeight: 1.55 }}>
                                {residentData.todayMenu.dinner}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div style={{ textAlign: 'center', padding: '3rem 1.5rem', color: '#4B5563' }}>
                            <Utensils size={40} color="rgba(255,255,255,0.2)" style={{ marginBottom: '1rem' }} />
                            <div style={{ fontSize: '1rem', color: '#202020', fontWeight: 600, marginBottom: '0.35rem' }}>No Menu Published For Today</div>
                            <p style={{ fontSize: '0.85rem', color: '#4B5563', maxWidth: '420px', margin: '0 auto 1.5rem auto' }}>
                              Today's dining schedule is being updated by the chef. You can browse the standard weekly menu and meal times below.
                            </p>
                            <button
                              type="button"
                              onClick={() => handleOpenWeeklySchedule()}
                              className="btn-gold"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '0.65rem 1.25rem',
                                fontSize: '0.85rem',
                                cursor: 'pointer',
                              }}
                            >
                              <Utensils size={15} />
                              <span>View Weekly Menu</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 4. HOSTEL NOTICES */}
                    {residentActiveTab === 'notices' && (
                      <div style={cardStyle}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
                          <div>
                            <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <Bell size={18} color="#06b6d4" />
                              <span>Hostel Notices</span>
                              {unreadNoticesCount > 0 && (
                                <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: 'rgba(6, 182, 212, 0.2)', color: '#06b6d4', fontWeight: 600 }}>
                                  {unreadNoticesCount} Unread
                                </span>
                              )}
                            </h3>
                            <p style={{ fontSize: '0.8rem', color: '#4B5563', marginTop: '0.2rem' }}>
                              Important community alerts, curfew timings, maintenance schedules, and holiday announcements. Click any notice to view full details.
                            </p>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                            {unreadNoticesCount > 0 && (
                              <button
                                type="button"
                                onClick={handleMarkAllNoticesRead}
                                className="btn-secondary"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1rem', fontSize: '0.825rem', cursor: 'pointer' }}
                              >
                                <CheckCircle2 size={14} color="#34d399" />
                                <span>Mark All as Read</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={handleOpenAllNotices}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.45rem',
                                fontSize: '0.85rem',
                                color: '#c9a96e',
                                background: 'none',
                                border: 'none',
                                padding: '0.35rem 0.65rem',
                                borderRadius: '6px',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              <span>Notice Board Hub</span>
                              <ArrowRight size={14} />
                            </button>
                          </div>
                        </div>

                        {(!residentData?.latestNotices || residentData.latestNotices.length === 0) ? (
                          <div style={{ textAlign: 'center', padding: '3rem 1.5rem', color: '#4B5563' }}>
                            <Bell size={40} color="rgba(255,255,255,0.2)" style={{ marginBottom: '1rem' }} />
                            <div style={{ fontSize: '1rem', color: '#202020', fontWeight: 600, marginBottom: '0.35rem' }}>No Active Announcements</div>
                            <p style={{ fontSize: '0.85rem', color: '#4B5563' }}>
                              There are currently no public announcements or circulars posted by the hostel warden.
                            </p>
                          </div>
                        ) : (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                            {residentData.latestNotices.map((n) => {
                              const read = isNoticeRead(n);
                              return (
                                <div
                                  key={n._id}
                                  onClick={() => handleOpenNoticeDetail(n)}
                                  style={{
                                    padding: '1.25rem',
                                    borderRadius: '10px',
                                    backgroundColor: read ? 'rgba(255,255,255,0.02)' : 'rgba(6, 182, 212, 0.05)',
                                    border: read ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(6, 182, 212, 0.35)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    gap: '1rem',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease',
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.borderColor = 'rgba(6, 182, 212, 0.6)';
                                    e.currentTarget.style.transform = 'translateY(-2px)';
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.borderColor = read ? 'rgba(255,255,255,0.06)' : 'rgba(6, 182, 212, 0.35)';
                                    e.currentTarget.style.transform = 'translateY(0)';
                                  }}
                                >
                                  <div>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                        <span
                                          style={{
                                            fontSize: '0.7rem',
                                            padding: '0.2rem 0.6rem',
                                            borderRadius: '999px',
                                            backgroundColor: n.isImportant ? 'rgba(239,68,68,0.2)' : 'rgba(6,182,212,0.15)',
                                            color: n.isImportant ? '#f87171' : '#06b6d4',
                                            textTransform: 'capitalize',
                                            fontWeight: 600,
                                          }}
                                        >
                                          {n.category || 'General'}
                                        </span>
                                        {n.isImportant && (
                                          <span style={{ fontSize: '0.7rem', color: '#f87171', fontWeight: 600 }}>Important</span>
                                        )}
                                        {(n.visitorId || (n.title && n.title.includes('Guest Pre-Registration'))) && (
                                          <span style={{ fontSize: '0.68rem', padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', fontWeight: 700 }}>
                                            🪪 Guest Approval Request
                                          </span>
                                        )}
                                      </div>
                                      <span
                                        style={{
                                          fontSize: '0.68rem',
                                          padding: '0.15rem 0.55rem',
                                          borderRadius: '999px',
                                          fontWeight: 600,
                                          backgroundColor: read ? 'rgba(255,255,255,0.06)' : 'rgba(6, 182, 212, 0.25)',
                                          color: read ? 'rgba(255,255,255,0.45)' : '#06b6d4',
                                        }}
                                      >
                                        {read ? '✓ Viewed' : '● Unread'}
                                      </span>
                                    </div>
                                    <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#202020', marginBottom: '0.4rem' }}>{n.title}</div>
                                    <p style={{ fontSize: '0.825rem', color: '#4B5563', lineHeight: 1.55 }}>
                                      {n.content || n.description || ''}
                                    </p>
                                  </div>
                                  <div style={{ paddingTop: '0.75rem', borderTop: '1px solid #E5E5E5', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.725rem', color: '#4B5563' }}>
                                    <span>{n.createdAt || n.publishedAt ? new Date(n.createdAt || n.publishedAt).toLocaleDateString('en-IN') : ''}</span>
                                    <span style={{ color: '#c9a96e', fontWeight: 500 }}>View Details →</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 5. RENT & PAYMENTS SETTLEMENT */}
                    {residentActiveTab === 'payments' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {/* Top Action Banner / Status Alert */}
                        {residentActionMessage && (
                          <div
                            style={{
                              padding: '1rem 1.25rem',
                              borderRadius: '10px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '1rem',
                              backgroundColor:
                                residentActionMessage.type === 'success'
                                  ? 'rgba(52, 211, 153, 0.12)'
                                  : residentActionMessage.type === 'error'
                                    ? 'rgba(239, 68, 68, 0.12)'
                                    : 'rgba(201, 169, 110, 0.12)',
                              border: `1px solid ${residentActionMessage.type === 'success'
                                  ? 'rgba(52, 211, 153, 0.35)'
                                  : residentActionMessage.type === 'error'
                                    ? 'rgba(239, 68, 68, 0.35)'
                                    : 'rgba(201, 169, 110, 0.35)'
                                }`,
                              color:
                                residentActionMessage.type === 'success'
                                  ? '#34d399'
                                  : residentActionMessage.type === 'error'
                                    ? '#f87171'
                                    : '#c9a96e',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                              {residentActionMessage.type === 'success' ? (
                                <CheckCircle2 size={18} />
                              ) : residentActionMessage.type === 'error' ? (
                                <AlertCircle size={18} />
                              ) : (
                                <CreditCard size={18} />
                              )}
                              <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>
                                {residentActionMessage.text}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setResidentActionMessage(null)}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'inherit',
                                cursor: 'pointer',
                                opacity: 0.7,
                              }}
                            >
                              <X size={16} />
                            </button>
                          </div>
                        )}

                        {/* Section Header Card */}
                        <div style={cardStyle}>
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '1rem',
                              marginBottom: '1.5rem',
                            }}
                          >
                            <div>
                              <h3
                                style={{
                                  fontSize: '1.25rem',
                                  color: '#202020',
                                  fontWeight: 600,
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.55rem',
                                }}
                              >
                                <CreditCard size={20} color="#c9a96e" />
                                <span>Rent & Payments Settlement</span>
                              </h3>
                              <p style={{ fontSize: '0.825rem', color: '#4B5563', marginTop: '0.25rem' }}>
                                Pay room rent online via Razorpay, clear dues, and download official receipts.
                              </p>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                onClick={() => handleResidentRazorpayPay()}
                                disabled={residentPayProcessing}
                                className="btn-gold"
                                style={{
                                  padding: '0.65rem 1.4rem',
                                  fontSize: '0.85rem',
                                  fontWeight: 600,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.5rem',
                                  cursor: residentPayProcessing ? 'not-allowed' : 'pointer',
                                  boxShadow: '0 4px 14px rgba(201, 169, 110, 0.35)',
                                  opacity: residentPayProcessing ? 0.7 : 1,
                                }}
                              >
                                <CreditCard size={16} />
                                <span>
                                  {residentPayProcessing
                                    ? 'Processing Payment...'
                                    : residentData?.pendingDues > 0
                                      ? `Pay Dues (₹${Number(residentData.pendingDues).toLocaleString('en-IN')})`
                                      : `Pay Rent (₹${Number(residentData?.currentMonthRent || currentAllocatedRoom?.rentPerBed || 5000).toLocaleString('en-IN')})`}
                                </span>
                              </button>
                            </div>
                          </div>

                          {/* Razorpay Test Mode Helper Tip */}
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.65rem',
                              background: 'rgba(201, 169, 110, 0.08)',
                              border: '1px solid rgba(201, 169, 110, 0.25)',
                              borderRadius: '8px',
                              padding: '0.6rem 0.9rem',
                              marginBottom: '1.25rem',
                              fontSize: '0.8rem',
                              color: '#e2d3b5',
                            }}
                          >
                            <span style={{ fontSize: '1.1rem' }}>💡</span>
                            <span>
                              <strong>Razorpay Test Mode:</strong> When paying, select <strong>UPI</strong> or <strong>NetBanking</strong> for instant 1-click test simulation, or use Indian test card <code>4111 1111 1111 1111</code> (Expiry: <code>12/30</code>, CVV: <code>123</code>).
                            </span>
                          </div>

                          {/* 3 Overview Stat Tiles */}
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                              gap: '1rem',
                              marginBottom: '1.5rem',
                            }}
                          >
                            {/* 1. Monthly Rent Rate */}
                            <div
                              style={{
                                backgroundColor: '#F9FAFB',
                                border: '1px solid #E5E5E5',
                                borderRadius: '10px',
                                padding: '1.15rem',
                              }}
                            >
                              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#4B5563', marginBottom: '0.35rem' }}>
                                Current Monthly Rent
                              </div>
                              <div style={{ fontSize: '1.65rem', fontWeight: 700, color: '#202020', fontFamily: 'serif' }}>
                                ₹{Number(residentData?.currentMonthRent || currentAllocatedRoom?.rentPerBed || 5000).toLocaleString('en-IN')}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#c9a96e', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                <Calendar size={13} />
                                <span>Due by 5th of each month</span>
                              </div>
                            </div>

                            {/* 2. Outstanding Dues */}
                            <div
                              style={{
                                backgroundColor: '#F9FAFB',
                                border: `1px solid ${residentData?.pendingDues > 0 ? 'rgba(239, 68, 68, 0.3)' : 'rgba(52, 211, 153, 0.25)'}`,
                                borderRadius: '10px',
                                padding: '1.15rem',
                              }}
                            >
                              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#4B5563', marginBottom: '0.35rem' }}>
                                Outstanding Dues
                              </div>
                              <div
                                style={{
                                  fontSize: '1.65rem',
                                  fontWeight: 700,
                                  color: residentData?.pendingDues > 0 ? '#ef4444' : '#34d399',
                                  fontFamily: 'serif',
                                }}
                              >
                                ₹{Number(residentData?.pendingDues || 0).toLocaleString('en-IN')}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: residentData?.pendingDues > 0 ? '#f87171' : '#34d399', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                {residentData?.pendingDues > 0 ? <AlertCircle size={13} /> : <CheckCircle2 size={13} />}
                                <span>{residentData?.pendingDues > 0 ? 'Payment required' : 'No dues pending'}</span>
                              </div>
                            </div>

                            {/* 3. Secure Razorpay Checkout */}
                            <div
                              style={{
                                backgroundColor: 'rgba(201, 169, 110, 0.08)',
                                border: '1px solid rgba(201, 169, 110, 0.3)',
                                borderRadius: '10px',
                                padding: '1.15rem',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                              }}
                            >
                              <div>
                                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#374151', fontWeight: 600, marginBottom: '0.35rem' }}>
                                  Instant Checkout
                                </div>
                                <div style={{ fontSize: '0.8rem', color: '#4B5563', lineHeight: 1.4 }}>
                                  UPI, Cards & NetBanking via Razorpay with instant receipt.
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleResidentRazorpayPay()}
                                disabled={residentPayProcessing}
                                style={{
                                  marginTop: '0.75rem',
                                  width: '100%',
                                  padding: '0.5rem 0.85rem',
                                  borderRadius: '6px',
                                  backgroundColor: '#c9a96e',
                                  color: '#121212',
                                  border: 'none',
                                  fontSize: '0.8rem',
                                  fontWeight: 700,
                                  cursor: residentPayProcessing ? 'not-allowed' : 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '0.4rem',
                                }}
                              >
                                <ShieldCheck size={14} />
                                <span>{residentPayProcessing ? 'Opening Gateway...' : 'Pay Online Now'}</span>
                              </button>
                            </div>
                          </div>

                          {/* Invoices and Payments Records */}
                          <div style={{ borderTop: '1px solid #E5E5E5', paddingTop: '1.25rem' }}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1rem' }}>
                              <h4 style={{ fontSize: '0.95rem', color: '#202020', fontWeight: 600 }}>
                                Payment Records & Invoices
                              </h4>
                              <div style={{ display: 'flex', gap: '0.4rem' }}>
                                {['All', 'Paid', 'Pending', 'Overdue'].map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => setResidentPaymentStatusFilter(st)}
                                    style={{
                                      padding: '0.35rem 0.75rem',
                                      borderRadius: '999px',
                                      fontSize: '0.75rem',
                                      cursor: 'pointer',
                                      border:
                                        residentPaymentStatusFilter === st
                                          ? '1px solid #c9a96e'
                                          : '1px solid rgba(255,255,255,0.1)',
                                      backgroundColor:
                                        residentPaymentStatusFilter === st
                                          ? 'rgba(201, 169, 110, 0.15)'
                                          : 'transparent',
                                      color: residentPaymentStatusFilter === st ? '#c9a96e' : 'rgba(255,255,255,0.6)',
                                      fontWeight: residentPaymentStatusFilter === st ? 600 : 400,
                                    }}
                                  >
                                    {st}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Payment Records List / Table */}
                            {(() => {
                              const records = (residentData?.myPayments || []).filter((p) => {
                                if (residentPaymentStatusFilter === 'All') return true;
                                return String(p.status || '').toLowerCase() === residentPaymentStatusFilter.toLowerCase();
                              });

                              if (records.length === 0) {
                                return (
                                  <div
                                    style={{
                                      padding: '2.5rem 1.5rem',
                                      textAlign: 'center',
                                      backgroundColor: 'rgba(255,255,255,0.015)',
                                      borderRadius: '8px',
                                      border: '1px dashed rgba(255,255,255,0.1)',
                                    }}
                                  >
                                    <CreditCard size={32} color="#c9a96e" style={{ margin: '0 auto 0.75rem', opacity: 0.6 }} />
                                    <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#202020', marginBottom: '0.35rem' }}>
                                      {residentPaymentStatusFilter === 'All' ? 'No Payment Invoices Recorded' : `No ${residentPaymentStatusFilter} Payments`}
                                    </div>
                                    <p style={{ fontSize: '0.8rem', color: '#4B5563', maxWidth: '420px', margin: '0 auto 1.25rem' }}>
                                      You can directly pay your room rent online. An official receipt will be generated automatically.
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => handleResidentRazorpayPay()}
                                      className="btn-gold"
                                      style={{
                                        padding: '0.6rem 1.25rem',
                                        fontSize: '0.825rem',
                                        fontWeight: 600,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.45rem',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      <CreditCard size={15} />
                                      <span>Pay Current Rent Online</span>
                                    </button>
                                  </div>
                                );
                              }

                              return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                  {records.map((pmt) => {
                                    const st = String(pmt.status || 'pending').toLowerCase();
                                    const isPaid = st === 'paid';
                                    const isOverdue = st === 'overdue';
                                    return (
                                      <div
                                        key={pmt._id || pmt.id}
                                        style={{
                                          backgroundColor: 'rgba(255,255,255,0.025)',
                                          border: '1px solid #E5E5E5',
                                          borderRadius: '10px',
                                          padding: '1rem 1.25rem',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'space-between',
                                          flexWrap: 'wrap',
                                          gap: '1rem',
                                          transition: 'all 0.15s ease',
                                        }}
                                      >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', minWidth: '220px' }}>
                                          <div
                                            style={{
                                              width: '42px',
                                              height: '42px',
                                              borderRadius: '8px',
                                              backgroundColor: isPaid
                                                ? 'rgba(52, 211, 153, 0.15)'
                                                : isOverdue
                                                  ? 'rgba(239, 68, 68, 0.15)'
                                                  : 'rgba(251, 191, 36, 0.15)',
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'center',
                                              color: isPaid ? '#34d399' : isOverdue ? '#ef4444' : '#fbbf24',
                                            }}
                                          >
                                            <CreditCard size={20} />
                                          </div>
                                          <div>
                                            <div style={{ fontSize: '0.925rem', fontWeight: 600, color: '#202020', textTransform: 'capitalize' }}>
                                              {pmt.type || 'Rent'} • {pmt.month || 'Billing Cycle'}
                                            </div>
                                            <div style={{ fontSize: '0.775rem', color: '#4B5563', marginTop: '0.2rem' }}>
                                              Due Date: {pmt.dueDate ? new Date(pmt.dueDate).toLocaleDateString('en-IN') : 'N/A'}
                                              {pmt.transactionId && ` • Ref: ${pmt.transactionId}`}
                                            </div>
                                          </div>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
                                          <div style={{ textAlign: 'right' }}>
                                            <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#202020', fontFamily: 'serif' }}>
                                              ₹{Number(pmt.amount || 0).toLocaleString('en-IN')}
                                            </div>
                                            <span
                                              style={{
                                                display: 'inline-block',
                                                fontSize: '0.675rem',
                                                fontWeight: 700,
                                                padding: '0.15rem 0.55rem',
                                                borderRadius: '999px',
                                                textTransform: 'uppercase',
                                                backgroundColor: isPaid
                                                  ? 'rgba(52, 211, 153, 0.2)'
                                                  : isOverdue
                                                    ? 'rgba(239, 68, 68, 0.2)'
                                                    : 'rgba(251, 191, 36, 0.2)',
                                                color: isPaid ? '#34d399' : isOverdue ? '#f87171' : '#fbbf24',
                                                marginTop: '0.2rem',
                                              }}
                                            >
                                              {pmt.status || 'Pending'}
                                            </span>
                                          </div>

                                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            {isPaid ? (
                                              <button
                                                type="button"
                                                onClick={() => setAdminViewingReceipt(pmt)}
                                                style={{
                                                  padding: '0.5rem 1rem',
                                                  borderRadius: '6px',
                                                  backgroundColor: '#F9FAFB',
                                                  border: '1px solid #E5E5E5',
                                                  color: '#202020',
                                                  fontSize: '0.775rem',
                                                  fontWeight: 600,
                                                  display: 'inline-flex',
                                                  alignItems: 'center',
                                                  gap: '0.4rem',
                                                  cursor: 'pointer',
                                                }}
                                                title="View and print official payment receipt"
                                              >
                                                <FileText size={14} color="#c9a96e" />
                                                <span>Official Receipt</span>
                                              </button>
                                            ) : (
                                              <button
                                                type="button"
                                                onClick={() => handleResidentRazorpayPay(pmt)}
                                                disabled={residentPayProcessing}
                                                className="btn-gold"
                                                style={{
                                                  padding: '0.5rem 1rem',
                                                  fontSize: '0.775rem',
                                                  fontWeight: 600,
                                                  display: 'inline-flex',
                                                  alignItems: 'center',
                                                  gap: '0.4rem',
                                                  cursor: residentPayProcessing ? 'not-allowed' : 'pointer',
                                                }}
                                              >
                                                <CreditCard size={14} />
                                                <span>Pay with Razorpay</span>
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* User Modal */}
        {userModalOpen && (
          <div
            className="no-scrollbar"
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(23, 23, 23, 0.65)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: '1rem',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            <div
              className="no-scrollbar"
              style={{
                backgroundColor: '#FFFFFF', border: '1px solid #E5E5E5', borderRadius: '1.25rem', width: '100%', maxWidth: '540px', maxHeight: 'min(88vh, 700px)', boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
              }}
            >
              <form
                className="no-scrollbar"
                onSubmit={handleSaveUser}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  height: '100%',
                  maxHeight: 'min(88vh, 700px)',
                  overflow: 'hidden',
                  margin: 0,
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                }}
              >
                {/* 1. Fixed Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1.25rem 1.75rem',
                    borderBottom: '1px solid #E5E5E5', backgroundColor: '#FFFFFF', flexShrink: 0,
                  }}
                >
                  <div>
                    <h3 style={{ fontSize: '1.2rem', color: '#202020', fontWeight: 600 }}>
                      {editingUser ? 'Edit User Details' : (userForm.role === 'staff' ? 'Create Staff Account' : 'Create New Account')}
                    </h3>
                    <p style={{ fontSize: '0.785rem', color: '#4B5563', marginTop: '0.15rem' }}>
                      {editingUser ? 'Update personal details, roles or permissions' : 'Set up authenticated portal access and credentials'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUserModalOpen(false)}
                    style={{
                      background: '#F5F5F3', border: '1px solid #E5E5E5', color: '#202020',
                      cursor: 'pointer',
                      borderRadius: '8px',
                      padding: '0.4rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.2s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.12)';
                      e.currentTarget.style.color = '#ffffff';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)';
                      e.currentTarget.style.color = 'rgba(255,255,255,0.7)';
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* 2. Scrollable Modal Body */}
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
                    gap: '1.15rem',
                  }}
                >
                  {adminActionError && (
                    <div
                      style={{
                        padding: '0.75rem 1rem',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(239, 68, 68, 0.15)',
                        border: '1px solid #ef4444',
                        color: '#fca5a5',
                        fontSize: '0.85rem',
                      }}
                    >
                      {adminActionError}
                    </div>
                  )}

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', marginBottom: '0.35rem', fontWeight: 500 }}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rahul Sharma"
                      value={userForm.name}
                      onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', color: '#202020', fontSize: '0.9rem', outline: 'none' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', marginBottom: '0.35rem', fontWeight: 500 }}>
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. staff.rahul@dormify.com"
                      disabled={Boolean(editingUser)}
                      value={userForm.email}
                      onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: editingUser ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.05)', border: '1px solid #E5E5E5', color: editingUser ? 'rgba(255,255,255,0.5)' : '#ffffff', fontSize: '0.9rem', outline: 'none' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', marginBottom: '0.35rem', fontWeight: 500 }}>
                        Account Role *
                      </label>
                      <select
                        value={userForm.role}
                        onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: '#FFFFFF', border: '1px solid #E5E5E5', color: '#ffffff', fontSize: '0.9rem', outline: 'none' }}
                      >
                        <option value="staff">Staff</option>
                        <option value="resident">Resident</option>
                        {editingUser?.role === 'admin' && <option value="admin">Admin</option>}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', marginBottom: '0.35rem', fontWeight: 500 }}>
                        Phone Number
                      </label>
                      <input
                        type="text"
                        placeholder="+91 98765 43210"
                        value={userForm.phone}
                        onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', color: '#202020', fontSize: '0.9rem', outline: 'none' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', marginBottom: '0.35rem', fontWeight: 500 }}>
                      Address / Hostel Desk
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ground Floor Reception Desk, Block A"
                      value={userForm.address}
                      onChange={(e) => setUserForm({ ...userForm, address: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', color: '#202020', fontSize: '0.9rem', outline: 'none' }}
                    />
                  </div>

                  {userForm.role === 'staff' && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.65rem',
                        padding: '0.75rem 1rem',
                        borderRadius: '8px',
                        backgroundColor: '#F9FAFB',
                        border: '1px solid #E5E5E5',
                      }}
                    >
                      <input
                        type="checkbox"
                        id="messDutyCheckbox"
                        checked={userForm.messDuty}
                        onChange={(e) => setUserForm({ ...userForm, messDuty: e.target.checked })}
                        style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: '#c9a96e' }}
                      />
                      <label htmlFor="messDutyCheckbox" style={{ fontSize: '0.825rem', color: '#4B5563', cursor: 'pointer', fontWeight: 500 }}>
                        Assign to Hostel Mess Duty
                      </label>
                    </div>
                  )}

                  {/* Form Action Buttons */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      gap: '0.75rem',
                      paddingTop: '1.25rem',
                      borderTop: '1px solid #E5E5E5',
                      flexShrink: 0,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setUserModalOpen(false)}
                      className="btn-secondary"
                      style={{ padding: '0.6rem 1.25rem', fontSize: '0.85rem' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-gold"
                      style={{ padding: '0.6rem 1.5rem', fontSize: '0.85rem' }}
                    >
                      {editingUser ? 'Save Changes' : (userForm.role === 'staff' ? 'Create Staff Account' : 'Create Account')}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Temporary Password & Staff Credentials Notice Modal */}
        {tempPasswordNotice && (
          <div
            className="no-scrollbar"
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(23, 23, 23, 0.65)',
              backdropFilter: 'blur(10px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1100,
              padding: '1.5rem 1rem',
              overflowY: 'auto',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            <div
              className="no-scrollbar"
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E5E5',
                borderRadius: '1.25rem',
                width: '100%',
                maxWidth: '520px',
                maxHeight: 'min(90vh, 760px)',
                overflowY: 'auto',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                padding: '2rem 2.25rem',
                margin: 'auto',
              }}
            >
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: 'rgba(201, 169, 110, 0.15)', border: '2px solid #c9a96e', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
                <Key size={26} color="#c9a96e" />
              </div>

              <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#c9a96e', fontWeight: 600 }}>
                  {tempPasswordNotice.isStaff ? 'Staff Account Created' : 'Account Ready'}
                </span>
                <h3 style={{ fontSize: '1.35rem', color: '#202020', fontWeight: 600, marginTop: '0.25rem' }}>
                  {tempPasswordNotice.isStaff ? 'Staff Login Credentials' : 'User Login Credentials'}
                </h3>
                <p style={{ fontSize: '0.85rem', color: '#6B7280', lineHeight: 1.5, marginTop: '0.5rem' }}>
                  {tempPasswordNotice.isStaff
                    ? 'Only administrators can create staff accounts. Please hand over or copy these login credentials to give to the staff member so they can sign in.'
                    : 'The account has been created. Please share these credentials with the user.'}
                </p>
              </div>

              {/* Credentials Details Box */}
              <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', borderRadius: '12px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.5rem' }}>
                {tempPasswordNotice.name && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', paddingBottom: '0.5rem', borderBottom: '1px solid #E5E5E5' }}>
                    <span style={{ color: '#6B7280' }}>Name:</span>
                    <span style={{ color: '#202020', fontWeight: 600 }}>{tempPasswordNotice.name}</span>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', paddingBottom: '0.5rem', borderBottom: '1px solid #E5E5E5' }}>
                  <span style={{ color: '#6B7280' }}>Portal Role:</span>
                  <span style={{ color: '#c9a96e', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    {tempPasswordNotice.role === 'staff' ? 'Staff Member' : tempPasswordNotice.role}
                    {tempPasswordNotice.messDuty && (
                      <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '4px', backgroundColor: 'rgba(52,211,153,0.15)', color: '#34d399' }}>
                        Mess Duty
                      </span>
                    )}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', paddingBottom: '0.5rem', borderBottom: '1px solid #E5E5E5' }}>
                  <span style={{ color: '#6B7280' }}>Login Email:</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ color: '#202020', fontFamily: 'monospace', fontWeight: 600 }}>{tempPasswordNotice.email}</span>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      title="Copy Email"
                      style={{ background: 'transparent', border: 'none', color: copiedFeedback === 'email' ? '#34d399' : '#c9a96e', cursor: 'pointer', padding: '0.2rem', display: 'flex', alignItems: 'center' }}
                    >
                      {copiedFeedback === 'email' ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
                  <span style={{ color: '#6B7280' }}>Password:</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ color: '#202020', fontFamily: 'monospace', fontSize: '1.05rem', fontWeight: 700, letterSpacing: '0.06em', backgroundColor: '#FFFFFF', border: '1px solid #E5E5E5', padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
                      {tempPasswordNotice.password}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyPassword}
                      title="Copy Password"
                      style={{ background: 'transparent', border: 'none', color: copiedFeedback === 'password' ? '#34d399' : '#c9a96e', cursor: 'pointer', padding: '0.2rem', display: 'flex', alignItems: 'center' }}
                    >
                      {copiedFeedback === 'password' ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
              </div>


              {/* Action Buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={handleCopyAllCredentials}
                  className="btn-gold"
                  style={{ width: '100%', padding: '0.85rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                >
                  {copiedFeedback === 'all' ? (
                    <>
                      <CheckCircle2 size={16} />
                      <span>✓ All Credentials Copied to Clipboard!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={16} />
                      <span>Copy Full Credentials for Staff</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTempPasswordNotice(null);
                    setCopiedFeedback('');
                  }}
                  className="btn-secondary"
                  style={{ width: '100%', padding: '0.75rem', fontSize: '0.85rem' }}
                >
                  Done — I Have Given Credentials to Staff
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 1. In-Page Today's & Day Menu Details Modal */}
        {menuDetailModalOpen && detailMenuData && (
          <div
            className="no-scrollbar"
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(23, 23, 23, 0.65)',
              backdropFilter: 'blur(12px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1100,
              padding: '1.5rem 1rem',
              overflowY: 'auto',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
            onClick={() => setMenuDetailModalOpen(false)}
          >
            <div
              className="no-scrollbar"
              style={{
                backgroundColor: '#FFFFFF', border: '1px solid #E5E5E5', borderRadius: '1.25rem', width: '100%', maxWidth: '620px', maxHeight: 'min(90vh, 780px)',
                overflowY: 'auto',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                padding: '2rem 2.25rem',
                boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
                margin: 'auto',
                color: '#ffffff',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', borderBottom: '1px solid #E5E5E5', paddingBottom: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#c9a96e', fontWeight: 600 }}>
                      {detailMenuData.dayOfWeek || 'Today'}'s Dining Schedule
                    </span>
                    {detailMenuData.isVeg && (
                      <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: 'rgba(52, 211, 153, 0.15)', color: '#34d399', fontWeight: 600 }}>
                        🌱 Pure Veg
                      </span>
                    )}
                  </div>
                  <h3 style={{ fontSize: '1.45rem', color: '#202020', fontWeight: 700, marginTop: '0.35rem' }}>
                    {detailMenuData.dayOfWeek ? `${detailMenuData.dayOfWeek} Dining Menu` : "Today's Mess Menu"}
                  </h3>
                  {detailMenuData.date && (
                    <div style={{ fontSize: '0.8rem', color: '#6B7280', marginTop: '0.2rem' }}>
                      Date: {new Date(detailMenuData.date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setMenuDetailModalOpen(false)}
                  style={{ background: 'transparent', border: 'none', color: '#4B5563', cursor: 'pointer', padding: '0.25rem' }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Meals Grid */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
                {/* Breakfast */}
                <div style={{ padding: '1rem 1.25rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#c9a96e', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      🍳 Breakfast
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 500 }}>7:30 AM – 9:30 AM</span>
                  </div>
                  <div style={{ fontSize: '0.925rem', color: '#202020', fontWeight: 500, lineHeight: 1.55 }}>
                    {detailMenuData.breakfast || 'Not specified'}
                  </div>
                </div>

                {/* Lunch */}
                <div style={{ padding: '1rem 1.25rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#60a5fa', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      🍛 Lunch
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 500 }}>12:30 PM – 2:30 PM</span>
                  </div>
                  <div style={{ fontSize: '0.925rem', color: '#202020', fontWeight: 500, lineHeight: 1.55 }}>
                    {detailMenuData.lunch || 'Not specified'}
                  </div>
                </div>

                {/* Snacks */}
                <div style={{ padding: '1rem 1.25rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      ☕ Evening Snacks
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 500 }}>4:30 PM – 6:00 PM</span>
                  </div>
                  <div style={{ fontSize: '0.925rem', color: '#202020', fontWeight: 500, lineHeight: 1.55 }}>
                    {detailMenuData.snacks || 'Tea & Biscuits / Light Snack'}
                  </div>
                </div>

                {/* Dinner */}
                <div style={{ padding: '1rem 1.25rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#ec4899', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      🍲 Dinner
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 500 }}>7:30 PM – 9:30 PM</span>
                  </div>
                  <div style={{ fontSize: '0.925rem', color: '#202020', fontWeight: 500, lineHeight: 1.55 }}>
                    {detailMenuData.dinner || 'Not specified'}
                  </div>
                </div>

                {/* Special Note */}
                {detailMenuData.specialNote && (
                  <div style={{ padding: '0.85rem 1.15rem', borderRadius: '8px', backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', color: '#B45309', fontSize: '0.85rem' }}>
                    <strong>Chef Note:</strong> {detailMenuData.specialNote}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', paddingTop: '1rem', borderTop: '1px solid #E5E5E5' }}>
                <button
                  type="button"
                  onClick={() => {
                    setMenuDetailModalOpen(false);
                    handleOpenWeeklySchedule(detailMenuData.dayOfWeek);
                  }}
                  className="btn-secondary"
                  style={{ padding: '0.6rem 1.15rem', fontSize: '0.825rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}
                >
                  <Calendar size={15} />
                  <span>Browse 7-Day Schedule</span>
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  {(isAdmin || (isStaff && staffData?.messDuty)) && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuDetailModalOpen(false);
                        handleOpenEditMenu(detailMenuData);
                      }}
                      className="btn-gold"
                      style={{ padding: '0.6rem 1.15rem', fontSize: '0.825rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}
                    >
                      <Edit size={14} />
                      <span>Edit Menu</span>
                    </button>
                  )}

                  {isResident && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuDetailModalOpen(false);
                        setFeedbackModalOpen(true);
                      }}
                      className="btn-gold"
                      style={{ padding: '0.6rem 1.15rem', fontSize: '0.825rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}
                    >
                      <Star size={14} />
                      <span>Rate Meals</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setMenuDetailModalOpen(false)}
                    className="btn-secondary"
                    style={{ padding: '0.6rem 1.15rem', fontSize: '0.825rem', cursor: 'pointer' }}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. In-Page 7-Day Weekly Mess Menu Viewer Modal */}
        {weeklyMenuModalOpen && (
          <div
            className="no-scrollbar"
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(23, 23, 23, 0.65)',
              backdropFilter: 'blur(12px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1100,
              padding: '1.5rem 1rem',
              overflowY: 'auto',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
            onClick={() => setWeeklyMenuModalOpen(false)}
          >
            <div
              className="no-scrollbar"
              style={{
                backgroundColor: '#FFFFFF', border: '1px solid #E5E5E5', borderRadius: '1.25rem', width: '100%', maxWidth: '780px', maxHeight: 'min(90vh, 820px)',
                overflowY: 'auto',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                padding: '2rem 2.25rem',
                boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
                margin: 'auto',
                color: '#ffffff',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', borderBottom: '1px solid #E5E5E5', paddingBottom: '1rem' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#c9a96e', fontWeight: 600 }}>
                    Hostel Dining Hub
                  </span>
                  <h3 style={{ fontSize: '1.45rem', color: '#202020', fontWeight: 700, marginTop: '0.25rem' }}>
                    Weekly Mess Menu Schedule
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: '#4B5563', marginTop: '0.25rem' }}>
                    Select any day below to inspect meal dishes, timings, and dietary plans.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWeeklyMenuModalOpen(false)}
                  style={{ background: 'transparent', border: 'none', color: '#4B5563', cursor: 'pointer', padding: '0.25rem' }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Day Pills Selector */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.5rem' }}>
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                  const isSelected = selectedWeeklyDay === day;
                  const hasMenuForDay = weeklyMenus.some((m) => (m.dayOfWeek || m.day || '').toLowerCase() === day.toLowerCase());
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedWeeklyDay(day)}
                      style={{
                        padding: '0.45rem 1rem',
                        borderRadius: '999px',
                        fontSize: '0.825rem',
                        fontWeight: isSelected ? 600 : 500,
                        backgroundColor: isSelected ? '#202020' : '#F5F5F3', color: isSelected ? '#FFFFFF' : '#202020', border: isSelected ? '1px solid #202020' : '1px solid #E5E5E5',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <span>{day}</span>
                      {hasMenuForDay && (
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: isSelected ? '#FFFFFF' : '#10B981' }} />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Day Content */}
              {weeklyLoading ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'rgba(255,255,255,0.6)' }}>
                  <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 0.75rem', color: '#c9a96e' }} />
                  <div>Loading day schedules...</div>
                </div>
              ) : (() => {
                const dayMenu = weeklyMenus.find(
                  (m) => (m.dayOfWeek || m.day || '').toLowerCase() === selectedWeeklyDay.toLowerCase()
                );

                if (!dayMenu) {
                  return (
                    <div style={{ textAlign: 'center', padding: '3rem 1.5rem', backgroundColor: '#F9FAFB', borderRadius: '12px', border: '1px dashed #D1D5DB' }}>
                      <Utensils size={36} color="rgba(255,255,255,0.25)" style={{ margin: '0 auto 0.75rem' }} />
                      <div style={{ fontSize: '1.05rem', fontWeight: 600, color: '#ffffff' }}>
                        No Menu Scheduled for {selectedWeeklyDay}
                      </div>
                      <p style={{ fontSize: '0.85rem', color: '#6B7280', maxWidth: '400px', margin: '0.35rem auto 1.25rem' }}>
                        The kitchen team has not yet scheduled dining preparations for this day.
                      </p>
                      {(isAdmin || (isStaff && staffData?.messDuty)) && (
                        <button
                          type="button"
                          onClick={() => {
                            setWeeklyMenuModalOpen(false);
                            handleOpenCreateMenu(selectedWeeklyDay);
                          }}
                          className="btn-gold"
                          style={{ padding: '0.6rem 1.25rem', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}
                        >
                          <Plus size={15} />
                          <span>Schedule {selectedWeeklyDay} Menu</span>
                        </button>
                      )}
                    </div>
                  );
                }

                return (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <span style={{ fontSize: '1rem', fontWeight: 600, color: '#ffffff' }}>
                          {selectedWeeklyDay}'s Meal Course
                        </span>
                        {dayMenu.isVeg && (
                          <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: 'rgba(52, 211, 153, 0.15)', color: '#34d399', fontWeight: 600 }}>
                            🌱 Pure Veg
                          </span>
                        )}
                      </div>
                      {(isAdmin || (isStaff && staffData?.messDuty)) && (
                        <button
                          type="button"
                          onClick={() => {
                            setWeeklyMenuModalOpen(false);
                            handleOpenEditMenu(dayMenu);
                          }}
                          style={{ padding: '0.45rem 0.95rem', fontSize: '0.8rem', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', backgroundColor: '#F5F5F3', border: '1px solid #E5E5E5', color: '#202020', borderRadius: '8px' }}><Edit size={13} />
                          <span>Edit {selectedWeeklyDay}</span>
                        </button>
                      )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                      <div style={{ padding: '1rem 1.15rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#c9a96e', textTransform: 'uppercase' }}>🍳 Breakfast</span>
                          <span style={{ fontSize: '0.72rem', color: '#6B7280', fontWeight: 500 }}>7:30 – 9:30 AM</span>
                        </div>
                        <div style={{ fontSize: '0.9rem', color: '#202020', fontWeight: 500, lineHeight: 1.5 }}>{dayMenu.breakfast || 'Not specified'}</div>
                      </div>

                      <div style={{ padding: '1rem 1.15rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#60a5fa', textTransform: 'uppercase' }}>🍛 Lunch</span>
                          <span style={{ fontSize: '0.72rem', color: '#6B7280', fontWeight: 500 }}>12:30 – 2:30 PM</span>
                        </div>
                        <div style={{ fontSize: '0.9rem', color: '#202020', fontWeight: 500, lineHeight: 1.5 }}>{dayMenu.lunch || 'Not specified'}</div>
                      </div>

                      <div style={{ padding: '1rem 1.15rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#fbbf24', textTransform: 'uppercase' }}>☕ Snacks</span>
                          <span style={{ fontSize: '0.72rem', color: '#6B7280', fontWeight: 500 }}>4:30 – 6:00 PM</span>
                        </div>
                        <div style={{ fontSize: '0.9rem', color: '#202020', fontWeight: 500, lineHeight: 1.5 }}>{dayMenu.snacks || 'Tea & Biscuits'}</div>
                      </div>

                      <div style={{ padding: '1rem 1.15rem', borderRadius: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#ec4899', textTransform: 'uppercase' }}>🍲 Dinner</span>
                          <span style={{ fontSize: '0.72rem', color: '#6B7280', fontWeight: 500 }}>7:30 – 9:30 PM</span>
                        </div>
                        <div style={{ fontSize: '0.9rem', color: '#202020', fontWeight: 500, lineHeight: 1.5 }}>{dayMenu.dinner || 'Not specified'}</div>
                      </div>
                    </div>

                    {dayMenu.specialNote && (
                      <div style={{ padding: '0.75rem 1rem', borderRadius: '8px', backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', color: '#B45309', fontSize: '0.825rem', marginBottom: '1rem' }}>
                        <strong>Special Note:</strong> {dayMenu.specialNote}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '1rem', borderTop: '1px solid #E5E5E5' }}>
                <button
                  type="button"
                  onClick={() => setWeeklyMenuModalOpen(false)}
                  style={{ padding: '0.6rem 1.35rem', fontSize: '0.85rem', fontWeight: 600, backgroundColor: '#202020', color: '#FFFFFF', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>Close Schedule
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3. In-Page Create / Edit Menu Schedule Modal */}
        {menuEditModalOpen && (
          <div
            className="no-scrollbar"
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(23, 23, 23, 0.65)',
              backdropFilter: 'blur(12px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1100,
              padding: '1.5rem 1rem',
              overflowY: 'auto',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
            onClick={() => setMenuEditModalOpen(false)}
          >
            <div
              className="no-scrollbar"
              style={{
                backgroundColor: '#FFFFFF', border: '1px solid #E5E5E5', borderRadius: '1.25rem', width: '100%', maxWidth: '600px',
                maxHeight: 'min(90vh, 780px)',
                overflowY: 'auto',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                padding: '2rem 2.25rem',
                boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
                margin: 'auto',
                color: '#ffffff',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#c9a96e', fontWeight: 600 }}>
                    {editingMenuId ? 'Update Day Schedule' : 'Schedule New Day Menu'}
                  </span>
                  <h3 style={{ fontSize: '1.35rem', color: '#202020', fontWeight: 700, marginTop: '0.2rem' }}>
                    {editingMenuId ? `Edit ${menuFormState.dayOfWeek} Dining Menu` : 'Create Mess Day Menu'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuEditModalOpen(false)}
                  style={{ background: 'transparent', border: 'none', color: '#4B5563', cursor: 'pointer', padding: '0.25rem' }}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveMenu} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                      Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={menuFormState.date}
                      onChange={(e) => {
                        const val = e.target.value;
                        const d = new Date(val);
                        if (!isNaN(d.getTime())) {
                          const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()];
                          setMenuFormState((prev) => ({ ...prev, date: val, dayOfWeek: dayName }));
                        } else {
                          setMenuFormState((prev) => ({ ...prev, date: val }));
                        }
                      }}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', color: '#202020', outline: 'none' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                      Day of Week *
                    </label>
                    <select
                      value={menuFormState.dayOfWeek}
                      onChange={(e) => setMenuFormState((prev) => ({ ...prev, dayOfWeek: e.target.value }))}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', color: '#202020', outline: 'none' }}
                    >
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) => (
                        <option key={d} value={d} style={{ backgroundColor: '#FFFFFF', color: '#202020' }}>{d}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                    Breakfast Menu *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Masala Dosa, Sambar, Coconut Chutney, Coffee / Tea"
                    value={menuFormState.breakfast}
                    onChange={(e) => setMenuFormState((prev) => ({ ...prev, breakfast: e.target.value }))}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', color: '#202020', outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                    Lunch Menu *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Steamed Rice, Dal Makhani, Paneer Butter Masala, Roti, Salad"
                    value={menuFormState.lunch}
                    onChange={(e) => setMenuFormState((prev) => ({ ...prev, lunch: e.target.value }))}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', color: '#202020', outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                    Evening Snacks
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Veg Samosa, Mint Chutney, Hot Tea"
                    value={menuFormState.snacks}
                    onChange={(e) => setMenuFormState((prev) => ({ ...prev, snacks: e.target.value }))}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', color: '#202020', outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                    Dinner Menu *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Veg Biryani, Mirchi Ka Salan, Raita, Gulab Jamun"
                    value={menuFormState.dinner}
                    onChange={(e) => setMenuFormState((prev) => ({ ...prev, dinner: e.target.value }))}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', color: '#202020', outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                    Special Chef Note
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Feast special dinner or dietary advisory"
                    value={menuFormState.specialNote}
                    onChange={(e) => setMenuFormState((prev) => ({ ...prev, specialNote: e.target.value }))}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', color: '#202020', outline: 'none' }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.2rem' }}>
                  <input
                    type="checkbox"
                    id="dashVegCheck"
                    checked={menuFormState.isVeg}
                    onChange={(e) => setMenuFormState((prev) => ({ ...prev, isVeg: e.target.checked }))}
                    style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                  />
                  <label htmlFor="dashVegCheck" style={{ fontSize: '0.85rem', color: '#ffffff', cursor: 'pointer' }}>
                    Pure Vegetarian Day
                  </label>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #E5E5E5' }}>
                  <button
                    type="button"
                    onClick={() => setMenuEditModalOpen(false)}
                    className="btn-secondary"
                    style={{ flex: 1, padding: '0.7rem' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingMenu}
                    className="btn-gold"
                    style={{ flex: 1, padding: '0.7rem' }}
                  >
                    {submittingMenu ? 'Saving Menu...' : editingMenuId ? 'Update Day Menu' : 'Save Day Menu'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 4. In-Page Resident Dining Feedback Modal */}
        {feedbackModalOpen && (
          <div
            className="no-scrollbar"
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(23, 23, 23, 0.65)',
              backdropFilter: 'blur(12px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1100,
              padding: '1.5rem 1rem',
              overflowY: 'auto',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
            onClick={() => setFeedbackModalOpen(false)}
          >
            <div
              className="no-scrollbar"
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid rgba(201, 169, 110, 0.4)',
                borderRadius: '1.25rem',
                width: '100%',
                maxWidth: '500px',
                maxHeight: 'min(90vh, 700px)',
                overflowY: 'auto',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                padding: '2rem 2.25rem',
                boxShadow: '0 25px 60px rgba(0,0,0,0.85)',
                margin: 'auto',
                color: '#ffffff',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#c9a96e', fontWeight: 600 }}>
                    Resident Feedback
                  </span>
                  <h3 style={{ fontSize: '1.35rem', color: '#202020', fontWeight: 700, marginTop: '0.2rem' }}>
                    Rate Today's Food
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setFeedbackModalOpen(false)}
                  style={{ background: 'transparent', border: 'none', color: '#4B5563', cursor: 'pointer', padding: '0.25rem' }}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmitFeedback} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                    Meal Session
                  </label>
                  <select
                    value={feedbackMeal}
                    onChange={(e) => setFeedbackMeal(e.target.value)}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', color: '#202020', outline: 'none' }}
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="snacks">Evening Snacks</option>
                    <option value="dinner">Dinner</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.5rem' }}>
                    Rating ({feedbackRating} / 5 Stars)
                  </label>
                  <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center' }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFeedbackRating(star)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '0.25rem',
                          display: 'flex',
                          alignItems: 'center',
                          transform: star <= feedbackRating ? 'scale(1.15)' : 'scale(1)',
                          transition: 'transform 0.15s ease',
                        }}
                      >
                        <Star
                          size={24}
                          color={star <= feedbackRating ? '#F59E0B' : '#D1D5DB'}
                          fill={star <= feedbackRating ? '#f59e0b' : 'transparent'}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                    Comments / Suggestions (Optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Tell the chef what you enjoyed or how the meal can be improved..."
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', color: '#202020', outline: 'none', resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid #E5E5E5' }}>
                  <button
                    type="button"
                    onClick={() => setFeedbackModalOpen(false)}
                    className="btn-secondary"
                    style={{ flex: 1, padding: '0.7rem' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingFeedback}
                    className="btn-gold"
                    style={{ flex: 1, padding: '0.7rem' }}
                  >
                    {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Room & Bed Details Modal */}
        {viewingRoomModal && (
          <PropertyModal
            property={viewingRoomModal}
            onClose={() => setViewingRoomModal(null)}
          />
        )}

        {/* Resident Room Full Image & Amenities Modal */}
        {roomImageModalOpen && (
          <div
            className="no-scrollbar"
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(23, 23, 23, 0.65)',
              backdropFilter: 'blur(10px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1200,
              padding: '1rem',
            }}
            onClick={() => setRoomImageModalOpen(false)}
          >
            <div
              className="no-scrollbar"
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                borderRadius: '1.25rem',
                width: '100%',
                maxWidth: '860px',
                maxHeight: '92vh',
                boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              {/* Modal Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1.25rem 1.5rem',
                  borderBottom: '1px solid #E5E5E5',
                  backgroundColor: '#FFFFFF',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Home size={18} color="#c9a96e" />
                    <h3 style={{ fontSize: '1.25rem', color: '#202020', fontWeight: 700, margin: 0 }}>
                      Room {currentAllocatedRoom?.roomNumber || user?.roomNumber || 'Allocated Room'} — Full Living Quarters
                    </h3>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#4B5563', marginTop: '0.25rem' }}>
                    Assigned Bed {residentData?.allocatedBed || user?.bedNumber || 'A'} • Floor {currentAllocatedRoom?.floor || '1'} • Block A • {currentAllocatedRoom?.type || 'Standard'} Room
                  </div>
                </div>


                <button
                  type="button"
                  onClick={() => setRoomImageModalOpen(false)}
                  className="btn-gold"
                  style={{
                    padding: '0.55rem 1.35rem',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Room Transfer Request Modal */}
        {transferModalOpen && (
          <div
            className="no-scrollbar"
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(23, 23, 23, 0.65)',
              backdropFilter: 'blur(10px)',
              zIndex: 1050,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.25rem',
              overflowY: 'auto',
            }}
            onClick={() => setTransferModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: '#FFFFFF', border: '1px solid #E5E5E5', borderRadius: '1.25rem', width: '100%',
                maxWidth: '640px',
                maxHeight: '92vh',
                boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              {/* Modal Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1.25rem 1.5rem',
                  borderBottom: '1px solid #E5E5E5', backgroundColor: '#FFFFFF',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: 'rgba(201, 169, 110, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <BedDouble size={20} color="#c9a96e" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.15rem', color: '#202020', fontWeight: 700, margin: 0 }}>
                      Request Room & Bed Transfer
                    </h3>
                    <p style={{ fontSize: '0.775rem', color: '#6B7280', margin: '0.15rem 0 0 0' }}>
                      Submit a formal relocation request with your reason for administrator approval
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setTransferModalOpen(false)}
                  style={{
                    backgroundColor: '#F5F5F3', border: '1px solid #E5E5E5', borderRadius: '50%', width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4B5563',
                    cursor: 'pointer',
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Modal Body Form */}
              <form
                onSubmit={handleSubmitTransfer}
                style={{
                  padding: '1.5rem',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.25rem',
                }}
              >
                {/* Current Allocation Snapshot */}
                <div
                  style={{
                    backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5',
                    borderRadius: '10px',
                    padding: '1rem',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.7rem', color: '#6B7280', textTransform: 'uppercase', fontWeight: 600 }}>Current Room</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#202020', marginTop: '0.15rem' }}>
                      Room {currentAllocatedRoom?.roomNumber || user?.roomNumber || 'Assigned'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: '#6B7280', textTransform: 'uppercase', fontWeight: 600 }}>Current Bed</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#c9a96e', marginTop: '0.15rem' }}>
                      Bed {residentData?.allocatedBed || user?.bedNumber || 'A'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: '#6B7280', textTransform: 'uppercase', fontWeight: 600 }}>Current Floor</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#202020', marginTop: '0.15rem' }}>
                      Floor {currentAllocatedRoom?.floor || '1'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: '#6B7280', textTransform: 'uppercase', fontWeight: 600 }}>Monthly Rent</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#059669', marginTop: '0.15rem' }}>
                      ₹{Number(residentData?.currentMonthRent || currentAllocatedRoom?.rentPerBed || 8500).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {/* Destination Room Selector */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.45rem' }}>
                    Select Target Room <span style={{ color: '#f87171' }}>*</span>
                  </label>
                  <select
                    value={transferTargetRoomId}
                    onChange={(e) => {
                      setTransferTargetRoomId(e.target.value);
                      setTransferTargetBed('');
                    }}
                    required
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: '8px', color: '#202020',
                      fontSize: '0.875rem',
                      outline: 'none',
                    }}
                  >
                    <option value="" style={{ backgroundColor: '#FFFFFF', color: '#202020' }}>
                      -- Choose an available room --
                    </option>
                    {allHostelRooms
                      .filter((rm) => {
                        const isCurrent = rm._id === currentAllocatedRoom?._id || rm.roomNumber === (currentAllocatedRoom?.roomNumber || user?.roomNumber);
                        const hasFreeBed = rm.beds?.some((b) => b.status === 'available');
                        return !isCurrent && rm.status !== 'maintenance' && hasFreeBed;
                      })
                      .map((rm) => {
                        const freeBeds = rm.beds?.filter((b) => b.status === 'available').length || 0;
                        return (
                          <option key={rm._id} value={rm._id} style={{ backgroundColor: '#FFFFFF', color: '#202020' }}>
                            Room {rm.roomNumber} (Floor {rm.floor} • {rm.type} • ₹{Number(rm.rentPerBed || 0).toLocaleString('en-IN')}/mo • {freeBeds} beds available)
                          </option>
                        );
                      })}
                  </select>
                </div>

                {/* Target Bed Selector */}
                {transferTargetRoomId && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.45rem' }}>
                      Select Available Bed in Selected Room <span style={{ color: '#f87171' }}>*</span>
                    </label>
                    <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                      {(() => {
                        const selectedRoom = allHostelRooms.find((r) => r._id === transferTargetRoomId);
                        const availableBeds = selectedRoom?.beds?.filter((b) => b.status === 'available') || [];
                        if (availableBeds.length === 0) {
                          return <div style={{ fontSize: '0.8rem', color: '#f87171' }}>No beds currently available in this room.</div>;
                        }
                        return availableBeds.map((b) => {
                          const isSelected = transferTargetBed === b.bedNumber;
                          return (
                            <button
                              type="button"
                              key={b.bedNumber}
                              onClick={() => setTransferTargetBed(b.bedNumber)}
                              style={{
                                padding: '0.6rem 1.15rem',
                                borderRadius: '8px',
                                border: isSelected ? '2px solid #202020' : '1px solid #10B981', backgroundColor: isSelected ? '#202020' : '#ECFDF5', color: isSelected ? '#FFFFFF' : '#059669',
                                fontWeight: 600,
                                fontSize: '0.85rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.4rem',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              <Bed size={15} />
                              <span>Bed {b.bedNumber}</span>
                              <span style={{ fontSize: '0.68rem', opacity: 0.8 }}>[Available]</span>
                            </button>
                          );
                        });
                      })()}
                    </div>
                  </div>
                )}

                {/* Reason / Description for Room Exchange */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#202020', marginBottom: '0.45rem' }}>
                    Reason for Room Exchange <span style={{ color: '#f87171' }}>*</span>
                  </label>
                  <textarea
                    rows={4}
                    value={transferReason}
                    onChange={(e) => setTransferReason(e.target.value)}
                    required
                    placeholder="Please specify why you are requesting this room transfer (e.g. looking for a quieter study space, prefer upper floor, medical requirements, matching study timings with roommate, etc.)..."
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: '8px', color: '#202020',
                      fontSize: '0.85rem',
                      lineHeight: 1.5,
                      resize: 'vertical',
                      outline: 'none',
                      fontFamily: 'inherit',
                    }}
                  />
                  <div style={{ fontSize: '0.725rem', color: '#6B7280', fontWeight: 500, marginTop: '0.25rem' }}>
                    This description will be reviewed by the hostel administrator before approval.
                  </div>
                </div>

                {/* Notice of Policy */}
                <div
                  style={{
                    padding: '0.75rem 1rem',
                    backgroundColor: '#FEF3C7', border: '1px solid #FCD34D', borderRadius: '8px', fontSize: '0.775rem', color: '#92400E',
                    lineHeight: 1.45,
                  }}
                >
                  <strong style={{ color: '#92400E' }}>Important:</strong> Upon admin approval, your hostel assignment will automatically transfer to the new room, and your previous bed will be permanently released for reallocation.
                </div>

                {/* Form Actions */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem', paddingTop: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setTransferModalOpen(false)}
                    style={{
                      padding: '0.65rem 1.25rem',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      backgroundColor: 'transparent',
                      color: 'rgba(255, 255, 255, 0.7)',
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={transferSubmitting || !transferTargetRoomId || !transferTargetBed || !transferReason.trim()}
                    className="btn-gold"
                    style={{
                      padding: '0.65rem 1.45rem',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      cursor: transferSubmitting || !transferTargetRoomId || !transferTargetBed || !transferReason.trim() ? 'not-allowed' : 'pointer',
                      opacity: transferSubmitting || !transferTargetRoomId || !transferTargetBed || !transferReason.trim() ? 0.5 : 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                    }}
                  >
                    {transferSubmitting ? (
                      <>
                        <RefreshCw size={15} className="animate-spin" />
                        <span>Submitting Request...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit Transfer Request</span>
                        <ArrowRight size={15} />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Admin Create Room Modal */}
        {isAdmin && (
          <CreateRoomModal
            isOpen={createRoomModalOpen}
            onClose={() => setCreateRoomModalOpen(false)}
            onCreated={() => {
              fetchDashboardData();
            }}
          />
        )}

        {/* Admin Rooms & Beds Directory Modal */}
        {isAdmin && (
          <RoomsDirectoryModal
            isOpen={roomsModalOpen}
            onClose={() => {
              setRoomsModalOpen(false);
              fetchDashboardData();
            }}
            onSelectRoom={(rm) => {
              setViewingRoomModal(rm);
            }}
            onOpenCreateRoom={() => {
              setCreateRoomModalOpen(true);
            }}
          />
        )}
        {/* Admin Edit Room Modal */}
        {isAdmin && adminEditingRoom && (
          <EditRoomModal
            isOpen={Boolean(adminEditingRoom)}
            room={adminEditingRoom}
            onClose={() => setAdminEditingRoom(null)}
            onRoomUpdated={() => {
              setAdminEditingRoom(null);
              fetchAdminRooms();
              fetchDashboardData();
            }}
          />
        )}
        {/* Admin Selected Resident Details Modal */}
        {isAdmin && adminSelectedResident && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 10050,
              backgroundColor: 'rgba(23, 23, 23, 0.65)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.25rem',
            }}
            onClick={() => setAdminSelectedResident(null)}
          >
            <div
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: '560px',
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                border: '1px solid #E5E5E5',
                padding: '1.75rem',
                boxShadow: '0 25px 60px rgba(0,0,0,0.15)',
                color: '#202020',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setAdminSelectedResident(null)}
                style={{
                  position: 'absolute',
                  top: '1.25rem',
                  right: '1.25rem',
                  backgroundColor: '#F5F5F3',
                  border: '1px solid #E5E5E5',
                  color: '#4B5563',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <X size={16} />
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
                <div
                  style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    backgroundColor: '#FDF8F0',
                    border: '2px solid #E8D3B0',
                    color: '#9C7A3C',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.5rem',
                    fontWeight: 700,
                  }}
                >
                  {(adminSelectedResident.name || 'R').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#202020', margin: 0 }}>
                    {adminSelectedResident.name}
                  </h3>
                  <div style={{ fontSize: '0.85rem', color: '#8A6D3B', fontWeight: 500, marginTop: '0.2rem' }}>
                    Room {adminSelectedResident.roomNumber || adminSelectedResident.roomId?.roomNumber || '—'} • Bed {adminSelectedResident.bedNumber || 'A'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.85rem', marginBottom: '1.5rem', fontSize: '0.825rem' }}>
                <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', padding: '0.75rem 1rem', borderRadius: '8px' }}>
                  <div style={{ color: '#6B7280', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Phone</div>
                  <div style={{ fontWeight: 600, color: '#202020', marginTop: '0.25rem', fontSize: '0.875rem' }}>{adminSelectedResident.phone || '—'}</div>
                </div>
                <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', padding: '0.75rem 1rem', borderRadius: '8px' }}>
                  <div style={{ color: '#6B7280', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Email</div>
                  <div style={{ fontWeight: 600, color: '#202020', marginTop: '0.25rem', fontSize: '0.875rem', overflow: 'hidden', textOverflow: 'ellipsis' }}>{adminSelectedResident.email || '—'}</div>
                </div>
                <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', padding: '0.75rem 1rem', borderRadius: '8px' }}>
                  <div style={{ color: '#6B7280', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Guardian Name</div>
                  <div style={{ fontWeight: 600, color: '#202020', marginTop: '0.25rem', fontSize: '0.875rem' }}>{getAdminGuardianName(adminSelectedResident)}</div>
                </div>
                <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', padding: '0.75rem 1rem', borderRadius: '8px' }}>
                  <div style={{ color: '#6B7280', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Emergency Contact</div>
                  <div style={{ fontWeight: 600, color: '#202020', marginTop: '0.25rem', fontSize: '0.875rem' }}>{formatAdminEmergencyContact(adminSelectedResident.emergencyContact)}</div>
                </div>
                <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', padding: '0.75rem 1rem', borderRadius: '8px' }}>
                  <div style={{ color: '#6B7280', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>College / Org</div>
                  <div style={{ fontWeight: 600, color: '#202020', marginTop: '0.25rem', fontSize: '0.875rem' }}>{adminSelectedResident.collegeOrOrg || '—'}</div>
                </div>
                <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', padding: '0.75rem 1rem', borderRadius: '8px' }}>
                  <div style={{ color: '#6B7280', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Monthly Rent</div>
                  <div style={{ fontWeight: 700, color: '#059669', marginTop: '0.25rem', fontSize: '0.95rem' }}>
                    ₹{Number(adminSelectedResident.currentMonthRent || adminSelectedResident.roomId?.rentPerBed || 8500).toLocaleString('en-IN')} / mo
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                {adminSelectedResident.phone && (
                  <a
                    href={`tel:${adminSelectedResident.phone}`}
                    style={{
                      padding: '0.55rem 1.15rem',
                      fontSize: '0.825rem',
                      fontWeight: 500,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      textDecoration: 'none',
                      borderRadius: '8px',
                      backgroundColor: '#F5F5F3',
                      border: '1px solid #E5E5E5',
                      color: '#202020',
                    }}
                  >
                    <Phone size={14} color="#4B5563" />
                    <span>Call</span>
                  </a>
                )}
                {adminSelectedResident.email && (
                  <a
                    href={`mailto:${adminSelectedResident.email}`}
                    style={{
                      padding: '0.55rem 1.15rem',
                      fontSize: '0.825rem',
                      fontWeight: 500,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      textDecoration: 'none',
                      borderRadius: '8px',
                      backgroundColor: '#F5F5F3',
                      border: '1px solid #E5E5E5',
                      color: '#202020',
                    }}
                  >
                    <Mail size={14} color="#4B5563" />
                    <span>Email</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setAdminSelectedResident(null)}
                  style={{
                    padding: '0.55rem 1.35rem',
                    fontSize: '0.825rem',
                    fontWeight: 600,
                    borderRadius: '8px',
                    backgroundColor: '#202020',
                    border: 'none',
                    color: '#FFFFFF',
                    cursor: 'pointer',
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Admin Record Offline Payment Modal */}
        {isAdmin && adminRecordingPayment && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 10050,
              backgroundColor: 'rgba(23, 23, 23, 0.65)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.25rem',
            }}
            onClick={() => setAdminRecordingPayment(null)}
          >
            <div
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: '460px',
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                border: '1px solid #E5E5E5',
                padding: '1.75rem',
                boxShadow: '0 25px 60px rgba(0,0,0,0.15)',
                color: '#202020',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#202020', margin: 0 }}>
                  Record Offline Rent Payment
                </h3>
                <button
                  type="button"
                  onClick={() => setAdminRecordingPayment(null)}
                  style={{
                    background: '#F5F5F3',
                    border: '1px solid #E5E5E5',
                    color: '#4B5563',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X size={16} />
                </button>
              </div>

              <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E5E5', padding: '0.85rem 1rem', borderRadius: '8px', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.75rem', color: '#6B7280', textTransform: 'uppercase', fontWeight: 600 }}>Resident</div>
                <div style={{ fontSize: '1rem', fontWeight: 600, color: '#202020', marginTop: '0.2rem' }}>
                  {adminRecordingPayment.residentId?.name || adminRecordingPayment.userId?.name || 'Resident'}
                </div>
                <div style={{ fontSize: '0.85rem', color: '#8A6D3B', fontWeight: 600, marginTop: '0.25rem' }}>
                  Amount: ₹{Number(adminRecordingPayment.amount).toLocaleString('en-IN')} • Month: {adminRecordingPayment.month || '2026-11'}
                </div>
              </div>

              <form onSubmit={handleAdminRecordPaymentSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', fontWeight: 500, marginBottom: '0.35rem' }}>
                    Payment Date
                  </label>
                  <input
                    type="date"
                    required
                    value={adminRecordForm.paymentDate}
                    onChange={(e) => setAdminRecordForm({ ...adminRecordForm, paymentDate: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.65rem 0.85rem',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #D1D5DB',
                      borderRadius: '8px',
                      color: '#202020',
                      fontSize: '0.9rem',
                      outline: 'none',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', fontWeight: 500, marginBottom: '0.35rem' }}>
                    Payment Method
                  </label>
                  <select
                    value={adminRecordForm.paymentMethod}
                    onChange={(e) => setAdminRecordForm({ ...adminRecordForm, paymentMethod: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.65rem 0.85rem',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #D1D5DB',
                      borderRadius: '8px',
                      color: '#202020',
                      fontSize: '0.9rem',
                      outline: 'none',
                    }}
                  >
                    <option value="cash">Cash in Hand</option>
                    <option value="upi">UPI / QR Transfer</option>
                    <option value="bank_transfer">Direct Bank Transfer / NEFT</option>
                    <option value="cheque">Bank Cheque / DD</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', fontWeight: 500, marginBottom: '0.35rem' }}>
                    Transaction Ref / Note
                  </label>
                  <input
                    type="text"
                    value={adminRecordForm.transactionId}
                    onChange={(e) => setAdminRecordForm({ ...adminRecordForm, transactionId: e.target.value })}
                    placeholder="e.g. CASH-RECV-01 or UPI UTR"
                    style={{
                      width: '100%',
                      padding: '0.65rem 0.85rem',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #D1D5DB',
                      borderRadius: '8px',
                      color: '#202020',
                      fontSize: '0.9rem',
                      outline: 'none',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setAdminRecordingPayment(null)}
                    style={{
                      padding: '0.6rem 1.15rem',
                      borderRadius: '8px',
                      backgroundColor: '#F5F5F3',
                      border: '1px solid #E5E5E5',
                      color: '#202020',
                      fontSize: '0.825rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{
                      padding: '0.6rem 1.35rem',
                      fontSize: '0.825rem',
                      fontWeight: 600,
                      borderRadius: '8px',
                      backgroundColor: '#202020',
                      border: 'none',
                      color: '#FFFFFF',
                      cursor: 'pointer',
                    }}
                  >
                    Confirm & Mark Paid
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
{/* Admin Official Receipt Modal */}
        {isAdmin && adminViewingReceipt && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 10050,
              backgroundColor: 'rgba(23, 23, 23, 0.65)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.25rem',
            }}
            onClick={() => setAdminViewingReceipt(null)}
          >
            <div
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: '520px',
                backgroundColor: '#ffffff',
                borderRadius: '16px',
                padding: '2rem',
                boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
                color: '#1a1a1a',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setAdminViewingReceipt(null)}
                style={{
                  position: 'absolute',
                  top: '1.25rem',
                  right: '1.25rem',
                  backgroundColor: 'rgba(0,0,0,0.06)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={16} />
              </button>

              <div style={{ textAlign: 'center', borderBottom: '1px solid #e5e5e5', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, letterSpacing: '0.05em', color: '#111827' }}>
                  DORMIFY LUXURY LIVING
                </div>
                <div style={{ fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: '0.2rem' }}>
                  Official Rent Payment Receipt
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e5e5e5', paddingBottom: '0.4rem' }}>
                  <span style={{ color: '#6b7280' }}>Receipt No:</span>
                  <span style={{ fontWeight: 600, fontFamily: 'monospace' }}>
                    REC-{String(adminViewingReceipt._id || '').slice(-6).toUpperCase()}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e5e5e5', paddingBottom: '0.4rem' }}>
                  <span style={{ color: '#6b7280' }}>Resident Name:</span>
                  <span style={{ fontWeight: 600 }}>
                    {adminViewingReceipt.residentId?.name || adminViewingReceipt.userId?.name || 'Resident'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e5e5e5', paddingBottom: '0.4rem' }}>
                  <span style={{ color: '#6b7280' }}>Room & Bed:</span>
                  <span style={{ fontWeight: 600 }}>
                    Room {adminViewingReceipt.residentId?.roomId?.roomNumber || adminViewingReceipt.roomNumber || '101'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e5e5e5', paddingBottom: '0.4rem' }}>
                  <span style={{ color: '#6b7280' }}>Billing Month:</span>
                  <span style={{ fontWeight: 600 }}>{adminViewingReceipt.month || '2026-11'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e5e5e5', paddingBottom: '0.4rem' }}>
                  <span style={{ color: '#6b7280' }}>Payment Date:</span>
                  <span style={{ fontWeight: 600 }}>
                    {adminViewingReceipt.paidDate ? new Date(adminViewingReceipt.paidDate).toLocaleDateString('en-IN') : 'Paid'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e5e5e5', paddingBottom: '0.4rem' }}>
                  <span style={{ color: '#6b7280' }}>Payment Method:</span>
                  <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>
                    {adminViewingReceipt.paymentMethod || 'Online'}
                  </span>
                </div>
                {adminViewingReceipt.transactionId && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e5e5e5', paddingBottom: '0.4rem' }}>
                    <span style={{ color: '#6b7280' }}>Transaction ID:</span>
                    <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                      {adminViewingReceipt.transactionId}
                    </span>
                  </div>
                )}
              </div>

              {/* Total Box */}
              <div style={{ backgroundColor: '#f5f2ec', padding: '1rem 1.25rem', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <span style={{ fontSize: '1rem', fontWeight: 600, color: '#374151' }}>Amount Paid:</span>
                <span style={{ fontSize: '1.75rem', fontWeight: 800, color: '#047857' }}>
                  ₹{Number(adminViewingReceipt.amount).toLocaleString('en-IN')}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    padding: '0.6rem 1rem',
                    borderRadius: '8px',
                    backgroundColor: '#1f2937',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: '0.825rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <Printer size={15} />
                  <span>Print Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdminViewingReceipt(null)}
                  style={{
                    padding: '0.6rem 1.25rem',
                    borderRadius: '8px',
                    backgroundColor: '#e5e7eb',
                    color: '#374151',
                    border: 'none',
                    fontSize: '0.825rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

