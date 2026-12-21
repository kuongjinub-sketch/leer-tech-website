const categories = ["Web App", "Mobile App", "UI/UX", "Maintenance"];
const statuses = ["Pending", "Approved", "In Progress", "Completed", "Declined"];
const invoiceStatuses = ["Not issued", "Estimate sent", "Invoice sent", "Paid"];

const isNonEmptyText = (value, maxLength) =>
    typeof value === "string" && value.trim().length > 0 && value.trim().length <= maxLength;

const validateServiceRequest = (body) => {
    const { category, estimatedBudget, timeline, details } = body || {};
    if (!categories.includes(category)
        || !isNonEmptyText(estimatedBudget, 100)
        || !isNonEmptyText(timeline, 100)
        || !isNonEmptyText(details, 5000)) {
        return "Provide a valid category, budget, timeline, and project description.";
    }
    return null;
};

const validateAdminUpdate = (body) => {
    const { status, cost, invoiceStatus, note } = body || {};
    const hasStatus = Object.prototype.hasOwnProperty.call(body || {}, "status");
    const hasCost = Object.prototype.hasOwnProperty.call(body || {}, "cost");
    const hasInvoiceStatus = Object.prototype.hasOwnProperty.call(body || {}, "invoiceStatus");

    if ((!hasStatus && !hasCost && !hasInvoiceStatus)
        || (hasStatus && !statuses.includes(status))
        || (hasInvoiceStatus && !invoiceStatuses.includes(invoiceStatus))) {
        return "Provide a valid project status, cost, or invoice status.";
    }
    if (hasCost && cost !== null && cost !== "" &&
        (typeof cost !== "number" || !Number.isFinite(cost) || cost < 0 || cost > 1000000000)) {
        return "Cost must be a non-negative number.";
    }
    if (note !== undefined && (typeof note !== "string" || note.trim().length > 1000)) {
        return "Status notes must be 1,000 characters or fewer.";
    }
    return null;
};

module.exports = {
    categories,
    statuses,
    validateServiceRequest,
    validateAdminUpdate
};
