
// ==========================================
// RESTOPRO - RESTAURANT MANAGEMENT SYSTEM
// ==========================================

const API = "/api";

// Authentication storage
const TOKEN_KEY = "restopro_admin_token";
const ADMIN_KEY = "restopro_admin";

// Backend data
let menuItems = [];
let orders = [];
let tables = [];
let inventory = [];
let reservations = [];
let menuIngredients = [];

// Edit food tracking
let editingMenuId = null;

// Prevent repeated logout handling
let isLoggingOut = false;

// Sales chart instance
let salesChart = null;


// ==========================================
// AUTHENTICATION
// ==========================================

function showLoginScreen() {

    document.getElementById("login-screen").style.display = "flex";
    document.getElementById("app-dashboard").style.display = "none";

}


function showDashboard(admin = {}) {

    document.getElementById("login-screen").style.display = "none";
    document.getElementById("app-dashboard").style.display = "flex";

    const adminName = admin.name || admin.email || "Restaurant Admin";

    document.getElementById("admin-name").textContent = adminName;

    const firstLetter = adminName.charAt(0).toUpperCase();

    document.querySelector(".admin-avatar").textContent = firstLetter;
    document.querySelector(".profile-icon").textContent = firstLetter;

}


function logoutAdmin() {

    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ADMIN_KEY);

    isLoggingOut = false;

    menuItems = [];
    orders = [];
    tables = [];
    inventory = [];
    reservations = [];
    menuIngredients = [];

    if (salesChart) {
        salesChart.destroy();
        salesChart = null;
    }

    showLoginScreen();

    document.getElementById("login-form").reset();
    document.getElementById("login-error").textContent = "";

    showToast("You have been logged out.");

}


// Login form submission

document.getElementById("login-form").addEventListener(
    "submit",
    async event => {

        event.preventDefault();

        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value;

        const loginButton = document.getElementById("login-btn");
        const errorMessage = document.getElementById("login-error");

        errorMessage.textContent = "";

        loginButton.disabled = true;
        loginButton.textContent = "Logging in...";

        try {

            const response = await fetch(API + "/auth/login", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email,
                    password
                })

            });

            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.message || data.error || "Invalid email or password."
                );

            }

            if (!data.token) {

                throw new Error("Login response did not contain an authentication token.");

            }

            localStorage.setItem(TOKEN_KEY, data.token);

            const admin = data.admin || data.user || {};

            localStorage.setItem(ADMIN_KEY, JSON.stringify(admin));

            isLoggingOut = false;

            showDashboard(admin);

            await loadAllData();

            showToast("Login successful! Welcome to RestoPro.");

        } catch (error) {

            errorMessage.textContent = error.message;

        } finally {

            loginButton.disabled = false;

            loginButton.innerHTML =
                '<i class="fa-solid fa-right-to-bracket"></i> Login';

        }

    }
);


// ==========================================
// API HELPER
// ==========================================

async function apiRequest(endpoint, options = {}) {

    const token = localStorage.getItem(TOKEN_KEY);

    const headers = {
        "Content-Type": "application/json",
        ...options.headers
    };

    if (token) {

        headers.Authorization = `Bearer ${token}`;

    }

    const response = await fetch(API + endpoint, {
        ...options,
        headers
    });

    let data = {};

    try {

        data = await response.json();

    } catch (error) {

        data = {};

    }

    if (response.status === 401 && token) {

        if (!isLoggingOut) {

            isLoggingOut = true;

            localStorage.removeItem(TOKEN_KEY);
            localStorage.removeItem(ADMIN_KEY);

            showLoginScreen();

            document.getElementById("login-error").textContent =
                "Your session has expired. Please login again.";

        }

        throw new Error("Session expired. Please login again.");

    }

    if (!response.ok) {

        throw new Error(
            data.error || data.message || "Request failed"
        );

    }

    return data;

}


// ==========================================
// HTML SAFETY
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

}


// ==========================================
// NOTIFICATIONS
// ==========================================

function showToast(message) {

    const toast = document.getElementById("toast");

    toast.textContent = message;

    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);

}


// ==========================================
// FORMAT HELPERS
// ==========================================

function currency(amount) {

    return "₹" + Number(amount || 0).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });

}


function formatDate(date) {

    if (!date) return "-";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
        return escapeHTML(date);
    }

    return parsed.toLocaleDateString("en-IN");

}


function isAvailable(item) {

    return item.available !== 0 && item.available !== false;

}


// ==========================================
// INVENTORY STOCK CALCULATIONS
// ==========================================

