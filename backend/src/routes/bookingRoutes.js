const express = require('express');
const router = express.Router();
const controller = require('../controllers/bookingController');
// Sesuaikan nama middleware dengan yang dipakai di userRoutes.js (auth atau authMiddleware)
const authMiddleware = require('../middlewares/auth');

router.get('/', controller.getAllBookings);
router.get('/stats', controller.getMonthlyStats);
router.get('/rentuner', controller.getRentunerBookings);
router.get('/dp-notifications', controller.getDPBookings);
router.get('/my-bookings', authMiddleware, controller.getMyBookings);
router.get('/phone/:phone', controller.getBookingsByPhone);
router.get('/:id', controller.getBookingById);

router.post('/', controller.createBooking);

router.put('/:id/status', controller.updateBookingStatus);
router.put('/:id/detail', controller.updateBookingDetail);

router.delete('/:id', controller.deleteBooking);

module.exports = router;