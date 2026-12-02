import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Resident from '../models/Resident.js';

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token provided'
    });
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    console.error('[FATAL SECURITY ERROR] JWT_SECRET environment variable is missing.');
    return res.status(500).json({
      success: false,
      message: 'Authentication configuration error'
    });
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, user not found'
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    // Force password change rule:
    // If mustChangePassword is true, user can only access profile, change-password, and me routes
    if (user.mustChangePassword) {
      const allowedPaths = [
        '/api/auth/change-password',
        '/api/auth/me',
        '/api/auth/profile'
      ];
      const isAllowed = allowedPaths.some(p => req.originalUrl.startsWith(p));
      if (!isAllowed) {
        return res.status(403).json({
          success: false,
          mustChangePassword: true,
          message: 'Password change required on first login before accessing the system'
        });
      }
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please log in again.'
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Not authorized, invalid token'
    });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: role '${req.user ? req.user.role : 'unauthenticated'}' cannot access this resource`
      });
    }
    return next();
  };
};

export const blockPendingResident = async (req, res, next) => {
  if (req.user && req.user.role === 'resident') {
    const resident = await Resident.findOne({ userId: req.user._id });
    if (!resident || resident.status === 'pending' || !resident.roomId) {
      return res.status(403).json({
        success: false,
        isPending: true,
        message: 'Forbidden: Account is pending room allocation and admin approval'
      });
    }
    req.resident = resident;
  }
  return next();
};

export const authMiddleware = protect;
export const roleMiddleware = authorize;

export default {
  protect,
  authorize,
  blockPendingResident,
  authMiddleware,
  roleMiddleware
};
