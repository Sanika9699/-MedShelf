// ==========================================
// MEDSHELF - SMART HOUSEHOLD MEDICINE MANAGER
// ==========================================

// STORAGE KEYS
const STORAGE_MED = "medshelf_v2_medicines";
const STORAGE_SHOP = "medshelf_v2_shopping";
const STORAGE_FAMILY = "medshelf_v2_family";
const STORAGE_THEME = "medshelf_v2_theme";

// DEFAULT FAMILY
const defaultFamily = [
    { id: "me", name: "You", emoji: "👩" },
    { id: "father", name: "Father", emoji: "👨" },
    { id: "mother", name: "Mother", emoji: "👩" },
    { id: "grandmother", name: "Grandmother", emoji: "👵" }
];

// LOAD DATA
let medicines = JSON.parse(
    localStorage.getItem(STORAGE_MED) || "[]"
);

let shopping = JSON.parse(
    localStorage.getItem(STORAGE_SHOP) || "[]"
);

let family = JSON.parse(
    localStorage.getItem(STORAGE_FAMILY) ||
    JSON.stringify(defaultFamily)
);

// APPLICATION STATE
let currentPage = "dashboard";
let searchTerm = "";
let activeFilter = "all";

// SHORTCUT
const $ = id => document.getElementById(id);


// ==========================================
// SAVE DATA
// ==========================================

function save() {

    localStorage.setItem(
        STORAGE_MED,
        JSON.stringify(medicines)
    );

    localStorage.setItem(
        STORAGE_SHOP,
        JSON.stringify(shopping)
    );

    localStorage.setItem(
        STORAGE_FAMILY,
        JSON.stringify(family)
    );

}


// ==========================================
// DATE FUNCTIONS
// ==========================================

function today() {

    let d = new Date();

    d.setHours(0, 0, 0, 0);

    return d;

}


function daysUntil(date) {

    if (!date) return Infinity;

    let d = new Date(date + "T00:00:00");

    return Math.ceil(
        (d - today()) / 86400000
    );

}


function expiryStatus(medicine) {

    let days = daysUntil(medicine.expiry);

    if (days < 0) {
        return "expired";
    }

    if (days <= 7) {
        return "expiring";
    }

    if (medicine.quantity <= 0) {
        return "out";
    }

    if (medicine.quantity <= Number(medicine.minimum || 0)) {
        return "low";
    }

    return "safe";

}


function statusLabel(status) {

    const labels = {
        safe: "Healthy stock",
        low: "Low stock",
        out: "Out of stock",
        expiring: "Expiring soon",
        expired: "Expired"
    };

    return labels[status] || status;

}


function dateText(date) {

    if (!date) return "Not set";

    return new Date(date + "T00:00:00")
        .toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

}


// ==========================================
// SECURITY HELPER
// ==========================================

function esc(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[character])
    );

}


// ==========================================
// FAMILY FUNCTIONS
// ==========================================

function memberName(id) {

    return family.find(member => member.id === id)?.name
        || "Household";

}


// ==========================================
// MEDICINE FILTERING
// ==========================================

function filteredMeds() {

    return medicines.filter(medicine => {

        const searchMatch = !searchTerm ||
            `${medicine.name} ${medicine.category} ${medicine.owner} ${medicine.location}`
                .toLowerCase()
                .includes(searchTerm.toLowerCase());

        const filterMatch =
            activeFilter === "all" ||
            expiryStatus(medicine) === activeFilter;

        return searchMatch && filterMatch;

    });

}


// ==========================================
// PAGE NAVIGATION
// ==========================================

function pageTitle() {

    const titles = {
        dashboard: "Dashboard",
        medicines: "Medicine cabinet",
        expiry: "Expiry tracker",
        family: "Family profiles",
        shopping: "Smart shopping",
        analytics: "Analytics"
    };

    return titles[currentPage];

}


function setPage(page) {

    currentPage = page;

    document.querySelectorAll(".nav-item[data-page]")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.page === page
            );

        });

    $("pageCrumb").textContent = pageTitle();

    $("sidebar").classList.remove("open");

    render();

}


// ==========================================
// DASHBOARD STATISTICS
// ==========================================

function stats() {

    return {

        total: medicines.length,

        units: medicines.reduce(
            (total, medicine) =>
                total + Number(medicine.quantity || 0),
            0
        ),

        low: medicines.filter(medicine =>
            ["low", "out"].includes(expiryStatus(medicine))
        ).length,

        soon: medicines.filter(medicine =>
            ["expiring", "expired"].includes(expiryStatus(medicine))
        ).length

    };

}


// ==========================================
// SMART INSIGHTS
// ==========================================

