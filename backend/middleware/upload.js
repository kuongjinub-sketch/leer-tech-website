const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const uploadDirectory = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadDirectory, { recursive: true });

const acceptedTypes = new Map([
    [".pdf", ["application/pdf"]],
    [".png", ["image/png"]],
    [".jpg", ["image/jpeg"]],
    [".jpeg", ["image/jpeg"]],
    [".txt", ["text/plain"]],
    [".doc", ["application/msword"]],
    [".docx", ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"]]
]);

const storage = multer.diskStorage({
    destination: uploadDirectory,
    filename: (req, file, callback) => {
        callback(null, `${crypto.randomUUID()}${path.extname(path.basename(file.originalname)).toLowerCase()}`);
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 5,
        fields: 10,
        fieldNameSize: 100,
        fieldSize: 10 * 1024
    },
    fileFilter: (req, file, callback) => {
        const extension = path.extname(path.basename(file.originalname)).toLowerCase();
        const mimeTypes = acceptedTypes.get(extension);
        if (!mimeTypes || !mimeTypes.includes(file.mimetype)) {
            return callback(new Error("Unsupported file type."));
        }
        callback(null, true);
    }
});

module.exports = { upload, uploadDirectory };
