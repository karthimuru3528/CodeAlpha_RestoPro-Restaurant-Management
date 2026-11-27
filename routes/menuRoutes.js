
const express = require("express");
const router = express.Router();

const { db } = require("../database/db");

// GET - View all menu items
router.get("/", (req, res) => {
    db.all("SELECT * FROM menu_items", [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// POST - Add a new menu item
router.post("/", (req, res) => {
    const { name, description, category, price } = req.body;

    if (!name || !category || price == null || Number(price) <= 0) {
        return res.status(400).json({
            error: "Valid name, category and price are required"
        });
    }

    db.run(
        `INSERT INTO menu_items (name, description, category, price)
         VALUES (?, ?, ?, ?)`,
        [name, description || "", category, Number(price)],
        function (err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.status(201).json({
                message: "Menu item added successfully",
                id: this.lastID
            });
        }
    );
});

// PUT - Update menu item
router.put("/:id", (req, res) => {
    const { name, description, category, price, available } = req.body;

    db.run(
        `UPDATE menu_items
         SET name = ?, description = ?, category = ?, price = ?, available = ?
         WHERE id = ?`,
        [name, description, category, price, available, req.params.id],
        function (err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (this.changes === 0) {
                return res.status(404).json({ error: "Menu item not found" });
            }

            res.json({ message: "Menu item updated successfully" });
        }
    );
});

// DELETE - Delete menu item
router.delete("/:id", (req, res) => {
    db.run(
        "DELETE FROM menu_items WHERE id = ?",
        [req.params.id],
        function (err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (this.changes === 0) {
                return res.status(404).json({ error: "Menu item not found" });
            }

            res.json({ message: "Menu item deleted successfully" });
        }
    );
});

module.exports = router;