function insights() {

    let s = stats();

    let output = [];

    if (s.soon) {

        output.push({
            icon: "⚠️",
            text: `<strong>${s.soon} medicine${s.soon > 1 ? "s" : ""}</strong> need an expiry review.`
        });

    }

    if (s.low) {

        output.push({
            icon: "📦",
            text: `<strong>${s.low} item${s.low > 1 ? "s" : ""}</strong> are at or below minimum stock.`
        });

    }

    let locationCount = medicines.filter(
        medicine => medicine.location?.trim()
    ).length;

    if (medicines.length) {

        output.push({
            icon: "📍",
            text: `<strong>${Math.round(locationCount / medicines.length * 100)}%</strong> of your medicines have a recorded storage location.`
        });

    }

    if (!output.length) {

        output.push({
            icon: "✨",
            text: "Your cabinet looks organized. Add medicines to get personalized inventory insights."
        });

    }

    return output;

}


// ==========================================
// ALERTS
// ==========================================

function alerts() {

    return medicines
        .filter(medicine =>
            ["expired", "expiring", "low", "out"]
                .includes(expiryStatus(medicine))
        )
        .sort(
            (a, b) =>
                daysUntil(a.expiry) - daysUntil(b.expiry)
        );

}


// ==========================================
// CATEGORY ICONS
// ==========================================

function medIcon(category) {

    const icons = {
        Tablets: "💊",
        Capsules: "💊",
        Syrup: "🧴",
        "First aid": "🩹",
        Supplements: "🌿",
        Other: "📦"
    };

    return icons[category] || "💊";

}


// ==========================================
// RENDER PAGE
// ==========================================

function render() {

    const page = $("pageContent");

    if (currentPage === "dashboard") {
        page.innerHTML = dashboardHTML();
    }

    else if (currentPage === "medicines") {
        page.innerHTML = medicinesHTML();
    }

    else if (currentPage === "expiry") {
        page.innerHTML = expiryHTML();
    }

    else if (currentPage === "family") {
        page.innerHTML = familyHTML();
    }

    else if (currentPage === "shopping") {
        page.innerHTML = shoppingHTML();
    }

    else {
        page.innerHTML = analyticsHTML();
    }

    $("navMedicineCount").textContent = medicines.length;

    attachPageEvents();

}


// ==========================================
// COMMON PAGE HEADING
// ==========================================

function heading(title, subtitle) {

    return `
        <div class="page-heading">

            <div>
                <h2>${title}</h2>
                <p>${subtitle}</p>
            </div>

            <div class="date-chip">
                ${new Date().toLocaleDateString("en-IN", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                })}
            </div>

        </div>
    `;

}


// ==========================================
// STAT CARD
// ==========================================

function statCard(icon, color, label, value, foot) {

    return `
        <div class="stat-card">

            <div class="stat-top">
                <span class="stat-icon ${color}">
                    ${icon}
                </span>
            </div>

            <div class="stat-label">${label}</div>

            <div class="stat-value">${value}</div>

            <div class="stat-foot">${foot}</div>

        </div>
    `;

}


// ==========================================
// DASHBOARD
// ==========================================