function getLowStockItems() {

    return inventory.filter(item => {

        return Number(item.quantity) <= Number(item.minimum_stock);

    });

}


// ==========================================
// NAVIGATION
// ==========================================

function showPage(page) {

    document.querySelectorAll(".page").forEach(section => {
        section.classList.remove("active");
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.remove("active");
    });

    const selectedPage = document.getElementById(page);

    if (!selectedPage) return;

    selectedPage.classList.add("active");

    const activeLink = document.querySelector(
        `.nav-link[data-page="${page}"]`
    );

    if (activeLink) {
        activeLink.classList.add("active");
    }

    const titles = {

        dashboard: "Dashboard",
        menu: "Menu Management",
        orders: "Order Management",
        tables: "Table Management",
        reservations: "Reservations",
        inventory: "Inventory Management",
        reports: "Reports & Analytics"

    };

    document.getElementById("page-title").textContent =
        titles[page] || "Dashboard";

    loadAllData();

    if (page === "reports") {
        loadReports();
    }

}


// Sidebar click

document.querySelectorAll(".nav-link").forEach(link => {

    link.addEventListener("click", event => {

        event.preventDefault();

        showPage(link.dataset.page);

    });

});


// ==========================================
// MODALS
// ==========================================

function openModal(id) {

    document.getElementById(id).classList.add("show");

    if (id === "order-modal") {

        updateFoodOptions();

        updateOrderTableOptions();

    }

    if (id === "reservation-modal") {

        updateTableOptions();

    }

}

function closeModal(id) {

    document.getElementById(id).classList.remove("show");

}


// Close modal when clicking outside

document.querySelectorAll(".modal").forEach(modal => {

    modal.addEventListener("click", event => {

        if (event.target === modal) {
            modal.classList.remove("show");
        }

    });

});


// ==========================================
// DASHBOARD
// ==========================================

function renderDashboard() {

    document.getElementById("total-orders").textContent =
        orders.length;

    const sales = orders.reduce((sum, order) => {

        return sum + Number(order.total_amount || 0);

    }, 0);

    document.getElementById("total-sales").textContent =
        currency(sales);

    document.getElementById("available-tables").textContent =
        tables.filter(table => table.status === "Available").length;

    document.getElementById("total-menu").textContent =
        menuItems.filter(isAvailable).length;


    // Recent orders

    const recent = orders.slice(0, 5);

    document.getElementById("recent-orders").innerHTML =

        recent.length

            ? recent.map(order => `

                <tr>

                    <td>#${order.id}</td>

                    <td>${escapeHTML(order.customer_name)}</td>

                    <td>${currency(order.total_amount)}</td>

                    <td>
                        <span class="status ${escapeHTML(order.status)}">
                            ${escapeHTML(order.status)}
                        </span>
                    </td>

                </tr>

            `).join("")

            : `<tr><td colspan="4">No orders available</td></tr>`;


    renderDashboardStockAlerts();

}


// ==========================================
// DASHBOARD LOW STOCK ALERTS
// ==========================================

function renderDashboardStockAlerts() {

    const container = document.getElementById("dashboard-stock");

    const lowStock = getLowStockItems();

    container.innerHTML = lowStock.length

        ? lowStock.map(item => `

            <div class="stock-item">

                <span>
                    <i class="fa-solid fa-triangle-exclamation"></i>
                    ${escapeHTML(item.item_name)}
                </span>

                <strong>
                    ${escapeHTML(item.quantity)}
                    ${escapeHTML(item.unit)} remaining
                </strong>

            </div>

        `).join("")

        : `

            <div class="stock-ok">
                <i class="fa-solid fa-circle-check"></i>
                All inventory items have sufficient stock.
            </div>

        `;

}


// ==========================================
// MENU MANAGEMENT
// ==========================================

function renderMenu() {

    const container = document.getElementById("menu-list");

    container.innerHTML = menuItems.length

        ? menuItems.map(item => `

            <div class="food-card">

                <div class="food-icon">
                    <i class="fa-solid fa-bowl-food"></i>
                </div>

                <h4>${escapeHTML(item.name)}</h4>

                <p>${escapeHTML(item.description)}</p>

                <p>${escapeHTML(item.category)}</p>

                <div class="food-price">
                    ${currency(item.price)}
                </div>

                <div class="card-actions">

                    <button class="small-btn"
                    onclick="editMenuItem(${Number(item.id)})">

                        <i class="fa-solid fa-pen"></i>
                        Edit

                    </button>

                    <button class="small-btn delete-btn"
                    onclick="deleteMenuItem(${Number(item.id)})">

                        <i class="fa-solid fa-trash"></i>
                        Delete

                    </button>

                </div>

            </div>

        `).join("")

        : "<p>No menu items found.</p>";

}


