const mongoose = require("mongoose");

const attachmentSchema = new mongoose.Schema(
    {
        id: { type: String, required: true },
        storageName: { type: String, required: true },
        originalName: { type: String, required: true },
        mimeType: { type: String, required: true },
        size: { type: Number, required: true }
    },
    { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
    {
        status: {
            type: String,
            enum: ["Pending", "Approved", "In Progress", "Completed", "Declined"],
            required: true
        },
        note: { type: String, trim: true, maxlength: 1000, default: "" },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        createdAt: { type: Date, default: Date.now }
    },
    { _id: false }
);

const serviceRequestSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        category: {
            type: String,
            enum: ["Web App", "Mobile App", "UI/UX", "Maintenance"],
            required: true
        },
        estimatedBudget: { type: String, required: true, trim: true, maxlength: 100 },
        timeline: { type: String, required: true, trim: true, maxlength: 100 },
        details: { type: String, required: true, trim: true, maxlength: 5000 },
        status: {
            type: String,
            enum: ["Pending", "Approved", "In Progress", "Completed", "Declined"],
            default: "Pending"
        },
        cost: { type: Number, min: 0, default: null },
        invoiceStatus: {
            type: String,
            enum: ["Not issued", "Estimate sent", "Invoice sent", "Paid"],
            default: "Not issued"
        },
        attachments: { type: [attachmentSchema], default: [] },
        statusHistory: { type: [statusHistorySchema], default: [] }
    },
    { timestamps: true }
);

module.exports = mongoose.model("ServiceRequest", serviceRequestSchema);
