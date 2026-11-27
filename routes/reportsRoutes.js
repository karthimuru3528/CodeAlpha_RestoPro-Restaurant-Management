
const express = require("express");
const router = express.Router();

const { db } = require("../database/db");

// ==========================================
// GET SALES REPORT
// ==========================================

router.get("/", (req, res) => {

    // Today's summary
    const todayQuery = `
        SELECT
            COUNT(*) AS total_orders,

            SUM(CASE
                WHEN status = 'Completed' THEN 1
                ELSE 0
            END) AS completed_orders,

            SUM(CASE
                WHEN status = 'Cancelled' THEN 1
                ELSE 0
            END) AS cancelled_orders,

            COALESCE(SUM(
                CASE
                    WHEN status = 'Completed' THEN total_amount
                    ELSE 0
                END
            ), 0) AS total_sales

        FROM orders

        WHERE DATE(created_at, 'localtime') =
              DATE('now', 'localtime')
    `;

    // Last 7 days sales history
    const historyQuery = `
        SELECT
            DATE(created_at, 'localtime') AS sale_date,

            COUNT(*) AS total_orders,

            COALESCE(SUM(
                CASE
                    WHEN status = 'Completed' THEN total_amount
                    ELSE 0
                END
            ), 0) AS total_sales

        FROM orders

        WHERE DATE(created_at, 'localtime')
              >= DATE('now', 'localtime', '-6 days')

        GROUP BY DATE(created_at, 'localtime')

        ORDER BY sale_date ASC
    `;

    db.get(todayQuery, [], (error, today) => {

        if (error) {
            return res.status(500).json({
                message: "Failed to fetch today's sales report",
                error: error.message
            });
        }

        db.all(historyQuery, [], (error, history) => {

            if (error) {
                return res.status(500).json({
                    message: "Failed to fetch sales history",
                    error: error.message
                });
            }

            res.json({
                success: true,
                today: {
                    total_orders: today.total_orders || 0,
                    completed_orders: today.completed_orders || 0,
                    cancelled_orders: today.cancelled_orders || 0,
                    total_sales: today.total_sales || 0
                },
                history: history
            });

        });

    });

});

module.exports = router;