// Add or edit food item

document.getElementById("menu-form").addEventListener(
    "submit",
    async event => {

        event.preventDefault();

        const form = new FormData(event.target);

        const food = Object.fromEntries(form.entries());

        food.price = Number(food.price);

        try {

            if (editingMenuId !== null) {

                await apiRequest(`/menu/${editingMenuId}`, {

                    method: "PUT",

                    body: JSON.stringify(food)

                });

                showToast("Food item updated successfully!");

            } else {

                await apiRequest("/menu", {

                    method: "POST",

                    body: JSON.stringify(food)

                });

                showToast("Food item added successfully!");

            }

            closeModal("menu-modal");

            event.target.reset();

            editingMenuId = null;

            document.querySelector("#menu-modal h3").textContent =
                "Add Food Item";

            document.getElementById("menu-submit-btn").textContent =
                "Add Food";

            await loadAllData();

        } catch (error) {

            showToast(error.message);

        }

    }
);


// Edit food item

function editMenuItem(id) {

    const item = menuItems.find(food => Number(food.id) === Number(id));

    if (!item) return;

    editingMenuId = Number(id);

    document.querySelector("#menu-form [name='name']").value =
        item.name;

    document.querySelector("#menu-form [name='description']").value =
        item.description || "";

    document.querySelector("#menu-form [name='category']").value =
        item.category;

    document.querySelector("#menu-form [name='price']").value =
        item.price;

    document.querySelector("#menu-modal h3").textContent =
        "Edit Food Item";

    document.getElementById("menu-submit-btn").textContent =
        "Update Food";

    openModal("menu-modal");

}


// Delete food item

async function deleteMenuItem(id) {

    if (!confirm("Are you sure you want to delete this food item?")) {
        return;
    }

    try {

        await apiRequest(`/menu/${id}`, {
            method: "DELETE"
        });

        showToast("Food item deleted successfully!");

        await loadAllData();

    } catch (error) {

        showToast(error.message);

    }

}


// Reset menu modal

document.getElementById("menu-modal").addEventListener(
    "click",
    event => {

        if (event.target.id === "menu-modal") {

            editingMenuId = null;

            document.getElementById("menu-form").reset();

            document.querySelector("#menu-modal h3").textContent =
                "Add Food Item";

            document.getElementById("menu-submit-btn").textContent =
                "Add Food";

        }

    }
);

// ==========================================
// AVAILABLE TABLES FOR NEW ORDERS
// ==========================================

async function updateOrderTableOptions() {

    const select = document.getElementById("order-table");

    const message = document.getElementById("order-table-message");

    if (!select || !message) return;

    select.disabled = true;

    select.innerHTML =
        '<option value="">Checking available tables...</option>';

    message.textContent = "Checking table availability...";

    try {

        const availableTables = await apiRequest("/tables/available");

        if (!Array.isArray(availableTables) ||
            availableTables.length === 0) {

            select.innerHTML =
                '<option value="">No available tables</option>';

            message.textContent =
                "All tables are currently occupied or reserved.";

            return;

        }

        select.innerHTML = `

            <option value="">Choose a table</option>

            ${availableTables.map(table => `

                <option value="${Number(table.id)}">

                    Table ${escapeHTML(table.table_number)}
                    (${escapeHTML(table.capacity)} seats)

                </option>

            `).join("")}

        `;

        select.disabled = false;

        message.textContent =
            `${availableTables.length} table(s) available.`;

    } catch (error) {

        select.innerHTML =
            '<option value="">Unable to load tables</option>';

        message.textContent = error.message;

    }

}
// ==========================================
// MULTIPLE FOOD ORDER SYSTEM
// ==========================================

// Add a new food row

function addOrderItemRow() {

    const availableItems = menuItems.filter(isAvailable);

    if (!availableItems.length) {

        showToast("Please add available food items first.");

        return;

    }

    const container = document.getElementById("order-items");

    const row = document.createElement("div");

    row.className = "order-row";

    row.innerHTML = `

        <select class="food-select" required>

            ${availableItems.map(item => `

                <option value="${Number(item.id)}">

                    ${escapeHTML(item.name)} -
                    ${currency(item.price)}

                </option>

            `).join("")}

        </select>

        <input type="number"
        class="food-quantity"
        min="1"
        value="1"
        required>

        <button type="button"
        class="small-btn delete-btn">

            Remove

        </button>

    `;

    row.querySelector(".food-select").addEventListener(
        "change",
        calculateOrderTotal
    );

    row.querySelector(".food-quantity").addEventListener(
        "input",
        calculateOrderTotal
    );

    row.querySelector("button").addEventListener(
        "click",
        () => {

            row.remove();

            calculateOrderTotal();

        }
    );

    container.appendChild(row);

    calculateOrderTotal();

}


