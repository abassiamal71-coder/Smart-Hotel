const db = require('../config/db');
const { notifyUser, notifyAdmins } = require('../utils/notifications');

async function getState(id) {
    const [rows] = await db.execute(`
        SELECT
            DATE_FORMAT(check_in_date, '%Y-%m-%d %H:%i:%s') AS checkIn,
            DATE_FORMAT(check_out_date, '%Y-%m-%d %H:%i:%s') AS checkOut
        FROM check_ins
        WHERE reservation_id = ?
        ORDER BY id DESC
        LIMIT 1
    `, [id]);

    return {
        in: rows[0]?.checkIn || null,
        out: rows[0]?.checkOut || null
    };
}

exports.checkState = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Invalid reservation ID.' });
    }

    try {
        const [rows] = await db.execute(
            'SELECT id FROM reservations WHERE id = ?', [id]
        );

        if (!rows.length) {
            return res.status(404).json({ message: 'Reservation not found.' });
        }

        res.json(await getState(id));
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: 'Failed to retrieve check-in state.' });
    }
};

exports.checkIn = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Invalid reservation ID.' });
    }

    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [reservations] = await connection.execute(
            `SELECT id, status, user_id, room_id,
             (CURDATE() < date_from) AS beforeArrival,
             (CURDATE() >= date_to) AS afterDeparture
             FROM reservations WHERE id = ? FOR UPDATE`,
            [id]
        );

        if (!reservations.length) {
            await connection.rollback();
            return res.status(404).json({ message: 'Reservation not found.' });
        }

        if (reservations[0].status !== 'Confirmed') {
            await connection.rollback();
            return res.status(409).json({
                message: 'Only confirmed reservations can check in.'
            });
        }

        if (Number(reservations[0].beforeArrival) === 1) {
            await connection.rollback();
            return res.status(409).json({
                message: 'Check-in is available only from the reservation arrival date.'
            });
        }

        if (Number(reservations[0].afterDeparture) === 1) {
            await connection.rollback();
            return res.status(409).json({
                message: 'The reservation period has already ended.'
            });
        }

        const [rows] = await connection.execute(
            `SELECT ci.id, ci.status, r.user_id, r.room_id
             FROM check_ins ci
             JOIN reservations r ON r.id = ci.reservation_id
             WHERE ci.reservation_id = ?
             ORDER BY ci.id DESC LIMIT 1 FOR UPDATE`,
            [id]
        );

        if (rows.length && rows[0].status !== 'Pending') {
            await connection.rollback();
            return res.status(409).json({
                message: 'Check-in has already been completed.'
            });
        }

        if (rows.length) {
            await connection.execute(
                `UPDATE check_ins
                 SET check_in_date = NOW(),
                     check_out_date = NULL,
                     status = 'Checked-In'
                 WHERE id = ?`,
                [rows[0].id]
            );
        } else {
            await connection.execute(
                `INSERT INTO check_ins
                 (reservation_id, check_in_date, status)
                 VALUES (?, NOW(), 'Checked-In')`,
                [id]
            );
        }

        await notifyUser(
            connection,
            reservations[0].user_id,
            `Check-in completed for reservation #${id}, room ${reservations[0].room_id}.`
        );

        await notifyAdmins(
            connection,
            `Guest checked in: reservation #${id}, room ${reservations[0].room_id}.`
        );

        await notifyUser(
            connection,
            rows[0].user_id,
            `Check-out completed for reservation #${id}, room ${rows[0].room_id}.`
        );

        await notifyAdmins(
            connection,
            `Guest checked out: reservation #${id}, room ${rows[0].room_id}.`
        );

        await connection.commit();
        res.json(await getState(id));

    } catch (error) {
        if (connection) await connection.rollback();
        console.error(error.message);
        res.status(500).json({ message: 'Check-in failed.' });
    } finally {
        if (connection) connection.release();
    }
};

exports.checkOut = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Invalid reservation ID.' });
    }

    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [rows] = await connection.execute(
            `SELECT id, status FROM check_ins
             WHERE reservation_id = ?
             ORDER BY id DESC LIMIT 1 FOR UPDATE`,
            [id]
        );

        if (!rows.length || rows[0].status !== 'Checked-In') {
            await connection.rollback();
            return res.status(409).json({
                message: 'Guest must check in before checking out.'
            });
        }

        await connection.execute(
            `UPDATE check_ins
             SET check_out_date = NOW(), status = 'Checked-Out'
             WHERE id = ?`,
            [rows[0].id]
        );

        await connection.commit();
        res.json(await getState(id));

    } catch (error) {
        if (connection) await connection.rollback();
        console.error(error.message);
        res.status(500).json({ message: 'Check-out failed.' });
    } finally {
        if (connection) connection.release();
    }
};
