
const jwt = require("jsonwebtoken");

function verifyAdmin(req, res, next) {

    // Get the token from the request header
    const authHeader = req.headers.authorization;

    const token = authHeader && authHeader.split(" ")[1];

    // Check whether token exists
    if (!token) {
        return res.status(401).json({
            message: "Access denied. Please login first."
        });
    }

    // Verify the token
    try {

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Store admin information in request
        req.admin = decoded;

        // Allow the request to continue
        next();

    } catch (error) {

        return res.status(401).json({
            message: "Invalid or expired token. Please login again."
        });

    }
}

module.exports = verifyAdmin;
