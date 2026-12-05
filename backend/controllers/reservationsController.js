const db = require('../config/db');
const { notifyUser, notifyAdmins } = require('../utils/notifications');

const allowedStatuses = [
    'Pending',
    'Confirmed',
    'Rejected',
    'Cancelled',
    'Completed'
];

function validDate(value) {
    if (typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(value + 'T00:00:00Z');

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
}

async function getAllReservations(connection = db) {
    const [rows] = await connection.execute(`
        SELECT
            id,
            room_id AS roomId,
            user_id AS userId,
            DATE_FORMAT(date_from, '%Y-%m-%d') AS \`from\`,
            DATE_FORMAT(date_to, '%Y-%m-%d') AS \`to\`,
            status
        FROM reservations
        ORDER BY id
    `);

    return rows;
}

// GET all reservations
exports.getReservations = async (req, res) => {
    try {
        res.json(await getAllReservations());
    } catch (error) {
        console.error('Reservations error:', error.message);
        res.status(500).json({
            message: 'Failed to retrieve reservations.'
        });
    }
};

// GET availability
exports.checkAvailability = async (req, res) => {
    try {
        const roomId = Number(req.query.roomId);
        const { from, to } = req.query;

        if (!Number.isInteger(roomId) || roomId <= 0 ||
            !validDate(from) || !validDate(to) || from >= to) {
            return res.status(400).json({
                message: 'Invalid room or reservation dates.'
            });
        }

        const [rows] = await db.execute(`
            SELECT COUNT(*) AS total
            FROM reservations
            WHERE room_id = ?
              AND status <> 'Cancelled'
              AND ? < date_to
              AND ? > date_from
        `, [roomId, from, to]);

        res.json({ available: Number(rows[0].total) === 0 });
    } catch (error) {
        console.error('Availability error:', error.message);
        res.status(500).json({
            message: 'Failed to check availability.'
        });
    }
};

// POST a reservation
exports.createReservation = async (req, res) => {
    const roomId = Number(req.body.roomId);
    const userId = Number(req.body.userId);
    const { from, to } = req.body;

    if (!Number.isInteger(roomId) || roomId <= 0 ||
        !Number.isInteger(userId) || userId <= 0 ||
        !validDate(from) || !validDate(to) || from >= to) {
        return res.status(400).json({
            message: 'Invalid reservation data.'
        });
    }

    let connection;
    let transactionStarted = false;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        transactionStarted = true;

        // Lock the room while checking availability.
        const [rooms] = await connection.execute(
            'SELECT id FROM rooms WHERE id = ? FOR UPDATE',
            [roomId]
        );

        if (rooms.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                message: 'Room not found.'
            });
        }

        const [users] = await connection.execute(
            'SELECT id FROM users WHERE id = ?',
            [userId]
        );

        if (users.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                message: 'User not found.'
            });
        }

        const [conflicts] = await connection.execute(`
            SELECT id
            FROM reservations
            WHERE room_id = ?
              AND status <> 'Cancelled'
              AND ? < date_to
              AND ? > date_from
            LIMIT 1
        `, [roomId, from, to]);

        if (conflicts.length > 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(409).json({
                message: 'Room already booked for these dates.'
            });
        }

        const [created] = await connection.execute(`
            INSERT INTO reservations
                (room_id, user_id, date_from, date_to, status)
            VALUES (?, ?, ?, ?, 'Pending')
        `, [roomId, userId, from, to]);

        await notifyUser(
            connection,
            userId,
            `Your reservation request #${created.insertId} for room ${roomId} has been submitted and is Pending.`
        );

        await notifyAdmins(
            connection,
            `New reservation request #${created.insertId} for room ${roomId} from user #${userId}.`
        );

        await connection.commit();
        transactionStarted = false;

        res.status(201).json(
            await getAllReservations(connection)
        );

    } catch (error) {
        if (transactionStarted && connection) {
            await connection.rollback();
        }

        console.error('Create reservation error:', error.message);

        res.status(500).json({
            message: 'Failed to create reservation.'
        });
    } finally {
        if (connection) connection.release();
    }
};

// PATCH reservation status
exports.setReservationStatus = async (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(id) || id <= 0 ||
        !allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: 'Invalid reservation ID or status.'
        });
    }

    let connection;
    let transactionStarted = false;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        transactionStarted = true;

        const [existing] = await connection.execute(`
            SELECT id, user_id, room_id, status
            FROM reservations
            WHERE id = ?
            FOR UPDATE
        `, [id]);

        if (!existing.length) {
            await connection.rollback();
            transactionStarted = false;
            return res.status(404).json({
                message: 'Reservation not found.'
            });
        }

        const reservation = existing[0];

        if (reservation.status !== status) {
            await connection.execute(
                'UPDATE reservations SET status = ? WHERE id = ?',
                [status, id]
            );

            await notifyUser(
                connection,
                reservation.user_id,
                `Your reservation #${id} for room ${reservation.room_id} is now ${status}.`
            );
        }

        await connection.commit();
        transactionStarted = false;

        res.json(await getAllReservations(connection));

    } catch (error) {
        if (transactionStarted && connection) {
            await connection.rollback();
        }

        console.error('Update reservation error:', error.message);
        res.status(500).json({
            message: 'Failed to update reservation.'
        });
    } finally {
        if (connection) connection.release();
    }
};