function dashboardHTML() {

    let s = stats();

    let a = alerts();

    let soon = medicines.filter(medicine =>
        daysUntil(medicine.expiry) >= 0 &&
        daysUntil(medicine.expiry) <= 30
    );

    return `

    ${heading(
        "Good evening 👋",
        "Here's your household medicine cabinet at a glance."
    )}

    <section class="hero">

        <div class="hero-content">

            <div class="hero-kicker">
                YOUR HOME HEALTH HUB
            </div>

            <h2>
                A healthier home starts with being organized.
            </h2>

            <p>
                Keep track of your supplies, expiry dates and
                household stock — all in one place.
            </p>

            <div class="hero-actions">

                <button class="hero-btn" data-action="add">
                    ＋ Add medicine
                </button>

                <button class="hero-btn hero-ghost" data-page="medicines">
                    View cabinet →
                </button>

            </div>

        </div>

        <div class="hero-illustration">
            🩺
        </div>

    </section>


    <div class="stats-grid">

        ${statCard(
            "▤",
            "green",
            "Total medicines",
            s.total,
            "In your cabinet"
        )}

        ${statCard(
            "▣",
            "blue",
            "Total units",
            s.units,
            "Across all inventory"
        )}

        ${statCard(
            "⚠",
            "orange",
            "Low stock",
            s.low,
            "Need restocking"
        )}

        ${statCard(
            "◷",
            "red",
            "Expiry alerts",
            s.soon,
            "Expired or expiring"
        )}

    </div>


    <div class="dashboard-grid">

        <section class="panel">

            <div class="panel-header">

                <div>
                    <h3>Needs your attention</h3>
                    <p>Priority items in your cabinet</p>
                </div>

                <button class="text-link" data-page="expiry">
                    View tracker →
                </button>

            </div>

            <div class="alert-list">

                ${a.length ?

                    a.slice(0, 5).map(medicine => `

                        <div class="alert-row">

                            <div class="alert-symbol
                                ${expiryStatus(medicine) === "expired"
                                    ? "red" : ""}">
                                ${["low", "out"].includes(
                                    expiryStatus(medicine)
                                ) ? "📦" : "⚠"}
                            </div>

                            <div>

                                <strong>
                                    ${esc(medicine.name)}
                                </strong>

                                <small>

                                    ${["low", "out"].includes(
                                        expiryStatus(medicine)
                                    )

                                        ? `${medicine.quantity} left · minimum ${medicine.minimum}`

                                        : daysUntil(medicine.expiry) < 0

                                            ? "Expired"

                                            : `Expires in ${daysUntil(medicine.expiry)} days · ${dateText(medicine.expiry)}`

                                    }

                                </small>

                            </div>

                            <span class="alert-tag">
                                ${statusLabel(expiryStatus(medicine))}
                            </span>

                        </div>

                    `).join("")

                    :

                    `
                    <div class="empty-state">

                        <div class="empty-icon">✨</div>

                        <h3>All clear!</h3>

                        <p>No medicine needs attention right now.</p>

                    </div>
                    `

                }

            </div>

        </section>


        <section class="panel insights-panel">

            <div class="panel-header">

                <div>
                    <h3>Smart insights</h3>
                    <p>Helpful observations from your inventory</p>
                </div>

                <span>✦</span>

            </div>

            ${insights().map(insight => `

                <div class="insight-item">

                    <span class="insight-icon">
                        ${insight.icon}
                    </span>

                    <p>${insight.text}</p>

                </div>

            `).join("")}

        </section>

    </div>


    <div class="bottom-grid">

        <section class="panel">

            <div class="panel-header">

                <div>
                    <h3>Recently added</h3>
                    <p>Your latest cabinet updates</p>
                </div>

                <button class="text-link" data-page="medicines">
                    View all →
                </button>

            </div>

            ${medicines.slice(-4).reverse()
                .map(medicine => miniMedicine(medicine))
                .join("")
                || emptyMini("No medicines added yet")}

        </section>


        <section class="panel">

            <div class="panel-header">

                <div>
                    <h3>Expiring within 30 days</h3>
                    <p>Review these items soon</p>
                </div>

                <button class="text-link" data-page="expiry">
                    See all →
                </button>

            </div>

            ${soon.slice(0, 4)
                .map(medicine => miniMedicine(medicine))
                .join("")
                || emptyMini("Nothing expiring in the next 30 days 🎉")}

        </section>

    </div>

    `;

}


// ==========================================
// MINI MEDICINE ROW
// ==========================================

function miniMedicine(medicine) {

    let status = expiryStatus(medicine);

    return `

        <div class="medicine-mini">

            <div class="med-icon">
                ${medIcon(medicine.category)}
            </div>

            <div class="medicine-mini-info">

                <strong>
                    ${esc(medicine.name)}
                </strong>

                <small>
                    ${medicine.quantity} units · ${dateText(medicine.expiry)}
                </small>

            </div>

            <span class="status-pill status-${status}">
                ${statusLabel(status)}
            </span>

        </div>

    `;

}


function emptyMini(message) {

    return `
        <div class="empty-state">
            <p>${message}</p>
        </div>
    `;

}


// ==========================================
// MEDICINE FILTER TOOLBAR
// ==========================================

function toolbar() {

    return `

        <div class="toolbar">

            <button class="filter-chip ${activeFilter === "all" ? "active" : ""}"
                data-filter="all">
                All
            </button>

            <button class="filter-chip ${activeFilter === "safe" ? "active" : ""}"
                data-filter="safe">
                Healthy
            </button>

            <button class="filter-chip ${activeFilter === "low" ? "active" : ""}"
                data-filter="low">
                Low stock
            </button>

            <button class="filter-chip ${activeFilter === "out" ? "active" : ""}"
                data-filter="out">
                Out of stock
            </button>

            <button class="filter-chip ${activeFilter === "expiring" ? "active" : ""}"
                data-filter="expiring">
                Expiring
            </button>

            <button class="filter-chip ${activeFilter === "expired" ? "active" : ""}"
                data-filter="expired">
                Expired
            </button>

            <select class="filter-select" id="categoryFilter">

                <option value="">All categories</option>

                ${[
                    "Tablets",
                    "Capsules",
                    "Syrup",
                    "First aid",
                    "Supplements",
                    "Other"
                ].map(category => `
                    <option>${category}</option>
                `).join("")}

            </select>

        </div>

    `;

}


// ==========================================
// MEDICINE CABINET PAGE
// ==========================================

