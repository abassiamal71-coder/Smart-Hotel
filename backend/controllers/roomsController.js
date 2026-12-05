const db = require('../config/db');

async function getAllRooms() {
    const [rows] = await db.execute(
        `SELECT id, type, price, guests, status, amenities
         FROM rooms ORDER BY id`
    );

    return rows.map(room => ({
        ...room,
        amenities: typeof room.amenities === 'string'
            ? JSON.parse(room.amenities)
            : room.amenities || []
    }));
}

exports.getRooms = async (req, res) => {
    try {
        const rooms = await getAllRooms();
        res.json(rooms);
    } catch (error) {
        console.error('Get rooms error:', error.message);
        res.status(500).json({ message: 'Failed to retrieve rooms.' });
    }
};

exports.saveRoom = async (req, res) => {
    try {
        const { id, type, price, guests, status, amenities } = req.body;

        const roomId = Number(id);
        const roomPrice = Number(price);
        const roomGuests = Number(guests || 2);
        const allowedStatuses = [
            'Available', 'Occupied', 'Cleaning', 'Maintenance'
        ];

        if (!Number.isInteger(roomId) || roomId <= 0 ||
            !type || !Number.isFinite(roomPrice) || roomPrice < 0 ||
            !Number.isInteger(roomGuests) || roomGuests < 1 ||
            !allowedStatuses.includes(status || 'Available') ||
            (amenities !== undefined && !Array.isArray(amenities))) {
            return res.status(400).json({
                message: 'Invalid room data.'
            });
        }

        await db.execute(
            `INSERT INTO rooms
             (id, room_number, type, price, guests, status, amenities)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
             room_number = VALUES(room_number),
             type = VALUES(type),
             price = VALUES(price),
             guests = VALUES(guests),
             status = VALUES(status),
             amenities = VALUES(amenities)`,
            [
                roomId,
                String(roomId),
                type,
                roomPrice,
                roomGuests,
                status || 'Available',
                JSON.stringify(amenities || ['WiFi'])
            ]
        );

        res.json(await getAllRooms());
    } catch (error) {
        console.error('Save room error:', error.message);
        res.status(500).json({ message: 'Failed to save room.' });
    }
};

exports.deleteRoom = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ message: 'Invalid room ID.' });
        }

        await db.execute('DELETE FROM rooms WHERE id = ?', [id]);

        res.json(await getAllRooms());
    } catch (error) {
        console.error('Delete room error:', error.message);
        res.status(409).json({
            message: 'Room could not be deleted. It may have related reservations.'
        });
    }
};
