const express = require('express');
const router = express.Router();
const path = require('path');
const multer = require('multer');
const bookingController = require('../controllers/bookingController');
const authMiddleware = require('../middlewares/auth');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, '../uploads/dp'));
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, `DP-${req.params.id}-${Date.now()}${ext}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|webp|pdf/;
        const isExtOk = allowed.test(path.extname(file.originalname).toLowerCase());
        const isMimeOk = allowed.test(file.mimetype);
        if (isExtOk && isMimeOk) return cb(null, true);
        cb(new Error('Format file bukti DP harus JPG, PNG, WEBP, atau PDF'));
    }
});

router.get('/', bookingController.getAllBookings);
router.get('/my-bookings', authMiddleware, bookingController.getMyBookings);
router.get('/stats/monthly', bookingController.getMonthlyStats);
router.get('/rentuner', bookingController.getRentunerBookings);
router.get('/dp', bookingController.getDPBookings);
router.get('/phone/:phone', bookingController.getBookingsByPhone);
router.get('/:id', bookingController.getBookingById);

router.post('/', bookingController.createBooking);
router.post('/:id/dp', upload.single('dp_proof'), bookingController.uploadDPProof);

router.put('/:id/status', bookingController.updateBookingStatus);
router.put('/:id/detail', bookingController.updateBookingDetail);
router.delete('/:id', bookingController.deleteBooking);

module.exports = router;