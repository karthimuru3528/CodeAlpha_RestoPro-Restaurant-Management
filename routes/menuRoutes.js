
const express = require("express");
const router = express.Router();

const { db } = require("../database/db");

// ==========================================
// GET - VIEW ALL MENU ITEMS
// ==========================================

router.get("/", async (req, res) => {

    try {

        const result = await db.query(
            "SELECT * FROM menu_items ORDER BY id DESC"
        );

        res.json(result.rows);

    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});


// ==========================================
// POST - ADD A NEW MENU ITEM
// ==========================================

router.post("/", async (req, res) => {

    const { name, description, category, price } = req.body;

    if (
        !name ||
        !category ||
        price == null ||
        !Number.isFinite(Number(price)) ||
        Number(price) <= 0
    ) {
        return res.status(400).json({
            error: "Valid name, category and price are required"
        });
    }

    try {

        const result = await db.query(
            `INSERT INTO menu_items
             (name, description, category, price)
             VALUES ($1, $2, $3, $4)
             RETURNING id`,
            [
                name.trim(),
                description || "",
                category,
                Number(price)
            ]
        );

        res.status(201).json({
            message: "Menu item added successfully",
            id: result.rows[0].id
        });

    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});


// ==========================================
// PUT - UPDATE MENU ITEM
// ==========================================

router.put("/:id", async (req, res) => {

    const { name, description, category, price, available } = req.body;

    if (
        !name ||
        !category ||
        !Number.isFinite(Number(price)) ||
        Number(price) <= 0 ||
        ![0, 1].includes(Number(available))
    ) {
        return res.status(400).json({
            error: "Please provide valid menu item details"
        });
    }

    try {

        const result = await db.query(
            `UPDATE menu_items
             SET name = $1,
                 description = $2,
                 category = $3,
                 price = $4,
                 available = $5
             WHERE id = $6`,
            [
                name.trim(),
                description || "",
                category,
                Number(price),
                Number(available),
                req.params.id
            ]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                error: "Menu item not found"
            });
        }

        res.json({
            message: "Menu item updated successfully"
        });

    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});


// ==========================================
// DELETE - REMOVE MENU ITEM
// ==========================================

router.delete("/:id", async (req, res) => {

    try {

        const result = await db.query(
            "DELETE FROM menu_items WHERE id = $1",
            [req.params.id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                error: "Menu item not found"
            });
        }

        res.json({
            message: "Menu item deleted successfully"
        });

    } catch (error) {

        res.status(400).json({
            error: "Unable to delete menu item. It may be linked to an existing order or recipe."
        });

    }

});

module.exports = router;
