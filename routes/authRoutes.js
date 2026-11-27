
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { db } = require("../database/db");

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;

// ADMIN REGISTRATION
router.post("/register", (req, res) => {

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

    db.get("SELECT COUNT(*) AS count FROM admins", [], async (err, row) => {

        if (err) {
            return res.status(500).json({
                message: "Database error"
            });
        }

        // Allow only the first admin to register.
        if (row.count > 0) {
            return res.status(403).json({
                message: "Admin registration is closed"
            });
        }

        try {

            const hashedPassword = await bcrypt.hash(password, 10);

            db.run(
                `INSERT INTO admins (name, email, password)
                 VALUES (?, ?, ?)`,
                [name.trim(), email.trim().toLowerCase(), hashedPassword],
                function (insertError) {

                    if (insertError) {
                        return res.status(400).json({
                            message: "Registration failed. Email may already exist."
                        });
                    }

                    res.status(201).json({
                        message: "Admin registered successfully",
                        adminId: this.lastID
                    });

                }
            );

        } catch (error) {

            res.status(500).json({
                message: "Password processing failed"
            });

        }

    });

});


// ADMIN LOGIN
router.post("/login", (req, res) => {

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

    db.get(
        "SELECT * FROM admins WHERE email = ?",
        [email.trim().toLowerCase()],
        async (err, admin) => {

            if (err) {
                return res.status(500).json({
                    message: "Database error"
                });
            }

            if (!admin) {
                return res.status(401).json({
                    message: "Invalid email or password"
                });
            }

            try {

                const passwordMatch = await bcrypt.compare(
                    password,
                    admin.password
                );

                if (!passwordMatch) {
                    return res.status(401).json({
                        message: "Invalid email or password"
                    });
                }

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

                res.status(500).json({
                    message: "Login failed"
                });

            }

        }
    );

});

module.exports = router;
