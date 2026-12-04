const fs = require('fs');
const path = require('path');
const bookingModel = require('../models/bookingModel');

async function getAllBookings(req, res) {
    try {
        const onlyPaidDP = req.query.paid_only === 'true';
        const data = await bookingModel.getAllBookings(onlyPaidDP);
        res.json({ success: true, data, total: data.length });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function getBookingById(req, res) {
    try {
        const data = await bookingModel.getBookingById(req.params.id);
        if (!data) return res.status(404).json({ success: false, message: 'Booking tidak ditemukan' });
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function createBooking(req, res) {
    try {
        const data = req.body;

        if (!data.fullname || !data.phone || !data.vehicle_id || !data.start_date || !data.rental_days) {
            return res.status(400).json({ success: false, message: 'Data tidak lengkap' });
        }

        const vehicle = await bookingModel.getVehicleById(data.vehicle_id);
        if (!vehicle) {
            return res.status(404).json({ success: false, message: 'Kendaraan tidak ditemukan' });
        }

        const startDate = new Date(data.start_date);
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + Number(data.rental_days));
        data.end_date = endDate.toISOString().split('T')[0];

        data.vehicle_name = vehicle.vehicle_name;
        data.vehicle_price_per_day = vehicle.price_per_day;

        if (data.is_rentuner && data.manual_price) {
            data.estimated_total = Number(data.manual_price);
            data.status = 'confirmed';
        } else {
            data.estimated_total = Number(vehicle.price_per_day) * Number(data.rental_days);
        }

        const paidBookings = await bookingModel.checkAvailability(data.vehicle_id, data.start_date, data.end_date);
        const stock = vehicle.stock || 5;

        if (paidBookings.length >= stock) {
            return res.status(409).json({
                success: false,
                message: `Kendaraan ${vehicle.vehicle_name} pada tanggal tersebut sudah penuh (${stock} unit telah di-DP)`
            });
        }

        const result = await bookingModel.createBooking(data);
        res.status(201).json({ success: true, message: 'Booking berhasil dibuat', data: result });
    } catch (error) {
        console.error('Error creating booking:', error);
        res.status(500).json({ success: false, message: error.message });
    }
}

async function uploadDPProof(req, res) {
    try {
        const { id } = req.params;
        const body = req.body || {};
        const dp_percentage = body.dp_percentage;
        const dp_proof_base64 = body.dp_proof_base64;
        const file_name = body.file_name || 'bukti_dp.jpg';

        const booking = await bookingModel.getBookingById(id);
        if (!booking) {
            return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
        }

        if (!dp_proof_base64) {
            return res.status(400).json({ success: false, message: 'Harap unggah file bukti pembayaran DP' });
        }

        const pct = Number(dp_percentage);
        if (!pct || pct < 10 || pct > 100) {
            return res.status(400).json({ success: false, message: 'Persentase DP tidak valid (10% - 100%)' });
        }

        const vehicle = await bookingModel.getVehicleById(booking.vehicle_id);
        const paidBookings = await bookingModel.checkAvailability(booking.vehicle_id, booking.start_date, booking.end_date);
        const stock = vehicle?.stock || 5;

        const otherPaidBookings = paidBookings.filter(b => b.booking_id != id);
        if (otherPaidBookings.length >= stock) {
            return res.status(409).json({
                success: false,
                message: `Maaf, stok ${booking.vehicle_name} pada tanggal tersebut sudah penuh karena pelanggan lain sudah membayar DP lebih dulu.`
            });
        }

        const matches = dp_proof_base64.match(/^data:([A-Za-z0-9-+\/]+);base64,(.+)$/);
        if (!matches || matches.length !== 3) {
            return res.status(400).json({ success: false, message: 'Format file bukti DP tidak valid' });
        }

        const uploadDir = path.join(__dirname, '../../uploads/dp');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const ext = path.extname(file_name) || '.jpg';
        const savedFilename = `DP-${id}-${Date.now()}${ext}`;
        const filePath = path.join(uploadDir, savedFilename);
        fs.writeFileSync(filePath, Buffer.from(matches[2], 'base64'));

        const totalHarga = Number(booking.manual_price || booking.estimated_total || 0);
        const dpAmount = Math.round((totalHarga * pct) / 100);
        const dpProofUrl = `/uploads/dp/${savedFilename}`;

        const updated = await bookingModel.submitBookingDP(id, {
            dp_percentage: pct,
            dp_amount: dpAmount,
            dp_proof_url: dpProofUrl
        });

        res.json({
            success: true,
            message: 'Bukti DP berhasil dikirim! Unit Anda telah terkunci dan pesanan diteruskan ke Admin.',
            data: updated
        });
    } catch (error) {
        console.error('Error uploading DP proof:', error);
        res.status(500).json({ success: false, message: error.message });
    }
}

async function updateBookingStatus(req, res) {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const validStatus = ['pending', 'confirmed', 'completed', 'cancelled'];
        if (!validStatus.includes(status)) {
            return res.status(400).json({ success: false, message: 'Status tidak valid' });
        }
        const data = await bookingModel.updateBookingStatus(id, status);
        if (!data) return res.status(404).json({ success: false, message: 'Booking tidak ditemukan' });
        res.json({ success: true, message: 'Status diubah', data });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function updateBookingDetail(req, res) {
    try {
        const { id } = req.params;
        const data = await bookingModel.updateBookingDetail(id, req.body);
        if (!data) return res.status(404).json({ success: false, message: 'Booking tidak ditemukan' });
        res.json({ success: true, message: 'Data berhasil diperbarui', data });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function deleteBooking(req, res) {
    try {
        const { id } = req.params;
        await bookingModel.deleteBookingHistory(id);
        const data = await bookingModel.deleteBooking(id);
        if (!data) return res.status(404).json({ success: false, message: 'Booking tidak ditemukan' });
        res.json({ success: true, message: 'Booking dihapus', data });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function getBookingsByPhone(req, res) {
    try {
        const data = await bookingModel.getBookingsByPhone(req.params.phone);
        res.json({ success: true, data, total: data.length });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function getMonthlyStats(req, res) {
    try {
        const data = await bookingModel.getMonthlyStats();
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function getRentunerBookings(req, res) {
    try {
        const data = await bookingModel.getRentunerBookings();
        res.json({ success: true, data, total: data.length });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function getDPBookings(req, res) {
    try {
        const data = await bookingModel.getDPBookings();
        res.json({ success: true, data, total: data.length });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}

async function getMyBookings(req, res) {
    try {
        const email = req.user?.email || req.query.email || null;
        const phone = req.user?.phone || req.query.phone || null;

        const data = await bookingModel.getMyBookings({ email, phone });
        res.json({ success: true, data, total: data.length });
    } catch (error) {
        console.error('Error fetching my bookings:', error);
        res.status(500).json({ success: false, message: error.message });
    }
}

module.exports = {
    getAllBookings,
    getBookingById,
    createBooking,
    uploadDPProof,
    updateBookingStatus,
    updateBookingDetail,
    deleteBooking,
    getBookingsByPhone,
    getMyBookings,
    getMonthlyStats,
    getRentunerBookings,
    getDPBookings
};