
const express = require("express");
const router = express.Router();

const { db } = require("../database/db");

// ==========================================
// GET - VIEW ALL INVENTORY ITEMS
// ==========================================

router.get("/", async (req, res) => {

    try {

        const result = await db.query(
            "SELECT * FROM inventory ORDER BY item_name ASC"
        );

        res.json(result.rows);

    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});


// ==========================================
// GET - LOW STOCK ALERTS
// ==========================================

router.get("/low-stock", async (req, res) => {

    try {

        const result = await db.query(
            `SELECT *
             FROM inventory
             WHERE quantity <= minimum_stock
             ORDER BY item_name ASC`
        );

        res.json(result.rows);

    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});


// ==========================================
// POST - ADD INVENTORY ITEM
// ==========================================

router.post("/", async (req, res) => {

    const {
        item_name,
        quantity,
        unit,
        minimum_stock
    } = req.body;

    if (
        !item_name ||
        !unit ||
        quantity == null ||
        !Number.isFinite(Number(quantity)) ||
        Number(quantity) < 0 ||
        (
            minimum_stock != null &&
            (
                !Number.isFinite(Number(minimum_stock)) ||
                Number(minimum_stock) < 0
            )
        )
    ) {

        return res.status(400).json({
            error: "Enter valid inventory details"
        });

    }

    try {

        const result = await db.query(
            `INSERT INTO inventory
             (item_name, quantity, unit, minimum_stock)
             VALUES ($1, $2, $3, $4)
             RETURNING id`,
            [
                item_name.trim(),
                Number(quantity),
                unit.trim(),
                minimum_stock == null ? 5 : Number(minimum_stock)
            ]
        );

        res.status(201).json({
            message: "Inventory item added successfully",
            id: result.rows[0].id
        });

    } catch (error) {

        res.status(400).json({
            error: error.message
        });

    }

});


// ==========================================
// PUT - UPDATE INVENTORY STOCK
// ==========================================

router.put("/:id", async (req, res) => {

    const { quantity, minimum_stock } = req.body;

    if (
        quantity == null ||
        !Number.isFinite(Number(quantity)) ||
        Number(quantity) < 0 ||
        (
            minimum_stock != null &&
            (
                !Number.isFinite(Number(minimum_stock)) ||
                Number(minimum_stock) < 0
            )
        )
    ) {

        return res.status(400).json({
            error: "Enter valid stock quantities"
        });

    }

    try {

        const result = await db.query(
            `UPDATE inventory
             SET quantity = $1,
                 minimum_stock = COALESCE($2, minimum_stock)
             WHERE id = $3`,
            [
                Number(quantity),
                minimum_stock == null ? null : Number(minimum_stock),
                req.params.id
            ]
        );

        if (result.rowCount === 0) {

            return res.status(404).json({
                error: "Inventory item not found"
            });

        }

        res.json({
            message: "Inventory updated successfully"
        });

    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});


// ==========================================
// DELETE - REMOVE INVENTORY ITEM
// ==========================================

router.delete("/:id", async (req, res) => {

    try {

        const result = await db.query(
            "DELETE FROM inventory WHERE id = $1",
            [req.params.id]
        );

        if (result.rowCount === 0) {

            return res.status(404).json({
                error: "Inventory item not found"
            });

        }

        res.json({
            message: "Inventory item deleted successfully"
        });

    } catch (error) {

        res.status(400).json({
            error: "Unable to delete inventory item. It may be linked to a menu recipe."
        });

    }

});

module.exports = router;
