// =============================================================================
// LEER TECH - MODERN ADMIN CONSOLE CONTROLLER
// =============================================================================

const tokenKey = "leerTechToken";
const API_BASE_URL = "http://localhost:3000/api";

// App State
let allRequests = [];
let currentUser = null;
let autoRefreshTimer = null;
let countdownTimer = null;
let secondsUntilRefresh = 60;
let refreshIntervalSeconds = 60;

// DOM Elements - Panels
const loginPanel = document.querySelector("#admin-login-panel");
const passwordPanel = document.querySelector("#admin-password-panel");
const dashboard = document.querySelector("#admin-dashboard");

// DOM Elements - Forms & Feedback
const loginForm = document.querySelector("#admin-login-form");
const passwordForm = document.querySelector("#admin-password-form");
const loginFeedback = document.querySelector("#admin-feedback");
const passwordFeedback = document.querySelector("#password-feedback");

// DOM Elements - Navigation & Sidebar
const sidebar = document.querySelector("#admin-sidebar");
const mobileMenuBtn = document.querySelector("#mobile-menu-btn");
const sidebarCloseBtn = document.querySelector("#sidebar-close-btn");
const navButtons = document.querySelectorAll(".sidebar-nav-btn[data-view]");
const viewSections = document.querySelectorAll(".view-section");
const topbarCurrentView = document.querySelector("#topbar-current-view");
const sidebarRequestCount = document.querySelector("#sidebar-request-count");

// DOM Elements - User snippet
const sidebarUserAvatar = document.querySelector("#sidebar-user-avatar");
const sidebarUserName = document.querySelector("#sidebar-user-name");
const sidebarLogoutBtn = document.querySelector("#sidebar-logout-btn");

// DOM Elements - Table & Filter controls
const requestsTableBody = document.querySelector("#admin-requests-table-body");
const searchInput = document.querySelector("#requests-search-input");
const filterStatusSelect = document.querySelector("#filter-status-select");
const filterInvoiceSelect = document.querySelector("#filter-invoice-select");
const sortRequestsSelect = document.querySelector("#sort-requests-select");
const tableStatsCounter = document.querySelector("#table-stats-counter");
const refreshDashboardBtn = document.querySelector("#refresh-dashboard-btn");
const exportCsvBtn = document.querySelector("#export-csv-btn");

// DOM Elements - Overview KPIs
const kpiTotalRequests = document.querySelector("#kpi-total-requests");
const kpiPendingRequests = document.querySelector("#kpi-pending-requests");
const kpiInprogressRequests = document.querySelector("#kpi-inprogress-requests");
const kpiCompletedRequests = document.querySelector("#kpi-completed-requests");
const kpiPipelineValue = document.querySelector("#kpi-pipeline-value");
const overviewRecentList = document.querySelector("#overview-recent-list");
const overviewCategoryList = document.querySelector("#overview-category-list");
const overviewViewAllBtn = document.querySelector("#overview-view-all-btn");

// DOM Elements - Metric Card Clicks
const metricCardTotal = document.querySelector("#metric-card-total");
const metricCardPending = document.querySelector("#metric-card-pending");
const metricCardInprogress = document.querySelector("#metric-card-inprogress");
const metricCardCompleted = document.querySelector("#metric-card-completed");

// DOM Elements - System Status & Diagnostics
const systemStatusBadge = document.querySelector("#system-status-badge");
const systemStatusText = document.querySelector("#system-status-text");
const diagStatus = document.querySelector("#diag-status");
const diagLatency = document.querySelector("#diag-latency");
const btnRunDiagnostics = document.querySelector("#btn-run-diagnostics");

// DOM Elements - Settings
const settingsProfileName = document.querySelector("#settings-profile-name");
const settingsProfileEmail = document.querySelector("#settings-profile-email");
const settingsProfileId = document.querySelector("#settings-profile-id");
const settingsPasswordForm = document.querySelector("#settings-password-form");
const prefAutoRefresh = document.querySelector("#pref-auto-refresh");
const autoRefreshTimerBadge = document.querySelector("#auto-refresh-timer-badge");
const prefDefaultView = document.querySelector("#pref-default-view");

// DOM Elements - Modal
const modal = document.querySelector("#request-details-modal");
const modalBody = document.querySelector("#modal-content-body");
const modalCloseBtn = document.querySelector("#modal-close-btn");
const modalDismissBtn = document.querySelector("#modal-dismiss-btn");

// Toast Notifications Container
const toastContainer = document.querySelector("#toast-container");

const statusOptions = ["Pending", "Approved", "In Progress", "Completed", "Declined"];
const invoiceOptions = ["Not issued", "Estimate sent", "Invoice sent", "Paid"];

// -----------------------------------------------------------------------------
// HELPERS & UTILITIES
// -----------------------------------------------------------------------------
const token = () => localStorage.getItem(tokenKey);

