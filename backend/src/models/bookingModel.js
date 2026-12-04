const { query } = require('../config/database');

// Admin: Semua Pemesanan hanya menampilkan order user biasa yang sudah DP (is_rentuner = false)
async function getAllBookings(onlyPaidDP = false) {
    let sql = `SELECT * FROM tb_bookings`;
    if (onlyPaidDP) {
        sql += ` WHERE dp_amount > 0 AND (is_rentuner IS FALSE OR is_rentuner IS NULL)`;
    }
    sql += ` ORDER BY booking_time DESC`;
    const result = await query(sql);
    return result.rows;
}

async function getBookingById(id) {
    const result = await query(`SELECT * FROM tb_bookings WHERE booking_id = $1`, [id]);
    return result.rows[0];
}

async function getVehicleById(vehicle_id) {
    const result = await query(`SELECT * FROM tb_vehicles WHERE vehicle_id = $1`, [vehicle_id]);
    return result.rows[0];
}

// Cek ketersediaan unit: stok berkurang jika user sudah DP (dp_amount > 0) atau order Rentuner/confirmed/completed
async function checkAvailability(vehicle_id, start_date, end_date) {
    const result = await query(
        `SELECT * FROM tb_bookings 
         WHERE vehicle_id = $1 
           AND status != 'cancelled'
           AND (dp_amount > 0 OR is_rentuner = TRUE OR status IN ('confirmed', 'completed'))
           AND start_date <= $3 
           AND end_date >= $2`,
        [vehicle_id, start_date, end_date]
    );
    return result.rows;
}

async function createBooking(data) {
    const result = await query(
        `INSERT INTO tb_bookings 
        (fullname, email, phone, vehicle_id, vehicle_name, vehicle_price_per_day,
         start_date, end_date, rental_days, estimated_total, with_driver, pickup_location, 
         key_pickup_method, notes, status, is_rentuner, partner_company, manual_price)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        RETURNING *`,
        [
            data.fullname,
            data.email || null,
            data.phone,
            data.vehicle_id,
            data.vehicle_name,
            data.vehicle_price_per_day,
            data.start_date,
            data.end_date,
            data.rental_days,
            data.estimated_total,
            data.with_driver !== undefined ? data.with_driver : true,
            data.with_driver ? (data.pickup_location || '-') : 'Ambil Kunci di Kantor Lians Travel Manado',
            data.with_driver ? null : (data.key_pickup_method || 'Ambil Kunci di Kantor Lians Travel Manado'),
            data.notes || null,
            data.status || 'pending',
            data.is_rentuner || false,
            data.partner_company || null,
            data.manual_price || null
        ]
    );
    return result.rows[0];
}

// Simpan pembayaran DP & bukti transfer dari halaman My Bookings
async function submitBookingDP(id, { dp_percentage, dp_amount, dp_proof_url }) {
    const result = await query(
        `UPDATE tb_bookings 
         SET dp_percentage = $1,
             dp_amount = $2,
             dp_proof_url = $3,
             dp_date = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE booking_id = $4
         RETURNING *`,
        [dp_percentage, dp_amount, dp_proof_url, id]
    );
    return result.rows[0];
}

async function updateBookingStatus(id, status) {
    const result = await query(
        `UPDATE tb_bookings SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE booking_id = $2 RETURNING *`,
        [status, id]
    );
    return result.rows[0];
}

async function updateBookingDetail(id, detail) {
    const result = await query(
        `UPDATE tb_bookings 
         SET unit_number = $1, 
             driver_name = $2, 
             driver_phone = $3,
             is_rentuner = $4,
             partner_company = $5,
             manual_price = $6,
             dp_amount = $7,
             dp_date = $8,
             additional_units = $9,
             additional_unit_date = $10,
             admin_notes = $11,
             updated_at = CURRENT_TIMESTAMP
         WHERE booking_id = $12 RETURNING *`,
        [
            detail.unit_number || null,
            detail.driver_name || null,
            detail.driver_phone || null,
            detail.is_rentuner || false,
            detail.partner_company || null,
            detail.manual_price || null,
            detail.dp_amount || 0,
            detail.dp_date || null,
            detail.additional_units || 0,
            detail.additional_unit_date || null,
            detail.admin_notes || null,
            id
        ]
    );
    return result.rows[0];
}

async function deleteBookingHistory(id) {
    await query(`DELETE FROM tb_booking_history WHERE booking_id = $1`, [id]);
}

async function deleteBooking(id) {
    const result = await query(`DELETE FROM tb_bookings WHERE booking_id = $1 RETURNING *`, [id]);
    return result.rows[0];
}

async function getBookingsByPhone(phone) {
    const result = await query(
        `SELECT * FROM tb_bookings WHERE phone = $1 ORDER BY booking_time DESC`,
        [phone]
    );
    return result.rows;
}

async function getMyBookings({ email, phone }) {
    if (!email && !phone) return [];

    const conditions = [];
    const params = [];

    if (email) {
        params.push(email);
        conditions.push(`LOWER(email) = LOWER($${params.length})`);
    }
    if (phone) {
        params.push(phone);
        conditions.push(`phone = $${params.length}`);
    }

    const result = await query(
        `SELECT * FROM tb_bookings WHERE ${conditions.join(' OR ')} ORDER BY booking_time DESC`,
        params
    );
    return result.rows;
}

async function getMonthlyStats() {
    const result = await query(`SELECT * FROM vw_monthly_stats`);
    return result.rows;
}

async function getRentunerBookings() {
    const result = await query(
        `SELECT * FROM tb_bookings WHERE is_rentuner = true ORDER BY booking_time DESC`
    );
    return result.rows;
}

async function getDPBookings() {
    const result = await query(
        `SELECT * FROM tb_bookings WHERE dp_amount > 0 ORDER BY dp_date DESC`
    );
    return result.rows;
}

module.exports = {
    getAllBookings,
    getBookingById,
    getVehicleById,
    checkAvailability,
    createBooking,
    submitBookingDP,
    updateBookingStatus,
    updateBookingDetail,
    deleteBookingHistory,
    deleteBooking,
    getBookingsByPhone,
    getMyBookings,
    getMonthlyStats,
    getRentunerBookings,
    getDPBookings
};