const express = require('express');
const User = require('../models/User');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

/**
 * GET /api/v1/admin/users
 * Admin only: returns all registered users (excluding password hashes).
 */
router.get('/users', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const users = await User.find()
      .select('-password')
      .populate('doctorProfileId', 'name specialization')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      users,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
