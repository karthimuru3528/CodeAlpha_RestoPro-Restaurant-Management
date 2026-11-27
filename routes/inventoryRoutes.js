
const express = require("express");
const router = express.Router();

const { db } = require("../database/db");

// GET - View all inventory items
router.get("/", (req, res) => {
    db.all("SELECT * FROM inventory ORDER BY item_name", [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// GET - Low stock alerts
router.get("/low-stock", (req, res) => {
    db.all(
        "SELECT * FROM inventory WHERE quantity <= minimum_stock",
        [],
        (err, rows) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json(rows);
        }
    );
});

// POST - Add inventory item
router.post("/", (req, res) => {
    const { item_name, quantity, unit, minimum_stock } = req.body;

    if (
        !item_name || !unit ||
        quantity == null || Number(quantity) < 0 ||
        !Number.isFinite(Number(quantity)) ||
        (minimum_stock != null &&
            (!Number.isFinite(Number(minimum_stock)) ||
             Number(minimum_stock) < 0))
    ) {
        return res.status(400).json({
            error: "Enter valid inventory details"
        });
    }

    db.run(
        `INSERT INTO inventory
         (item_name, quantity, unit, minimum_stock)
         VALUES (?, ?, ?, ?)`,
        [item_name, quantity, unit, minimum_stock ?? 5],
        function (err) {
            if (err) {
                return res.status(400).json({ error: err.message });
            }

            res.status(201).json({
                message: "Inventory item added successfully",
                id: this.lastID
            });
        }
    );
});

// PUT - Update inventory stock
router.put("/:id", (req, res) => {
    const { quantity, minimum_stock } = req.body;

    if (
        !Number.isFinite(Number(quantity)) ||
        Number(quantity) < 0 ||
        (minimum_stock != null &&
            (!Number.isFinite(Number(minimum_stock)) ||
             Number(minimum_stock) < 0))
    ) {
        return res.status(400).json({
            error: "Enter valid stock quantities"
        });
    }

    db.run(
        `UPDATE inventory
         SET quantity = ?, minimum_stock = COALESCE(?, minimum_stock)
         WHERE id = ?`,
        [quantity, minimum_stock ?? null, req.params.id],
        function (err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (this.changes === 0) {
                return res.status(404).json({
                    error: "Inventory item not found"
                });
            }

            res.json({ message: "Inventory updated successfully" });
        }
    );
});

// DELETE - Remove inventory item
router.delete("/:id", (req, res) => {
    db.run(
        "DELETE FROM inventory WHERE id = ?",
        [req.params.id],
        function (err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (this.changes === 0) {
                return res.status(404).json({
                    error: "Inventory item not found"
                });
            }

            res.json({ message: "Inventory item deleted successfully" });
        }
    );
});

module.exports = router;
