import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User.js';
import Resident from '../models/Resident.js';
import Room from '../models/Room.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { logAudit } from '../utils/auditLogger.js';

// Cryptographically secure temporary password generator
export const generateTempPassword = () => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*';

  let pwd = '';
  pwd += upper[crypto.randomInt(upper.length)];
  pwd += lower[crypto.randomInt(lower.length)];
  pwd += digits[crypto.randomInt(digits.length)];
  pwd += symbols[crypto.randomInt(symbols.length)];

  const all = upper + lower + digits + symbols;
  for (let i = 4; i < 12; i++) {
    pwd += all[crypto.randomInt(all.length)];
  }
  return pwd;
};

// Generate JWT token with strictly 1 day lifetime
export const generateToken = (userId) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error('[FATAL CONFIG ERROR] JWT_SECRET is missing.');
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign({ id: userId }, secret, { expiresIn: '1d' });
};

// @desc    Register a new user (Public - forced to 'resident')
// @route   POST /api/auth/register
// @access  Public
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, address } = req.body;

  const cleanEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: cleanEmail });
  if (existingUser) {
    return res.status(400).json({
      success: false,
      message: 'A user with this email already exists'
    });
  }

  // Public self-registration ALWAYS creates a Resident account
  const user = await User.create({
    name: name.trim(),
    email: cleanEmail,
    password,
    role: 'resident',
    phone: phone ? phone.trim() : '',
    address: address ? address.trim() : '',
    isActive: true,
    mustChangePassword: false
  });

  // Also create Resident profile with 'pending' status
  await Resident.create({
    userId: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    status: 'pending'
  });

  const userObj = user.toObject();
  delete userObj.password;

  const token = generateToken(user._id);

  return res.status(201).json({
    success: true,
    token,
    data: userObj,
    message: 'Registration successful! Your resident account is pending room allocation.'
  });
});

// @desc    Login user & get token
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase().trim() });

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password'
    });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password'
    });
  }

  if (!user.isActive) {
    return res.status(401).json({
      success: false,
      message: 'Your account has been deactivated. Please contact administrator.'
    });
  }

  const userObj = user.toObject();
  delete userObj.password;

  const token = generateToken(user._id);

  return res.status(200).json({
    success: true,
    token,
    mustChangePassword: Boolean(user.mustChangePassword),
    data: userObj
  });
});

// @desc    Get current authenticated user profile
// @route   GET /api/auth/me
// @access  Protected
export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  let residentProfile = null;
  if (user.role === 'resident') {
    residentProfile = await Resident.findOne({ userId: user._id }).populate('roomId');
  }

  return res.status(200).json({
    success: true,
    data: user,
    resident: residentProfile
  });
});

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Protected
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, address, profilePhoto, photoUrl } = req.body;
  const photo = profilePhoto !== undefined ? profilePhoto : photoUrl;

  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Whitelisted updates only
  if (name !== undefined) user.name = name.trim();
  if (phone !== undefined) user.phone = phone.trim();
  if (address !== undefined) user.address = address.trim();
  if (photo !== undefined) user.profilePhoto = photo;

  await user.save();

  // Sync with Resident document if applicable
  if (user.role === 'resident') {
    await Resident.findOneAndUpdate(
      { userId: user._id },
      {
        name: user.name,
        phone: user.phone,
        address: user.address,
        photoUrl: user.profilePhoto
      }
    );
  }

  const userObj = user.toObject();
  delete userObj.password;
  userObj.photoUrl = user.profilePhoto;

  return res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: userObj
  });
});

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Protected
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return res.status(400).json({
      success: false,
      message: 'Current password is incorrect'
    });
  }

  user.password = newPassword;
  user.mustChangePassword = false; // Reset first-login password change requirement
  await user.save();

  return res.status(200).json({
    success: true,
    message: 'Password changed successfully'
  });
});

// @desc    Request password reset token
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({
      success: false,
      message: 'Please provide an email address'
    });
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    return res.status(200).json({
      success: true,
      message: 'If an account exists with that email, a password reset token has been issued.'
    });
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpire = new Date(Date.now() + 60 * 60 * 1000); // 1 hour validity
  await user.save();

  return res.status(200).json({
    success: true,
    message: 'If an account exists with that email, a password reset token has been issued.',
    resetToken
  });
});