function medicinesHTML() {

    let meds = filteredMeds();

    return `

        ${heading(
            "Medicine cabinet",
            "Manage your household inventory and keep track of stock."
        )}

        ${toolbar()}

        <div class="med-grid" id="medGrid">

            ${meds.map(medicine => medicineCard(medicine)).join("") ||

                `
                <div class="panel empty-state"
                    style="grid-column:1/-1">

                    <div class="empty-icon">💊</div>

                    <h3>No medicines found</h3>

                    <p>
                        Try changing your filters or add your first medicine.
                    </p>

                    <button class="primary-btn"
                        data-action="add"
                        style="margin-top:15px">

                        Add medicine

                    </button>

                </div>
                `

            }

        </div>

    `;

}


// ==========================================
// MEDICINE CARD
// ==========================================

function medicineCard(medicine) {

    let status = expiryStatus(medicine);

    let days = daysUntil(medicine.expiry);

    return `

        <article class="med-card"
            data-category="${esc(medicine.category)}">

            <div class="med-card-top">

                <div class="med-icon">
                    ${medIcon(medicine.category)}
                </div>

                <div class="med-card-title">

                    <h3>${esc(medicine.name)}</h3>

                    <p>
                        ${esc(medicine.category)}
                        ·
                        ${esc(memberName(medicine.owner))}
                    </p>

                </div>

                <button class="card-menu"
                    data-action="edit"
                    data-id="${medicine.id}"
                    title="Edit">

                    ✎

                </button>

            </div>


            <div class="med-card-stats">

                <div>

                    <small>Quantity</small>

                    <strong>
                        ${medicine.quantity} units
                    </strong>

                </div>

                <div>

                    <small>Expiry</small>

                    <strong>
                        ${days < 0
                            ? "Expired"
                            : days + " days left"}
                    </strong>

                </div>

            </div>


            <div class="med-card-bottom">

                <span class="location">
                    📍 ${esc(medicine.location || "Location not set")}
                </span>

                <div class="card-actions">

                    <button class="small-action"
                        data-action="edit"
                        data-id="${medicine.id}">

                        Edit

                    </button>

                    <button class="small-action"
                        data-action="delete"
                        data-id="${medicine.id}">

                        Delete

                    </button>

                </div>

            </div>


            <div style="margin-top:11px">

                <span class="status-pill status-${status}">
                    ${statusLabel(status)}
                </span>

            </div>

        </article>

    `;

}


// ==========================================
// EXPIRY TRACKER PAGE
// ==========================================

function expiryHTML() {

    let sorted = [...medicines].sort(
        (a, b) => daysUntil(a.expiry) - daysUntil(b.expiry)
    );

    return `

        ${heading(
            "Expiry tracker",
            "Stay ahead of expiry dates and review medicines in time."
        )}


        <div class="stats-grid">

            ${statCard(
                "✓",
                "green",
                "Safe",
                medicines.filter(m => expiryStatus(m) === "safe").length,
                "More than 7 days remaining"
            )}

            ${statCard(
                "⚠",
                "orange",
                "Expiring soon",
                medicines.filter(m => expiryStatus(m) === "expiring").length,
                "Within 7 days"
            )}

            ${statCard(
                "✕",
                "red",
                "Expired",
                medicines.filter(m => expiryStatus(m) === "expired").length,
                "Past expiry date"
            )}

            ${statCard(
                "◷",
                "blue",
                "Next 30 days",
                medicines.filter(m =>
                    daysUntil(m.expiry) >= 0 &&
                    daysUntil(m.expiry) <= 30
                ).length,
                "Coming up"
            )}

        </div>


        <section class="panel">

            <div class="panel-header">

                <div>
                    <h3>Expiry schedule</h3>
                    <p>Sorted by earliest expiry</p>
                </div>

            </div>


            ${sorted.length ?

                `

                <div class="table-wrap">

                    <table>

                        <thead>

                            <tr>
                                <th>Medicine</th>
                                <th>Owner</th>
                                <th>Expiry date</th>
                                <th>Countdown</th>
                                <th>Status</th>
                            </tr>

                        </thead>

                        <tbody>

                            ${sorted.map(medicine => `

                                <tr>

                                    <td>
                                        <strong>
                                            ${esc(medicine.name)}
                                        </strong>
                                    </td>

                                    <td>
                                        ${esc(memberName(medicine.owner))}
                                    </td>

                                    <td>
                                        ${dateText(medicine.expiry)}
                                    </td>

                                    <td>

                                        ${daysUntil(medicine.expiry) < 0

                                            ? Math.abs(daysUntil(medicine.expiry)) + " days overdue"

                                            : daysUntil(medicine.expiry) + " days"

                                        }

                                    </td>

                                    <td>

                                        <span class="status-pill status-${expiryStatus(medicine)}">

                                            ${statusLabel(expiryStatus(medicine))}

                                        </span>

                                    </td>

                                </tr>

                            `).join("")}

                        </tbody>

                    </table>

                </div>

                `

                :

                emptyMini("Add medicines to see their expiry schedule.")

            }

        </section>

    `;

}


// ==========================================
// FAMILY PROFILES PAGE
// ==========================================

