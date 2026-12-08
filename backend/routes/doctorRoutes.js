const express = require('express');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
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
 * POST /api/v1/doctors
 * Admin only: adds a new doctor and invalidates cache.
 */
router.post('/', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const { name, specialization, consultationFee, isAvailable } = req.body;
    const doctor = await Doctor.create({
      name,
      specialization,
      consultationFee,
      isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
    });
    cache.del(DOCTORS_CACHE_KEY);
    return res.status(201).json({
      success: true,
      doctor,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/v1/doctors/:id
 * Admin only: updates doctor details and invalidates cache.
 */
router.put('/:id', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const { name, specialization, consultationFee, isAvailable } = req.body;
    const doctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      { name, specialization, consultationFee, isAvailable },
      { new: true, runValidators: true }
    );
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }
    cache.del(DOCTORS_CACHE_KEY);
    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/v1/doctors/:id
 * Doctor (own availability only) or Admin (any doctor): toggles isAvailable and invalidates cache.
 */
router.patch('/:id', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    if (req.user.role === 'doctor') {
      const doctorUser = await User.findById(req.user.id).lean();
      if (!doctorUser?.doctorProfileId || doctorUser.doctorProfileId.toString() !== req.params.id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: doctors can only toggle their own availability',
        });
      }
    }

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
