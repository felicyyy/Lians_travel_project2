// FILE: tests/export.test.js
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server'); 

const JWT_SECRET = process.env.JWT_SECRET || 'rahasia_lians_travel';

describe('Pengujian Fitur Export CSV', () => {

    it('Harus menolak akses tanpa token (401)', async () => {
        const res = await request(app).get('/api/bookings/export/csv');
        expect(res.statusCode).toEqual(401);
        expect(res.body.message).toBe('Akses ditolak. Silakan login terlebih dahulu.');
    });

    it('Harus menolak akses jika role bukan admin (403)', async () => {
        const customerToken = jwt.sign({ id: 1, role: 'customer' }, JWT_SECRET);
        const res = await request(app)
            .get('/api/bookings/export/csv')
            .set('Authorization', `Bearer ${customerToken}`);
        expect(res.statusCode).toEqual(403);
        expect(res.body.message).toBe('Akses ditolak. Fitur ini hanya untuk Admin.');
    });

    it('Harus mengizinkan admin mengunduh CSV (200)', async () => {
        const adminToken = jwt.sign({ id: 99, role: 'admin' }, JWT_SECRET);
        const res = await request(app)
            .get('/api/bookings/export/csv')
            .set('Authorization', `Bearer ${adminToken}`);
        expect(res.statusCode).toEqual(200);
        expect(res.header['content-type']).toContain('text/csv');
        expect(res.header['content-disposition']).toContain('attachment; filename="laporan_pemesanan_lians_travel.csv"');
    });
});