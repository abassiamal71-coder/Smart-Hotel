async function notifyUser(connection, userId, message) {
    await connection.execute(
        'INSERT INTO notifications (user_id, text) VALUES (?, ?)',
        [userId, message]
    );
}

async function notifyAdmins(connection, message) {
    const [admins] = await connection.execute(
        "SELECT id FROM users WHERE role = 'admin'"
    );

    for (const admin of admins) {
        await notifyUser(connection, admin.id, message);
    }
}

module.exports = { notifyUser, notifyAdmins };
