const jwt = require("jsonwebtoken");
const User = require("../config/User");

const requireAuth = async (req, res, next) => {
    const authorization = req.get("authorization") || "";
    const parts = authorization.split(" ");
    const [scheme, token] = parts;

    if (parts.length !== 2 || scheme !== "Bearer" || !token) {
        return res.status(401).json({ message: "Please log in to continue." });
    }

    if (!process.env.JWT_SECRET) {
        return next(new Error("JWT_SECRET is not configured."));
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"]
        });
        if (!payload || typeof payload !== "object" || typeof payload.id !== "string") {
            return res.status(401).json({ message: "Your session is invalid. Please log in again." });
        }

        const user = await User.findById(payload.id).select("-password");
        if (!user) {
            return res.status(401).json({ message: "Your account could not be found." });
        }

        req.user = user;
        next();
    } catch (error) {
        if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
            return res.status(401).json({ message: "Your session is invalid or expired. Please log in again." });
        }
        next(error);
    }
};

const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({ message: "Administrator access is required." });
    }
    if (req.user.mustChangePassword) {
        return res.status(403).json({
            code: "PASSWORD_CHANGE_REQUIRED",
            message: "Change your temporary password before using the admin dashboard."
        });
    }
    next();
};

module.exports = { requireAuth, requireAdmin };
