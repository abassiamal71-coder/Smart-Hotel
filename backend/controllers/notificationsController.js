const db = require('../config/db');

// GET notifications for one user
exports.getNotifications = async (req, res) => {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ message: 'Invalid user ID.' });
    }

    try {
        const [rows] = await db.execute(`
            SELECT
                id,
                text,
                is_read AS isRead,
                DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') AS at
            FROM notifications
            WHERE user_id = ?
            ORDER BY created_at DESC, id DESC
        `, [userId]);

        res.json(rows.map(row => ({
            id: row.id,
            text: row.text,
            read: Boolean(row.isRead),
            at: row.at
        })));
    } catch (error) {
        console.error('Get notifications error:', error.message);
        res.status(500).json({
            message: 'Failed to retrieve notifications.'
        });
    }
};

// Mark one notification as read
exports.markRead = async (req, res) => {
    const userId = Number(req.params.userId);
    const notificationId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0 ||
        !Number.isInteger(notificationId) || notificationId <= 0) {
        return res.status(400).json({ message: 'Invalid ID.' });
    }

    try {
        const [rows] = await db.execute(
            `SELECT id FROM notifications
             WHERE id = ? AND user_id = ?`,
            [notificationId, userId]
        );

        if (!rows.length) {
            return res.status(404).json({
                message: 'Notification not found.'
            });
        }

        await db.execute(
            `UPDATE notifications
             SET is_read = 1
             WHERE id = ? AND user_id = ?`,
            [notificationId, userId]
        );

        res.json({ success: true, message: 'Notification marked as read.' });
    } catch (error) {
        console.error('Mark notification error:', error.message);
        res.status(500).json({
            message: 'Failed to mark notification as read.'
        });
    }
};

// Mark all notifications as read
exports.markAll = async (req, res) => {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ message: 'Invalid user ID.' });
    }

    try {
        await db.execute(
            'UPDATE notifications SET is_read = 1 WHERE user_id = ?',
            [userId]
        );

        res.json({ success: true, message: 'All notifications marked as read.' });
    } catch (error) {
        console.error('Mark all notifications error:', error.message);
        res.status(500).json({
            message: 'Failed to mark notifications as read.'
        });
    }
};
