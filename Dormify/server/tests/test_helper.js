import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Resident from '../models/Resident.js';
import Room from '../models/Room.js';
import Payment from '../models/Payment.js';
import Complaint from '../models/Complaint.js';
import Visitor from '../models/Visitor.js';
import Notice from '../models/Notice.js';
import MessMenu from '../models/MessMenu.js';

let mongoServer;
let appInstance;

export const JWT_SECRET = 'test_jwt_secret_phase7_dormify_super_secure';

export const generateToken = (userId) => {
  return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: '1d' });
};

export const setupTestDB = () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    process.env.MONGODB_URI = uri;
    process.env.JWT_SECRET = JWT_SECRET;
    process.env.NODE_ENV = 'test';

    const serverModule = await import('../server.js');
    appInstance = serverModule.default;

    await mongoose.connect(uri);
  }, 60000);

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  }, 30000);

  afterEach(async () => {
    // Clear collections between tests if needed, or leave intact per suite
  });

  return {
    getApp: () => appInstance
  };
};

export const seedBaseFixtures = async () => {
  // Clear all
  await Promise.all([
    User.deleteMany({}),
    Resident.deleteMany({}),
    Room.deleteMany({}),
    Payment.deleteMany({}),
    Complaint.deleteMany({}),
    Visitor.deleteMany({}),
    Notice.deleteMany({}),
    MessMenu.deleteMany({})
  ]);

  // 1. Rooms
  const room101 = await Room.create({
    roomNumber: '101',
    floor: 1,
    type: 'single',
    capacity: 1,
    rentPerBed: 6000,
    status: 'occupied',
    amenities: ['wifi', 'attached_bathroom'],
    beds: [{ bedNumber: 1, status: 'occupied' }]
  });

  const room102 = await Room.create({
    roomNumber: '102',
    floor: 1,
    type: 'double',
    capacity: 2,
    rentPerBed: 4500,
    status: 'available',
    amenities: ['wifi'],
    beds: [
      { bedNumber: 1, status: 'occupied' },
      { bedNumber: 2, status: 'available' }
    ]
  });

  const roomMaintenance = await Room.create({
    roomNumber: '103',
    floor: 1,
    type: 'single',
    capacity: 1,
    rentPerBed: 5000,
    status: 'maintenance',
    amenities: ['wifi'],
    beds: [{ bedNumber: 1, status: 'maintenance' }]
  });

  const roomFull = await Room.create({
    roomNumber: '104',
    floor: 1,
    type: 'single',
    capacity: 1,
    rentPerBed: 5500,
    status: 'occupied',
    amenities: ['wifi'],
    beds: [{ bedNumber: 1, status: 'occupied' }]
  });

  // 2. Users
  const adminUser = await User.create({
    name: 'Admin Test',
    email: 'admin.test@dormify.test',
    password: 'Password123!',
    role: 'admin',
    phone: '9876543000'
  });

  const staffUser = await User.create({
    name: 'Staff Regular',
    email: 'staff.reg@dormify.test',
    password: 'Password123!',
    role: 'staff',
    messDuty: false,
    phone: '9876543001'
  });

  const staffMessUser = await User.create({
    name: 'Staff Mess',
    email: 'staff.mess@dormify.test',
    password: 'Password123!',
    role: 'staff',
    messDuty: true,
    phone: '9876543002'
  });

  const resAUser = await User.create({
    name: 'Resident Alice',
    email: 'alice@dormify.test',
    password: 'Password123!',
    role: 'resident',
    phone: '9876543003'
  });

  const resBUser = await User.create({
    name: 'Resident Bob',
    email: 'bob@dormify.test',
    password: 'Password123!',
    role: 'resident',
    phone: '9876543004'
  });

  const pendingUser = await User.create({
    name: 'Pending Resident Charlie',
    email: 'charlie@dormify.test',
    password: 'Password123!',
    role: 'resident',
    phone: '9876543005'
  });

  const deactivatedUser = await User.create({
    name: 'Deactivated Dan',
    email: 'dan@dormify.test',
    password: 'Password123!',
    role: 'resident',
    isActive: false,
    phone: '9876543006'
  });

  // 3. Resident Profiles
  const resAProfile = await Resident.create({
    userId: resAUser._id,
    name: resAUser.name,
    email: resAUser.email,
    phone: resAUser.phone,
    roomId: room101._id,
    bedNumber: 1,
    status: 'active',
    monthlyRent: 6000,
    idType: 'nationalId',
    idNumber: 'ID-ALICE-101'
  });

  const resBProfile = await Resident.create({
    userId: resBUser._id,
    name: resBUser.name,
    email: resBUser.email,
    phone: resBUser.phone,
    roomId: room102._id,
    bedNumber: 1,
    status: 'active',
    monthlyRent: 4500,
    idType: 'nationalId',
    idNumber: 'ID-BOB-102'
  });

  const pendingProfile = await Resident.create({
    userId: pendingUser._id,
    name: pendingUser.name,
    email: pendingUser.email,
    phone: pendingUser.phone,
    status: 'pending',
    roomId: null,
    bedNumber: null,
    monthlyRent: 5000,
    idType: 'nationalId',
    idNumber: 'ID-CHARLIE-PEND'
  });

  // Link beds to residents
  room101.beds[0].residentId = resAProfile._id;
  await room101.save();

  room102.beds[0].residentId = resBProfile._id;
  await room102.save();

  // Generate tokens
  const tokens = {
    admin: generateToken(adminUser._id),
    staff: generateToken(staffUser._id),
    staffMess: generateToken(staffMessUser._id),
    residentA: generateToken(resAUser._id),
    residentB: generateToken(resBUser._id),
    pending: generateToken(pendingUser._id),
    deactivated: generateToken(deactivatedUser._id)
  };

  return {
    rooms: { room101, room102, roomMaintenance, roomFull },
    users: { adminUser, staffUser, staffMessUser, resAUser, resBUser, pendingUser, deactivatedUser },
    residents: { resAProfile, resBProfile, pendingProfile },
    tokens
  };
};

