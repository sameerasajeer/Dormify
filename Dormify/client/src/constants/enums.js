/**
 * Dormify Shared Enums & Constants
 * Used across Frontend & Backend to ensure type safety, consistency, and friendly display labels.
 */

export const USER_ROLES = [
  { value: 'admin', label: 'Admin' },
  { value: 'staff', label: 'Staff' },
  { value: 'resident', label: 'Resident' }
];

export const USER_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'pending', label: 'Pending Approval' },
  { value: 'inactive', label: 'Inactive' }
];

export const COMPLAINT_CATEGORIES = [
  { value: 'electrical', label: 'Electrical' },
  { value: 'plumbing', label: 'Plumbing' },
  { value: 'carpentry', label: 'Carpentry' },
  { value: 'cleanliness', label: 'Cleanliness' },
  { value: 'wifi', label: 'Wi-Fi & Internet' },
  { value: 'food', label: 'Food & Mess' },
  { value: 'security', label: 'Security' },
  { value: 'other', label: 'Other' }
];

export const COMPLAINT_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'inProgress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'cancelled', label: 'Cancelled' }
];

export const COMPLAINT_PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' }
];

export const ROOM_TYPES = [
  { value: 'single', label: 'Single Bed' },
  { value: 'double', label: 'Double Sharing' },
  { value: 'triple', label: 'Triple Sharing' },
  { value: 'suite', label: 'Luxury Suite' }
];

export const ROOM_STATUSES = [
  { value: 'available', label: 'Available' },
  { value: 'partially_occupied', label: 'Partially Occupied' },
  { value: 'fully_occupied', label: 'Fully Occupied' },
  { value: 'maintenance', label: 'Under Maintenance' }
];

export const PAYMENT_TYPES = [
  { value: 'monthly_rent', label: 'Monthly Rent' },
  { value: 'maintenance_deposit', label: 'Security Deposit' },
  { value: 'amenity_access', label: 'Amenities Fee' },
  { value: 'utility', label: 'Utility Charges' },
  { value: 'other', label: 'Other Fee' }
];

export const PAYMENT_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'failed', label: 'Failed' }
];

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'upi', label: 'UPI' },
  { value: 'card', label: 'Credit/Debit Card' },
  { value: 'online', label: 'Online Gateway' }
];

export const NOTICE_CATEGORIES = [
  { value: 'general', label: 'General Announcement' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'rules', label: 'Rules & Guidelines' },
  { value: 'event', label: 'Hostel Event' },
  { value: 'emergency', label: 'Emergency Alert' }
];

export const MESS_PLANS = [
  { value: 'fullDay', label: 'Full Day (Breakfast, Lunch, Dinner)' },
  { value: 'breakfastDinner', label: 'Breakfast & Dinner' },
  { value: 'lunchOnly', label: 'Lunch Only' },
  { value: 'dinnerOnly', label: 'Dinner Only' }
];

// Quick Label Lookup Maps
export const COMPLAINT_CATEGORY_MAP = Object.fromEntries(
  COMPLAINT_CATEGORIES.map((c) => [c.value, c.label])
);

export const COMPLAINT_STATUS_MAP = Object.fromEntries(
  COMPLAINT_STATUSES.map((s) => [s.value, s.label])
);

export const COMPLAINT_PRIORITY_MAP = Object.fromEntries(
  COMPLAINT_PRIORITIES.map((p) => [p.value, p.label])
);

export const ROOM_TYPE_MAP = Object.fromEntries(
  ROOM_TYPES.map((t) => [t.value, t.label])
);

export const ROOM_STATUS_MAP = Object.fromEntries(
  ROOM_STATUSES.map((s) => [s.value, s.label])
);

export const PAYMENT_TYPE_MAP = Object.fromEntries(
  PAYMENT_TYPES.map((p) => [p.value, p.label])
);

export const PAYMENT_STATUS_MAP = Object.fromEntries(
  PAYMENT_STATUSES.map((s) => [s.value, s.label])
);

export const PAYMENT_METHOD_MAP = Object.fromEntries(
  PAYMENT_METHODS.map((m) => [m.value, m.label])
);

export const NOTICE_CATEGORY_MAP = Object.fromEntries(
  NOTICE_CATEGORIES.map((n) => [n.value, n.label])
);

export const MESS_PLAN_MAP = Object.fromEntries(
  MESS_PLANS.map((m) => [m.value, m.label])
);

