const express = require('express');
const router = express.Router();
const controller = require('../controllers/bookingController');


router.get('/', controller.getAllBookings);                     
router.get('/rentuner', controller.getRentunerBookings);       
router.get('/dp', controller.getDPBookings);                   
router.get('/stats/monthly', controller.getMonthlyStats);      
router.get('/phone/:phone', controller.getBookingsByPhone);    

router.post('/', controller.createBooking);                   

router.put('/:id/status', controller.updateBookingStatus);     
router.put('/:id/detail', controller.updateBookingDetail);     

router.delete('/:id', controller.deleteBooking);               

router.get('/:id', controller.getBookingById);               

module.exports = router;