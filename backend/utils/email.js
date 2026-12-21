const nodemailer = require("nodemailer");

const getMailer = () => {
    const requiredSettings = [
        "SMTP_HOST",
        "SMTP_PORT",
        "SMTP_USER",
        "SMTP_PASS",
        "MAIL_FROM"
    ];
    const configuredCount = requiredSettings.filter((key) => process.env[key]).length;

    if (configuredCount === 0) {
        return null;
    }
    if (configuredCount !== requiredSettings.length) {
        throw new Error("Email configuration is incomplete. Check the SMTP settings.");
    }

    const port = Number(process.env.SMTP_PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("SMTP_PORT must be a valid port number.");
    }

    return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: process.env.SMTP_SECURE === "true",
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        }
    });
};

const sendMessages = async (messages) => {
    const mailer = getMailer();
    if (!mailer) {
        return { sent: false, warning: "Email is not configured. Add SMTP settings to backend/.env." };
    }

    const results = await Promise.allSettled(
        messages.map((message) => mailer.sendMail({ from: process.env.MAIL_FROM, ...message }))
    );
    const failed = results.filter((result) => result.status === "rejected");
    if (failed.length) {
        failed.forEach((result) => console.error("Email notification failed:", result.reason.message));
        return { sent: false, warning: "The request was saved, but one or more email notifications failed." };
    }
    return { sent: true };
};

const runNotification = async (messages) => {
    try {
        return await sendMessages(messages);
    } catch (error) {
        console.error("Email notification setup failed:", error.message);
        return { sent: false, warning: "The request was saved, but email could not be sent. Check SMTP settings." };
    }
};

const notifyNewRequest = async (request, user) => {
    if (!process.env.ADMIN_NOTIFICATION_EMAIL) {
        return { sent: false, warning: "Set ADMIN_NOTIFICATION_EMAIL to enable request alerts." };
    }

    const summary = [
        `Client: ${user.fullName} (${user.email})`,
        `Category: ${request.category}`,
        `Estimated budget: ${request.estimatedBudget}`,
        `Timeline: ${request.timeline}`,
        `Details: ${request.details}`
    ].join("\n");

    return runNotification([
        {
            to: user.email,
            subject: "We received your LEER TECH service request",
            text: `Hello ${user.fullName},\n\nYour service request has been received and is pending review.\n\n${summary}`
        },
        {
            to: process.env.ADMIN_NOTIFICATION_EMAIL,
            subject: `New service request: ${request.category}`,
            text: summary
        }
    ]);
};

const notifyStatusChange = async (request, user, changes) => {
    const updates = [];
    if (changes.statusChanged) {
        updates.push(`Project status: ${request.status}`);
    }
    if (changes.costChanged && request.cost !== null) {
        updates.push(`Estimated cost: ${request.cost}`);
    }
    if (changes.costChanged && request.cost === null) {
        updates.push("The estimated cost was cleared.");
    }
    if (changes.invoiceStatusChanged) {
        updates.push(`Invoice/estimate status: ${request.invoiceStatus}`);
    }
    if (typeof changes.note === "string" && changes.note.trim()) {
        updates.push(`Note: ${changes.note.trim()}`);
    }

    return runNotification([{
        to: user.email,
        subject: `An update to your LEER TECH ${request.category} request`,
        text: `Hello ${user.fullName},\n\nThere is an update to your service request:\n${updates.join("\n")}`
    }]);
};

module.exports = { notifyNewRequest, notifyStatusChange };
