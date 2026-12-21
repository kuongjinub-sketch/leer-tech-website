const tokenKey = "leerTechToken";
const API_BASE_URL = "http://localhost:3000/api";
const authPanel = document.querySelector("#auth-panel");
const clientPortal = document.querySelector("#client-portal");
const authFeedback = document.querySelector("#auth-feedback");
const requestFeedback = document.querySelector("#request-feedback");
const requestsFeedback = document.querySelector("#requests-feedback");
const requestsList = document.querySelector("#requests-list");
const loginForm = document.querySelector("#login-form");
const registerForm = document.querySelector("#register-form");

const getToken = () => localStorage.getItem(tokenKey);

const api = async (url, options = {}) => {
    const headers = new Headers(options.headers || {});
    if (getToken()) {
        headers.set("Authorization", `Bearer ${getToken()}`);
    }
    if (options.body && !(options.body instanceof FormData)) {
        headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${API_BASE_URL}${url}`, { ...options, headers });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
        if (response.status === 401) {
            localStorage.removeItem(tokenKey);
            showSignedOut();
        }
        throw new Error(payload.message || "The request could not be completed.");
    }
    return payload;
};

const setFeedback = (element, message, isError = false) => {
    element.textContent = message;
    element.classList.toggle("error", isError);
};

const showSignedOut = () => {
    authPanel.hidden = false;
    clientPortal.hidden = true;
};

const showSignedIn = (user) => {
    authPanel.hidden = true;
    clientPortal.hidden = false;
    document.querySelector("#welcome-message").textContent = `Signed in as ${user.fullName}`;
    loadRequests();
};

const switchAuthForm = (mode) => {
    const isRegister = mode === "register";
    loginForm.hidden = isRegister;
    registerForm.hidden = !isRegister;
    document.querySelector("#show-login").classList.toggle("active", !isRegister);
    document.querySelector("#show-register").classList.toggle("active", isRegister);
    setFeedback(authFeedback, "");
};

document.querySelector("#show-login").addEventListener("click", () => switchAuthForm("login"));
document.querySelector("#show-register").addEventListener("click", () => switchAuthForm("register"));

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(loginForm));
    try {
        const result = await api("/auth/login", {
            method: "POST",
            body: JSON.stringify(data)
        });
        localStorage.setItem(tokenKey, result.token);
        showSignedIn(result.user);
    } catch (error) {
        setFeedback(authFeedback, error.message, true);
    }
});

registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(registerForm));
    try {
        await api("/auth/register", {
            method: "POST",
            body: JSON.stringify(data)
        });
        setFeedback(authFeedback, "Account created. You can now log in.");
        switchAuthForm("login");
        loginForm.elements.email.value = data.email;
    } catch (error) {
        setFeedback(authFeedback, error.message, true);
    }
});

document.querySelector("#logout-button").addEventListener("click", () => {
    localStorage.removeItem(tokenKey);
    showSignedOut();
});

document.querySelector("#request-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const files = form.elements.attachments.files;
    if (files.length > 5 || Array.from(files).some((file) => file.size > 10 * 1024 * 1024)) {
        setFeedback(requestFeedback, "Choose up to 5 files, each no larger than 10 MB.", true);
        return;
    }

    try {
        const result = await api("/projects", { method: "POST", body: data });
        form.reset();
        setFeedback(
            requestFeedback,
            result.notification && result.notification.warning
                ? `${result.message} ${result.notification.warning}`
                : result.message
        );
        await loadRequests();
    } catch (error) {
        setFeedback(requestFeedback, error.message, true);
    }
});

const downloadAttachment = async (requestId, attachmentId, originalName) => {
    const response = await fetch(
        `${API_BASE_URL}/projects/${encodeURIComponent(requestId)}/attachments/${encodeURIComponent(attachmentId)}`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
    );
    if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.message || "Could not download that attachment.");
    }
    const objectUrl = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = originalName;
    link.click();
    URL.revokeObjectURL(objectUrl);
};

const renderRequest = (request) => {
    const card = document.createElement("article");
    card.className = "request-card";

    const top = document.createElement("div");
    top.className = "request-card-top";
    const title = document.createElement("h3");
    title.textContent = request.category;
    const status = document.createElement("span");
    status.className = "status-badge";
    status.textContent = request.status;
    top.append(title, status);

    const meta = document.createElement("p");
    meta.className = "muted";
    meta.textContent = `Submitted ${new Date(request.createdAt).toLocaleDateString()} · Timeline: ${request.timeline} · Budget: ${request.estimatedBudget}`;
    const details = document.createElement("p");
    details.className = "request-details";
    details.textContent = request.details;
    card.append(top, meta, details);

    if (request.cost !== null && request.cost !== undefined) {
        const cost = document.createElement("p");
        cost.className = "request-cost";
        cost.textContent = `Estimated cost: ${Number(request.cost).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
        card.append(cost);
    }
    const invoice = document.createElement("p");
    invoice.className = "muted";
    invoice.textContent = `Invoice / estimate: ${request.invoiceStatus}`;
    card.append(invoice);

    if (request.statusHistory && request.statusHistory.length) {
        const history = document.createElement("ul");
        history.className = "status-history";
        request.statusHistory.forEach((entry) => {
            const item = document.createElement("li");
            item.textContent = `${entry.status} · ${new Date(entry.createdAt).toLocaleString()}${entry.note ? ` — ${entry.note}` : ""}`;
            history.append(item);
        });
        card.append(history);
    }

    if (request.attachments && request.attachments.length) {
        const files = document.createElement("div");
        files.className = "attachment-list";
        request.attachments.forEach((file) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "text-button";
            button.textContent = `Download ${file.originalName}`;
            button.addEventListener("click", async () => {
                try {
                    await downloadAttachment(request._id, file.id, file.originalName);
                } catch (error) {
                    setFeedback(requestsFeedback, error.message, true);
                }
            });
            files.append(button);
        });
        card.append(files);
    }
    return card;
};

const loadRequests = async () => {
    try {
        const result = await api("/projects/mine");
        requestsList.replaceChildren();
        if (!result.requests.length) {
            const empty = document.createElement("p");
            empty.className = "muted";
            empty.textContent = "No requests yet. Submit a service request above to get started.";
            requestsList.append(empty);
        } else {
            result.requests.forEach((request) => requestsList.append(renderRequest(request)));
        }
        setFeedback(requestsFeedback, "");
    } catch (error) {
        setFeedback(requestsFeedback, error.message, true);
    }
};

document.querySelector("#refresh-requests").addEventListener("click", loadRequests);

const startPortal = async () => {
    if (!getToken()) {
        showSignedOut();
        return;
    }
    try {
        const result = await api("/auth/me");
        showSignedIn(result.user);
    } catch {
        showSignedOut();
    }
};

startPortal();