// Load food options

function updateFoodOptions() {

    const container = document.getElementById("order-items");

    container.innerHTML = "";

    document.getElementById("order-total").textContent =
        currency(0);

    addOrderItemRow();

}


// Calculate order total

function calculateOrderTotal() {

    let total = 0;

    document.querySelectorAll(".order-row").forEach(row => {

        const foodId = Number(
            row.querySelector(".food-select").value
        );

        const quantity = Number(
            row.querySelector(".food-quantity").value
        );

        const item = menuItems.find(
            food => Number(food.id) === foodId
        );

        if (
            item &&
            Number.isInteger(quantity) &&
            quantity > 0
        ) {

            total += Number(item.price) * quantity;

        }

    });

    document.getElementById("order-total").textContent =
        currency(total);

}


// Place multiple food items in one order

document.getElementById("order-form").addEventListener(
    "submit",
    async event => {

        event.preventDefault();

        const customer = event.target.elements.customer_name.value.trim();
        const table_id = Number(
    document.getElementById("order-table").value
);

if (!Number.isInteger(table_id) || table_id <= 0) {

    showToast("Please select an available table.");

    return;

}

        const items = [...document.querySelectorAll(".order-row")].map(row => ({

            menu_item_id: Number(
                row.querySelector(".food-select").value
            ),

            quantity: Number(
                row.querySelector(".food-quantity").value
            )

        }));

        if (!customer) {

            showToast("Enter customer name.");

            return;

        }

        if (
            !items.length ||
            items.some(item =>
                !item.menu_item_id ||
                !Number.isInteger(item.quantity) ||
                item.quantity <= 0
            )
        ) {

            showToast("Please enter valid food items and quantities.");

            return;

        }

        try {

            await apiRequest("/orders", {

    method: "POST",

    body: JSON.stringify({

        customer_name: customer,

        table_id: table_id,

        items: items

    })

});

            closeModal("order-modal");

            event.target.reset();

            showToast("Order placed successfully!");

            await loadAllData();

        } catch (error) {

            showToast(error.message);

        }

    }
);


// ==========================================
// ORDER MANAGEMENT
// ==========================================

// ==========================================
// TABLE MANAGEMENT
// ==========================================

function renderTables() {

    const container = document.getElementById("tables-list");

    if (!container) return;

    container.innerHTML = tables.length

        ? tables.map(table => `

            <div class="table-card">

                <i class="fa-solid fa-chair"></i>

                <h3>Table ${escapeHTML(table.table_number)}</h3>

                <p>
                    Capacity: ${escapeHTML(table.capacity)} guests
                </p>

                <span class="status ${escapeHTML(table.status)}">
                    ${escapeHTML(table.status)}
                </span>

            </div>

        `).join("")

        : "<p>No restaurant tables found.</p>";

}
// Update order status

async function updateOrderStatus(id, status) {

    try {

        await apiRequest(`/orders/${id}`, {

            method: "PUT",

            body: JSON.stringify({ status })

        });

        showToast("Order status updated!");

        await loadAllData();

    } catch (error) {

        showToast(error.message);

    }

}

// ==========================================
// ORDER MANAGEMENT
// ==========================================

function renderOrders() {

    const container = document.getElementById("orders-list");

    if (!container) return;

    if (!Array.isArray(orders)) {
        container.innerHTML =
            '<tr><td colspan="6">Unable to load orders.</td></tr>';
        return;
    }

    if (orders.length === 0) {
        container.innerHTML =
            '<tr><td colspan="6">No orders available.</td></tr>';
        return;
    }

    container.innerHTML = orders.map(order => {

        const status = order.status || "Pending";

        return `
            <tr>
                <td>#${Number(order.id)}</td>

                <td>${escapeHTML(order.customer_name)}</td>

                <td>${currency(order.total_amount)}</td>

                <td>${formatDate(order.created_at)}</td>

                <td>
                    <span class="status ${escapeHTML(status)}">
                        ${escapeHTML(status)}
                    </span>
                </td>

                <td>
                    <select
                        onchange="updateOrderStatus(${Number(order.id)}, this.value)"
                    >
                        ${["Pending", "Preparing", "Completed", "Cancelled"]
                            .map(option => `
                                <option value="${option}"
                                    ${status === option ? "selected" : ""}>
                                    ${option}
                                </option>
                            `).join("")}
                    </select>
                </td>
            </tr>
        `;

    }).join("");

}


