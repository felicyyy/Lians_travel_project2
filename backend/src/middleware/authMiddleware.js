const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
    const authHeader = req.header('Authorization');
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ message: "Akses ditolak. Silakan login." });
    try {
        const verified = jwt.verify(token, process.env.JWT_SECRET || 'rahasia_lians_travel');
        req.user = verified;
        next();
    } catch (error) {
        res.status(403).json({ message: "Token tidak valid." });
    }
};

const isAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') next();
    else res.status(403).json({ message: "Akses ditolak. Hanya untuk Admin." });
};

module.exports = { authMiddleware, isAdmin };