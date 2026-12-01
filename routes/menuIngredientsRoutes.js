
const express = require("express");
const router = express.Router();

const { db } = require("../database/db");

// ==========================================
// GET - VIEW ALL MENU INGREDIENTS
// ==========================================

router.get("/", async (req, res) => {
    try {
        const result = await db.query(`
            SELECT
                mi.id,
                mi.menu_item_id,
                mi.inventory_id,
                mi.quantity_required,
                m.name AS menu_name,
                i.item_name AS ingredient_name,
                i.unit
            FROM menu_ingredients mi
            JOIN menu_items m ON mi.menu_item_id = m.id
            JOIN inventory i ON mi.inventory_id = i.id
            ORDER BY m.name, i.item_name
        `);

        res.json(result.rows);

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});

// ==========================================
// POST - ADD OR UPDATE AN INGREDIENT
// ==========================================

router.post("/", async (req, res) => {
    const {
        menu_item_id,
        inventory_id,
        quantity_required
    } = req.body;

    if (
        !Number.isInteger(Number(menu_item_id)) ||
        !Number.isInteger(Number(inventory_id)) ||
        Number(menu_item_id) <= 0 ||
        Number(inventory_id) <= 0 ||
        !Number.isFinite(Number(quantity_required)) ||
        Number(quantity_required) <= 0
    ) {
        return res.status(400).json({
            error: "Valid menu item, inventory item and positive quantity are required"
        });
    }

    try {
        const result = await db.query(
            `INSERT INTO menu_ingredients
             (menu_item_id, inventory_id, quantity_required)
             VALUES ($1, $2, $3)
             ON CONFLICT (menu_item_id, inventory_id)
             DO UPDATE SET
                quantity_required = EXCLUDED.quantity_required
             RETURNING *`,
            [
                Number(menu_item_id),
                Number(inventory_id),
                Number(quantity_required)
            ]
        );

        res.status(201).json({
            message: "Ingredient connected successfully",
            ingredient: result.rows[0]
        });

    } catch (error) {
        res.status(400).json({
            error: error.message
        });
    }
});

// ==========================================
// DELETE - REMOVE AN INGREDIENT CONNECTION
// ==========================================

router.delete("/:id", async (req, res) => {
    try {
        const result = await db.query(
            `DELETE FROM menu_ingredients
             WHERE id = $1`,
            [req.params.id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                error: "Ingredient connection not found"
            });
        }

        res.json({
            message: "Ingredient connection removed successfully"
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});

module.exports = router;
