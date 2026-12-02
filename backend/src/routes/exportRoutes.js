const express = require('express');
const router = express.Router();
const { Parser } = require('json2csv');
const { authMiddleware, isAdmin } = require('../middleware/authMiddleware');
const bookingModel = require('../models/bookingModel');  

router.get('/export/csv', authMiddleware, isAdmin, async (req, res) => {
    try {
        const bookings = await bookingModel.getAllBookings();

        if (!bookings || bookings.length === 0) {
            return res.status(404).json({ message: "Tidak ada data pemesanan untuk diekspor." });
        }

        const fields = [
            { label: 'ID Booking',       value: 'booking_code' },
            { label: 'Nama Pelanggan',   value: 'fullname' },
            { label: 'Email',            value: 'email' },
            { label: 'No HP',            value: 'phone' },
            { label: 'Kendaraan',        value: 'vehicle_name' },
            { label: 'Rute',             value: (row) => row.is_outside_city ? 'Luar Kota' : 'Dalam Kota' },
            { label: 'Penjemputan',      value: 'pickup_location' },
            { label: 'Tujuan',           value: 'destination' },
            { label: 'Tanggal Mulai',    value: 'start_date' },
            { label: 'Tanggal Selesai',  value: 'end_date' },
            { label: 'Durasi (Hari)',    value: 'rental_days' },
            { label: 'Harga Satuan',     value: 'vehicle_price_per_day' },
            { label: 'Total Estimasi',   value: 'estimated_total' },
            { label: 'Harga Manual',     value: 'manual_price' },
            { label: 'DP',               value: 'dp_amount' },
            { label: 'Status',           value: 'status' },
            { label: 'Unit',             value: 'unit_number' },
            { label: 'Driver',           value: 'driver_name' },
            { label: 'HP Driver',        value: 'driver_phone' },
            { label: 'Catatan Admin',    value: 'admin_notes' }
        ];

        const json2csvParser = new Parser({ fields });
        const csv = json2csvParser.parse(bookings);

        res.header('Content-Type', 'text/csv; charset=utf-8');
        res.header('Content-Disposition', 'attachment; filename="laporan_pemesanan_lians_travel.csv"');
        return res.send('\uFEFF' + csv); 

    } catch (error) {
        console.error("Error exporting CSV:", error);
        res.status(500).json({ message: "Terjadi kesalahan server saat mengekspor data." });
    }
});

module.exports = router;