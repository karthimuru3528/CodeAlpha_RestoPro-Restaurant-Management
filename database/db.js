
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

// Create database connection
const dbPath = path.join(__dirname, "restaurant.db");

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error("Database connection failed:", err.message);
    } else {
        console.log("SQLite Database Connected Successfully!");
    }
});

// Enable foreign keys
db.run("PRAGMA foreign_keys = ON");

// Create database tables
function initializeDatabase() {

    db.serialize(() => {

        // 1. Menu Items
        db.run(`
            CREATE TABLE IF NOT EXISTS menu_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                description TEXT,
                category TEXT NOT NULL,
                price REAL NOT NULL,
                available INTEGER DEFAULT 1
            )
        `);

        // 2. Restaurant Tables
        db.run(`
            CREATE TABLE IF NOT EXISTS restaurant_tables (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                table_number INTEGER UNIQUE NOT NULL,
                capacity INTEGER NOT NULL,
                status TEXT DEFAULT 'Available'
            )
        `);

        // 3. Orders
        db.run(`
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_name TEXT NOT NULL,
                total_amount REAL DEFAULT 0,
                status TEXT DEFAULT 'Pending',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // 4. Order Items
        db.run(`
            CREATE TABLE IF NOT EXISTS order_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_id INTEGER NOT NULL,
                menu_item_id INTEGER NOT NULL,
                quantity INTEGER NOT NULL,
                price REAL NOT NULL,
                FOREIGN KEY (order_id) REFERENCES orders(id),
                FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
            )
        `);

        // 5. Reservations
        db.run(`
            CREATE TABLE IF NOT EXISTS reservations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_name TEXT NOT NULL,
                phone TEXT,
                table_id INTEGER NOT NULL,
                reservation_date TEXT NOT NULL,
                reservation_time TEXT NOT NULL,
                guests INTEGER NOT NULL,
                status TEXT DEFAULT 'Booked',
                FOREIGN KEY (table_id) REFERENCES restaurant_tables(id)
            )
        `);

        // 6. Inventory
        db.run(`
            CREATE TABLE IF NOT EXISTS inventory (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                item_name TEXT NOT NULL UNIQUE,
                quantity REAL DEFAULT 0,
                unit TEXT NOT NULL,
                minimum_stock REAL DEFAULT 5
            )
        `);

        // 7. Recipe ingredients
        // Connect menu items with required ingredients
        db.run(`
            CREATE TABLE IF NOT EXISTS menu_ingredients (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                menu_item_id INTEGER NOT NULL,
                inventory_id INTEGER NOT NULL,
                quantity_required REAL NOT NULL,
                FOREIGN KEY (menu_item_id) REFERENCES menu_items(id),
                FOREIGN KEY (inventory_id) REFERENCES inventory(id),
                UNIQUE(menu_item_id, inventory_id)
            )
        `);
        // 8. Admin users
       db.run(`
            CREATE TABLE IF NOT EXISTS admins (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Insert 10 restaurant tables automatically
        const insertTable = db.prepare(`
            INSERT OR IGNORE INTO restaurant_tables
            (table_number, capacity)
            VALUES (?, ?)
        `);

        for (let i = 1; i <= 10; i++) {
            insertTable.run(i, 4);
        }

        insertTable.finalize();

        console.log("Restaurant database tables created successfully!");
    });
}

module.exports = { db, initializeDatabase };