// @desc    Reset password using reset token
// @route   POST /api/auth/reset-password/:token
// @access  Public
export const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  if (!password || password.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters'
    });
  }

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() }
  });

  if (!user) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or expired password reset token'
    });
  }

  user.password = password;
  user.resetPasswordToken = null;
  user.resetPasswordExpire = null;
  user.mustChangePassword = false;
  await user.save();

  return res.status(200).json({
    success: true,
    message: 'Password reset successful. You may now log in with your new password.'
  });
});

// ==========================================
// ADMIN USER MANAGEMENT ENDPOINTS
// ==========================================

// @desc    Get all users (Admin only)
// @route   GET /api/auth/users
// @access  Protected (Admin)
export const getUsers = asyncHandler(async (req, res) => {
  const { role, search, isActive } = req.query;
  const query = {};

  if (role) query.role = role;
  if (isActive !== undefined) query.isActive = isActive === 'true';
  if (search) {
    query.$or = [
      { name: { $regex: search.trim(), $options: 'i' } },
      { email: { $regex: search.trim(), $options: 'i' } },
      { phone: { $regex: search.trim(), $options: 'i' } }
    ];
  }

  const users = await User.find(query).select('-password').sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    count: users.length,
    data: users
  });
});

// @desc    Admin create new staff or resident user
// @route   POST /api/auth/users
// @access  Protected (Admin)
export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, address, messDuty } = req.body;

  const cleanEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: cleanEmail });
  if (existing) {
    return res.status(400).json({
      success: false,
      message: 'A user with this email already exists'
    });
  }

  const userRole = role === 'staff' ? 'staff' : (role === 'admin' ? 'admin' : 'resident');

  // Random temporary password generation if password omitted or empty
  let finalPassword = password ? String(password).trim() : '';
  let mustChange = false;

  if (!finalPassword) {
    finalPassword = generateTempPassword();
    mustChange = true;
  } else {
    mustChange = true; // Prompt user to customize password on first sign-in
  }

  const newUser = await User.create({
    name: name.trim(),
    email: cleanEmail,
    password: finalPassword,
    role: userRole,
    phone: phone ? phone.trim() : '',
    address: address ? address.trim() : '',
    messDuty: userRole === 'staff' ? messDuty === true : false,
    isActive: true,
    mustChangePassword: mustChange
  });

  if (userRole === 'resident') {
    await Resident.create({
      userId: newUser._id,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
      address: newUser.address,
      status: 'active'
    });
  }

  await logAudit(req, {
    action: userRole === 'staff' ? 'STAFF_CREATED' : 'USER_CREATED',
    entityType: 'User',
    entityId: newUser._id,
    details: {
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      messDuty: newUser.messDuty
    }
  });

  const userObj = newUser.toObject();
  delete userObj.password;

  return res.status(201).json({
    success: true,
    message: `${userRole === 'staff' ? 'Staff' : 'User'} account created successfully`,
    data: userObj,
    temporaryPassword: finalPassword,
    credentials: {
      name: newUser.name,
      email: cleanEmail,
      password: finalPassword,
      role: userRole,
      messDuty: newUser.messDuty,
      loginUrl: '/login'
    },
    notice: `Please provide these login credentials to the ${userRole} member so they can sign in.`
  });
});

