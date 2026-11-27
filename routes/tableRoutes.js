
const express = require("express");
const router = express.Router();

const { db } = require("../database/db");

// GET - View all restaurant tables
router.get("/", (req, res) => {
    db.all("SELECT * FROM restaurant_tables", [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// GET - Check available tables
router.get("/available", (req, res) => {
    db.all(
        "SELECT * FROM restaurant_tables WHERE status = 'Available'",
        [],
        (err, rows) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json(rows);
        }
    );
});

// PUT - Update table status
router.put("/:id", (req, res) => {
    const { status } = req.body;

    if (!["Available", "Occupied", "Reserved"].includes(status)) {
        return res.status(400).json({ error: "Invalid table status" });
    }

    db.run(
        "UPDATE restaurant_tables SET status = ? WHERE id = ?",
        [status, req.params.id],
        function (err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            if (this.changes === 0) {
                return res.status(404).json({ error: "Table not found" });
            }

            res.json({ message: "Table status updated successfully" });
        }
    );
});

module.exports = router;