function familyHTML() {

    return `

        ${heading(
            "Family profiles",
            "See household inventory organized by family member."
        )}


        <div class="family-grid">

            ${family.map(member => {

                let count = medicines.filter(
                    medicine => medicine.owner === member.id
                ).length;

                let low = medicines.filter(
                    medicine =>
                        medicine.owner === member.id &&
                        ["low", "out"].includes(expiryStatus(medicine))
                ).length;

                return `

                    <div class="family-card">

                        <div class="family-avatar">
                            ${member.emoji}
                        </div>

                        <h3>${esc(member.name)}</h3>

                        <p>Household member</p>

                        <div class="family-count">
                            ${count} medicines · ${low} low stock
                        </div>

                        <button class="text-link"
                            style="margin-top:12px"
                            data-family="${member.id}">

                            View medicines →

                        </button>

                    </div>

                `;

            }).join("")}


            <button class="family-card" id="addFamily">

                <div class="family-avatar">＋</div>

                <h3>Add member</h3>

                <p>Create another family profile</p>

                <div class="family-count">
                    Personalized inventory
                </div>

            </button>

        </div>


        <section class="panel" style="margin-top:18px">

            <div class="panel-header">

                <div>
                    <h3>Family inventory</h3>
                    <p>Overview of medicines for each member</p>
                </div>

            </div>


            <div class="table-wrap">

                <table>

                    <thead>

                        <tr>
                            <th>Member</th>
                            <th>Medicine</th>
                            <th>Quantity</th>
                            <th>Expiry</th>
                            <th>Status</th>
                        </tr>

                    </thead>

                    <tbody>

                        ${medicines.map(medicine => `

                            <tr>

                                <td>
                                    ${esc(memberName(medicine.owner))}
                                </td>

                                <td>
                                    <strong>${esc(medicine.name)}</strong>
                                </td>

                                <td>${medicine.quantity}</td>

                                <td>${dateText(medicine.expiry)}</td>

                                <td>

                                    <span class="status-pill status-${expiryStatus(medicine)}">
                                        ${statusLabel(expiryStatus(medicine))}
                                    </span>

                                </td>

                            </tr>

                        `).join("") ||

                            `
                            <tr>
                                <td colspan="5">
                                    No inventory yet.
                                </td>
                            </tr>
                            `

                        }

                    </tbody>

                </table>

            </div>

        </section>

    `;

}


// ==========================================
// SMART SHOPPING PAGE
// ==========================================

function shoppingHTML() {

    let lowStock = medicines.filter(
        medicine =>
            ["low", "out"].includes(expiryStatus(medicine))
    );

    return `

        ${heading(
            "Smart shopping",
            "Build a household restock list and check off items as you shop."
        )}


        <section class="panel">

            <div class="panel-header">

                <div>
                    <h3>Smart restock suggestions</h3>
                    <p>Based on medicines at or below minimum stock</p>
                </div>

                <button class="primary-btn" id="addShopping">
                    ＋ Add item
                </button>

            </div>


            ${lowStock.map(medicine => `

                <div class="alert-row" style="margin-bottom:8px">

                    <div class="alert-symbol">
                        📦
                    </div>

                    <div>

                        <strong>
                            ${esc(medicine.name)}
                        </strong>

                        <small>
                            ${medicine.quantity} available · minimum ${medicine.minimum}
                        </small>

                    </div>

                    <button class="small-action"
                        data-restock="${medicine.id}">

                        Add to list

                    </button>

                </div>

            `).join("") ||

                `
                <div class="empty-state">

                    <div class="empty-icon">✨</div>

                    <h3>Stock looks good</h3>

                    <p>No automatic restock suggestions right now.</p>

                </div>
                `

            }

        </section>


        <section class="panel" style="margin-top:17px">

            <div class="panel-header">

                <div>

                    <h3>
                        Your shopping list

                        <span class="nav-count">
                            ${shopping.filter(item => !item.done).length} pending
                        </span>

                    </h3>

                    <p>Items you plan to pick up</p>

                </div>

                <button class="text-link" id="clearDone">
                    Clear completed
                </button>

            </div>


            ${shopping.length ?

                shopping.map(item => `

                    <div class="shopping-row ${item.done ? "done" : ""}">

                        <input type="checkbox"
                            data-check="${item.id}"
                            ${item.done ? "checked" : ""}>

                        <label>
                            ${esc(item.name)}
                        </label>

                        <small>
                            ${esc(item.note || "")}
                        </small>

                        <button class="delete-shopping"
                            data-shopdelete="${item.id}">

                            ×

                        </button>

                    </div>

                `).join("")

                :

                `
                <div class="empty-state">

                    <div class="empty-icon">🛒</div>

                    <h3>Your list is empty</h3>

                    <p>
                        Add items manually or use smart restock suggestions above.
                    </p>

                </div>
                `

            }

        </section>

    `;

}