// @desc    Admin update user details, role, status or reset password
// @route   PUT /api/auth/users/:id
// @access  Protected (Admin)
export const updateUser = asyncHandler(async (req, res) => {
  const targetUser = await User.findById(req.params.id);
  if (!targetUser) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  const { name, phone, address, role, isActive, messDuty, newPassword, resetPassword } = req.body;

  // Protection: Cannot demote or deactivate self
  if (req.user._id.toString() === targetUser._id.toString()) {
    if (role && role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Administrators cannot demote their own account'
      });
    }
    if (isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'Administrators cannot deactivate their own account'
      });
    }
  }

  // Protection: If demoting/deactivating an admin, ensure at least one active admin remains
  if (targetUser.role === 'admin' && ((role && role !== 'admin') || isActive === false)) {
    const adminCount = await User.countDocuments({ role: 'admin', isActive: true });
    if (adminCount <= 1) {
      return res.status(400).json({
        success: false,
        message: 'Cannot demote or deactivate the last remaining active administrator'
      });
    }
  }

  // Consistent role transition handling
  if (role && role !== targetUser.role) {
    if (!['admin', 'staff', 'resident'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role value. Must be 'admin', 'staff', or 'resident'"
      });
    }

    // From resident -> staff/admin: free any allocated bed and delete resident profile
    if (targetUser.role === 'resident' && role !== 'resident') {
      const resident = await Resident.findOne({ userId: targetUser._id });
      if (resident) {
        if (resident.roomId) {
          const room = await Room.findById(resident.roomId);
          if (room && room.beds) {
            const bed = room.beds.find(
              (b) =>
                b.bedNumber === resident.bedNumber ||
                (b.residentId && b.residentId.toString() === resident._id.toString())
            );
            if (bed) {
              bed.status = 'available';
              bed.residentId = null;
              await room.save();
            }
          }
        }
        await Resident.findOneAndDelete({ userId: targetUser._id });
      }
    }

    // From staff/admin -> resident: create a pending resident profile
    if (targetUser.role !== 'resident' && role === 'resident') {
      const existingRes = await Resident.findOne({ userId: targetUser._id });
      if (!existingRes) {
        await Resident.create({
          userId: targetUser._id,
          name: targetUser.name,
          email: targetUser.email,
          phone: targetUser.phone,
          address: targetUser.address,
          status: 'pending'
        });
      }
    }

    targetUser.role = role;
  }

  // Password reset or update
  let temporaryPassword = null;
  if (resetPassword === true) {
    temporaryPassword = generateTempPassword();
    targetUser.password = temporaryPassword;
    targetUser.mustChangePassword = true;
  } else if (newPassword && newPassword.length >= 6) {
    targetUser.password = newPassword;
  }

  // Whitelisted field updates
  if (name !== undefined) targetUser.name = name.trim();
  if (phone !== undefined) targetUser.phone = phone.trim();
  if (address !== undefined) targetUser.address = address.trim();
  if (isActive !== undefined) targetUser.isActive = Boolean(isActive);
  if (messDuty !== undefined) targetUser.messDuty = Boolean(messDuty);

  await targetUser.save();

  // Sync with Resident profile if resident
  if (targetUser.role === 'resident') {
    await Resident.findOneAndUpdate(
      { userId: targetUser._id },
      {
        name: targetUser.name,
        phone: targetUser.phone,
        address: targetUser.address
      }
    );
  }

  await logAudit(req, {
    action: 'USER_UPDATED',
    entityType: 'User',
    entityId: targetUser._id,
    details: {
      role: targetUser.role,
      isActive: targetUser.isActive,
      messDuty: targetUser.messDuty,
      passwordReset: Boolean(resetPassword)
    }
  });

  const userObj = targetUser.toObject();
  delete userObj.password;

  return res.status(200).json({
    success: true,
    message: 'User updated successfully',
    data: userObj,
    ...(temporaryPassword
      ? {
          temporaryPassword,
          notice: 'Temporary password generated. Please deliver it to the user; it will not be shown again.'
        }
      : {})
  });
});

// @desc    Admin delete user
// @route   DELETE /api/auth/users/:id
// @access  Protected (Admin)
export const deleteUser = asyncHandler(async (req, res) => {
  // Admin cannot delete their own account
  if (req.user._id.toString() === req.params.id) {
    return res.status(400).json({
      success: false,
      message: 'Administrators cannot delete their own account'
    });
  }

  const targetUser = await User.findById(req.params.id);
  if (!targetUser) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Protection: Cannot delete last remaining admin
  if (targetUser.role === 'admin') {
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount <= 1) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete the last remaining administrator account'
      });
    }
  }

  // If user is resident with an allocated bed, free the bed in the room
  const resident = await Resident.findOne({ userId: targetUser._id });
  if (resident && resident.roomId) {
    const room = await Room.findById(resident.roomId);
    if (room && room.beds) {
      const bed = room.beds.find(
        (b) =>
          b.bedNumber === resident.bedNumber ||
          (b.residentId && b.residentId.toString() === resident._id.toString())
      );
      if (bed) {
        bed.status = 'available';
        bed.residentId = null;
        await room.save();
      }
    }
  }

  await User.findByIdAndDelete(req.params.id);
  await Resident.findOneAndDelete({ userId: req.params.id });

  await logAudit(req, {
    action: 'USER_DELETED',
    entityType: 'User',
    entityId: targetUser._id,
    details: {
      email: targetUser.email,
      role: targetUser.role
    }
  });

  return res.status(200).json({
    success: true,
    message: 'User deleted successfully'
  });
});

