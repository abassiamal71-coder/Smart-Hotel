const db = require('../config/db');

const allowedModes = ['Relax', 'Sleep', 'Work', 'Custom'];

async function findClientRoom(userId) {
    const [rows] = await db.execute(`
        SELECT room_id AS roomId
        FROM reservations
        WHERE user_id = ?
          AND status = 'Confirmed'
          AND date_to >= CURDATE()
        ORDER BY
            CASE WHEN date_from <= CURDATE() THEN 0 ELSE 1 END,
            date_from ASC,
            id DESC
        LIMIT 1
    `, [userId]);

    return rows[0] || null;
}

async function getRoomSettings(userId) {
    const room = await findClientRoom(userId);

    if (!room) {
        const error = new Error('No confirmed upcoming room found.');
        error.statusCode = 404;
        throw error;
    }

    await db.execute(
        'INSERT IGNORE INTO smart_room_settings (room_id) VALUES (?)',
        [room.roomId]
    );

    const [rows] = await db.execute(`
        SELECT
            r.id AS roomId,
            r.type,
            s.temperature,
            s.lighting,
            s.curtains_open AS curtainsOpen,
            s.mode,
            s.updated_at AS updatedAt
        FROM rooms r
        JOIN smart_room_settings s ON s.room_id = r.id
        WHERE r.id = ?
    `, [room.roomId]);

    const data = rows[0];

    return {
        ...data,
        temperature: Number(data.temperature),
        lighting: Number(data.lighting),
        curtainsOpen: Number(data.curtainsOpen)
    };
}

// GET settings for the client's confirmed room
exports.getSmartRoom = async (req, res) => {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ message: 'Invalid user ID.' });
    }

    try {
        res.json(await getRoomSettings(userId));
    } catch (error) {
        console.error('Get smart room error:', error.message);
        res.status(error.statusCode || 500).json({
            message: error.message || 'Failed to retrieve smart room settings.'
        });
    }
};

// PUT updated settings
exports.updateSmartRoom = async (req, res) => {
    const userId = Number(req.params.userId);
    const { temperature, lighting, curtainsOpen, mode } = req.body;

    if (!Number.isInteger(userId) || userId <= 0 ||
        !Number.isFinite(temperature) || temperature < 16 || temperature > 30 ||
        !Number.isInteger(lighting) || lighting < 0 || lighting > 100 ||
        !Number.isInteger(curtainsOpen) || curtainsOpen < 0 || curtainsOpen > 100 ||
        !allowedModes.includes(mode)) {
        return res.status(400).json({
            message: 'Invalid smart room settings.'
        });
    }

    try {
        const room = await findClientRoom(userId);

        if (!room) {
            return res.status(404).json({
                message: 'No confirmed upcoming room found.'
            });
        }

        await db.execute(`
            INSERT INTO smart_room_settings
                (room_id, temperature, lighting, curtains_open, mode)
            VALUES (?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                temperature = VALUES(temperature),
                lighting = VALUES(lighting),
                curtains_open = VALUES(curtains_open),
                mode = VALUES(mode)
        `, [
            room.roomId,
            temperature,
            lighting,
            curtainsOpen,
            mode
        ]);

        res.json(await getRoomSettings(userId));

    } catch (error) {
        console.error('Update smart room error:', error.message);
        res.status(error.statusCode || 500).json({
            message: error.message || 'Failed to update smart room settings.'
        });
    }
};