// ==========================================
// ANALYTICS PAGE
// ==========================================

function analyticsHTML() {

    let categories = [
        "Tablets",
        "Capsules",
        "Syrup",
        "First aid",
        "Supplements",
        "Other"
    ];

    let max = Math.max(
        1,
        ...categories.map(category =>
            medicines.filter(m => m.category === category).length
        )
    );

    let safe = medicines.filter(
        m => expiryStatus(m) === "safe"
    ).length;

    let low = medicines.filter(
        m => ["low", "out"].includes(expiryStatus(m))
    ).length;

    let exp = medicines.filter(
        m => ["expired", "expiring"].includes(expiryStatus(m))
    ).length;

    return `

        ${heading(
            "Inventory analytics",
            "A visual summary of your household medicine inventory."
        )}


        <div class="analytics-grid">


            <section class="panel chart-panel">

                <div class="panel-header">

                    <div>
                        <h3>Category distribution</h3>
                        <p>Number of medicines by category</p>
                    </div>

                </div>


                <div class="bar-chart">

                    ${categories.map(category => {

                        let number = medicines.filter(
                            m => m.category === category
                        ).length;

                        let height = Math.max(
                            5,
                            number / max * 100
                        );

                        return `

                            <div class="bar-group">

                                <strong style="font-size:10px">
                                    ${number}
                                </strong>

                                <div class="bar"
                                    style="height:${height}%">
                                </div>

                                <span>${category}</span>

                            </div>

                        `;

                    }).join("")}

                </div>

            </section>


            <section class="panel chart-panel">

                <div class="panel-header">

                    <div>
                        <h3>Inventory status</h3>
                        <p>Stock and expiry overview</p>
                    </div>

                </div>


                <div class="bar-chart">

                    ${[
                        { label: "Healthy", number: safe },
                        { label: "Low stock", number: low },
                        { label: "Expiry", number: exp }
                    ].map(item => `

                        <div class="bar-group">

                            <strong style="font-size:10px">
                                ${item.number}
                            </strong>

                            <div class="bar"
                                style="height:${Math.max(
                                    5,
                                    item.number / Math.max(1, safe + low + exp) * 100
                                )}%">
                            </div>

                            <span>${item.label}</span>

                        </div>

                    `).join("")}

                </div>


                <div class="legend">

                    <span>
                        <i style="background:#43b183"></i>
                        Healthy
                    </span>

                    <span>
                        <i style="background:#c98426"></i>
                        Low stock
                    </span>

                    <span>
                        <i style="background:#d65252"></i>
                        Expiry alert
                    </span>

                </div>

            </section>


            <section class="panel">

                <div class="panel-header">

                    <div>
                        <h3>Inventory summary</h3>
                        <p>Quick totals</p>
                    </div>

                </div>

                ${Object.entries(stats()).map(([key, value]) => `

                    <div class="medicine-mini">

                        <div class="medicine-mini-info">

                            <strong>
                                ${key[0].toUpperCase() + key.slice(1)}
                            </strong>

                        </div>

                        <strong>${value}</strong>

                    </div>

                `).join("")}

            </section>


            <section class="panel">

                <div class="panel-header">

                    <div>
                        <h3>Storage coverage</h3>
                        <p>How organized is your cabinet?</p>
                    </div>

                </div>


                <div style="
                    font:800 34px Manrope;
                    color:var(--green);
                    margin:10px 0
                ">

                    ${medicines.length

                        ? Math.round(
                            medicines.filter(m => m.location)
                                .length / medicines.length * 100
                        )

                        : 0

                    }%

                </div>


                <p style="font-size:11px;color:var(--muted)">

                    of medicines have a storage location recorded

                </p>

            </section>

        </div>

    `;

}


// ==========================================
// PAGE EVENT HANDLERS
// ==========================================

