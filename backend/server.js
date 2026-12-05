require('dotenv').config();

const express = require('express');
const cors = require('cors');
const db = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const roomsRoutes = require('./routes/roomsRoutes');
const reservationsRoutes = require('./routes/reservationsRoutes');
const checkInRoutes = require('./routes/checkInRoutes');
const servicesRoutes = require('./routes/servicesRoutes');
const housekeepingRoutes = require('./routes/housekeepingRoutes');
const energyRoutes = require('./routes/energyRoutes');
const notificationsRoutes = require('./routes/notificationsRoutes');
const smartRoomRoutes = require('./routes/smartRoomRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomsRoutes);
app.use('/api/reservations', reservationsRoutes);
app.use('/api/check-ins', checkInRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/housekeeping', housekeepingRoutes);
app.use('/api/energy', energyRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/smart-room', smartRoomRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'SMART HOTEL Backend is running'
    });
});

app.get('/api/db-test', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT DATABASE() AS database_name'
        );

        res.json({
            success: true,
            message: 'MySQL connected successfully',
            database: rows[0].database_name
        });
    } catch (error) {
        console.error('Database error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Database connection failed'
        });
    }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`SMART HOTEL Backend running on port ${PORT}`);
});
