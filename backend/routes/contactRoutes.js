const express = require("express");
const ContactMessage = require("../models/ContactMessage");

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const fieldLimits = {
    name: 100,
    email: 254,
    subject: 150,
    message: 5000
};

router.post("/", async (req, res, next) => {
    const { name, email, subject, message } = req.body || {};
    const fields = { name, email, subject, message };

    for (const [field, maxLength] of Object.entries(fieldLimits)) {
        if (typeof fields[field] !== "string" || !fields[field].trim()) {
            return res.status(400).json({ message: "Please complete all fields." });
        }

        if (fields[field].trim().length > maxLength) {
            return res.status(400).json({
                message: `${field} must be ${maxLength} characters or fewer.`
            });
        }
    }

    if (!emailPattern.test(email.trim())) {
        return res.status(400).json({ message: "Please enter a valid email address." });
    }

    try {
        await ContactMessage.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            subject: subject.trim(),
            message: message.trim()
        });

        res.status(201).json({ message: "Thanks! Your message has been sent." });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