// @desc    Admin approve resident account with required room and bed allocation
// @route   PUT /api/auth/residents/:id/approve
// @access  Protected (Admin)
export const approveResident = asyncHandler(async (req, res) => {
  const resident = await Resident.findById(req.params.id);
  if (!resident) {
    return res.status(404).json({
      success: false,
      message: 'Resident profile not found'
    });
  }

  const { roomId, bedNumber } = req.body;
  if (!roomId || !bedNumber) {
    return res.status(400).json({
      success: false,
      message: 'Approval requires choosing both a room and an available bed'
    });
  }

  const room = await Room.findById(roomId);
  if (!room) {
    return res.status(404).json({
      success: false,
      message: 'Selected room not found'
    });
  }

  if (room.status === 'maintenance') {
    return res.status(400).json({
      success: false,
      message: `Cannot allocate bed in Room ${room.roomNumber}: room is under maintenance`
    });
  }

  const cleanBedNumber = bedNumber.toString().trim();
  const targetBed = room.beds.find((b) => b.bedNumber === cleanBedNumber);

  if (!targetBed) {
    return res.status(400).json({
      success: false,
      message: `Bed ${cleanBedNumber} does not exist in Room ${room.roomNumber}`
    });
  }

  if (targetBed.status !== 'available' && targetBed.residentId?.toString() !== resident._id.toString()) {
    return res.status(400).json({
      success: false,
      message: `Bed ${cleanBedNumber} in Room ${room.roomNumber} is not available (status: ${targetBed.status})`
    });
  }

  // Free previous bed if resident was in another room
  if (resident.roomId && resident.roomId.toString() !== room._id.toString()) {
    const oldRoom = await Room.findById(resident.roomId);
    if (oldRoom && oldRoom.beds) {
      const oldBed = oldRoom.beds.find(
        (b) =>
          b.bedNumber === resident.bedNumber ||
          (b.residentId && b.residentId.toString() === resident._id.toString())
      );
      if (oldBed) {
        oldBed.status = 'available';
        oldBed.residentId = null;
        oldRoom.markModified('beds');
        await oldRoom.save();
      }
    }
  }

  // Assign bed in new room
  targetBed.status = 'occupied';
  targetBed.residentId = resident._id;
  room.markModified('beds');
  await room.save();

  // Update resident and user
  resident.roomId = room._id;
  resident.bedNumber = cleanBedNumber;
  resident.status = 'active';
  if (!resident.checkInDate) {
    resident.checkInDate = new Date();
  }
  await resident.save();

  await User.findByIdAndUpdate(resident.userId, { isActive: true });

  await logAudit(req, {
    action: 'RESIDENT_APPROVED',
    entityType: 'Resident',
    entityId: resident._id,
    details: {
      roomNumber: room.roomNumber,
      bedNumber: cleanBedNumber
    }
  });

  return res.status(200).json({
    success: true,
    message: `Resident ${resident.name} approved and allocated to Room ${room.roomNumber}, Bed ${cleanBedNumber}`,
    data: resident
  });
});

// @desc    Admin reject pending resident account
// @route   PUT /api/auth/residents/:id/reject
// @access  Protected (Admin)
export const rejectResident = asyncHandler(async (req, res) => {
  const resident = await Resident.findById(req.params.id);
  if (!resident) {
    return res.status(404).json({
      success: false,
      message: 'Resident profile not found'
    });
  }

  // If had any bed, free it
  if (resident.roomId) {
    const room = await Room.findById(resident.roomId);
    if (room && room.beds) {
      const bed = room.beds.find(
        (b) =>
          b.bedNumber === resident.bedNumber ||
          (b.residentId && b.residentId.toString() === resident._id.toString())
      );
      if (bed) {
        bed.status = 'available';
        bed.residentId = null;
        await room.save();
      }
    }
  }

  resident.status = 'checkedOut';
  resident.roomId = null;
  resident.bedNumber = null;
  await resident.save();

  await User.findByIdAndUpdate(resident.userId, { isActive: false });

  await logAudit(req, {
    action: 'RESIDENT_REJECTED',
    entityType: 'Resident',
    entityId: resident._id,
    details: {
      residentName: resident.name,
      reason: req.body?.reason || 'Application rejected by administrator'
    }
  });

  return res.status(200).json({
    success: true,
    message: `Resident ${resident.name}'s application has been rejected`,
    data: resident
  });
});

export default {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  generateToken,
  generateTempPassword,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  approveResident,
  rejectResident
};
