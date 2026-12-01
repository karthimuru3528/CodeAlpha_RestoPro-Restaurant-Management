
const express = require("express");
const router = express.Router();

const { db } = require("../database/db");

// Chennai local time
const LOCAL_NOW =
    `(CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')`;

// ==========================================
// GET - VIEW ALL TABLES WITH AUTOMATIC STATUS
// ==========================================

router.get("/", async (req, res) => {

    try {

        const result = await db.query(`
            SELECT
                t.id,
                t.table_number,
                t.capacity,

                CASE

                    -- Active order has highest priority
                    WHEN EXISTS (
                        SELECT 1
                        FROM orders o
                        WHERE o.table_id = t.id
                        AND o.occupied_until > ${LOCAL_NOW}
                    )
                    THEN 'Occupied'

                    -- Active reservation
                    WHEN EXISTS (
                        SELECT 1
                        FROM reservations r
                        WHERE r.table_id = t.id
                        AND r.status = 'Booked'

                        AND (
                            r.reservation_date::DATE +
                            r.reservation_time::TIME
                        ) <= ${LOCAL_NOW}

                        AND (
                            r.reservation_date::DATE +
                            r.reservation_time::TIME
                        ) + INTERVAL '1 hour' > ${LOCAL_NOW}
                    )
                    THEN 'Reserved'

                    ELSE 'Available'

                END AS status

            FROM restaurant_tables t

            ORDER BY t.table_number ASC
        `);

        res.json(result.rows);

    } catch (error) {

        console.error("Table loading error:", error);

        res.status(500).json({
            error: error.message
        });

    }

});


// ==========================================
// GET - TABLES AVAILABLE FOR NEW ORDERS
// ==========================================

router.get("/available", async (req, res) => {

    try {

        const result = await db.query(`
            SELECT
                t.id,
                t.table_number,
                t.capacity

            FROM restaurant_tables t

            WHERE NOT EXISTS (

                SELECT 1
                FROM orders o

                WHERE o.table_id = t.id
                AND o.occupied_until > ${LOCAL_NOW}

            )

            AND NOT EXISTS (

                SELECT 1
                FROM reservations r

                WHERE r.table_id = t.id
                AND r.status = 'Booked'

                AND (
                    r.reservation_date::DATE +
                    r.reservation_time::TIME
                ) < (
                    ${LOCAL_NOW} + INTERVAL '1 hour'
                )

                AND (
                    r.reservation_date::DATE +
                    r.reservation_time::TIME
                    + INTERVAL '1 hour'
                ) > ${LOCAL_NOW}

            )

            ORDER BY
                t.capacity ASC,
                t.table_number ASC
        `);

        res.json(result.rows);

    } catch (error) {

        console.error("Available table loading error:", error);

        res.status(500).json({
            error: error.message
        });

    }

});

module.exports = router;
