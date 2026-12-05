const db = require('../config/db');

exports.getAnalytics = async (req, res) => {
    try {
        const results = await Promise.all([
            db.execute(`
                SELECT COUNT(*) AS total
                FROM reservations
            `),

            db.execute(`
                SELECT
                    COUNT(*) AS total,
                    COALESCE(SUM(status = 'Available'), 0) AS available,
                    COALESCE(SUM(status = 'Occupied'), 0) AS occupied,
                    COALESCE(SUM(status = 'Maintenance'), 0) AS maintenance
                FROM rooms
            `),

            db.execute(`
                SELECT COALESCE(
                    SUM(rooms.price * DATEDIFF(r.date_to, r.date_from)), 0
                ) AS amount
                FROM reservations r
                JOIN rooms ON rooms.id = r.room_id
                WHERE r.status IN ('Confirmed', 'Completed')
            `),

            db.execute(`
                SELECT COALESCE(SUM(kwh), 0) AS total
                FROM energy_consumption
                WHERE consumption_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
                  AND consumption_date < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
            `),

            db.execute(`
                SELECT MONTH(created_at) AS month, COUNT(*) AS total
                FROM reservations
                WHERE created_at >= MAKEDATE(YEAR(CURDATE()), 1)
                  AND created_at < DATE_ADD(
                      MAKEDATE(YEAR(CURDATE()), 1), INTERVAL 1 YEAR
                  )
                GROUP BY MONTH(created_at)
            `),

            db.execute(`
                SELECT rooms.type AS name, COUNT(*) AS total
                FROM reservations r
                JOIN rooms ON rooms.id = r.room_id
                WHERE r.status IN ('Pending', 'Confirmed', 'Completed')
                GROUP BY rooms.type
                ORDER BY total DESC
            `),

            db.execute(`
                SELECT s.name AS name, COUNT(sr.id) AS total
                FROM service_requests sr
                JOIN services s ON s.id = sr.service_id
                GROUP BY s.id, s.name
                ORDER BY total DESC
            `)
        ]);

        const reservations = Number(results[0][0][0].total);
        const room = results[1][0][0];
        const totalRooms = Number(room.total);
        const availableRooms = Number(room.available);
        const occupiedRooms = Number(room.occupied);
        const maintenanceRooms = Number(room.maintenance);

        const monthly = Array(12).fill(0);
        results[4][0].forEach(row => {
            monthly[Number(row.month) - 1] = Number(row.total);
        });

        res.json({
            reservations,
            totalRooms,
            availableRooms,
            occupiedRooms,
            maintenanceRooms,
            occupancy: totalRooms
                ? Math.round(occupiedRooms / totalRooms * 100)
                : 0,
            estimatedBookingValue: Number(results[2][0][0].amount),
            energyKwh: Number(results[3][0][0].total),
            monthly,
            roomTypes: results[5][0].map(row => ({
                name: row.name,
                value: Number(row.total)
            })),
            popularServices: results[6][0].map(row => ({
                name: row.name,
                value: Number(row.total)
            }))
        });
    } catch (error) {
        console.error('Analytics error:', error.message);
        res.status(500).json({
            message: 'Failed to retrieve analytics.'
        });
    }
};