function attachPageEvents() {

    // Navigation buttons
    document.querySelectorAll("[data-page]")
        .forEach(button => {

            button.addEventListener("click", () => {
                setPage(button.dataset.page);
            });

        });


    // Add / edit / delete medicine
    document.querySelectorAll("[data-action]")
        .forEach(button => {

            button.addEventListener("click", () => {

                let action = button.dataset.action;

                if (action === "add") {
                    openModal();
                }

                if (action === "edit") {
                    openModal(button.dataset.id);
                }

                if (action === "delete") {
                    deleteMedicine(button.dataset.id);
                }

            });

        });


    // Status filters
    document.querySelectorAll("[data-filter]")
        .forEach(button => {

            button.addEventListener("click", () => {

                activeFilter = button.dataset.filter;

                render();

            });

        });


    // Category filter
    let categoryFilter = $("categoryFilter");

    if (categoryFilter) {

        categoryFilter.addEventListener("change", () => {

            document.querySelectorAll(".med-card")
                .forEach(card => {

                    card.style.display =
                        !categoryFilter.value ||
                        card.dataset.category === categoryFilter.value
                            ? ""
                            : "none";

                });

        });

    }


    // Family member filter
    document.querySelectorAll("[data-family]")
        .forEach(button => {

            button.addEventListener("click", () => {

                let owner = button.dataset.family;

                searchTerm = "";

                setPage("medicines");

                $("globalSearch").value = "";

                document.querySelectorAll(".med-card")
                    .forEach(card => {

                        let name = card.querySelector("h3").textContent;

                        let medicine = medicines.find(
                            m => m.name === name
                        );

                        card.style.display =
                            medicine?.owner === owner
                                ? ""
                                : "none";

                    });

            });

        });


    // Add family member
    if ($("addFamily")) {

        $("addFamily").onclick = () => {

            let name = prompt("Family member name?");

            if (name?.trim()) {

                family.push({
                    id: "f" + Date.now(),
                    name: name.trim(),
                    emoji: "🧑"
                });

                save();

                render();

                toast("Family profile added");

            }

        };

    }


    // Add shopping item
    if ($("addShopping")) {

        $("addShopping").onclick = addShoppingItem;

    }


    // Clear completed shopping items
    if ($("clearDone")) {

        $("clearDone").onclick = () => {

            shopping = shopping.filter(item => !item.done);

            save();

            render();

        };

    }


    // Add restock suggestion
    document.querySelectorAll("[data-restock]")
        .forEach(button => {

            button.onclick = () => {

                let medicine = medicines.find(
                    m => m.id === button.dataset.restock
                );

                if (
                    medicine &&
                    !shopping.some(item =>
                        item.name.toLowerCase() ===
                        medicine.name.toLowerCase()
                    )
                ) {

                    shopping.push({

                        id: String(Date.now()),

                        name: medicine.name,

                        note: `Restock · ${medicine.category}`,

                        done: false

                    });

                    save();

                    render();

                    toast("Added to shopping list");

                }

                else {

                    toast("Already on your list");

                }

            };

        });


    // Shopping checkbox
    document.querySelectorAll("[data-check]")
        .forEach(checkbox => {

            checkbox.onchange = () => {

                let item = shopping.find(
                    x => x.id === checkbox.dataset.check
                );

                if (item) {
                    item.done = checkbox.checked;
                }

                save();

                render();

            };

        });


    // Delete shopping item
    document.querySelectorAll("[data-shopdelete]")
        .forEach(button => {

            button.onclick = () => {

                shopping = shopping.filter(
                    item => item.id !== button.dataset.shopdelete
                );

                save();

                render();

            };

        });

}


// ==========================================
// MEDICINE MODAL
// ==========================================

function openModal(id = null) {

    let medicine = id
        ? medicines.find(m => m.id === id)
        : null;

    $("medicineForm").reset();

    $("medicineId").value = medicine?.id || "";

    $("modalTitle").textContent =
        medicine ? "Edit medicine" : "Add medicine";

    $("medName").value = medicine?.name || "";

    $("medCategory").value =
        medicine?.category || "Tablets";

    $("medQuantity").value =
        medicine?.quantity ?? "";

    $("medMinimum").value =
        medicine?.minimum ?? 3;

    $("medExpiry").value =
        medicine?.expiry || "";

    $("medLocation").value =
        medicine?.location || "";

    $("medNotes").value =
        medicine?.notes || "";


    $("medOwner").innerHTML = family.map(member => `

        <option value="${member.id}">
            ${esc(member.name)}
        </option>

    `).join("");


    $("medOwner").value =
        medicine?.owner || family[0]?.id;


    $("modalBackdrop").classList.add("show");

}


function closeModal() {

    $("modalBackdrop").classList.remove("show");

}


// ==========================================
// SAVE MEDICINE FORM
// ==========================================

$("medicineForm").addEventListener("submit", event => {

    event.preventDefault();

    let id = $("medicineId").value;

    let medicineData = {

        id: id || String(Date.now()),

        name: $("medName").value.trim(),

        category: $("medCategory").value,

        quantity: Number($("medQuantity").value),

        minimum: Number($("medMinimum").value),

        expiry: $("medExpiry").value,

        owner: $("medOwner").value,

        location: $("medLocation").value.trim(),

        notes: $("medNotes").value.trim()

    };


    if (id) {

        medicines = medicines.map(medicine =>
            medicine.id === id
                ? medicineData
                : medicine
        );

    }

    else {

        medicines.push(medicineData);

    }


    save();

    closeModal();

    render();

    toast(id ? "Medicine updated" : "Medicine added");

});


// ==========================================
// MODAL BUTTONS
// ==========================================

$("addMedicineBtn").onclick = () => openModal();

$("closeModal").onclick = closeModal;

$("cancelModal").onclick = closeModal;


$("modalBackdrop").addEventListener("click", event => {

    if (event.target === $("modalBackdrop")) {
        closeModal();
    }

});


