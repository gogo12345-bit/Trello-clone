
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "secret12436t2849";

function authMiddleware(req, res, next) {
    const token = req.headers.authorization;

    if (!token) {
        return res.status(401).json({
            msg: "Token missing"
        });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);

        req.id = decoded.id;
        req.username = decoded.username;

        next();
    }
    catch (err) {
        return res.status(403).json({
            msg: "Invalid or expired token"
        });
    }
}

module.exports = { authMiddleware, JWT_SECRET };
