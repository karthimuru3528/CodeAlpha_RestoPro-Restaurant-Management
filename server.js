
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { initializeDatabase } = require("./database/db");

// Import routes
const menuRoutes = require("./routes/menuRoutes");
const orderRoutes = require("./routes/orderRoutes");
const tableRoutes = require("./routes/tableRoutes");
const reservationRoutes = require("./routes/reservationRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const authRoutes = require("./routes/authRoutes");
const reportsRoutes = require("./routes/reportsRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend files
app.use(express.static("public"));

// Home route
app.get("/", (req, res) => {
    res.send("Restaurant Management System API is running!");
});

// Test route
app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "Restaurant Management Backend Connected Successfully!"
    });
});

// Import authentication middleware
const verifyAdmin = require("./middleware/authMiddleware");

// Connect API routes

// Authentication routes remain public
app.use("/api/auth", authRoutes);

// Protected restaurant routes
app.use("/api/menu", verifyAdmin, menuRoutes);
app.use("/api/orders", verifyAdmin, orderRoutes);
app.use("/api/tables", verifyAdmin, tableRoutes);
app.use("/api/reservations", verifyAdmin, reservationRoutes);
app.use("/api/inventory", verifyAdmin, inventoryRoutes);
app.use("/api/reports", verifyAdmin, reportsRoutes);
// Initialize database
initializeDatabase();

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
