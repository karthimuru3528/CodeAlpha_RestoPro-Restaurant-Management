
const express = require("express");
const router = express.Router();

const { db } = require("../database/db");

// ==========================================
// GET SALES REPORT
// ==========================================

router.get("/", async (req, res) => {

    // Today's summary
    const todayQuery = `
        SELECT
            COUNT(*) AS total_orders,

            SUM(
                CASE
                    WHEN status = 'Completed' THEN 1
                    ELSE 0
                END
            ) AS completed_orders,

            SUM(
                CASE
                    WHEN status = 'Cancelled' THEN 1
                    ELSE 0
                END
            ) AS cancelled_orders,

            COALESCE(
                SUM(
                    CASE
                        WHEN status = 'Completed'
                        THEN total_amount
                        ELSE 0
                    END
                ),
                0
            ) AS total_sales

        FROM orders

        WHERE (created_at AT TIME ZONE 'Asia/Kolkata')::date =
              (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::date
    `;


    // ======================================
    // LAST 7 DAYS SALES HISTORY
    // ======================================

    const historyQuery = `
        SELECT
            (created_at AT TIME ZONE 'Asia/Kolkata')::date AS sale_date,

            COUNT(*) AS total_orders,

            COALESCE(
                SUM(
                    CASE
                        WHEN status = 'Completed'
                        THEN total_amount
                        ELSE 0
                    END
                ),
                0
            ) AS total_sales

        FROM orders

        WHERE (created_at AT TIME ZONE 'Asia/Kolkata')::date
              >= (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::date - 6

        GROUP BY sale_date

        ORDER BY sale_date ASC
    `;


    try {

        // Fetch today's report.
        const todayResult = await db.query(todayQuery);

        const today = todayResult.rows[0];


        // Fetch last 7 days history.
        const historyResult = await db.query(historyQuery);


        // Send report response.
        res.json({

            success: true,

            today: {

                total_orders: Number(today.total_orders) || 0,

                completed_orders:
                    Number(today.completed_orders) || 0,

                cancelled_orders:
                    Number(today.cancelled_orders) || 0,

                total_sales: Number(today.total_sales) || 0

            },

            history: historyResult.rows

        });

    } catch (error) {

        console.error("Reports error:", error.message);

        res.status(500).json({

            message: "Failed to fetch sales report",

            error: error.message

        });

    }

});

module.exports = router;
