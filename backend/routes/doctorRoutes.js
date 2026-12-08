const express = require('express');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const cache = require('../utils/cache');

const router = express.Router();
const DOCTORS_CACHE_KEY = 'doctors:all';

/**
 * GET /api/v1/doctors
 * Public: returns all doctors with fees, cached for 60s.
 */
router.get('/', async (req, res, next) => {
  try {
    const cached = cache.get(DOCTORS_CACHE_KEY);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cached,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    cache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/v1/doctors/:id
 * Doctor only: toggles isAvailable and invalidates doctors cache.
 */
router.patch('/:id', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
