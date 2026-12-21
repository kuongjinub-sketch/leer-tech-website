
const User = require("./User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const registerUser = async (req, res) => {
    try {
        const { fullName, email, password } = req.body || {};
        const normalizedName = typeof fullName === "string" ? fullName.trim() : "";
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

        if (!normalizedName || !normalizedEmail || typeof password !== "string" || !password) {
            return res.status(400).json({
                message: "Please fill in all fields."
            });
        }

        if (normalizedName.length > 100 || normalizedEmail.length > 254 || !emailPattern.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Enter a valid name and email address."
            });
        }

        if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                message: "Password must be at least 8 characters and no more than 72 UTF-8 bytes."
            });
        }

        const existingUser = await User.findOne({ email: normalizedEmail });

        if (existingUser) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            fullName: normalizedName,
            email: normalizedEmail,
            password: hashedPassword
        });

        res.status(201).json({
            message: "Account created successfully!",
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                role: user.role,
                mustChangePassword: user.mustChangePassword
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "Email is already registered." });
        }
        throw error;
    }
};

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (Buffer.byteLength(password, "utf8") > 72 || !user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured.");
        }

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Login successful!",
            token,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                role: user.role,
                mustChangePassword: user.mustChangePassword
            }
        });

    } catch (error) {
        throw error;
    }
};

const changePassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== "string"
        || typeof newPassword !== "string"
        || newPassword.length < 8
        || Buffer.byteLength(newPassword, "utf8") > 72) {
        return res.status(400).json({
            message: "Enter your current password and a new password of at least 8 characters (up to 72 UTF-8 bytes)."
        });
    }

    const user = await User.findById(req.user._id);
    if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
        return res.status(401).json({ message: "Current password is incorrect." });
    }
    if (await bcrypt.compare(newPassword, user.password)) {
        return res.status(400).json({ message: "Choose a new password different from your temporary password." });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.mustChangePassword = false;
    await user.save();

    res.json({
        message: "Password changed successfully.",
        user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            mustChangePassword: user.mustChangePassword
        }
    });
};

module.exports = {
    registerUser,
    loginUser,
    changePassword
};
