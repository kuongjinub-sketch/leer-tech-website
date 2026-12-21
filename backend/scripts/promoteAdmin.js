const path = require("path");
const readline = require("readline/promises");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const User = require("../config/User");
const connectDB = require("../config/db");

dotenv.config({ path: path.join(__dirname, "..", ".env") });

const email = process.argv[2] && process.argv[2].trim().toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error("Usage: npm run promote-admin -- user@example.com");
    process.exit(1);
}

const main = async () => {
    const prompt = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    try {
        await connectDB();
        const user = await User.findOne({ email });
        if (!user) {
            throw new Error("No account found for that email. Register the account first.");
        }
        if (user.role === "admin") {
            console.log("That account is already an administrator.");
            return;
        }

        const confirmation = await prompt.question(
            `Promote ${user.email} to administrator? Type PROMOTE to confirm: `
        );
        if (confirmation !== "PROMOTE") {
            console.log("Promotion cancelled.");
            return;
        }

        user.role = "admin";
        await user.save();
        console.log("Administrator role granted.");
    } finally {
        prompt.close();
        await mongoose.disconnect();
    }
};

main().catch((error) => {
    console.error("Could not promote administrator:", error.message);
    process.exitCode = 1;
});
