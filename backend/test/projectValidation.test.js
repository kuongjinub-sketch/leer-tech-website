const test = require("node:test");
const assert = require("node:assert/strict");
const {
    validateServiceRequest,
    validateAdminUpdate
} = require("../utils/projectValidation");

test("service requests require a supported category and bounded non-empty fields", () => {
    const request = {
        category: "Web App",
        estimatedBudget: "1,000 - 5,000",
        timeline: "6 weeks",
        details: "Build a booking application."
    };

    assert.equal(validateServiceRequest(request), null);
    assert.match(validateServiceRequest({ ...request, category: "Other" }), /valid category/);
    assert.match(validateServiceRequest({ ...request, details: "  " }), /project description/);
    assert.match(validateServiceRequest({ ...request, timeline: "x".repeat(101) }), /valid category/);
});

test("admin updates allow clearing cost but reject invalid status and cost values", () => {
    assert.equal(validateAdminUpdate({ status: "In Progress", cost: 0 }), null);
    assert.equal(validateAdminUpdate({ cost: null }), null);
    assert.equal(validateAdminUpdate({ invoiceStatus: "Estimate sent" }), null);
    assert.match(validateAdminUpdate({ status: "Unknown" }), /valid project status/);
    assert.match(validateAdminUpdate({ cost: -1 }), /non-negative/);
    assert.match(validateAdminUpdate({ cost: Number.POSITIVE_INFINITY }), /non-negative/);
    assert.match(validateAdminUpdate({}), /valid project status/);
});