// ==========================================
// TABLE MANAGEMENT
// ==========================================





// ==========================================
// RESERVATIONS
// ==========================================

let availabilityRequestNumber = 0;


// Show only tables available for the selected date, time and guest count.

async function updateTableOptions() {

    const select = document.getElementById("reservation-table");
    const dateInput = document.getElementById("reservation-date");
    const timeInput = document.getElementById("reservation-time");
    const guestsInput = document.getElementById("reservation-guests");
    const message = document.getElementById("reservation-availability-message");

    const date = dateInput.value;
    const time = timeInput.value;
    const guests = Number(guestsInput.value);

    const requestNumber = ++availabilityRequestNumber;

    if (!date || !time || !Number.isInteger(guests) || guests <= 0) {

        select.innerHTML = '<option value="">Select date, time and guests first</option>';

        select.disabled = true;

        message.textContent =
            "Choose a date, time and number of guests to see available tables.";

        return;

    }

    select.disabled = true;

    select.innerHTML =
        '<option value="">Checking available tables...</option>';

    message.textContent = "Checking table availability...";

    try {

        const query = new URLSearchParams({
            date,
            time,
            guests: String(guests)
        });

        const availableTables = await apiRequest(
            `/reservations/available?${query.toString()}`
        );

        if (requestNumber !== availabilityRequestNumber) return;

        if (!Array.isArray(availableTables) || availableTables.length === 0) {

            select.innerHTML =
                '<option value="">No available tables</option>';

            message.textContent =
                "No tables are available for these details. Try another time or guest count.";

            select.disabled = true;

            return;

        }

        select.innerHTML = `

            <option value="">Choose an available table</option>

            ${availableTables.map(table => `

                <option value="${Number(table.id)}">

                    Table ${escapeHTML(table.table_number)}
                    (${escapeHTML(table.capacity)} seats)

                </option>

            `).join("")}

        `;

        select.disabled = false;

        message.textContent =
            `${availableTables.length} table(s) available for your selected details.`;

    } catch (error) {

        if (requestNumber !== availabilityRequestNumber) return;

        select.innerHTML =
            '<option value="">Unable to check tables</option>';

        select.disabled = true;

        message.textContent =
            error.message || "Could not check table availability.";

    }

}


// Refresh available tables whenever reservation details change.

["reservation-date", "reservation-time", "reservation-guests"].forEach(id => {

    document.getElementById(id).addEventListener(
        "change",
        updateTableOptions
    );

    document.getElementById(id).addEventListener(
        "input",
        updateTableOptions
    );

});


// Create reservation

document.getElementById("reservation-form").addEventListener(
    "submit",
    async event => {

        event.preventDefault();

        const form = new FormData(event.target);

        const data = Object.fromEntries(form.entries());

        data.table_id = Number(data.table_id);

        data.guests = Number(data.guests);

        try {

            await apiRequest("/reservations", {

                method: "POST",

                body: JSON.stringify(data)

            });

            closeModal("reservation-modal");

            event.target.reset();

            updateTableOptions();

            showToast("Table reserved successfully!");

            await loadAllData();

        } catch (error) {

            showToast(error.message);

        }

    }
);


// Display reservations

function renderReservations() {

    const container = document.getElementById("reservations-list");

    container.innerHTML = reservations.length

        ? reservations.map(reservation => `

            <tr>

                <td>${escapeHTML(reservation.customer_name)}</td>

                <td>${escapeHTML(reservation.phone || "-")}</td>

                <td>
                    Table ${escapeHTML(
                        reservation.table_number ??
                        reservation.table_id ??
                        "-"
                    )}
                </td>

                <td>${escapeHTML(reservation.reservation_date)}</td>

                <td>${escapeHTML(reservation.reservation_time)}</td>

                <td>${escapeHTML(reservation.guests)}</td>

                <td>

                    <span class="status ${escapeHTML(reservation.status)}">

                        ${escapeHTML(reservation.status)}

                    </span>

                </td>

                <td>

                    ${reservation.status === "Booked" ? `

                        <button class="small-btn delete-btn"
                        onclick="cancelReservation(${Number(reservation.id)})">

                            Cancel

                        </button>

                    ` : "-"}

                </td>

            </tr>

        `).join("")

        : `<tr><td colspan="8">No reservations found.</td></tr>`;

}


// Cancel reservation

