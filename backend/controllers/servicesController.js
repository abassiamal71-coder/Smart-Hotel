const db = require('../config/db');
const { notifyUser, notifyAdmins } = require('../utils/notifications');

const allowedStatuses = [
    'Pending',
    'Accepted',
    'In Progress',
    'Completed',
    'Rejected'
];

async function getAllServices(connection = db) {
    const [rows] = await db.execute(`
        SELECT
            sr.id,
            sr.user_id AS userId,
            s.name AS type,
            sr.status,
            DATE_FORMAT(sr.created_at, '%Y-%m-%d %H:%i:%s') AS at
        FROM service_requests sr
        JOIN services s ON s.id = sr.service_id
        ORDER BY sr.id DESC
    `);

    return rows;
}

exports.getServices = async (req, res) => {
    try {
        res.json(await getAllServices());
    } catch (error) {
        console.error('Get services error:', error.message);
        res.status(500).json({ message: 'Failed to retrieve services.' });
    }
};

exports.requestService = async (req, res) => {
    const userId = Number(req.body.userId);
    const { type } = req.body;

    if (!Number.isInteger(userId) || userId <= 0 ||
        typeof type !== 'string' || !type.trim()) {
        return res.status(400).json({
            message: 'Invalid service request.'
        });
    }

    let connection;
    let started = false;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        started = true;

        const [users] = await connection.execute(
            'SELECT id FROM users WHERE id = ?',
            [userId]
        );

        if (!users.length) {
            await connection.rollback();
            started = false;
            return res.status(404).json({ message: 'User not found.' });
        }

        const serviceName = type.trim();

        const [services] = await connection.execute(
            'SELECT id FROM services WHERE name = ? AND status = ?',
            [serviceName, 'Available']
        );

        if (!services.length) {
            await connection.rollback();
            started = false;
            return res.status(404).json({ message: 'Service not found.' });
        }

        const [created] = await connection.execute(
            `INSERT INTO service_requests
             (user_id, service_id, status)
             VALUES (?, ?, 'Pending')`,
            [userId, services[0].id]
        );

        await notifyUser(
            connection,
            userId,
            `Your ${serviceName} service request #${created.insertId} has been submitted.`
        );

        await notifyAdmins(
            connection,
            `New service request #${created.insertId}: ${serviceName} from user #${userId}.`
        );

        await connection.commit();
        started = false;

        res.status(201).json(await getAllServices(connection));

    } catch (error) {
        if (started && connection) await connection.rollback();

        console.error('Request service error:', error.message);
        res.status(500).json({ message: 'Failed to request service.' });
    } finally {
        if (connection) connection.release();
    }
};

exports.setService = async (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(id) || id <= 0 ||
        !allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: 'Invalid service ID or status.'
        });
    }

    let connection;
    let started = false;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        started = true;

        const [existing] = await connection.execute(`
            SELECT sr.id, sr.user_id, sr.status, s.name AS serviceName
            FROM service_requests sr
            JOIN services s ON s.id = sr.service_id
            WHERE sr.id = ?
            FOR UPDATE
        `, [id]);

        if (!existing.length) {
            await connection.rollback();
            started = false;
            return res.status(404).json({
                message: 'Service request not found.'
            });
        }

        const request = existing[0];

        if (request.status !== status) {
            await connection.execute(
                'UPDATE service_requests SET status = ? WHERE id = ?',
                [status, id]
            );

            await notifyUser(
                connection,
                request.user_id,
                `Your ${request.serviceName} service request #${id} is now ${status}.`
            );
        }

        await connection.commit();
        started = false;

        res.json(await getAllServices(connection));

    } catch (error) {
        if (started && connection) await connection.rollback();

        console.error('Update service error:', error.message);
        res.status(500).json({
            message: 'Failed to update service request.'
        });
    } finally {
        if (connection) connection.release();
    }
};