const showToast = (message, type = "info") => {
    if (!toastContainer) return;
    const toast = document.createElement("div");
    toast.className = `toast-item toast-${type}`;
    
    let iconSvg = "ℹ️";
    if (type === "success") iconSvg = "✓";
    if (type === "error") iconSvg = "✕";
    
    toast.innerHTML = `<span><strong>${iconSvg}</strong></span> <span>${escapeHtml(message)}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateX(100%)";
        toast.style.transition = "all 0.3s ease";
        setTimeout(() => toast.remove(), 300);
    }, 4000);
};

const escapeHtml = (str) => {
    if (str === null || str === undefined) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
};

const formatCurrency = (val) => {
    if (val === null || val === undefined || val === "" || isNaN(val)) return "—";
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(val);
};

const formatFileSize = (bytes) => {
    if (!bytes || bytes <= 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
};

const getInitials = (name) => {
    if (!name) return "AD";
    const parts = name.trim().split(" ");
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const api = async (url, options = {}) => {
    const headers = new Headers(options.headers || {});
    if (token()) {
        headers.set("Authorization", `Bearer ${token()}`);
    }
    if (options.body && !(options.body instanceof FormData)) {
        headers.set("Content-Type", "application/json");
    }
    const response = await fetch(`${API_BASE_URL}${url}`, { ...options, headers });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
        const message = payload.message || `Request failed with status ${response.status}`;
        throw new Error(message);
    }
    return payload;
};

// -----------------------------------------------------------------------------
// NAVIGATION & VIEW SWITCHING
// -----------------------------------------------------------------------------
const switchView = (viewName) => {
    navButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.view === viewName);
    });

    viewSections.forEach((section) => {
        section.classList.toggle("active", section.id === `view-${viewName}`);
    });

    if (topbarCurrentView) {
        if (viewName === "overview") topbarCurrentView.textContent = "Executive Overview";
        if (viewName === "requests") topbarCurrentView.textContent = "Service Requests";
        if (viewName === "settings") topbarCurrentView.textContent = "Settings & Security";
    }

    if (sidebar.classList.contains("mobile-open")) {
        sidebar.classList.remove("mobile-open");
    }
};

navButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
});

if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener("click", () => {
        sidebar.classList.toggle("mobile-open");
    });
}

if (sidebarCloseBtn) {
    sidebarCloseBtn.addEventListener("click", () => {
        sidebar.classList.remove("mobile-open");
    });
}

// -----------------------------------------------------------------------------
// KPI CLICKS (FILTERING SHORTCUTS)
// -----------------------------------------------------------------------------
const filterByStatusShortcut = (status) => {
    switchView("requests");
    if (filterStatusSelect) {
        filterStatusSelect.value = status;
        renderTable();
    }
};

if (metricCardTotal) metricCardTotal.addEventListener("click", () => filterByStatusShortcut("All"));
if (metricCardPending) metricCardPending.addEventListener("click", () => filterByStatusShortcut("Pending"));
if (metricCardInprogress) metricCardInprogress.addEventListener("click", () => filterByStatusShortcut("In Progress"));
if (metricCardCompleted) metricCardCompleted.addEventListener("click", () => filterByStatusShortcut("Completed"));
if (overviewViewAllBtn) overviewViewAllBtn.addEventListener("click", () => filterByStatusShortcut("All"));

// -----------------------------------------------------------------------------
// AUTHENTICATION FLOW
// -----------------------------------------------------------------------------
const showLogin = () => {
    loginPanel.hidden = false;
    passwordPanel.hidden = true;
    dashboard.hidden = true;
    clearInterval(autoRefreshTimer);
    clearInterval(countdownTimer);
};

const showPasswordChange = () => {
    loginPanel.hidden = true;
    passwordPanel.hidden = false;
    dashboard.hidden = true;
};

const showDashboard = (user) => {
    currentUser = user;
    loginPanel.hidden = true;
    passwordPanel.hidden = true;
    dashboard.hidden = false;

    // Update user info
    if (sidebarUserName) sidebarUserName.textContent = user.fullName;
    if (sidebarUserAvatar) sidebarUserAvatar.textContent = getInitials(user.fullName);
    if (settingsProfileName) settingsProfileName.textContent = user.fullName;
    if (settingsProfileEmail) settingsProfileEmail.textContent = user.email;
    if (settingsProfileId) settingsProfileId.textContent = user.id || "admin_auth";

    // Set startup view preference
    const preferredView = localStorage.getItem("leerTech_prefView") || "overview";
    if (prefDefaultView) prefDefaultView.value = preferredView;
    switchView(preferredView);

    // Initial data load & diagnostic check
    loadRequests();
    checkApiHealth();
    initAutoRefresh();
};

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitBtn = loginForm.querySelector("button[type='submit']");
    const originalText = submitBtn.textContent;
    submitBtn.textContent = "Signing In...";
    submitBtn.disabled = true;

    const values = Object.fromEntries(new FormData(loginForm));
    try {
        const result = await api("/auth/login", {
            method: "POST",
            body: JSON.stringify(values)
        });
        localStorage.setItem(tokenKey, result.token);
        if (result.user.role !== "admin") {
            localStorage.removeItem(tokenKey);
            throw new Error("This account is not an administrator. Please contact IT support.");
        }
        if (result.user.mustChangePassword) {
            showPasswordChange();
        } else {
            showDashboard(result.user);
            showToast(`Welcome back, ${result.user.fullName}!`, "success");
        }
    } catch (error) {
        loginFeedback.textContent = error.message;
        loginFeedback.classList.add("error");
        showToast(error.message, "error");
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
});

passwordForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(passwordForm));
    if (values.newPassword !== values.confirmPassword) {
        passwordFeedback.textContent = "The new passwords do not match.";
        passwordFeedback.classList.add("error");
        return;
    }

    try {
        const result = await api("/auth/change-password", {
            method: "POST",
            body: JSON.stringify({
                currentPassword: values.currentPassword,
                newPassword: values.newPassword
            })
        });
        passwordForm.reset();
        showToast("Password updated successfully!", "success");
        showDashboard(result.user);
    } catch (error) {
        passwordFeedback.textContent = error.message;
        passwordFeedback.classList.add("error");
        showToast(error.message, "error");
    }
});

const cancelPasswordChangeBtn = document.querySelector("#cancel-password-change");
if (cancelPasswordChangeBtn) {
    cancelPasswordChangeBtn.addEventListener("click", (e) => {
        e.preventDefault();
        localStorage.removeItem(tokenKey);
        showLogin();
    });
}

sidebarLogoutBtn.addEventListener("click", () => {
    if (window.confirm("Are you sure you want to sign out of the Admin Console?")) {
        localStorage.removeItem(tokenKey);
        showLogin();
        showToast("Logged out successfully.", "info");
    }
});

// -----------------------------------------------------------------------------
// DATA LOADING & RENDERING
// -----------------------------------------------------------------------------
const loadRequests = async (isBackground = false) => {
    try {
        const result = await api("/projects/admin");
        allRequests = result.requests || [];
        
        // Update sidebar counter
        if (sidebarRequestCount) sidebarRequestCount.textContent = allRequests.length;

        renderOverview();
        renderTable();

        if (!isBackground) {
            showToast("Data refreshed.", "success");
        }
    } catch (error) {
        console.error("Failed to load requests:", error);
        showToast(`Could not load requests: ${error.message}`, "error");
    }
};

// Overview & KPIs
const renderOverview = () => {
    const total = allRequests.length;
    const pending = allRequests.filter(r => r.status === "Pending").length;
    const inProgress = allRequests.filter(r => r.status === "In Progress" || r.status === "InProgress").length;
    const completed = allRequests.filter(r => r.status === "Completed").length;
    const pipelineValue = allRequests.reduce((acc, r) => acc + (typeof r.cost === "number" ? r.cost : 0), 0);

    if (kpiTotalRequests) kpiTotalRequests.textContent = total;
    if (kpiPendingRequests) kpiPendingRequests.textContent = pending;
    if (kpiInprogressRequests) kpiInprogressRequests.textContent = inProgress;
    if (kpiCompletedRequests) kpiCompletedRequests.textContent = completed;
    if (kpiPipelineValue) kpiPipelineValue.textContent = formatCurrency(pipelineValue);

    // Render Recent 4 Submissions
    if (overviewRecentList) {
        overviewRecentList.innerHTML = "";
        const recent = allRequests.slice(0, 4);
        if (!recent.length) {
            overviewRecentList.innerHTML = `<p class="muted" style="padding: 16px 0;">No service requests submitted yet.</p>`;
        } else {
            const listEl = document.createElement("div");
            listEl.style.display = "flex";
            listEl.style.flexDirection = "column";
            listEl.style.gap = "12px";

            recent.forEach(req => {
                const item = document.createElement("div");
                item.className = "profile-detail-row";
                item.style.cursor = "pointer";
                item.innerHTML = `
                    <div>
                        <strong style="color: var(--text-primary); font-size: 13px;">${escapeHtml(req.user?.fullName || "Client")}</strong>
                        <span class="category-tag" style="margin-left: 8px;">${escapeHtml(req.category)}</span>
                        <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                            ${new Date(req.createdAt).toLocaleDateString()} · ${escapeHtml(req.timeline || "Standard")}
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span class="status-pill status-${(req.status || "").replace(/\s+/g, "")}">${escapeHtml(req.status)}</span>
                        <span style="color: var(--accent-cyan); font-weight: 700; font-size: 12px;">${formatCurrency(req.cost)}</span>
                    </div>
                `;
                item.addEventListener("click", () => openDetailsModal(req));
                listEl.appendChild(item);
            });
            overviewRecentList.appendChild(listEl);
        }
    }

    // Render Category Distribution
    if (overviewCategoryList) {
        overviewCategoryList.innerHTML = "";
        const catMap = {};
        allRequests.forEach(r => {
            const cat = r.category || "General";
            catMap[cat] = (catMap[cat] || 0) + 1;
        });

        const categories = Object.keys(catMap);
        if (!categories.length) {
            overviewCategoryList.innerHTML = `<p class="muted">No category data yet.</p>`;
        } else {
            categories.forEach(cat => {
                const count = catMap[cat];
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                const catItem = document.createElement("div");
                catItem.className = "category-stat-item";
                catItem.innerHTML = `
                    <div class="category-stat-meta">
                        <span>${escapeHtml(cat)}</span>
                        <span><strong>${count}</strong> (${pct}%)</span>
                    </div>
                    <div class="progress-track">
                        <div class="progress-bar" style="width: ${pct}%;"></div>
                    </div>
                `;
                overviewCategoryList.appendChild(catItem);
            });
        }
    }
};

// Requests Table Rendering
const renderTable = () => {
    if (!requestsTableBody) return;
    requestsTableBody.innerHTML = "";

    const searchQuery = (searchInput ? searchInput.value.toLowerCase().trim() : "");
    const selectedStatus = filterStatusSelect ? filterStatusSelect.value : "All";
    const selectedInvoice = filterInvoiceSelect ? filterInvoiceSelect.value : "All";
    const sortVal = sortRequestsSelect ? sortRequestsSelect.value : "newest";

    let filtered = allRequests.filter(req => {
        // Status filter
        if (selectedStatus !== "All" && req.status !== selectedStatus) return false;
        // Invoice filter
        if (selectedInvoice !== "All" && req.invoiceStatus !== selectedInvoice) return false;
        // Search query
        if (searchQuery) {
            const name = (req.user?.fullName || "").toLowerCase();
            const email = (req.user?.email || "").toLowerCase();
            const category = (req.category || "").toLowerCase();
            const details = (req.details || "").toLowerCase();
            const id = (req._id || "").toLowerCase();
            const match = name.includes(searchQuery) || email.includes(searchQuery) ||
                          category.includes(searchQuery) || details.includes(searchQuery) || id.includes(searchQuery);
            if (!match) return false;
        }
        return true;
    });

    // Sorting
    filtered.sort((a, b) => {
        if (sortVal === "newest") return new Date(b.createdAt) - new Date(a.createdAt);
        if (sortVal === "oldest") return new Date(a.createdAt) - new Date(b.createdAt);
        if (sortVal === "cost-desc") return (b.cost || 0) - (a.cost || 0);
        if (sortVal === "cost-asc") return (a.cost || 0) - (b.cost || 0);
        return 0;
    });

    // Update Counter
    if (tableStatsCounter) {
        tableStatsCounter.textContent = `Showing ${filtered.length} of ${allRequests.length} requests`;
    }

    if (!filtered.length) {
        const emptyRow = document.createElement("tr");
        emptyRow.innerHTML = `
            <td colspan="5" style="text-align: center; padding: 48px 20px; color: var(--text-muted);">
                <div style="font-size: 16px; margin-bottom: 8px;">No service requests matched your filters.</div>
                <div style="font-size: 12px;">Try clearing your search query or changing the filter options above.</div>
            </td>
        `;
        requestsTableBody.appendChild(emptyRow);
        return;
    }

    filtered.forEach(req => {
        const row = document.createElement("tr");

        // Cell 1: Client Info
        const clientCell = document.createElement("td");
        clientCell.innerHTML = `
            <div class="client-meta-box">
                <span class="client-name-row">${escapeHtml(req.user?.fullName || "Anonymous")}</span>
                <a class="client-email-row" href="mailto:${encodeURIComponent(req.user?.email || "")}" title="Send email to client">
                    ✉ ${escapeHtml(req.user?.email || "No email")}
                </a>
                <span class="client-id-tag">ID: ${(req._id || "").slice(-8)}</span>
                <span style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                    ${new Date(req.createdAt).toLocaleString()}
                </span>
            </div>
        `;

        // Cell 2: Project Scope & Timeline
        const projectCell = document.createElement("td");
        projectCell.innerHTML = `
            <div class="project-meta-box">
                <span class="category-tag">${escapeHtml(req.category || "General")}</span>
                <div class="budget-timeline-pills">
                    <span class="pill-item" title="Target Budget">💰 ${escapeHtml(req.estimatedBudget || "Unspecified")}</span>
                    <span class="pill-item" title="Desired Timeline">⏱ ${escapeHtml(req.timeline || "Flexible")}</span>
                </div>
                <div class="scope-preview">${escapeHtml(req.details || "No details provided.")}</div>
                <button class="text-button" type="button" style="font-size: 12px; margin-top: 2px;">
                    🔍 View Full Scope & History
                </button>
            </div>
        `;
        projectCell.querySelector(".text-button").addEventListener("click", () => openDetailsModal(req));

        // Cell 3: Status & Audit
        const statusCell = document.createElement("td");
        const statusStack = document.createElement("div");
        statusStack.className = "table-edit-stack";

        const statusSelect = document.createElement("select");
        statusOptions.forEach(opt => {
            const option = document.createElement("option");
            option.value = opt;
            option.textContent = opt;
            option.selected = opt === req.status;
            statusSelect.appendChild(option);
        });

        const statusBadge = document.createElement("span");
        statusBadge.className = `status-pill status-${(req.status || "").replace(/\s+/g, "")}`;
        statusBadge.textContent = req.status;

        statusStack.appendChild(statusBadge);
        statusStack.appendChild(statusSelect);
        statusCell.appendChild(statusStack);

        // Cell 4: Cost & Invoicing
        const costCell = document.createElement("td");
        const costStack = document.createElement("div");
        costStack.className = "table-edit-stack";

        const currencyWrap = document.createElement("div");
        currencyWrap.className = "input-with-currency";
        currencyWrap.innerHTML = `<span class="currency-symbol">$</span>`;

        const costInput = document.createElement("input");
        costInput.type = "number";
        costInput.min = "0";
        costInput.step = "0.01";
        costInput.placeholder = "Cost (USD)";
        costInput.value = req.cost !== null && req.cost !== undefined ? req.cost : "";
        currencyWrap.appendChild(costInput);

        const invoiceSelect = document.createElement("select");
        invoiceOptions.forEach(opt => {
            const option = document.createElement("option");
            option.value = opt;
            option.textContent = opt;
            option.selected = opt === req.invoiceStatus;
            invoiceSelect.appendChild(option);
        });

        const invoiceBadge = document.createElement("span");
        invoiceBadge.className = `invoice-badge invoice-${(req.invoiceStatus || "Not-issued").replace(/\s+/g, "-")}`;
        invoiceBadge.textContent = req.invoiceStatus || "Not issued";

        costStack.appendChild(currencyWrap);
        costStack.appendChild(invoiceSelect);
        costStack.appendChild(invoiceBadge);
        costCell.appendChild(costStack);

        // Cell 5: Attachments & Actions
        const actionCell = document.createElement("td");
        const actionStack = document.createElement("div");
        actionStack.className = "table-actions-cell";

        const noteInput = document.createElement("textarea");
        noteInput.rows = 2;
        noteInput.maxLength = 1000;
        noteInput.placeholder = "Client status note (optional)...";

        const btnGroup = document.createElement("div");
        btnGroup.className = "action-btn-group";

        const saveBtn = document.createElement("button");
        saveBtn.className = "btn-save-inline";
        saveBtn.type = "button";
        saveBtn.textContent = "Save";

        const detailsBtn = document.createElement("button");
        detailsBtn.className = "btn-details";
        detailsBtn.type = "button";
        detailsBtn.textContent = "Details";
        detailsBtn.addEventListener("click", () => openDetailsModal(req));

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "btn-delete-inline";
        deleteBtn.type = "button";
        deleteBtn.textContent = "Delete";

        btnGroup.appendChild(saveBtn);
        btnGroup.appendChild(detailsBtn);
        btnGroup.appendChild(deleteBtn);
        actionStack.appendChild(noteInput);
        actionStack.appendChild(btnGroup);

        // Attachments pills
        if (req.attachments && req.attachments.length > 0) {
            const fileList = document.createElement("div");
            fileList.className = "file-pill-list";
            req.attachments.forEach(file => {
                const filePill = document.createElement("button");
                filePill.className = "file-pill";
                filePill.type = "button";
                filePill.innerHTML = `📎 ${escapeHtml(file.originalName)} <span style="opacity:0.7;">(${formatFileSize(file.size)})</span>`;
                filePill.title = "Download this attachment";
                filePill.addEventListener("click", () => downloadAttachment(req._id, file));
                fileList.appendChild(filePill);
            });
            actionStack.appendChild(fileList);
        }

        actionCell.appendChild(actionStack);

        // Event: Save Row Changes
        saveBtn.addEventListener("click", async () => {
            const newCost = costInput.value === "" ? "" : Number(costInput.value);
            if (newCost !== "" && (!Number.isFinite(newCost) || newCost < 0)) {
                showToast("Please enter a valid non-negative cost.", "error");
                return;
            }

            saveBtn.textContent = "Saving...";
            saveBtn.disabled = true;

            try {
                const result = await api(`/projects/admin/${encodeURIComponent(req._id)}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        status: statusSelect.value,
                        cost: newCost,
                        invoiceStatus: invoiceSelect.value,
                        note: noteInput.value
                    })
                });

                showToast(result.message || "Request updated successfully!", "success");
                await loadRequests(true);
            } catch (err) {
                showToast(err.message, "error");
            } finally {
                saveBtn.textContent = "Save";
                saveBtn.disabled = false;
            }
        });

        // Event: Delete Request
        deleteBtn.addEventListener("click", async () => {
            const clientName = req.user?.fullName || "this client";
            if (!window.confirm(`Are you sure you want to permanently delete the request from ${clientName}? This action cannot be reversed.`)) {
                return;
            }

            deleteBtn.textContent = "...";
            deleteBtn.disabled = true;

            try {
                const result = await api(`/projects/admin/${encodeURIComponent(req._id)}`, {
                    method: "DELETE"
                });
                showToast(result.message || "Request deleted.", "success");
                await loadRequests(true);
            } catch (err) {
                showToast(err.message, "error");
                deleteBtn.textContent = "Delete";
                deleteBtn.disabled = false;
            }
        });

        row.appendChild(clientCell);
        row.appendChild(projectCell);
        row.appendChild(statusCell);
        row.appendChild(costCell);
        row.appendChild(actionCell);
        requestsTableBody.appendChild(row);
    });
};