async function cancelReservation(id) {

    if (!confirm("Cancel this reservation?")) return;

    try {

        await apiRequest(`/reservations/${id}/cancel`, {

            method: "PUT",

            body: JSON.stringify({})

        });

        showToast("Reservation cancelled!");

        await loadAllData();

    } catch (error) {

        showToast(error.message);

    }

}


// ==========================================
// ADVANCED INVENTORY MANAGEMENT
// ==========================================


// Display inventory cards

function renderInventory() {

    const container = document.getElementById("inventory-list");

    container.innerHTML = inventory.length

        ? inventory.map(item => {

            const quantity = Number(item.quantity);
            const minimum = Number(item.minimum_stock);

            const low = quantity <= minimum;

            return `

                <div class="inventory-card">

                    <div class="food-icon">

                        <i class="fa-solid fa-box"></i>

                    </div>

                    <h4>${escapeHTML(item.item_name)}</h4>

                    <p>
                        Minimum stock:
                        ${escapeHTML(item.minimum_stock)}
                        ${escapeHTML(item.unit)}
                    </p>

                    <div class="food-price">

                        ${escapeHTML(item.quantity)}
                        ${escapeHTML(item.unit)}

                    </div>

                    <p style="margin-top:10px">

                        ${low

                            ? '<span class="status Pending">Low Stock</span>'

                            : '<span class="status Completed">In Stock</span>'

                        }

                    </p>

                    <div class="card-actions">

                        <button class="small-btn"
                        onclick="editInventory(${Number(item.id)}, ${quantity}, ${minimum})">

                            <i class="fa-solid fa-pen"></i>
                            Update Stock

                        </button>

                    </div>

                </div>

            `;

        }).join("")

        : "<p>No inventory items found.</p>";


    renderInventorySummary();

    renderInventoryAlerts();

}


// Update inventory summary cards

function renderInventorySummary() {

    const totalElement =
        document.getElementById("inventory-total-count");

    const lowElement =
        document.getElementById("inventory-low-stock-count");

    if (!totalElement || !lowElement) return;

    const lowStock = getLowStockItems();

    totalElement.textContent = inventory.length;

    lowElement.textContent = lowStock.length;

}


// Display detailed low stock alerts on Inventory page

function renderInventoryAlerts() {

    const container =
        document.getElementById("inventory-alerts");

    if (!container) return;

    const lowStock = getLowStockItems();

    if (!lowStock.length) {

        container.innerHTML = `

            <div class="stock-ok">

                <i class="fa-solid fa-circle-check"></i>

                Great! All inventory items have sufficient stock.

            </div>

        `;

        return;

    }

    container.innerHTML = lowStock.map(item => {

        const quantity = Number(item.quantity);
        const minimum = Number(item.minimum_stock);

        const shortage = Math.max(minimum - quantity, 0);

        return `

            <div class="stock-item">

                <div>

                    <strong>
                        <i class="fa-solid fa-triangle-exclamation"></i>
                        ${escapeHTML(item.item_name)}
                    </strong>

                    <p>
                        Current stock:
                        ${escapeHTML(item.quantity)}
                        ${escapeHTML(item.unit)}
                    </p>

                    <p>
                        Minimum required:
                        ${escapeHTML(item.minimum_stock)}
                        ${escapeHTML(item.unit)}
                    </p>

                </div>

                <div style="text-align:right">

                    <strong style="color:#e87528">
                        Restock Needed
                    </strong>

                    <p>
                        Shortage:
                        ${shortage.toFixed(2)}
                        ${escapeHTML(item.unit)}
                    </p>

                </div>

            </div>

        `;

    }).join("");

}


// Add inventory

document.getElementById("inventory-form").addEventListener(
    "submit",
    async event => {

        event.preventDefault();

        const form = new FormData(event.target);

        const data = Object.fromEntries(form.entries());

        data.quantity = Number(data.quantity);

        data.minimum_stock = Number(data.minimum_stock);

        try {

            await apiRequest("/inventory", {

                method: "POST",

                body: JSON.stringify(data)

            });

            closeModal("inventory-modal");

            event.target.reset();

            showToast("Inventory item added!");

            await loadAllData();

        } catch (error) {

            showToast(error.message);

        }

    }
);


// Update inventory

