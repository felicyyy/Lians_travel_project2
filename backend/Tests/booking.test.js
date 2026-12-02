const request = require('supertest');
const jwt = require('jsonwebtoken');

const app = require('../server'); 

const JWT_SECRET = process.env.JWT_SECRET || 'rahasia_lians_travel';

describe('Pengujian Sistem Aplikasi Lians Travel', () => {

    it('Harus menolak akses ke endpoint admin jika tanpa token (401)', async () => {
        const res = await request(app).get('/api/bookings');
        expect(res.statusCode).toEqual(401);
        expect(res.body).toHaveProperty('message', 'Akses ditolak. Silakan login terlebih dahulu.');
    });

    it('Harus menolak akses export CSV jika role adalah customer (403)', async () => {
        // Buat token palsu dengan role customer
        const customerToken = jwt.sign({ id: 1, role: 'customer' }, JWT_SECRET);
        
        const res = await request(app)
            .get('/api/bookings/export/csv')
            .set('Authorization', `Bearer ${customerToken}`);
            
        expect(res.statusCode).toEqual(403);
        expect(res.body).toHaveProperty('message', 'Akses ditolak. Fitur ini hanya untuk Admin.');
    });

    it('Harus mengizinkan admin mengunduh file CSV (200)', async () => {
        // Buat token palsu dengan role admin
        const adminToken = jwt.sign({ id: 99, role: 'admin' }, JWT_SECRET);
        
        const res = await request(app)
            .get('/api/bookings/export/csv')
            .set('Authorization', `Bearer ${adminToken}`);
            
        expect(res.statusCode).toEqual(200);
        expect(res.header['content-type']).toContain('text/csv');
        expect(res.header['content-disposition']).toContain('attachment; filename="laporan_pemesanan_lians_travel.csv"');
    });
});