// ==========================================
// DELETE MEDICINE
// ==========================================

function deleteMedicine(id) {

    let medicine = medicines.find(m => m.id === id);

    if (
        medicine &&
        confirm(`Delete ${medicine.name} from your cabinet?`)
    ) {

        medicines = medicines.filter(m => m.id !== id);

        save();

        render();

        toast("Medicine deleted");

    }

}


// ==========================================
// GLOBAL SEARCH
// ==========================================

$("globalSearch").addEventListener("input", event => {

    searchTerm = event.target.value;

    if (currentPage !== "medicines") {

        setPage("medicines");

    }

    else {

        render();

    }

});


// ==========================================
// DARK MODE
// ==========================================

$("themeBtn").onclick = () => {

    document.body.classList.toggle("dark");

    let dark = document.body.classList.contains("dark");

    localStorage.setItem(
        STORAGE_THEME,
        dark ? "dark" : "light"
    );

    $("themeText").textContent =
        dark ? "Light mode" : "Dark mode";

};


// LOAD SAVED THEME

if (localStorage.getItem(STORAGE_THEME) === "dark") {

    document.body.classList.add("dark");

    $("themeText").textContent = "Light mode";

}


// ==========================================
// MOBILE MENU
// ==========================================

$("mobileMenu").onclick = () => {

    $("sidebar").classList.toggle("open");

};


// ==========================================
// NOTIFICATIONS
// ==========================================

$("notificationBtn").onclick = () => {

    $("notificationPanel").classList.toggle("show");

    renderNotifications();

};


$("closeNotifications").onclick = () => {

    $("notificationPanel").classList.remove("show");

};


function renderNotifications() {

    let currentAlerts = alerts();

    $("notificationList").innerHTML = currentAlerts.length

        ?

        currentAlerts.map(medicine => `

            <div class="notification-item">

                <span>
                    ${["expired", "expiring"].includes(
                        expiryStatus(medicine)
                    ) ? "⚠️" : "📦"}
                </span>

                <p>

                    <strong>${esc(medicine.name)}</strong>

                    <br>

                    ${statusLabel(expiryStatus(medicine))}

                    ·

                    ${["low", "out"].includes(expiryStatus(medicine))

                        ? medicine.quantity + " units remaining"

                        : daysUntil(medicine.expiry) < 0

                            ? "Expired " + Math.abs(
                                daysUntil(medicine.expiry)
                            ) + " days ago"

                            : "Expires in " +
                                daysUntil(medicine.expiry) +
                                " days"

                    }

                </p>

            </div>

        `).join("")

        :

        `
        <div class="empty-state">
            <p>You're all caught up. ✨</p>
        </div>
        `;

}


// ==========================================
// ADD SHOPPING ITEM
// ==========================================

function addShoppingItem() {

    let name = prompt(
        "What item should be added to your shopping list?"
    );

    if (name?.trim()) {

        shopping.push({

            id: String(Date.now()),

            name: name.trim(),

            note: "Added manually",

            done: false

        });

        save();

        render();

        toast("Shopping item added");

    }

}


// ==========================================
// EXPORT INVENTORY TO CSV
// ==========================================

$("exportBtn").onclick = () => {

    let rows = [

        [
            "Name",
            "Category",
            "Quantity",
            "Minimum stock",
            "Expiry",
            "Owner",
            "Location",
            "Notes"
        ],

        ...medicines.map(medicine => [

            medicine.name,

            medicine.category,

            medicine.quantity,

            medicine.minimum,

            medicine.expiry,

            memberName(medicine.owner),

            medicine.location,

            medicine.notes

        ])

    ];


    let csv = rows.map(row =>

        row.map(value =>

            `"${String(value ?? "").replaceAll('"', '""')}"`

        ).join(",")

    ).join("\n");


    let blob = new Blob(
        [csv],
        { type: "text/csv" }
    );


    let url = URL.createObjectURL(blob);

    let a = document.createElement("a");

    a.href = url;

    a.download = "medshelf-inventory.csv";

    a.click();

    URL.revokeObjectURL(url);

    toast("Inventory exported");

};


// ==========================================
// TOAST MESSAGE
// ==========================================

function toast(message) {

    let toastElement = $("toast");

    toastElement.textContent = message;

    toastElement.classList.add("show");

    clearTimeout(window.toastTimer);

    window.toastTimer = setTimeout(() => {

        toastElement.classList.remove("show");

    }, 2500);

}


// ==========================================
// KEYBOARD SHORTCUTS
// ==========================================

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

        closeModal();

        $("notificationPanel").classList.remove("show");

    }


    // Ctrl + K / Cmd + K to search
    if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
    ) {

        event.preventDefault();

        $("globalSearch").focus();

    }

});


// ==========================================
// INITIALIZE APPLICATION
// ==========================================

render();