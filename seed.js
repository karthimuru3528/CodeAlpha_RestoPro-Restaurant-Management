
const { db, initializeDatabase } = require("./database/db");

// Initialize database first
initializeDatabase();

db.serialize(() => {

    console.log("Adding restaurant sample data...");

    // SAMPLE MENU ITEMS
    const menuItems = [
        ["Masala Dosa", "Crispy dosa with potato masala", "South Indian", 80],
        ["Paneer Butter Masala", "Paneer cooked in creamy gravy", "North Indian", 180],
        ["Veg Biryani", "Spicy vegetable biryani", "Main Course", 140],
        ["Fresh Lime Juice", "Fresh lemon juice", "Beverages", 50]
    ];

    const menuStmt = db.prepare(`
        INSERT INTO menu_items (name, description, category, price)
        SELECT ?, ?, ?, ?
        WHERE NOT EXISTS (
            SELECT 1 FROM menu_items WHERE name = ?
        )
    `);

    menuItems.forEach(item => {
        menuStmt.run([...item, item[0]]);
    });

    menuStmt.finalize();

    // SAMPLE INVENTORY ITEMS
    const inventoryItems = [
        ["Rice", 50, "kg", 10],
        ["Potato", 20, "kg", 5],
        ["Dosa Batter", 30, "kg", 5],
        ["Paneer", 15, "kg", 3],
        ["Lemon", 100, "pieces", 20]
    ];

    const stockStmt = db.prepare(`
        INSERT OR IGNORE INTO inventory
        (item_name, quantity, unit, minimum_stock)
        VALUES (?, ?, ?, ?)
    `);

    inventoryItems.forEach(item => {
        stockStmt.run(item);
    });

    stockStmt.finalize();

    // RECIPE INGREDIENT MAPPING
    const recipes = [
        ["Masala Dosa", "Potato", 0.15],
        ["Masala Dosa", "Dosa Batter", 0.20],
        ["Paneer Butter Masala", "Paneer", 0.20],
        ["Veg Biryani", "Rice", 0.15],
        ["Fresh Lime Juice", "Lemon", 1]
    ];

    const recipeStmt = db.prepare(`
        INSERT OR IGNORE INTO menu_ingredients
        (menu_item_id, inventory_id, quantity_required)
        SELECT m.id, i.id, ?
        FROM menu_items m, inventory i
        WHERE m.name = ? AND i.item_name = ?
    `);

    recipes.forEach(item => {
        recipeStmt.run(item[2], item[0], item[1]);
    });

    recipeStmt.finalize();
});

db.close(() => {
    console.log("Sample restaurant data added successfully!");
});