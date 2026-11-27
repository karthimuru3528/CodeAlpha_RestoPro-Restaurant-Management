
const express = require("express");
const router = express.Router();

const { db } = require("../database/db");

// ==========================================
// RESERVATION SETTINGS
// ==========================================

// Each reservation occupies a table for 2 hours.
const RESERVATION_DURATION = 120;


// Convert HH:MM into minutes.
function timeToMinutes(time) {

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
        return null;
    }

    const [hours, minutes] = time.split(":").map(Number);

    return hours * 60 + minutes;
}


// Check whether two reservation times overlap.
function hasTimeConflict(newStart, existingStart) {

    const newEnd = newStart + RESERVATION_DURATION;

    const existingEnd = existingStart + RESERVATION_DURATION;

    return newStart < existingEnd && existingStart < newEnd;

}


// Validate date format and actual calendar date.

// Validate date format and actual calendar date.
function isValidDate(date) {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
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



// Check whether a table has a conflicting reservation.
function checkTableAvailability(tableId, date, time, callback) {

    const newStart = timeToMinutes(time);

    db.all(
        `SELECT reservation_time
         FROM reservations
         WHERE table_id = ?
         AND reservation_date = ?
         AND status = 'Booked'`,
        [tableId, date],
        (err, reservations) => {

            if (err) {
                return callback(err);
            }

            const conflict = reservations.some(reservation => {

                const existingStart =
                    timeToMinutes(reservation.reservation_time);

                if (existingStart === null) {
                    return false;
                }

                return hasTimeConflict(newStart, existingStart);

            });

            callback(null, !conflict);

        }
    );

}


// ==========================================
// GET - AVAILABLE TABLES
// GET /api/reservations/available
// ==========================================

router.get("/available", (req, res) => {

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


    // Find tables with sufficient capacity.
    db.all(
        `SELECT *
         FROM restaurant_tables
         WHERE capacity >= ?
         ORDER BY capacity ASC`,
        [guestCount],
        (err, tables) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            const availableTables = [];

            let checked = 0;

            if (tables.length === 0) {

                return res.json([]);

            }


            tables.forEach(table => {

                checkTableAvailability(
                    table.id,
                    date,
                    time,
                    (checkError, available) => {

                        checked++;

                        if (checkError) {

                            return res.status(500).json({
                                error: checkError.message
                            });

                        }

                        if (available) {

                            availableTables.push(table);

                        }


                        if (checked === tables.length) {

                            availableTables.sort(
                                (a, b) => a.capacity - b.capacity
                            );

                            res.json(availableTables);

                        }

                    }
                );

            });

        }
    );

});


// ==========================================
// GET - VIEW ALL RESERVATIONS
// GET /api/reservations
// ==========================================

router.get("/", (req, res) => {

    db.all(
        `SELECT reservations.*,
                restaurant_tables.table_number
         FROM reservations
         JOIN restaurant_tables
         ON reservations.table_id = restaurant_tables.id
         ORDER BY reservation_date, reservation_time`,
        [],
        (err, rows) => {

            if (err) {

                return res.status(500).json({
                    error: err.message
                });

            }

            res.json(rows);

        }
    );

});


// ==========================================
// POST - RESERVE A TABLE
// POST /api/reservations
// ==========================================

router.post("/", (req, res) => {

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


    // Validate reservation details.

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


    // Check whether the table exists.

    db.get(
        "SELECT * FROM restaurant_tables WHERE id = ?",
        [tableId],
        (err, table) => {

            if (err) {

                return res.status(500).json({
                    error: err.message
                });

            }


            if (!table) {

                return res.status(404).json({
                    error: "Table not found"
                });

            }


            // Check table capacity.

            if (guestCount > table.capacity) {

                return res.status(400).json({
                    error: "Guest count exceeds table capacity"
                });

            }


            // Check overlapping reservations.

            checkTableAvailability(
                tableId,
                reservation_date,
                reservation_time,
                (checkError, available) => {

                    if (checkError) {

                        return res.status(500).json({
                            error: checkError.message
                        });

                    }


                    if (!available) {

                        return res.status(409).json({

                            error: "This table is already reserved during that time. Please choose another time or table."

                        });

                    }


                    // Save reservation.

                    db.run(
                        `INSERT INTO reservations
                         (
                            customer_name,
                            phone,
                            table_id,
                            reservation_date,
                            reservation_time,
                            guests,
                            status
                         )
                         VALUES (?, ?, ?, ?, ?, ?, 'Booked')`,

                        [
                            customer_name,
                            phone || "",
                            tableId,
                            reservation_date,
                            reservation_time,
                            guestCount
                        ],

                        function (err) {

                            if (err) {

                                return res.status(500).json({
                                    error: err.message
                                });

                            }


                            res.status(201).json({

                                message: "Table reserved successfully",

                                reservation_id: this.lastID,

                                table_number: table.table_number,

                                reservation_date,

                                reservation_time,

                                duration_minutes: RESERVATION_DURATION

                            });

                        }
                    );

                }
            );

        }
    );

});


// ==========================================
// PUT - CANCEL RESERVATION
// PUT /api/reservations/:id/cancel
// ==========================================

router.put("/:id/cancel", (req, res) => {

    db.run(
        `UPDATE reservations
         SET status = 'Cancelled'
         WHERE id = ?
         AND status = 'Booked'`,

        [req.params.id],

        function (err) {

            if (err) {

                return res.status(500).json({
                    error: err.message
                });

            }


            if (this.changes === 0) {

                return res.status(404).json({
                    error: "Active reservation not found"
                });

            }


            res.json({
                message: "Reservation cancelled successfully"
            });

        }
    );

});


module.exports = router;
