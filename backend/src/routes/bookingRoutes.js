const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const authMiddleware = require('../middlewares/auth');

router.get('/', bookingController.getAllBookings);
router.get('/my-bookings', authMiddleware, bookingController.getMyBookings);
router.get('/stats/monthly', bookingController.getMonthlyStats);
router.get('/rentuner', bookingController.getRentunerBookings);
router.get('/dp', bookingController.getDPBookings);
router.get('/phone/:phone', bookingController.getBookingsByPhone);
router.get('/:id', bookingController.getBookingById);

router.post('/', bookingController.createBooking);
router.post('/:id/dp', bookingController.uploadDPProof);

router.put('/:id/status', bookingController.updateBookingStatus);
router.put('/:id/detail', bookingController.updateBookingDetail);
router.delete('/:id', bookingController.deleteBooking);

module.exports = router;