// Search & Filter event listeners
if (searchInput) searchInput.addEventListener("input", renderTable);
if (filterStatusSelect) filterStatusSelect.addEventListener("change", renderTable);
if (filterInvoiceSelect) filterInvoiceSelect.addEventListener("change", renderTable);
if (sortRequestsSelect) sortRequestsSelect.addEventListener("change", renderTable);
if (refreshDashboardBtn) refreshDashboardBtn.addEventListener("click", () => loadRequests(false));

// -----------------------------------------------------------------------------
// REQUEST FULL DETAILS MODAL & AUDIT TIMELINE
// -----------------------------------------------------------------------------
const openDetailsModal = (req) => {
    if (!modal || !modalBody) return;

    let attachmentsHtml = `<p class="muted" style="font-size: 13px;">No files attached to this request.</p>`;
    if (req.attachments && req.attachments.length > 0) {
        attachmentsHtml = `
            <div class="file-pill-list">
                ${req.attachments.map(file => `
                    <button class="file-pill download-modal-file" data-file-id="${escapeHtml(file.id)}" type="button">
                        📥 ${escapeHtml(file.originalName)} (${formatFileSize(file.size)})
                    </button>
                `).join("")}
            </div>
        `;
    }

    let historyHtml = `<p class="muted" style="font-size: 13px;">No status audit entries recorded.</p>`;
    if (req.statusHistory && req.statusHistory.length > 0) {
        historyHtml = `
            <div class="audit-timeline">
                ${req.statusHistory.map(entry => `
                    <div class="timeline-entry">
                        <div class="timeline-entry-header">
                            <span class="status-pill status-${(entry.status || "").replace(/\s+/g, "")}">${escapeHtml(entry.status)}</span>
                            <span class="timeline-date">${new Date(entry.createdAt).toLocaleString()}</span>
                        </div>
                        ${entry.note ? `<div class="timeline-note">${escapeHtml(entry.note)}</div>` : ""}
                    </div>
                `).join("")}
            </div>
        `;
    }

    modalBody.innerHTML = `
        <div class="detail-section-card">
            <div class="detail-section-title">Client Information</div>
            <div class="detail-grid-2col">
                <div class="detail-item">
                    <strong>Full Name</strong>
                    <span>${escapeHtml(req.user?.fullName || "Anonymous")}</span>
                </div>
                <div class="detail-item">
                    <strong>Email Address</strong>
                    <a href="mailto:${encodeURIComponent(req.user?.email || "")}" style="color: var(--accent-cyan); text-decoration: none;">
                        ${escapeHtml(req.user?.email || "No email")}
                    </a>
                </div>
                <div class="detail-item">
                    <strong>Target Budget</strong>
                    <span>${escapeHtml(req.estimatedBudget || "Unspecified")}</span>
                </div>
                <div class="detail-item">
                    <strong>Expected Timeline</strong>
                    <span>${escapeHtml(req.timeline || "Flexible")}</span>
                </div>
            </div>
        </div>

        <div class="detail-section-card">
            <div class="detail-section-title">Full Project Scope & Requirements</div>
            <div class="full-scope-text">${escapeHtml(req.details || "No requirements provided.")}</div>
        </div>

        <div class="detail-section-card">
            <div class="detail-section-title">Submitted Files & Attachments</div>
            ${attachmentsHtml}
        </div>

        <div class="detail-section-card">
            <div class="detail-section-title">Status Audit Log & Client Notes Timeline</div>
            ${historyHtml}
        </div>

        <div class="detail-section-card">
            <div class="detail-section-title">Quick Update from Modal</div>
            <form id="modal-update-form" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px;">
                <div>
                    <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 4px;">Update Status</label>
                    <select id="modal-status-select" class="table-filter-select" style="width: 100%;">
                        ${statusOptions.map(opt => `<option value="${opt}" ${opt === req.status ? "selected" : ""}>${opt}</option>`).join("")}
                    </select>
                </div>
                <div>
                    <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 4px;">Quoted Cost ($)</label>
                    <input type="number" id="modal-cost-input" step="0.01" min="0" value="${req.cost !== null && req.cost !== undefined ? req.cost : ""}" style="width: 100%; padding: 8px; background: #060e19; border: 1px solid var(--border-color); border-radius: 6px; color: white;">
                </div>
                <div>
                    <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 4px;">Invoice Status</label>
                    <select id="modal-invoice-select" class="table-filter-select" style="width: 100%;">
                        ${invoiceOptions.map(opt => `<option value="${opt}" ${opt === req.invoiceStatus ? "selected" : ""}>${opt}</option>`).join("")}
                    </select>
                </div>
                <div style="grid-column: 1 / -1;">
                    <label style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 4px;">Status Note (Visible to Client)</label>
                    <input type="text" id="modal-note-input" placeholder="e.g. Reviewed architecture requirements, estimate attached." style="width: 100%; padding: 8px; background: #060e19; border: 1px solid var(--border-color); border-radius: 6px; color: white;">
                </div>
                <div style="grid-column: 1 / -1; display: flex; justify-content: flex-end; margin-top: 6px;">
                    <button class="btn-save-inline" id="modal-save-changes-btn" type="button" style="padding: 10px 20px;">
                        Save & Notify Client
                    </button>
                </div>
            </form>
        </div>
    `;

    // Hook attachment download buttons inside modal
    modalBody.querySelectorAll(".download-modal-file").forEach(btn => {
        const fileId = btn.dataset.fileId;
        const fileObj = (req.attachments || []).find(f => f.id === fileId);
        if (fileObj) {
            btn.addEventListener("click", () => downloadAttachment(req._id, fileObj));
        }
    });

    // Hook modal quick save
    const modalSaveBtn = modalBody.querySelector("#modal-save-changes-btn");
    if (modalSaveBtn) {
        modalSaveBtn.addEventListener("click", async () => {
            const statusVal = modalBody.querySelector("#modal-status-select").value;
            const costValStr = modalBody.querySelector("#modal-cost-input").value;
            const invoiceVal = modalBody.querySelector("#modal-invoice-select").value;
            const noteVal = modalBody.querySelector("#modal-note-input").value;

            const costVal = costValStr === "" ? "" : Number(costValStr);
            if (costVal !== "" && (!Number.isFinite(costVal) || costVal < 0)) {
                showToast("Please enter a valid cost amount.", "error");
                return;
            }

            modalSaveBtn.textContent = "Saving...";
            modalSaveBtn.disabled = true;

            try {
                const result = await api(`/projects/admin/${encodeURIComponent(req._id)}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        status: statusVal,
                        cost: costVal,
                        invoiceStatus: invoiceVal,
                        note: noteVal
                    })
                });

                showToast(result.message || "Request updated successfully!", "success");
                closeDetailsModal();
                await loadRequests(true);
            } catch (err) {
                showToast(err.message, "error");
                modalSaveBtn.textContent = "Save & Notify Client";
                modalSaveBtn.disabled = false;
            }
        });
    }

    modal.hidden = false;
};

const closeDetailsModal = () => {
    if (modal) modal.hidden = true;
};

if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeDetailsModal);
if (modalDismissBtn) modalDismissBtn.addEventListener("click", closeDetailsModal);
if (modal) {
    modal.addEventListener("click", (e) => {
        if (e.target === modal) closeDetailsModal();
    });
}

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.hidden) {
        closeDetailsModal();
    }
});

// Attachment Download
const downloadAttachment = async (requestId, file) => {
    try {
        showToast(`Preparing ${file.originalName}...`, "info");
        const response = await fetch(
            `${API_BASE_URL}/projects/${encodeURIComponent(requestId)}/attachments/${encodeURIComponent(file.id)}`,
            { headers: { Authorization: `Bearer ${token()}` } }
        );
        if (!response.ok) {
            const payload = await response.json().catch(() => ({}));
            throw new Error(payload.message || "Could not download file.");
        }
        const objectUrl = URL.createObjectURL(await response.blob());
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = file.originalName;
        link.click();
        URL.revokeObjectURL(objectUrl);
        showToast("Download started.", "success");
    } catch (err) {
        showToast(err.message, "error");
    }
};

// CSV Export
const exportToCSV = () => {
    if (!allRequests.length) {
        showToast("No service requests available to export.", "error");
        return;
    }

    const headers = [
        "Request ID",
        "Submitted Date",
        "Client Name",
        "Client Email",
        "Category",
        "Status",
        "Estimated Budget",
        "Quoted Cost",
        "Invoice Status",
        "Timeline",
        "Project Scope Details"
    ];

    const rows = allRequests.map(r => [
        `"${r._id || ""}"`,
        `"${new Date(r.createdAt).toISOString()}"`,
        `"${(r.user?.fullName || "").replace(/"/g, '""')}"`,
        `"${(r.user?.email || "").replace(/"/g, '""')}"`,
        `"${(r.category || "").replace(/"/g, '""')}"`,
        `"${r.status || ""}"`,
        `"${(r.estimatedBudget || "").replace(/"/g, '""')}"`,
        r.cost !== null && r.cost !== undefined ? r.cost : "",
        `"${r.invoiceStatus || ""}"`,
        `"${(r.timeline || "").replace(/"/g, '""')}"`,
        `"${(r.details || "").replace(/"/g, '""').replace(/\n/g, ' ')}"`
    ]);

    const csvContent = [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `LEER_TECH_Service_Requests_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Exported requests to CSV.", "success");
};

if (exportCsvBtn) exportCsvBtn.addEventListener("click", exportToCSV);

// -----------------------------------------------------------------------------
// SETTINGS, DIAGNOSTICS & AUTOMATION
// -----------------------------------------------------------------------------
const checkApiHealth = async () => {
    const start = performance.now();
    try {
        const res = await fetch(`${API_BASE_URL}/health`);
        const duration = Math.round(performance.now() - start);
        if (res.ok) {
            if (systemStatusBadge) {
                systemStatusBadge.querySelector(".status-dot").classList.remove("offline");
                systemStatusText.textContent = `API Online (${duration}ms)`;
            }
            if (diagStatus) {
                diagStatus.textContent = "Operational (HTTP 200 OK)";
                diagStatus.style.color = "var(--accent-green)";
            }
            if (diagLatency) diagLatency.textContent = `${duration} ms`;
        } else {
            throw new Error(`HTTP ${res.status}`);
        }
    } catch (err) {
        if (systemStatusBadge) {
            systemStatusBadge.querySelector(".status-dot").classList.add("offline");
            systemStatusText.textContent = "API Offline";
        }
        if (diagStatus) {
            diagStatus.textContent = "Unavailable";
            diagStatus.style.color = "var(--accent-red)";
        }
        if (diagLatency) diagLatency.textContent = "Timeout / Error";
    }
};

if (btnRunDiagnostics) {
    btnRunDiagnostics.addEventListener("click", async () => {
        showToast("Running backend ping test...", "info");
        await checkApiHealth();
        showToast("Diagnostic check complete.", "success");
    });
}

// Settings Password Update
if (settingsPasswordForm) {
    settingsPasswordForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const values = Object.fromEntries(new FormData(settingsPasswordForm));
        if (values.newPassword !== values.confirmPassword) {
            showToast("New passwords do not match.", "error");
            return;
        }

        try {
            const result = await api("/auth/change-password", {
                method: "POST",
                body: JSON.stringify({
                    currentPassword: values.currentPassword,
                    newPassword: values.newPassword
                })
            });
            settingsPasswordForm.reset();
            showToast(result.message || "Password changed successfully!", "success");
        } catch (err) {
            showToast(err.message, "error");
        }
    });
}

// Auto-Refresh Automation
const initAutoRefresh = () => {
    clearInterval(autoRefreshTimer);
    clearInterval(countdownTimer);

    if (prefAutoRefresh) {
        refreshIntervalSeconds = parseInt(prefAutoRefresh.value, 10) || 60;
    }

    if (refreshIntervalSeconds <= 0) {
        if (autoRefreshTimerBadge) autoRefreshTimerBadge.textContent = "Paused";
        return;
    }

    secondsUntilRefresh = refreshIntervalSeconds;
    if (autoRefreshTimerBadge) autoRefreshTimerBadge.textContent = `${secondsUntilRefresh}s`;

    countdownTimer = setInterval(() => {
        secondsUntilRefresh--;
        if (secondsUntilRefresh <= 0) {
            secondsUntilRefresh = refreshIntervalSeconds;
            loadRequests(true);
        }
        if (autoRefreshTimerBadge) autoRefreshTimerBadge.textContent = `${secondsUntilRefresh}s`;
    }, 1000);
};

if (prefAutoRefresh) {
    prefAutoRefresh.addEventListener("change", () => {
        initAutoRefresh();
        showToast(`Auto-refresh interval set to ${prefAutoRefresh.options[prefAutoRefresh.selectedIndex].text}.`, "info");
    });
}

if (prefDefaultView) {
    prefDefaultView.addEventListener("change", () => {
        localStorage.setItem("leerTech_prefView", prefDefaultView.value);
        showToast("Default startup view preference saved.", "info");
    });
}

// -----------------------------------------------------------------------------
// APP INITIALIZATION
// -----------------------------------------------------------------------------
const startDashboard = async () => {
    if (!token()) {
        showLogin();
        return;
    }
    try {
        const result = await api("/auth/me");
        if (result.user.role !== "admin") {
            throw new Error("This account is not an administrator.");
        }
        if (result.user.mustChangePassword) {
            showPasswordChange();
        } else {
            showDashboard(result.user);
        }
    } catch (error) {
        console.warn("Session validation error:", error.message);
        if (error.message.includes("administrator")) {
            loginFeedback.textContent = error.message;
            loginFeedback.classList.add("error");
        } else {
            localStorage.removeItem(tokenKey);
        }
        showLogin();
    }
};

startDashboard();
