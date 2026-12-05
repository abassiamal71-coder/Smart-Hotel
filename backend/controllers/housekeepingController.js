const db = require('../config/db');

const allowedStatuses = [
    'Clean',
    'Dirty',
    'Cleaning',
    'Ready'
];

async function getAllHousekeeping(connection = db) {
    const [rows] = await connection.execute(`
        SELECT
            r.id AS roomId,
            r.type,
            COALESCE(h.status, 'Ready') AS status,
            h.assigned_to AS assignedTo,
            h.notes,
            DATE_FORMAT(
                h.updated_at, '%Y-%m-%d %H:%i:%s'
            ) AS updatedAt
        FROM rooms r
        LEFT JOIN housekeeping h
            ON h.id = (
                SELECT MAX(h2.id)
                FROM housekeeping h2
                WHERE h2.room_id = r.id
            )
        ORDER BY r.id
    `);

    return rows;
}

exports.getHousekeeping = async (req, res) => {
    try {
        res.json(await getAllHousekeeping());
    } catch (error) {
        console.error('Get housekeeping error:', error.message);
        res.status(500).json({
            message: 'Failed to retrieve housekeeping data.'
        });
    }
};

exports.setHousekeeping = async (req, res) => {
    const roomId = Number(req.params.roomId);
    const { status } = req.body;

    if (!Number.isInteger(roomId) || roomId <= 0 ||
        !allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: 'Invalid room ID or housekeeping status.'
        });
    }

    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [rooms] = await connection.execute(
            'SELECT id FROM rooms WHERE id = ? FOR UPDATE',
            [roomId]
        );

        if (!rooms.length) {
            await connection.rollback();
            return res.status(404).json({
                message: 'Room not found.'
            });
        }

        const [existing] = await connection.execute(
            `SELECT id FROM housekeeping
             WHERE room_id = ?
             ORDER BY id DESC LIMIT 1 FOR UPDATE`,
            [roomId]
        );

        if (existing.length) {
            await connection.execute(
                'UPDATE housekeeping SET status = ? WHERE id = ?',
                [status, existing[0].id]
            );
        } else {
            await connection.execute(
                `INSERT INTO housekeeping (room_id, status)
                 VALUES (?, ?)`,
                [roomId, status]
            );
        }

        await connection.commit();

        res.json(await getAllHousekeeping());

    } catch (error) {
        if (connection) await connection.rollback();

        console.error('Set housekeeping error:', error.message);
        res.status(500).json({
            message: 'Failed to update housekeeping status.'
        });
    } finally {
        if (connection) connection.release();
    }
};
