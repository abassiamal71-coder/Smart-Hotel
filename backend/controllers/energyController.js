const db = require('../config/db');
const { notifyAdmins } = require('../utils/notifications');

const allowedStatuses = ['Active', 'Eco Mode', 'Standby'];

async function getEnergyData(connection = db) {
    const [rooms] = await connection.execute(`
        SELECT
            r.id,
            r.type,
            COALESCE(
                (
                    SELECT e.status
                    FROM energy_consumption e
                    WHERE e.room_id = r.id
                    ORDER BY e.consumption_date DESC, e.id DESC
                    LIMIT 1
                ),
                'Active'
            ) AS status
        FROM rooms r
        ORDER BY r.id
    `);

    const [[calendar]] = await connection.execute(`
        SELECT DATE_FORMAT(
            DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY),
            '%Y-%m-%d'
        ) AS weekStart
    `);

    const weekStart = calendar.weekStart;
    const start = new Date(`${weekStart}T00:00:00.000Z`);

    const dates = Array.from({ length: 7 }, (_, i) => {
        const date = new Date(start);
        date.setUTCDate(date.getUTCDate() + i);
        return date.toISOString().slice(0, 10);
    });

    const [records] = await connection.execute(`
        SELECT
            room_id AS roomId,
            DATE_FORMAT(consumption_date, '%Y-%m-%d') AS day,
            SUM(kwh) AS kwh
        FROM energy_consumption
        WHERE consumption_date >= ?
          AND consumption_date < DATE_ADD(?, INTERVAL 7 DAY)
        GROUP BY room_id, consumption_date
        ORDER BY room_id, consumption_date
    `, [weekStart, weekStart]);

    const daily = new Map();

    records.forEach(record => {
        daily.set(
            `${record.roomId}:${record.day}`,
            Number(record.kwh)
        );
    });

    return rooms.map(room => ({
        id: room.id,
        roomId: room.id,
        type: room.type,
        status: room.status,
        kwh: dates.map(date =>
            daily.get(`${room.id}:${date}`) || 0
        )
    }));
}

async function saveEnergyStatus(roomId, status, notificationText = null) {
    let connection;
    let started = false;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        started = true;

        const [rooms] = await connection.execute(
            'SELECT id FROM rooms WHERE id = ? FOR UPDATE',
            [roomId]
        );

        if (!rooms.length) {
            const error = new Error('Room not found.');
            error.statusCode = 404;
            throw error;
        }

        const [[existing]] = await connection.execute(
            `SELECT COUNT(*) AS total
             FROM energy_consumption
             WHERE room_id = ? AND consumption_date = CURDATE()`,
            [roomId]
        );

        if (Number(existing.total) > 0) {
            await connection.execute(
                `UPDATE energy_consumption
                 SET status = ?
                 WHERE room_id = ?
                   AND consumption_date = CURDATE()`,
                [status, roomId]
            );
        } else {
            await connection.execute(
                `INSERT INTO energy_consumption
                 (room_id, consumption_date, kwh, status)
                 VALUES (?, CURDATE(), 0, ?)`,
                [roomId, status]
            );
        }

        if (notificationText) {
            await notifyAdmins(connection, notificationText);
        }

        await connection.commit();
        started = false;

        return await getEnergyData(connection);

    } catch (error) {
        if (started && connection) {
            await connection.rollback();
        }
        throw error;
    } finally {
        if (connection) connection.release();
    }
}

// GET energy consumption for all rooms
exports.getEnergy = async (req, res) => {
    try {
        res.json(await getEnergyData());
    } catch (error) {
        console.error('Get energy error:', error.message);
        res.status(500).json({
            message: 'Failed to retrieve energy data.'
        });
    }
};

// PATCH room energy status
exports.setEnergyStatus = async (req, res) => {
    const roomId = Number(req.params.roomId);
    const { status } = req.body;

    if (!Number.isInteger(roomId) || roomId <= 0 ||
        !allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: 'Invalid room ID or energy status.'
        });
    }

    try {
        res.json(await saveEnergyStatus(roomId, status));
    } catch (error) {
        console.error('Set energy status error:', error.message);
        res.status(error.statusCode || 500).json({
            message: error.message || 'Failed to update energy status.'
        });
    }
};

// POST automatic Eco Mode when a guest leaves
exports.guestLeaves = async (req, res) => {
    const roomId = Number(req.params.roomId);

    if (!Number.isInteger(roomId) || roomId <= 0) {
        return res.status(400).json({
            message: 'Invalid room ID.'
        });
    }

    try {
        res.json(await saveEnergyStatus(
            roomId,
            'Eco Mode',
            `Room ${roomId}: guest left. Eco Mode activated automatically.`
        ));
    } catch (error) {
        console.error('Guest leaves error:', error.message);
        res.status(error.statusCode || 500).json({
            message: error.message || 'Failed to activate Eco Mode.'
        });
    }
};
