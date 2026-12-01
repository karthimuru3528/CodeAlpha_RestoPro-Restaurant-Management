
const express = require("express");
const router = express.Router();

const { db } = require("../database/db");

// ==========================================
// GET - VIEW ALL ORDERS
// ==========================================

router.get("/", async (req, res) => {

    try {

        const result = await db.query(
            `SELECT *
             FROM orders
             ORDER BY id DESC`
        );

        res.json(result.rows);

    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});


// ==========================================
// POST - PLACE ORDER WITH TABLE ASSIGNMENT
// ==========================================

router.post("/", async (req, res) => {

    const { customer_name, items, table_id } = req.body;

    const tableId = Number(table_id);

    // Validate customer and order items.
    if (
        !customer_name ||
        !Array.isArray(items) ||
        items.length === 0 ||
        !Number.isInteger(tableId) ||
        tableId <= 0
    ) {

        return res.status(400).json({
            error: "Please provide customer name, a valid table and at least one food item."
        });

    }

    // Validate each ordered item.
    for (const item of items) {

        if (
            !Number.isInteger(Number(item.menu_item_id)) ||
            Number(item.menu_item_id) <= 0 ||
            !Number.isInteger(Number(item.quantity)) ||
            Number(item.quantity) <= 0
        ) {

            return res.status(400).json({
                error: "Invalid menu item or quantity."
            });

        }

    }

    const client = await db.connect();

    try {

        await client.query("BEGIN");

        // Current Chennai local time.
        

        // Lock the selected table.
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
                error: "Selected table not found."
            });

        }

        // Check active orders.
        const orderConflict = await client.query(
    `
    SELECT id
    FROM orders
    WHERE table_id = $1
    AND occupied_until >
        (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')
    LIMIT 1
    `,
    [tableId]
);

        if (orderConflict.rowCount > 0) {

            await client.query("ROLLBACK");

            return res.status(409).json({
                error: "This table is currently occupied. Please select another table."
            });

        }

        // Check reservations overlapping the next one-hour order period.
       const reservationConflict = await client.query(
    `
    SELECT id
    FROM reservations
    WHERE table_id = $1
    AND status = 'Booked'

    AND (
        reservation_date::DATE + reservation_time::TIME
    ) < (
        (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')
        + INTERVAL '1 hour'
    )

    AND (
        reservation_date::DATE + reservation_time::TIME
        + INTERVAL '1 hour'
    ) > (
        CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata'
    )

    LIMIT 1
    `,
    [tableId]
);

        if (reservationConflict.rowCount > 0) {

            await client.query("ROLLBACK");

            return res.status(409).json({
                error: "This table has a reservation during the next hour. Please select another table."
            });

        }

        // Check menu items and calculate order total.
        let totalAmount = 0;

        const orderDetails = [];

        for (const item of items) {

            const menuResult = await client.query(
                `
                SELECT *
                FROM menu_items
                WHERE id = $1
                AND available = 1
                `,
                [Number(item.menu_item_id)]
            );

            const menuItem = menuResult.rows[0];

            if (!menuItem) {

                throw new Error(
                    `Menu item ${item.menu_item_id} is unavailable.`
                );

            }

            const quantity = Number(item.quantity);
            const itemTotal = Number(menuItem.price) * quantity;

            totalAmount += itemTotal;

            orderDetails.push({
                menu_item_id: menuItem.id,
                name: menuItem.name,
                quantity,
                price: Number(menuItem.price)
            });

        }

        // Create order and occupy table for one hour.
        const orderResult = await client.query(
            `
            INSERT INTO orders (
                customer_name,
                total_amount,
                table_id,
                occupied_until
            )

            VALUES (
    $1,
    $2,
    $3,
    (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')
        + INTERVAL '1 hour'
)

            RETURNING id, customer_name, total_amount,
                      table_id, occupied_until, created_at
            `,
            [
                customer_name.trim(),
                totalAmount,
                tableId
            ]
        );

        const order = orderResult.rows[0];

        // Insert ordered food items.
        for (const item of orderDetails) {

            await client.query(
                `
                INSERT INTO order_items (
                    order_id,
                    menu_item_id,
                    quantity,
                    price
                )

                VALUES ($1, $2, $3, $4)
                `,
                [
                    order.id,
                    item.menu_item_id,
                    item.quantity,
                    item.price
                ]
            );

        }

        // Automatically deduct inventory.
        for (const item of orderDetails) {

            const ingredientResult = await client.query(
                `
                SELECT *
                FROM menu_ingredients
                WHERE menu_item_id = $1
                `,
                [item.menu_item_id]
            );

            for (const ingredient of ingredientResult.rows) {

                const requiredQuantity =
                    Number(ingredient.quantity_required) *
                    item.quantity;

                const stockResult = await client.query(
                    `
                    UPDATE inventory

                    SET quantity = quantity - $1

                    WHERE id = $2
                    AND quantity >= $1

                    RETURNING quantity
                    `,
                    [
                        requiredQuantity,
                        ingredient.inventory_id
                    ]
                );

                if (stockResult.rowCount === 0) {

                    throw new Error(
                        "Insufficient inventory stock. Order was not placed."
                    );

                }

            }

        }

        // Save all changes.
        await client.query("COMMIT");

        res.status(201).json({

            message: "Order placed successfully",

            order_id: order.id,

            customer_name: order.customer_name,

            total_amount: order.total_amount,

            table_id: order.table_id,

            table_number: table.table_number,

            occupied_until: order.occupied_until,

            duration_minutes: 60,

            items: orderDetails

        });

    } catch (error) {

        await client.query("ROLLBACK");

        res.status(400).json({
            error: error.message
        });

    } finally {

        client.release();

    }

});


// ==========================================
// PUT - UPDATE ORDER STATUS
// ==========================================

router.put("/:id", async (req, res) => {

    const { status } = req.body;

    const allowedStatuses = [
        "Pending",
        "Preparing",
        "Completed",
        "Cancelled"
    ];

    if (!allowedStatuses.includes(status)) {

        return res.status(400).json({
            error: "Invalid order status"
        });

    }

    try {

        const result = await db.query(
            `
            UPDATE orders

            SET status = $1

            WHERE id = $2

            RETURNING *
            `,
            [status, req.params.id]
        );

        if (result.rowCount === 0) {

            return res.status(404).json({
                error: "Order not found"
            });

        }

        res.json({
            message: "Order status updated successfully",
            order: result.rows[0]
        });

    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});

module.exports = router;
