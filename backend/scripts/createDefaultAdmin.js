const crypto = require("crypto");
const path = require("path");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const User = require("../config/User");
const connectDB = require("../config/db");

dotenv.config({ path: path.join(__dirname, "..", ".env") });

const email = (process.argv[2] || "").trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error("Usage: npm run create-default-admin -- admin@example.com");
    process.exit(1);
}
if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET must be set in backend/.env before creating an admin.");
    process.exit(1);
}

const createDefaultAdmin = async () => {
    await connectDB();
    try {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            throw new Error("An account already uses that email. No account or password was changed.");
        }

        const temporaryPassword = crypto.randomBytes(24).toString("base64url");
        const passwordHash = await bcrypt.hash(temporaryPassword, 12);
        await User.create({
            fullName: "LEER TECH Administrator",
            email,
            password: passwordHash,
            role: "admin",
            mustChangePassword: true
        });

        console.log("Admin account created. Save this one-time password; it will not be shown again.");
        console.log(`Email: ${email}`);
        console.log(`Temporary password: ${temporaryPassword}`);
        console.log(`Open http://127.0.0.1:5500/admin.html and change it immediately.`);
    } finally {
        await mongoose.disconnect();
    }
};

createDefaultAdmin().catch((error) => {
    console.error("Could not create the default admin:", error.message);
    process.exitCode = 1;
});
