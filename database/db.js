
const { Pool } = require("pg");

// PostgreSQL connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL
        ? { rejectUnauthorized: false }
        : false
});

// Test database connection
pool.connect()
    .then(client => {
        console.log("PostgreSQL Database Connected Successfully!");
        client.release();
    })
    .catch(err => {
        console.error("PostgreSQL Connection Failed:", err.message);
    });

// Initialize database tables
async function initializeDatabase() {
    try {

        await pool.query(`
            CREATE TABLE IF NOT EXISTS menu_items (
                id SERIAL PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT,
                category TEXT NOT NULL,
                price REAL NOT NULL,
                available INTEGER DEFAULT 1
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS restaurant_tables (
                id SERIAL PRIMARY KEY,
                table_number INTEGER UNIQUE NOT NULL,
                capacity INTEGER NOT NULL,
                status TEXT DEFAULT 'Available'
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS orders (
                id SERIAL PRIMARY KEY,
                customer_name TEXT NOT NULL,
                total_amount REAL DEFAULT 0,
                status TEXT DEFAULT 'Pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Add table tracking to existing orders table.
        await pool.query(`
            ALTER TABLE orders
            ADD COLUMN IF NOT EXISTS table_id INTEGER
            REFERENCES restaurant_tables(id)
        `);

        // Store when the one-hour occupancy period expires.
        await pool.query(`
            ALTER TABLE orders
            ADD COLUMN IF NOT EXISTS occupied_until TIMESTAMP
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS order_items (
                id SERIAL PRIMARY KEY,
                order_id INTEGER NOT NULL REFERENCES orders(id),
                menu_item_id INTEGER NOT NULL REFERENCES menu_items(id),
                quantity INTEGER NOT NULL,
                price REAL NOT NULL
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS reservations (
                id SERIAL PRIMARY KEY,
                customer_name TEXT NOT NULL,
                phone TEXT,
                table_id INTEGER NOT NULL REFERENCES restaurant_tables(id),
                reservation_date TEXT NOT NULL,
                reservation_time TEXT NOT NULL,
                guests INTEGER NOT NULL,
                status TEXT DEFAULT 'Booked'
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS inventory (
                id SERIAL PRIMARY KEY,
                item_name TEXT NOT NULL UNIQUE,
                quantity REAL DEFAULT 0,
                unit TEXT NOT NULL,
                minimum_stock REAL DEFAULT 5
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS menu_ingredients (
                id SERIAL PRIMARY KEY,
                menu_item_id INTEGER NOT NULL REFERENCES menu_items(id),
                inventory_id INTEGER NOT NULL REFERENCES inventory(id),
                quantity_required REAL NOT NULL,
                UNIQUE(menu_item_id, inventory_id)
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS admins (
                id SERIAL PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Indexes for faster table availability checks.
        await pool.query(`
            CREATE INDEX IF NOT EXISTS idx_orders_table_occupancy
            ON orders(table_id, occupied_until)
        `);

        await pool.query(`
            CREATE INDEX IF NOT EXISTS idx_reservations_table_date
            ON reservations(table_id, reservation_date, status)
        `);

        // Insert 10 restaurant tables automatically.
        for (let i = 1; i <= 10; i++) {
            await pool.query(
                `INSERT INTO restaurant_tables
                 (table_number, capacity)
                 VALUES ($1, $2)
                 ON CONFLICT (table_number) DO NOTHING`,
                [i, 4]
            );
        }

        console.log("PostgreSQL tables created successfully!");

    } catch (error) {
        console.error("Database initialization failed:", error.message);
        throw error;
    }
}

module.exports = {
    db: pool,
    initializeDatabase
};
