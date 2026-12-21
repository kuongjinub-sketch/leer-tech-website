const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const mongoose = require("mongoose");
const ServiceRequest = require("../models/ServiceRequest");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { upload, uploadDirectory } = require("../middleware/upload");
const { notifyNewRequest, notifyStatusChange } = require("../utils/email");
const { validateServiceRequest, validateAdminUpdate } = require("../utils/projectValidation");

const router = express.Router();

const removeUploadedFiles = async (files) => {
    await Promise.all((files || []).map((file) => fs.unlink(file.path).catch((error) => {
        if (error.code !== "ENOENT") {
            throw error;
        }
    })));
};

const hideStorageNames = (serviceRequest) => {
    const output = serviceRequest.toObject ? serviceRequest.toObject() : serviceRequest;
    output.attachments = (output.attachments || []).map(({ storageName, ...attachment }) => attachment);
    return output;
};

router.post("/", requireAuth, upload.array("attachments", 5), async (req, res, next) => {
    const files = req.files || [];
    try {
        const { category, estimatedBudget, timeline, details } = req.body || {};
        const validationError = validateServiceRequest(req.body);
        if (validationError) {
            await removeUploadedFiles(files);
            return res.status(400).json({ message: validationError });
        }

        const serviceRequest = await ServiceRequest.create({
            user: req.user._id,
            category,
            estimatedBudget: estimatedBudget.trim(),
            timeline: timeline.trim(),
            details: details.trim(),
            attachments: files.map((file) => ({
                id: crypto.randomUUID(),
                storageName: path.basename(file.filename),
                originalName: path.basename(file.originalname),
                mimeType: file.mimetype,
                size: file.size
            })),
            statusHistory: [{ status: "Pending", updatedBy: req.user._id }]
        });

        const notification = await notifyNewRequest(serviceRequest, req.user);
        if (!notification.sent) {
            console.warn("Service request email notification:", notification.warning);
        }

        return res.status(201).json({
            message: "Your service request was submitted.",
            request: hideStorageNames(serviceRequest),
            notification
        });
    } catch (error) {
        await removeUploadedFiles(files);
        next(error);
    }
});

router.get("/mine", requireAuth, async (req, res) => {
    const requests = await ServiceRequest.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .select("-attachments.storageName")
        .lean();
    res.json({ requests });
});

router.get("/:id/attachments/:attachmentId", requireAuth, async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ message: "Service request not found." });
        }
        const serviceRequest = await ServiceRequest.findById(req.params.id);
        if (!serviceRequest) {
            return res.status(404).json({ message: "Service request not found." });
        }
        if (req.user.role !== "admin" && String(serviceRequest.user) !== String(req.user._id)) {
            return res.status(403).json({ message: "You cannot access this attachment." });
        }

        const attachment = serviceRequest.attachments.find((item) => item.id === req.params.attachmentId);
        if (!attachment) {
            return res.status(404).json({ message: "Attachment not found." });
        }

        return res.download(
            path.join(uploadDirectory, path.basename(attachment.storageName)),
            attachment.originalName,
            (error) => {
                if (error && !res.headersSent) {
                    next(error);
                }
            }
        );
    } catch (error) {
        next(error);
    }
});

router.get("/admin", requireAuth, requireAdmin, async (req, res) => {
    const requests = await ServiceRequest.find()
        .populate("user", "fullName email")
        .sort({ createdAt: -1 })
        .select("-attachments.storageName")
        .lean();
    res.json({ requests });
});

router.patch("/admin/:id", requireAuth, requireAdmin, async (req, res, next) => {
    try {
        const { status, cost, invoiceStatus, note } = req.body || {};
        const hasStatus = Object.prototype.hasOwnProperty.call(req.body || {}, "status");
        const hasCost = Object.prototype.hasOwnProperty.call(req.body || {}, "cost");
        const hasInvoiceStatus = Object.prototype.hasOwnProperty.call(req.body || {}, "invoiceStatus");
        const validationError = validateAdminUpdate(req.body);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ message: "Service request not found." });
        }
        const serviceRequest = await ServiceRequest.findById(req.params.id).populate("user", "fullName email");
        if (!serviceRequest) {
            return res.status(404).json({ message: "Service request not found." });
        }

        const statusChanged = hasStatus && status !== serviceRequest.status;
        const costChanged = hasCost && (cost === "" ? null : cost) !== serviceRequest.cost;
        const invoiceStatusChanged = hasInvoiceStatus && invoiceStatus !== serviceRequest.invoiceStatus;
        if (hasStatus) {
            serviceRequest.status = status;
        }
        if (hasCost) {
            serviceRequest.cost = cost === "" ? null : cost;
        }
        if (hasInvoiceStatus) {
            serviceRequest.invoiceStatus = invoiceStatus;
        }
        if (statusChanged) {
            serviceRequest.statusHistory.push({
                status,
                note: typeof note === "string" ? note.trim() : "",
                updatedBy: req.user._id
            });
        }

        await serviceRequest.save();
        let notification = { sent: true };
        if (statusChanged || costChanged || invoiceStatusChanged) {
            notification = await notifyStatusChange(serviceRequest, serviceRequest.user, {
                statusChanged,
                costChanged,
                invoiceStatusChanged,
                note
            });
            if (!notification.sent) {
                console.warn("Service request update email notification:", notification.warning);
            }
        }

        res.json({
            message: "Service request updated.",
            request: hideStorageNames(serviceRequest),
            notification
        });
    } catch (error) {
        next(error);
    }
});

router.delete("/admin/:id", requireAuth, requireAdmin, async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ message: "Service request not found." });
        }
        const serviceRequest = await ServiceRequest.findByIdAndDelete(req.params.id);
        if (!serviceRequest) {
            return res.status(404).json({ message: "Service request not found." });
        }

        let warning;
        try {
            await removeUploadedFiles(
                serviceRequest.attachments.map((file) => ({
                    path: path.join(uploadDirectory, path.basename(file.storageName))
                }))
            );
        } catch (error) {
            console.error("Could not remove all service request attachments:", error.message);
            warning = "The request was deleted, but one or more uploaded files could not be removed.";
        }

        res.json({ message: "Service request deleted.", warning });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