async function editInventory(id, current, minimum) {

    const quantity = prompt(
        "Enter new stock quantity:",
        current
    );

    if (quantity === null) return;

    const minimumStock = prompt(
        "Enter minimum stock alert:",
        minimum
    );

    if (minimumStock === null) return;

    if (

        quantity.trim() === "" ||

        minimumStock.trim() === "" ||

        !Number.isFinite(Number(quantity)) ||

        !Number.isFinite(Number(minimumStock)) ||

        Number(quantity) < 0 ||

        Number(minimumStock) < 0

    ) {

        showToast("Please enter valid stock quantities.");

        return;

    }

    try {

        await apiRequest(`/inventory/${id}`, {

            method: "PUT",

            body: JSON.stringify({

                quantity: Number(quantity),

                minimum_stock: Number(minimumStock)

            })

        });

        showToast("Inventory updated successfully!");

        await loadAllData();

    } catch (error) {

        showToast(error.message);

    }

}


// ==========================================
// RECIPE / INGREDIENT MANAGEMENT
// ==========================================


// Load food items and inventory ingredients into dropdowns

function updateIngredientOptions() {

    const menuSelect =
        document.getElementById("ingredient-menu-item");

    const inventorySelect =
        document.getElementById("ingredient-inventory-item");

    if (!menuSelect || !inventorySelect) return;


    // Food item dropdown

    menuSelect.innerHTML = `

        <option value="">Select food item</option>

        ${menuItems.map(item => `

            <option value="${Number(item.id)}">

                ${escapeHTML(item.name)}

            </option>

        `).join("")}

    `;


    // Inventory ingredient dropdown

    inventorySelect.innerHTML = `

        <option value="">Select ingredient</option>

        ${inventory.map(item => `

            <option value="${Number(item.id)}">

                ${escapeHTML(item.item_name)}
                (${escapeHTML(item.unit)})

            </option>

        `).join("")}

    `;

}


// Display connected ingredients in table

function renderMenuIngredients() {

    const container =
        document.getElementById("ingredient-list");

    if (!container) return;


    container.innerHTML = menuIngredients.length

        ? menuIngredients.map(item => `

            <tr>

                <td>
                    ${escapeHTML(item.menu_name)}
                </td>

                <td>
                    ${escapeHTML(item.ingredient_name)}
                </td>

                <td>
                    ${escapeHTML(item.quantity_required)}
                    ${escapeHTML(item.unit)}
                </td>

                <td>

                    <button
                        class="small-btn delete-btn"
                        onclick="deleteMenuIngredient(${Number(item.id)})">

                        <i class="fa-solid fa-trash"></i>
                        Remove

                    </button>

                </td>

            </tr>

        `).join("")

        : `

            <tr>
                <td colspan="4">
                    No ingredient connections yet.
                </td>
            </tr>

        `;

}


// Connect ingredient to food item

document.getElementById("ingredient-form").addEventListener(
    "submit",
    async event => {

        event.preventDefault();

        const menu_item_id = Number(
            document.getElementById("ingredient-menu-item").value
        );

        const inventory_id = Number(
            document.getElementById("ingredient-inventory-item").value
        );

        const quantity_required = Number(
            document.getElementById("ingredient-quantity").value
        );


        // Validate input

        if (
            !menu_item_id ||
            !inventory_id ||
            !Number.isFinite(quantity_required) ||
            quantity_required <= 0
        ) {

            showToast("Please enter valid ingredient details.");

            return;

        }


        try {

            await apiRequest("/menu-ingredients", {

                method: "POST",

                body: JSON.stringify({

                    menu_item_id,
                    inventory_id,
                    quantity_required

                })

            });


            // Reset form

            event.target.reset();

            showToast("Ingredient connected successfully!");


            // Reload backend data

            await loadAllData();

        } catch (error) {

            showToast(error.message);

        }

    }
);


// Remove ingredient connection

async function deleteMenuIngredient(id) {

    if (!confirm("Remove this ingredient connection?")) {
        return;
    }

    try {

        await apiRequest(`/menu-ingredients/${id}`, {

            method: "DELETE"

        });

        showToast("Ingredient connection removed!");

        await loadAllData();

    } catch (error) {

        showToast(error.message);

    }

}


// ==========================================
// REPORTS & ANALYTICS
// ==========================================

// Load reports from backend

async function loadReports() {

    const message = document.getElementById("reports-message");

    message.textContent = "Loading sales report...";

    try {

        const data = await apiRequest("/reports");

        if (!data.success) {
            throw new Error("Unable to load sales report.");
        }

        const today = data.today || {};

        document.getElementById("report-total-sales").textContent =
            currency(today.total_sales);

        document.getElementById("report-total-orders").textContent =
            today.total_orders || 0;

        document.getElementById("report-completed-orders").textContent =
            today.completed_orders || 0;

        document.getElementById("report-cancelled-orders").textContent =
            today.cancelled_orders || 0;

        const history = data.history || [];

        renderSalesHistory(history);

        renderSalesChart(history);

        message.textContent =
            "Sales report updated successfully.";

    } catch (error) {

        console.error("Reports Error:", error);

        message.textContent =
            "Unable to load reports: " + error.message;

    }

}


