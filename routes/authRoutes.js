
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { db } = require("../database/db");

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;

// ==========================================
// ADMIN REGISTRATION
// ==========================================

router.post("/register", async (req, res) => {

    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({
            message: "Please enter all required details"
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            message: "Password must contain at least 8 characters"
        });
    }

    if (!JWT_SECRET) {
        return res.status(500).json({
            message: "JWT secret is not configured"
        });
    }

    try {

        // Check whether an admin already exists
        const result = await db.query(
            "SELECT COUNT(*) AS count FROM admins"
        );

        if (Number(result.rows[0].count) > 0) {
            return res.status(403).json({
                message: "Admin registration is closed"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert admin
        const insertResult = await db.query(
            `INSERT INTO admins (name, email, password)
             VALUES ($1, $2, $3)
             RETURNING id`,
            [
                name.trim(),
                email.trim().toLowerCase(),
                hashedPassword
            ]
        );

        res.status(201).json({
            message: "Admin registered successfully",
            adminId: insertResult.rows[0].id
        });

    } catch (error) {

        console.error("Registration error:", error.message);

        res.status(400).json({
            message: "Registration failed. Email may already exist."
        });

    }

});


// ==========================================
// ADMIN LOGIN
// ==========================================

router.post("/login", async (req, res) => {

    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: "Please enter email and password"
        });
    }

    if (!JWT_SECRET) {
        return res.status(500).json({
            message: "JWT secret is not configured"
        });
    }

    try {

        // Find admin by email
        const result = await db.query(
            "SELECT * FROM admins WHERE email = $1",
            [email.trim().toLowerCase()]
        );

        const admin = result.rows[0];

        if (!admin) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Compare password
        const passwordMatch = await bcrypt.compare(
            password,
            admin.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                id: admin.id,
                email: admin.email
            },
            JWT_SECRET,
            { expiresIn: "1h" }
        );

        res.json({
            message: "Login successful",
            token,
            admin: {
                id: admin.id,
                name: admin.name,
                email: admin.email
            }
        });

    } catch (error) {

        console.error("Login error:", error.message);

        res.status(500).json({
            message: "Login failed"
        });

    }

});

module.exports = router;
