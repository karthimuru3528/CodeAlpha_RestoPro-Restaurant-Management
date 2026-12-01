
const express = require("express");
const router = express.Router();

const { db } = require("../database/db");

// ==========================================
// RESERVATION SETTINGS
// ==========================================

const RESERVATION_DURATION = 60;


// ==========================================
// VALIDATE TIME
// ==========================================

function timeToMinutes(time) {

    if (
        typeof time !== "string" ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
    ) {
        return null;
    }

    const [hours, minutes] = time.split(":").map(Number);

    return hours * 60 + minutes;

}


// ==========================================
// VALIDATE DATE
// ==========================================

function isValidDate(date) {

    if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        return false;
    }

    const [year, month, day] = date.split("-").map(Number);

    const parsed = new Date(Date.UTC(year, month - 1, day));

    return (
        parsed.getUTCFullYear() === year &&
        parsed.getUTCMonth() === month - 1 &&
        parsed.getUTCDate() === day
    );

}


// ==========================================
// GET - AVAILABLE TABLES FOR RESERVATION
// ==========================================

router.get("/available", async (req, res) => {

    const { date, time, guests } = req.query;

    const guestCount = Number(guests);
    const startTime = timeToMinutes(time);

    if (
        !isValidDate(date) ||
        startTime === null ||
        startTime > 1320 ||
        !Number.isInteger(guestCount) ||
        guestCount <= 0
    ) {

        return res.status(400).json({
            error: "Please provide a valid date, time and guest count. Reservations must start by 10:00 PM."
        });

    }

    try {

        const result = await db.query(
            `
            SELECT t.*
            FROM restaurant_tables t

            WHERE t.capacity >= $3

            AND NOT EXISTS (
                SELECT 1
                FROM reservations r

                WHERE r.table_id = t.id
                AND r.status = 'Booked'

                AND (r.reservation_date::DATE + r.reservation_time::TIME)
                    < ($1::DATE + $2::TIME) + INTERVAL '1 hour'

                AND (r.reservation_date::DATE + r.reservation_time::TIME)
                    + INTERVAL '1 hour' > ($1::DATE + $2::TIME)
            )

           AND NOT EXISTS (
    SELECT 1
    FROM orders o

    WHERE o.table_id = t.id
    AND o.occupied_until IS NOT NULL

    AND (o.occupied_until - INTERVAL '1 hour')
        < ($1::DATE + $2::TIME) + INTERVAL '1 hour'

    AND o.occupied_until > ($1::DATE + $2::TIME)
)
            `,
            [date, time, guestCount]
        );

        res.json(result.rows);

    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});


// ==========================================
// GET - VIEW ALL RESERVATIONS
// ==========================================

router.get("/", async (req, res) => {

    try {

        const result = await db.query(
            `
            SELECT
                reservations.*,
                restaurant_tables.table_number

            FROM reservations

            JOIN restaurant_tables
            ON reservations.table_id = restaurant_tables.id

            ORDER BY
                reservation_date,
                reservation_time
            `
        );

        res.json(result.rows);

    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});


// ==========================================
// POST - RESERVE A TABLE
// ==========================================

router.post("/", async (req, res) => {

    const {
        customer_name,
        phone,
        table_id,
        reservation_date,
        reservation_time,
        guests
    } = req.body;

    const tableId = Number(table_id);
    const guestCount = Number(guests);
    const startTime = timeToMinutes(reservation_time);

    if (
        !customer_name ||
        !Number.isInteger(tableId) ||
        tableId <= 0 ||
        !isValidDate(reservation_date) ||
        startTime === null ||
        startTime > 1320 ||
        !Number.isInteger(guestCount) ||
        guestCount <= 0
    ) {

        return res.status(400).json({
            error: "Please provide valid reservation details. Reservations must start by 10:00 PM."
        });

    }

    const client = await db.connect();

    try {

        await client.query("BEGIN");

        // Lock the table while checking and creating reservation.
        const tableResult = await client.query(
            `
            SELECT *
            FROM restaurant_tables
            WHERE id = $1
            FOR UPDATE
            `,
            [tableId]
        );

        const table = tableResult.rows[0];

        if (!table) {

            await client.query("ROLLBACK");

            return res.status(404).json({
                error: "Table not found"
            });

        }

        // Check table capacity.
        if (guestCount > table.capacity) {

            await client.query("ROLLBACK");

            return res.status(400).json({
                error: "Guest count exceeds table capacity"
            });

        }

        // Check overlapping reservations.
        const reservationConflict = await client.query(
            `
            SELECT id
            FROM reservations

            WHERE table_id = $1
            AND status = 'Booked'

            AND (reservation_date::DATE + reservation_time::TIME)
                < ($2::DATE + $3::TIME) + INTERVAL '1 hour'

            AND (reservation_date::DATE + reservation_time::TIME)
                + INTERVAL '1 hour' > ($2::DATE + $3::TIME)

            LIMIT 1
            `,
            [tableId, reservation_date, reservation_time]
        );

        if (reservationConflict.rowCount > 0) {

            await client.query("ROLLBACK");

            return res.status(409).json({
                error: "This table is already reserved during that time. Please choose another time or table."
            });

        }

        // Check overlapping orders.
        const orderConflict = await client.query(
    `
    SELECT id
    FROM orders

    WHERE table_id = $1
    AND occupied_until IS NOT NULL

    AND (occupied_until - INTERVAL '1 hour')
        < ($2::DATE + $3::TIME) + INTERVAL '1 hour'

    AND occupied_until > ($2::DATE + $3::TIME)

    LIMIT 1
    `,
    [tableId, reservation_date, reservation_time]
);
if (orderConflict.rowCount > 0) {

    await client.query("ROLLBACK");

    return res.status(409).json({
        error: "This table is occupied by an active order during that time. Please choose another table or time."
    });

}

        // Save reservation.
        const result = await client.query(
            `
            INSERT INTO reservations (
                customer_name,
                phone,
                table_id,
                reservation_date,
                reservation_time,
                guests,
                status
            )

            VALUES ($1, $2, $3, $4, $5, $6, 'Booked')

            RETURNING id
            `,
            [
                customer_name.trim(),
                phone || "",
                tableId,
                reservation_date,
                reservation_time,
                guestCount
            ]
        );

        await client.query("COMMIT");

        res.status(201).json({

            message: "Table reserved successfully",

            reservation_id: result.rows[0].id,

            table_number: table.table_number,

            reservation_date,

            reservation_time,

            duration_minutes: RESERVATION_DURATION

        });

    } catch (error) {

        await client.query("ROLLBACK");

        res.status(500).json({
            error: error.message
        });

    } finally {

        client.release();

    }

});


// ==========================================
// PUT - CANCEL RESERVATION
// ==========================================

router.put("/:id/cancel", async (req, res) => {

    try {

        const result = await db.query(
            `
            UPDATE reservations

            SET status = 'Cancelled'

            WHERE id = $1
            AND status = 'Booked'
            `,
            [req.params.id]
        );

        if (result.rowCount === 0) {

            return res.status(404).json({
                error: "Active reservation not found"
            });

        }

        res.json({
            message: "Reservation cancelled successfully"
        });

    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});

module.exports = router;
