
const express = require("express");
const router = express.Router();

const { db } = require("../database/db");

const run = (sql, params = []) =>
    new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) reject(err);
            else resolve({ lastID: this.lastID, changes: this.changes });
        });
    });

const get = (sql, params = []) =>
    new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });

const all = (sql, params = []) =>
    new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });

// GET - View all orders
router.get("/", (req, res) => {
    db.all("SELECT * FROM orders ORDER BY id DESC", [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// POST - Place a customer order
router.post("/", async (req, res) => {
    const { customer_name, items } = req.body;

    if (!customer_name || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
            error: "Customer name and order items are required"
        });
    }

    if (items.some(item =>
        !Number.isInteger(Number(item.menu_item_id)) ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.menu_item_id) <= 0 ||
        Number(item.quantity) <= 0
    )) {
        return res.status(400).json({
            error: "Each item needs a valid menu_item_id and positive quantity"
        });
    }

    try {
        await run("BEGIN IMMEDIATE");

        let total = 0;
        const orderDetails = [];

        // Check menu items and calculate total
        for (const item of items) {
            const menu = await get(
                "SELECT * FROM menu_items WHERE id = ? AND available = 1",
                [item.menu_item_id]
            );

            if (!menu) {
                throw new Error(`Menu item ${item.menu_item_id} is unavailable`);
            }

            const quantity = Number(item.quantity);
            total += menu.price * quantity;

            orderDetails.push({
                menu_item_id: menu.id,
                quantity,
                price: menu.price
            });
        }

        // Create order
        const order = await run(
            `INSERT INTO orders (customer_name, total_amount)
             VALUES (?, ?)`,
            [customer_name, total]
        );

        // Save ordered items and update stock
        for (const item of orderDetails) {
            await run(
                `INSERT INTO order_items
                 (order_id, menu_item_id, quantity, price)
                 VALUES (?, ?, ?, ?)`,
                [order.lastID, item.menu_item_id, item.quantity, item.price]
            );

            const ingredients = await all(
                `SELECT mi.inventory_id, mi.quantity_required
                 FROM menu_ingredients mi
                 WHERE mi.menu_item_id = ?`,
                [item.menu_item_id]
            );

            for (const ingredient of ingredients) {
                const required =
                    ingredient.quantity_required * item.quantity;

                const stock = await get(
                    "SELECT quantity FROM inventory WHERE id = ?",
                    [ingredient.inventory_id]
                );

                if (!stock || stock.quantity < required) {
                    throw new Error("Insufficient inventory stock");
                }

                await run(
                    `UPDATE inventory
                     SET quantity = quantity - ?
                     WHERE id = ? AND quantity >= ?`,
                    [required, ingredient.inventory_id, required]
                );
            }
        }

        await run("COMMIT");

        res.status(201).json({
            message: "Order placed successfully",
            order_id: order.lastID,
            customer_name,
            total_amount: total,
            items: orderDetails
        });

    } catch (err) {
        try {
            await run("ROLLBACK");
        } catch (rollbackError) {
            console.error(rollbackError.message);
        }

        res.status(400).json({ error: err.message });
    }
});

// PUT - Update order status
router.put("/:id", (req, res) => {
    const { status } = req.body;

    const allowedStatuses = [
        "Pending", "Preparing", "Completed", "Cancelled"
    ];

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            error: "Invalid order status"
        });
    }

    db.run(
        "UPDATE orders SET status = ? WHERE id = ?",
        [status, req.params.id],
        function (err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (this.changes === 0) {
                return res.status(404).json({ error: "Order not found" });
            }

            res.json({ message: "Order status updated successfully" });
        }
    );
});

module.exports = router;