// Display sales history in table

function renderSalesHistory(history) {

    const container =
        document.getElementById("sales-history-list");

    if (!history.length) {

        container.innerHTML = `
            <tr>
                <td colspan="3">No sales history available.</td>
            </tr>
        `;

        return;

    }

    container.innerHTML = history.map(item => `

        <tr>

            <td>${escapeHTML(item.sale_date)}</td>

            <td>${Number(item.total_orders || 0)}</td>

            <td>${currency(item.total_sales)}</td>

        </tr>

    `).join("");

}


// Display daily sales chart

function renderSalesChart(history) {

    const canvas = document.getElementById("sales-chart");

    if (!canvas || typeof Chart === "undefined") return;

    if (salesChart) {

        salesChart.destroy();

        salesChart = null;

    }

    const labels = history.map(item => {

        const date = new Date(item.sale_date + "T00:00:00");

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short"
        });

    });

    const sales = history.map(item =>
        Number(item.total_sales || 0)
    );

    salesChart = new Chart(canvas, {

        type: "bar",

        data: {

            labels: labels,

            datasets: [{

                label: "Daily Sales (₹)",

                data: sales,

                backgroundColor: "rgba(232, 117, 40, 0.75)",

                borderColor: "#e87528",

                borderWidth: 1,

                borderRadius: 6

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: true
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return "Sales: " + currency(context.raw);
                        }
                    }
                }

            },

            scales: {

                y: {

                    beginAtZero: true,

                    ticks: {
                        callback: function(value) {
                            return "₹" + value;
                        }
                    }

                },

                x: {
                    grid: {
                        display: false
                    }
                }

            }

        }

    });

}


// ==========================================
// LOAD DATA FROM EXPRESS BACKEND
// ==========================================

async function loadAllData() {

    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) return;

    try {

        const [

            menuData,

            orderData,

            tableData,

            inventoryData,

            reservationData,

            ingredientData

        ] = await Promise.all([

            apiRequest("/menu"),

            apiRequest("/orders"),

            apiRequest("/tables"),

            apiRequest("/inventory"),

            apiRequest("/reservations"),

            apiRequest("/menu-ingredients")

        ]);


        // Store backend data

        menuItems = menuData;

        orders = orderData;

        tables = tableData;

        inventory = inventoryData;

        reservations = reservationData;

        menuIngredients = ingredientData;


        // Update all pages

        renderDashboard();

        renderMenu();

        renderOrders();

        renderTables();

        renderReservations();

        renderInventory();


        // Update recipe / ingredient management

        updateIngredientOptions();

        renderMenuIngredients();

    } catch (error) {

        console.error("Backend Error:", error);

        if (!localStorage.getItem(TOKEN_KEY)) {
            return;
        }

        showToast(
            "Unable to load data. Check your backend server and API routes."
        );

    }

}


// ==========================================
// INITIALIZE APPLICATION
// ==========================================

// Display today's date

document.getElementById("today-date").textContent =

    new Date().toLocaleDateString("en-IN", {

        day: "numeric",

        month: "short",

        year: "numeric"

    });


// Minimum reservation date

const today = new Date();

const localToday = [

    today.getFullYear(),

    String(today.getMonth() + 1).padStart(2, "0"),

    String(today.getDate()).padStart(2, "0")

].join("-");


document.getElementById("reservation-date").min = localToday;


// Restore existing login session

const savedToken = localStorage.getItem(TOKEN_KEY);

const savedAdmin = localStorage.getItem(ADMIN_KEY);


if (savedToken) {

    let admin = {};

    try {

        admin = savedAdmin ? JSON.parse(savedAdmin) : {};

    } catch (error) {

        admin = {};

    }

    showDashboard(admin);

    loadAllData();

} else {

    showLoginScreen();

}
// ==========================================
// AUTOMATIC TABLE STATUS REFRESH
// ==========================================

setInterval(async () => {

    if (!localStorage.getItem(TOKEN_KEY)) return;

    try {

        tables = await apiRequest("/tables");

        renderTables();

        renderDashboard();

        // Refresh order table choices if order modal is open.
        const orderModal = document.getElementById("order-modal");

        if (orderModal.classList.contains("show")) {

            updateOrderTableOptions();

        }

    } catch (error) {

        console.error("Automatic table refresh failed:", error);

    }

}, 30000);