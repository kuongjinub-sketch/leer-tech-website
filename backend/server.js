
const express = require("express");
const path = require("path");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("./config/db");
const contactRoutes = require("./routes/contactRoutes");
const authRoutes = require("./routes/authRoutes");
const projectRoutes = require("./routes/projectRoutes");
const multer = require("multer");

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = process.env.PORT || 3000;
const allowedOrigins = (process.env.CORS_ORIGINS ||
    "http://127.0.0.1:5500,http://localhost:5500")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "10kb" }));
app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/contact", contactRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);

app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        return res.status(status).json({ message: error.message });
    }

    if (error.message === "Unsupported file type.") {
        return res.status(400).json({ message: error.message });
    }

    console.error("Request failed:", error.message);
    res.status(500).json({ message: "The request could not be completed." });
});

const startServer = async () => {
    await connectDB();
    app.listen(PORT, () => {
        console.log(`LEER TECH server running at http://localhost:${PORT}`);
    });
};

startServer().catch((error) => {
    console.error("Backend startup failed:", error.message);
    process.exit(1);
});
