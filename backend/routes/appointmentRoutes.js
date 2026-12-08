const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const STATUS_PROGRESSION = ['booked', 'checked-in', 'in-consultation', 'completed'];

/**
 * POST /api/v1/appointments
 * Patient only: books an appointment with server-side fee calculation and clash detection.
 */
router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, timeSlot, visitType = 'in-person' } = req.body;
    const normalizedDate = req.normalizedDate;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Doctor does not exist or is currently unavailable',
      });
    }

    const existingClash = await Appointment.findOne({
      doctorId,
      date: normalizedDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingClash) {
      return res.status(409).json({
        success: false,
        message: 'This doctor already has an appointment booked for the selected date and time slot',
      });
    }

    // Server-side fee calculation (80% rounded for video visits)
    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointmentNo = `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}`;

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date: normalizedDate,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    // Emit async event without blocking the HTTP response
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: normalizedDate.toISOString().split('T')[0],
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      appointment,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/appointments
 * Doctor (assigned appointments only) or Admin (all appointments).
 */
router.get('/', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'doctor') {
      const doctorUser = await User.findById(req.user.id).lean();
      if (!doctorUser?.doctorProfileId) {
        return res.status(200).json({ success: true, appointments: [] });
      }
      filter.doctorId = doctorUser.doctorProfileId;
    }

    const appointments = await Appointment.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .populate('patientId', 'name phone email')
      .populate('doctorId', 'name specialization')
      .lean();

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/appointments/my
 * Patient only: lists logged-in patient's appointments sorted newest first.
 */
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization')
      .lean();

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Owner only: cancels a booked appointment.
 */
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only appointments with status "booked" can be cancelled',
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/v1/appointments/:id/status
 * Doctor (assigned appointments only) or Admin: moves appointment status forward one step at a time.
 */
router.patch('/:id/status', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (req.user.role === 'doctor') {
      const doctorUser = await User.findById(req.user.id).lean();
      if (
        !doctorUser?.doctorProfileId ||
        appointment.doctorId.toString() !== doctorUser.doctorProfileId.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: you can only update appointments assigned to you',
        });
      }
    }

    const currentIndex = STATUS_PROGRESSION.indexOf(appointment.status);
    if (currentIndex === -1 || currentIndex === STATUS_PROGRESSION.length - 1) {
      return res.status(400).json({
        success: false,
        message: `Cannot advance status from "${appointment.status}"`,
      });
    }

    const nextStatus = STATUS_PROGRESSION[currentIndex + 1];
    if (req.body && req.body.status && req.body.status !== nextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid transition: "${appointment.status}" can only move to "${nextStatus}"`,
      });
    }

    appointment.status = nextStatus;
    await appointment.save();

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
