require('dotenv').config();

const db = require('./config/db');
const bcrypt = require('bcryptjs');

const users = [
    {
        id: 1,
        role: 'admin',
        name: 'Admin Smart',
        email: 'admin@smarthotel.com',
        password: 'Admin123!'
    },
    {
        id: 2,
        role: 'client',
        name: 'Sarah Ben Ali',
        email: 'client@smarthotel.com',
        password: 'Client123!'
    }
];

const rooms = [
    { id: 101, type: 'Standard', price: 90, guests: 2, status: 'Available', amenities: ['WiFi', 'TV'] },
    { id: 201, type: 'Deluxe', price: 150, guests: 3, status: 'Occupied', amenities: ['WiFi', 'Balcony', 'Minibar'] },
    { id: 301, type: 'Executive', price: 240, guests: 3, status: 'Available', amenities: ['WiFi', 'Desk', 'Lounge'] },
    { id: 401, type: 'Presidential Suite', price: 520, guests: 5, status: 'Maintenance', amenities: ['WiFi', 'Jacuzzi', 'Butler'] }
];

const reservations = [
    { id: 1, roomId: 201, userId: 2, from: '2026-12-10', to: '2026-12-14', status: 'Confirmed' },
    { id: 2, roomId: 301, userId: 2, from: '2026-11-01', to: '2026-11-03', status: 'Completed' }
];

async function seed() {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        for (const u of users) {
            const hashedPassword = await bcrypt.hash(u.password, 10);

            await connection.execute(
                `INSERT INTO users (id, name, email, password, role)
                 VALUES (?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                 name = VALUES(name),
                 password = VALUES(password),
                 role = VALUES(role)`,
                [u.id, u.name, u.email, hashedPassword, u.role]
            );
        }

        for (const r of rooms) {
            await connection.execute(
                `INSERT INTO rooms
                 (id, room_number, type, price, guests, status, amenities)
                 VALUES (?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                 type = VALUES(type),
                 price = VALUES(price),
                 guests = VALUES(guests),
                 status = VALUES(status),
                 amenities = VALUES(amenities)`,
                [r.id, String(r.id), r.type, r.price, r.guests, r.status, JSON.stringify(r.amenities)]
            );
        }

        for (const r of reservations) {
            await connection.execute(
                `INSERT INTO reservations
                 (id, room_id, user_id, date_from, date_to, status)
                 VALUES (?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                 room_id = VALUES(room_id),
                 user_id = VALUES(user_id),
                 date_from = VALUES(date_from),
                 date_to = VALUES(date_to),
                 status = VALUES(status)`,
                [r.id, r.roomId, r.userId, r.from, r.to, r.status]
            );
        }

        await connection.commit();
        console.log('Users, rooms and reservations inserted successfully.');
    } catch (error) {
        await connection.rollback();
        console.error('Seed error:', error.message);
        process.exitCode = 1;
    } finally {
        connection.release();
        await db.end();
    }
}

seed();
