import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import User from '../models/User.js';
import Room from '../models/Room.js';
import Resident from '../models/Resident.js';
import Payment from '../models/Payment.js';
import Complaint from '../models/Complaint.js';
import Visitor from '../models/Visitor.js';
import Notice from '../models/Notice.js';
import MessMenu from '../models/MessMenu.js';
import MessSubscription from '../models/MessSubscription.js';
import FoodFeedback from '../models/FoodFeedback.js';

// Resolve directory path
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env relative to server root
dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const seedDatabase = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error('[FATAL CONFIG ERROR] MONGODB_URI is required to run the seed script.');
    process.exit(1);
  }

  // Refuse to run in production unless --force is supplied
  const isProduction = process.env.NODE_ENV === 'production';
  const hasForce = process.argv.includes('--force');
  if (isProduction && !hasForce) {
    console.error('[SECURITY BLOCK] Refusing to seed database in production environment without --force flag.');
    process.exit(1);
  }

  console.log('[Seed] Connecting to MongoDB...');
  const conn = await mongoose.connect(uri);
  console.log(`[Seed] Target Database: "${conn.connection.name}" on host "${conn.connection.host}".`);

  console.log('[Seed] Step 1: Dropping existing collections...');
  await Promise.all([
    User.deleteMany({}),
    Room.deleteMany({}),
    Resident.deleteMany({}),
    Payment.deleteMany({}),
    Complaint.deleteMany({}),
    Visitor.deleteMany({}),
    Notice.deleteMany({}),
    MessMenu.deleteMany({}),
    MessSubscription.deleteMany({}),
    FoodFeedback.deleteMany({})
  ]);
  console.log('[Seed] All collections cleared.');

  console.log('[Seed] Step 2: Creating Admin, Staff, and Resident users...');

  // 1. Admin
  const adminUser = await User.create({
    name: 'Hostel Director (Admin)',
    email: 'admin@dormify.com',
    password: 'Admin@123',
    role: 'admin',
    phone: '+91 98765 43210',
    address: 'Dormify Admin Office, Block A, Bangalore',
    profilePhoto:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    isActive: true
  });

  // 2. Staff members
  const staffRajesh = await User.create({
    name: 'Rajesh Kumar',
    email: 'staff.rajesh@dormify.com',
    password: 'Staff@123',
    role: 'staff',
    phone: '+91 98765 11223',
    address: 'Staff Quarters, Ground Floor, Room 02',
    profilePhoto:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    messDuty: true,
    isActive: true
  });

  const staffPriya = await User.create({
    name: 'Priya Sharma',
    email: 'staff.priya@dormify.com',
    password: 'Staff@123',
    role: 'staff',
    phone: '+91 98765 44556',
    address: 'Staff Quarters, First Floor, Room 14',
    profilePhoto:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
    isActive: true
  });

  // 3. Resident users
  const residentUser1 = await User.create({
    name: 'Aarav Patel',
    email: 'aarav.patel@example.com',
    password: 'Resident@123',
    role: 'resident',
    phone: '+91 98234 56789',
    address: '123 Riverfront Road, Ahmedabad, Gujarat',
    profilePhoto:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    isActive: true
  });

  const residentUser2 = await User.create({
    name: 'Sneha Reddy',
    email: 'sneha.reddy@example.com',
    password: 'Resident@123',
    role: 'resident',
    phone: '+91 97123 45678',
    address: '45 Banjara Hills, Hyderabad, Telangana',
    profilePhoto:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80',
    isActive: true
  });

  const residentUser3 = await User.create({
    name: 'Vikram Singh',
    email: 'vikram.singh@example.com',
    password: 'Resident@123',
    role: 'resident',
    phone: '+91 96543 21890',
    address: '88 Civil Lines, Jaipur, Rajasthan',
    profilePhoto:
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80',
    isActive: true
  });

  const residentUser4 = await User.create({
    name: 'Ananya Deshmukh',
    email: 'ananya.deshmukh@example.com',
    password: 'Resident@123',
    role: 'resident',
    phone: '+91 95432 10987',
    address: '12 Shivaji Nagar, Pune, Maharashtra',
    profilePhoto:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80',
    isActive: true
  });

  console.log('[Seed] Users created: 1 Admin, 2 Staff, 4 Residents.');

  console.log('[Seed] Step 3: Creating 6 Rooms with realistic hostel data...');

  const room101 = await Room.create({
    roomNumber: '101',
    floor: 1,
    type: 'single',
    capacity: 1,
    rentPerBed: 8500,
    amenities: [
      'Attached Bathroom',
      'Air Conditioning',
      'Study Desk',
      'High-Speed Wi-Fi',
      'Wardrobe',
      'Balcony'
    ],
    status: 'occupied',
    description:
      'Premium private single room with serene garden view, dedicated ergonomic study desk, and private ensuite bathroom.',
    images: [
      'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80'
    ]
  });

  const room201 = await Room.create({
    roomNumber: '201',
    floor: 2,
    type: 'double',
    capacity: 2,
    rentPerBed: 5500,
    amenities: [
      'Attached Bathroom',
      'Air Conditioning',
      'Twin Study Desks',
      'Wi-Fi',
      'Dual Wardrobes'
    ],
    status: 'occupied',
    description:
      'Spacious double occupancy room with bright windows, individual storage, and attached modern bathroom.',
    images: [
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=80'
    ]
  });

  const room202 = await Room.create({
    roomNumber: '202',
    floor: 2,
    type: 'double',
    capacity: 2,
    rentPerBed: 5200,
    amenities: [
      'Attached Bathroom',
      'Ceiling Fan',
      'Twin Study Desks',
      'Wi-Fi',
      'Dual Wardrobes'
    ],
    status: 'available',
    description:
      'Comfortable twin-sharing room with natural ventilation, quiet corner position, and private bathroom.',
    images: [
      'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80'
    ]
  });

  const room301 = await Room.create({
    roomNumber: '301',
    floor: 3,
    type: 'triple',
    capacity: 3,
    rentPerBed: 4200,
    amenities: [
      'Attached Bathroom',
      'Air Conditioning',
      'Triple Study Units',
      'Wi-Fi',
      'Individual Lockers'
    ],
    status: 'available',
    description:
      'Triple bed room designed for university students with dedicated study pods and large lockers.',
    images: [
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80'
    ]
  });

  const room302 = await Room.create({
    roomNumber: '302',
    floor: 3,
    type: 'triple',
    capacity: 3,
    rentPerBed: 3800,
    amenities: [
      'Shared Bathroom',
      'Ceiling Fan',
      'Study Tables',
      'Wi-Fi',
      'Lockers'
    ],
    status: 'maintenance',
    description:
      'Triple bed sharing room currently closed for annual electrical repiping and interior repainting.',
    images: [
      'https://images.unsplash.com/photo-1540518614846-7ede433c4ef4?auto=format&fit=crop&w=800&q=80'
    ]
  });

  const room401 = await Room.create({
    roomNumber: '401',
    floor: 4,
    type: 'dormitory',
    capacity: 6,
    rentPerBed: 3000,
    amenities: [
      'Common Bathrooms',
      'Air Conditioning',
      'Bunk Beds',
      'Wi-Fi',
      'Privacy Curtains',
      'Reading Lights'
    ],
    status: 'available',
    description:
      'Cozy six-bed dormitory suite with privacy curtains, night lamps, and convenient common washroom access.',
    images: [
      'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80'
    ]
  });

  console.log('[Seed] 6 Rooms created.');

  console.log('[Seed] Step 4: Creating Residents and assigning to rooms...');

  const resident1 = await Resident.create({
    userId: residentUser1._id,
    roomId: room101._id,
    bedNumber: '101-Single',
    name: residentUser1.name,
    email: residentUser1.email,
    phone: residentUser1.phone,
    emergencyContact: {
      name: 'Ramesh Patel',
      phone: '+91 98222 11100',
      relation: 'Father'
    },
    address: residentUser1.address,
    idType: 'nationalId',
    idNumber: 'AADHAAR-8921-3412-9845',
    checkInDate: new Date('2026-08-01'),
    status: 'active',
    photoUrl: residentUser1.profilePhoto,
    createdBy: adminUser._id
  });

  const resident2 = await Resident.create({
    userId: residentUser2._id,
    roomId: room201._id,
    bedNumber: '201-Bed A',
    name: residentUser2.name,
    email: residentUser2.email,
    phone: residentUser2.phone,
    emergencyContact: {
      name: 'Radhika Reddy',
      phone: '+91 98333 22211',
      relation: 'Mother'
    },
    address: residentUser2.address,
    idType: 'passport',
    idNumber: 'P23901458',
    checkInDate: new Date('2026-08-10'),
    status: 'active',
    photoUrl: residentUser2.profilePhoto,
    createdBy: adminUser._id
  });

  const resident3 = await Resident.create({
    userId: residentUser3._id,
    roomId: room301._id,
    bedNumber: '301-Bed A',
    name: residentUser3.name,
    email: residentUser3.email,
    phone: residentUser3.phone,
    emergencyContact: {
      name: 'Harpreet Singh',
      phone: '+91 98444 33322',
      relation: 'Brother'
    },
    address: residentUser3.address,
    idType: 'drivingLicense',
    idNumber: 'RJ-14-2022-009871',
    checkInDate: new Date('2026-09-01'),
    status: 'active',
    photoUrl: residentUser3.profilePhoto,
    createdBy: adminUser._id
  });

  const resident4 = await Resident.create({
    userId: residentUser4._id,
    roomId: room201._id,
    bedNumber: '201-Bed B',
    name: residentUser4.name,
    email: residentUser4.email,
    phone: residentUser4.phone,
    emergencyContact: {
      name: 'Suresh Deshmukh',
      phone: '+91 98555 44433',
      relation: 'Father'
    },
    address: residentUser4.address,
    idType: 'nationalId',
    idNumber: 'AADHAAR-6712-4521-8903',
    checkInDate: new Date('2026-08-12'),
    status: 'active',
    photoUrl: residentUser4.profilePhoto,
    createdBy: adminUser._id
  });

  console.log('[Seed] 4 Residents created & assigned.');

  console.log('[Seed] Step 5: Creating Payments (Paid, Pending, Overdue)...');

  // Aarav: Deposit paid, Rent paid
  await Payment.create({
    residentId: resident1._id,
    userId: residentUser1._id,
    type: 'deposit',
    amount: 15000,
    dueDate: new Date('2026-08-01'),
    paidDate: new Date('2026-08-01'),
    status: 'paid',
    month: '2026-08',
    description: 'Initial Security Deposit'
  });

  await Payment.create({
    residentId: resident1._id,
    userId: residentUser1._id,
    type: 'rent',
    amount: 8500,
    dueDate: new Date('2026-11-05'),
    paidDate: new Date('2026-11-02'),
    status: 'paid',
    month: '2026-11',
    description: 'Room 101 Rent for November 2026'
  });

  // Sneha: Deposit paid, Rent pending
  await Payment.create({
    residentId: resident2._id,
    userId: residentUser2._id,
    type: 'deposit',
    amount: 10000,
    dueDate: new Date('2026-08-10'),
    paidDate: new Date('2026-08-10'),
    status: 'paid',
    month: '2026-08',
    description: 'Initial Security Deposit'
  });

  await Payment.create({
    residentId: resident2._id,
    userId: residentUser2._id,
    type: 'rent',
    amount: 5500,
    dueDate: new Date('2026-11-10'),
    paidDate: null,
    status: 'pending',
    month: '2026-11',
    description: 'Room 201 Bed A Rent for November 2026'
  });

  // Vikram: Deposit paid, Rent OVERDUE
  await Payment.create({
    residentId: resident3._id,
    userId: residentUser3._id,
    type: 'deposit',
    amount: 8000,
    dueDate: new Date('2026-09-01'),
    paidDate: new Date('2026-09-01'),
    status: 'paid',
    month: '2026-09',
    description: 'Security Deposit'
  });

  await Payment.create({
    residentId: resident3._id,
    userId: residentUser3._id,
    type: 'rent',
    amount: 4200,
    dueDate: new Date('2026-10-25'),
    paidDate: null,
    status: 'overdue',
    month: '2026-10',
    description: 'Room 301 Bed A Rent for October 2026 (Overdue)'
  });

  // Ananya: Deposit paid, Rent paid
  await Payment.create({
    residentId: resident4._id,
    userId: residentUser4._id,
    type: 'deposit',
    amount: 10000,
    dueDate: new Date('2026-08-12'),
    paidDate: new Date('2026-08-12'),
    status: 'paid',
    month: '2026-08',
    description: 'Security Deposit'
  });

  await Payment.create({
    residentId: resident4._id,
    userId: residentUser4._id,
    type: 'rent',
    amount: 5500,
    dueDate: new Date('2026-11-05'),
    paidDate: new Date('2026-11-03'),
    status: 'paid',
    month: '2026-11',
    description: 'Room 201 Bed B Rent for November 2026'
  });

  console.log('[Seed] Payments seeded successfully.');

  console.log('[Seed] Step 6: Creating Complaints...');

  await Complaint.create({
    residentId: resident1._id,
    userId: residentUser1._id,
    category: 'plumbing',
    title: 'Washroom tap leakage in Room 101',
    description:
      'The faucet in the attached bathroom is dripping water continuously and needs washer replacement.',
    priority: 'medium',
    status: 'inProgress',
    assignedTo: staffRajesh._id,
    assignedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    resolvedAt: null,
    adminNotes: 'Rajesh inspected; washer replacement ordered from local hardware store.'
  });

  await Complaint.create({
    residentId: resident2._id,
    userId: residentUser2._id,
    category: 'internet',
    title: 'Intermittent Wi-Fi signal on 2nd Floor',
    description:
      'The Wi-Fi access point in the 2nd floor hallway disconnects frequently every evening between 8 PM and 10 PM.',
    priority: 'high',
    status: 'pending',
    assignedTo: null,
    assignedAt: null,
    resolvedAt: null,
    adminNotes: ''
  });

  await Complaint.create({
    residentId: resident3._id,
    userId: residentUser3._id,
    category: 'furniture',
    title: 'Study chair castor broken in Room 301',
    description:
      'One wheel castor on the swivel study chair broke off. The chair is unstable.',
    priority: 'low',
    status: 'resolved',
    assignedTo: staffRajesh._id,
    assignedAt: new Date(Date.now() - 48 * 60 * 60 * 1000),
    resolvedAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
    adminNotes: 'Replaced with a brand new heavy-duty wheel castor set.'
  });

  await Complaint.create({
    residentId: resident4._id,
    userId: residentUser4._id,
    category: 'cleanliness',
    title: 'Balcony floor cleaning request',
    description:
      'Balcony had accumulated dust and dry leaves following recent heavy winds.',
    priority: 'low',
    status: 'resolved',
    assignedTo: staffPriya._id,
    assignedAt: new Date(Date.now() - 72 * 60 * 60 * 1000),
    resolvedAt: new Date(Date.now() - 36 * 60 * 60 * 1000),
    adminNotes: 'Housekeeping staff deep-cleaned the balcony tiles.'
  });

  console.log('[Seed] Complaints seeded.');

  console.log('[Seed] Step 7: Creating Notices...');

  await Notice.create({
    title: 'Overhead Water Tank Deep Sanitization',
    content:
      'Notice to all residents: Overhead water tanks across all blocks will undergo periodic chemical sanitization this Saturday from 10:00 AM to 2:00 PM. Water supply will be shut off during this time. Kindly store water beforehand.',
    category: 'maintenance',
    isImportant: true,
    isPublished: true,
    publishedAt: new Date(),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    createdBy: adminUser._id
  });

  await Notice.create({
    title: 'Grand South Indian Feast This Sunday',
    content:
      'Our kitchen team is hosting a traditional festive banana-leaf lunch this Sunday! Delicacies include Mysore Masala Dosa, Aviyal, Sambhar, Sweet Payasam, and authentic South Indian Filter Coffee.',
    category: 'food',
    isImportant: false,
    isPublished: true,
    publishedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    createdBy: adminUser._id
  });

  await Notice.create({
    title: 'Annual Dormify Badminton Championship',
    content:
      'Registrations are now open for the Annual Dormify Hostel Badminton Tournament taking place next weekend. Cash prizes, medals, and refreshments await the winners! Please register with Warden Priya Sharma by Thursday evening.',
    category: 'event',
    isImportant: false,
    isPublished: true,
    publishedAt: new Date(Date.now() - 48 * 60 * 60 * 1000),
    expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    createdBy: adminUser._id
  });

  console.log('[Seed] Notices seeded.');

  console.log('[Seed] Step 8: Creating Weekly Mess Menu (Monday - Sunday)...');

  const daysOfWeek = [
    {
      day: 'Monday',
      b: 'Poha with Sev, Boiled Eggs / Banana, Tea & Coffee',
      l: 'Rajma Masala, Steamed Basmati Rice, Phulka Rotis, Boondi Raita, Green Salad',
      s: 'Crispy Veg Cutlet & Hot Cardamom Tea',
      d: 'Paneer Butter Masala, Yellow Dal Tadka, Tandoori Rotis, Gulab Jamun',
      v: true
    },
    {
      day: 'Tuesday',
      b: 'Idli & Medu Vada with Coconut Chutney & Drumstick Sambar',
      l: 'Punjabi Kadhi Pakora, Jeera Rice, Aloo Gobhi Dry, Papad & Pickles',
      s: 'Crispy Onion Pakoda & Masala Chai',
      d: 'Dal Makhani, Mix Vegetable Korma, Butter Naan, Rice Kheer',
      v: true
    },
    {
      day: 'Wednesday',
      b: 'Stuffed Aloo & Paneer Paratha with Amul Butter & Curd',
      l: 'Vegetable Dum Biryani, Mirchi Ka Salan, Onion Raita, Roast Papad',
      s: 'Warm Samosa with Mint & Tamarind Chutney',
      d: 'Butter Chicken / Shahi Paneer, Garlic Naan, Jeera Rice, Rasgulla',
      v: false
    },
    {
      day: 'Thursday',
      b: 'Rava Upma with Mixed Vegetables & Tomato Chutney',
      l: 'Chole Masala, Amritsari Bhature, Pulao Rice, Pickled Onions',
      s: 'Assorted Biscuits & Fresh Lemon Iced Tea',
      d: 'Bhindi Do Pyaza, Dal Fry, Steamed Rice, Phulkas, Fruit Custard',
      v: true
    },
    {
      day: 'Friday',
      b: 'Onion Tomato Uttapam with Coriander Chutney & Sambhar',
      l: 'Lemon Rice, Curd Rice, Potato Kara Curry, Appalam, Pickle',
      s: 'Grilled Veg Sandwich & Filter Coffee',
      d: 'Kashmiri Dum Aloo, Moong Dal Khichdi / Steamed Rice, Chapati, Halwa',
      v: true
    },
    {
      day: 'Saturday',
      b: 'Poori with Aloo Tamatar Sabzi & Sooji Halwa',
      l: 'Mumbai Pav Bhaji with Butter Pav, Lemon Wedges & Kachumber Salad',
      s: 'Tangy Bhel Puri & Masala Chai',
      d: 'Matar Paneer, Dal Palak, Jeera Pulao, Parathas, Jalebi',
      v: true
    },
    {
      day: 'Sunday',
      b: 'Mysore Masala Dosa with Chutneys & Filter Coffee',
      l: 'Traditional Festive Thali: Paneer Lababdar, Chana Dal, Rice, Puri, Payasam',
      s: 'Corn Chaat & Ginger Chai',
      d: 'Light Moong Dal Khichdi, Aloo Chokha, Roasted Papad, Ice Cream',
      v: true
    }
  ];

  const now = new Date();
  const currentDayIndex = now.getDay(); // 0 is Sunday, 1 is Monday...
  // Find Monday of the current week
  const mondayOffset = currentDayIndex === 0 ? -6 : 1 - currentDayIndex;
  const currentMonday = new Date(now);
  currentMonday.setDate(now.getDate() + mondayOffset);
  currentMonday.setHours(0, 0, 0, 0);

  for (let i = 0; i < 7; i++) {
    const menuDate = new Date(currentMonday);
    menuDate.setDate(currentMonday.getDate() + i);

    await MessMenu.create({
      date: menuDate,
      dayOfWeek: daysOfWeek[i].day,
      breakfast: daysOfWeek[i].b,
      lunch: daysOfWeek[i].l,
      snacks: daysOfWeek[i].s,
      dinner: daysOfWeek[i].d,
      specialNote:
        daysOfWeek[i].day === 'Sunday'
          ? 'Special Sunday feast with extra sweet serving'
          : '',
      isVeg: daysOfWeek[i].v,
      createdBy: adminUser._id
    });
  }

  console.log('[Seed] Weekly Mess Menu created.');

  console.log('[Seed] Step 9: Creating Mess Subscriptions & Food Feedback...');

  await MessSubscription.create({
    residentId: resident1._id,
    userId: residentUser1._id,
    plan: 'fullDay',
    startDate: new Date('2026-08-01'),
    status: 'active',
    monthlyFee: 3500
  });

  await MessSubscription.create({
    residentId: resident2._id,
    userId: residentUser2._id,
    plan: 'breakfastDinner',
    startDate: new Date('2026-08-10'),
    status: 'active',
    monthlyFee: 2800
  });

  await MessSubscription.create({
    residentId: resident3._id,
    userId: residentUser3._id,
    plan: 'lunchOnly',
    startDate: new Date('2026-09-01'),
    status: 'active',
    monthlyFee: 1800
  });

  await MessSubscription.create({
    residentId: resident4._id,
    userId: residentUser4._id,
    plan: 'fullDay',
    startDate: new Date('2026-08-12'),
    status: 'active',
    monthlyFee: 3500
  });

  await FoodFeedback.create({
    residentId: resident1._id,
    userId: residentUser1._id,
    meal: 'lunch',
    rating: 5,
    comment: 'The Rajma Chawal on Monday was absolutely authentic and delicious!'
  });

  await FoodFeedback.create({
    residentId: resident2._id,
    userId: residentUser2._id,
    meal: 'breakfast',
    rating: 4,
    comment: 'Idlis were super soft and fresh. Coconut chutney was great.'
  });

  console.log('[Seed] Mess subscriptions & feedback created.');

  console.log('[Seed] Step 10: Creating Visitors...');

  // Active visitor (currently inside)
  await Visitor.create({
    residentId: resident2._id,
    residentUserId: residentUser2._id,
    visitorName: 'Sunita Reddy',
    visitorPhone: '+91 98877 66554',
    purpose: 'Mother visiting from hometown with homemade snacks',
    entryTime: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    exitTime: null,
    idProof: 'Aadhaar Card ending in 4412',
    approvedBy: adminUser._id
  });

  // Checked out visitor
  await Visitor.create({
    residentId: resident1._id,
    residentUserId: residentUser1._id,
    visitorName: 'Rohan Mehta',
    visitorPhone: '+91 97766 55443',
    purpose: 'Academic project work discussion',
    entryTime: new Date(Date.now() - 24 * 60 * 60 * 1000), // yesterday
    exitTime: new Date(Date.now() - 21 * 60 * 60 * 1000), // stayed 3 hours
    idProof: 'College Student ID',
    approvedBy: adminUser._id
  });

  console.log('[Seed] Visitors seeded.');

  console.log('\n============================================================');
  console.log('🎉 DORMIFY HOSTEL MANAGEMENT DATABASE SEEDED SUCCESSFULLY! 🎉');
  console.log('============================================================\n');

  console.log('🔑 ALL LOGIN CREDENTIALS:\n');
  console.log('--- ADMIN ---');
  console.log('Email:    admin@dormify.com');
  console.log('Password: Admin@123\n');

  console.log('--- STAFF MEMBERS ---');
  console.log('1. Email: staff.rajesh@dormify.com | Password: Staff@123 (Maintenance / Plumbing)');
  console.log('2. Email: staff.priya@dormify.com  | Password: Staff@123 (Warden / Housekeeping)\n');

  console.log('--- RESIDENTS ---');
  console.log('1. Email: aarav.patel@example.com    | Password: Resident@123 (Room 101, Single)');
  console.log('2. Email: sneha.reddy@example.com    | Password: Resident@123 (Room 201, Bed A)');
  console.log('3. Email: vikram.singh@example.com   | Password: Resident@123 (Room 301, Bed A)');
  console.log('4. Email: ananya.deshmukh@example.com | Password: Resident@123 (Room 201, Bed B)\n');

  console.log('============================================================\n');
};

// Execute directly if script is invoked
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  seedDatabase()
    .then(async () => {
      await mongoose.disconnect();
      console.log('[Seed] Database connection closed.');
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('[Seed] Error seeding database:', error);
      await mongoose.disconnect();
      process.exit(1);
    });
}

export default seedDatabase;
