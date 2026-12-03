// ==========================================
// GRAND HAVEN HOTEL
// COMPLETE ADMIN JAVASCRIPT
// ==========================================


// 1. DATA MANAGEMENT

function getData(key, fallback = []) {
    try {
        const data = JSON.parse(localStorage.getItem(key));
        if (Array.isArray(fallback) && !Array.isArray(data)) return fallback;
        return data ?? fallback;
    } catch {
        return fallback;
    }
}

function getUsers() {
    return getData("gh_users");
}

function getCustomers() {
    return getUsers().filter(user => user.role === "user");
}

function getReservations() {
    return getData("reservations");
}

function getPayments() {
    return getData("payments");
}

function getRooms() {
    return getData("rooms");
}

function getMaintenance() {
    return getData("ghMaintenance");
}

const peso = "\u20B1";

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}


// 2. ADMIN LOGIN

const sessionId = localStorage.getItem("gh_session");

const admin = getUsers().find(user =>
    String(user.id) === String(sessionId) &&
    user.role === "admin"
);

if (!admin) {
    alert("Please login as Admin first.");
    window.location.href = "index.html";
}


// 3. DEFAULT ROOMS
// Existing saved rooms will not be overwritten.

const defaultRooms = [
    { number: 101, type: "Single", price: 1500 },
    { number: 102, type: "Single", price: 1500 },
    { number: 103, type: "Single", price: 1500 },
    { number: 104, type: "Double", price: 2000 },
    { number: 105, type: "Double", price: 2000 },
    { number: 106, type: "Double", price: 2000 },
    { number: 107, type: "Deluxe", price: 2500 },
    { number: 108, type: "Deluxe", price: 2500 },
    { number: 109, type: "Family", price: 3500 },
    { number: 110, type: "Family", price: 3500 }
];

let rooms = getRooms();

if (localStorage.getItem("rooms") === null) {
    rooms = defaultRooms.map(room => ({
        ...room,
        status: "Available"
    }));

    saveData("rooms", rooms);
}

function saveRooms() {
    saveData("rooms", rooms);
}


// 4. DATE FUNCTIONS

// Local date (hindi UTC), para tama ang petsa sa Pilipinas.
function formatDate(date) {
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");
}

function getToday() {
    return formatDate(new Date());
}

function addDays(dateText, days) {
    const date = new Date(dateText + "T00:00:00");
    date.setDate(date.getDate() + days);
    return formatDate(date);
}

function isValidDate(text) {
    return /^\d{4}-\d{2}-\d{2}$/.test(text) &&
        !isNaN(new Date(text + "T00:00:00")) &&
        formatDate(new Date(text + "T00:00:00")) === text;
}

function normalizeStatus(status) {
    return String(status || "Pending").toLowerCase();
}

function isActiveReservation(reservation) {
    return [
        "pending",
        "confirmed",
        "approved",
        "checked-in"
    ].includes(normalizeStatus(reservation.status));
}

function hasMaintenance(room, checkIn, checkOut) {
    return getMaintenance().some(key => {
        const split = key.lastIndexOf("_");
        const date = key.slice(split + 1);

        return key.slice(0, split) === String(room) &&
            date >= checkIn &&
            date < checkOut;
    });
}


// 5. AUTOMATIC CHECKOUT AND ROOM UPDATE

function updateRoomStatus() {
    const reservations = getReservations();
    const today = getToday();

    let changed = false;

    // Automatically finish reservations after checkout.

    reservations.forEach(reservation => {
        const status = normalizeStatus(reservation.status);

        if (
            reservation.checkOut &&
            reservation.checkOut <= today
        ) {
            if (["confirmed", "approved", "checked-in"].includes(status)) {
                reservation.status = "Completed";
                changed = true;
            }

            if (status === "pending") {
                reservation.status = "Expired";
                changed = true;
            }
        }
    });

    if (changed) {
        saveData("reservations", reservations);
    }

    // Calculate today's room availability.

    rooms.forEach(room => {
        const booked = reservations.some(reservation => {
            if (!isActiveReservation(reservation)) {
                return false;
            }

            if (
                String(reservation.room) !== String(room.number)
            ) {
                return false;
            }

            // If dates are missing, keep the room blocked
            // until the reservation is corrected or removed.

            if (!reservation.checkIn || !reservation.checkOut) {
                return true;
            }

            return (
                reservation.checkIn <= today &&
                reservation.checkOut > today
            );
        });

        if (booked) {
            room.status = "Booked";
        } else if (hasMaintenance(room.number, today, addDays(today, 1))) {
            room.status = "Maintenance";
        } else {
            room.status = "Available";
        }
    });

    saveRooms();
}


// 6. DASHBOARD

function updateDashboard() {
    updateRoomStatus();

    const totalRooms = document.getElementById("totalRooms");
    const availableRooms = document.getElementById("availableRooms");
    const totalReservations = document.getElementById("totalReservations");
    const totalCustomers = document.getElementById("totalCustomers");

    if (totalRooms) {
        totalRooms.textContent = rooms.length;
    }

    if (availableRooms) {
        availableRooms.textContent = rooms.filter(
            room => room.status === "Available"
        ).length;
    }

    // Includes all saved reservation records.
    if (totalReservations) {
        totalReservations.textContent = getReservations().length;
    }

    if (totalCustomers) {
        totalCustomers.textContent = getCustomers().length;
    }
}


// 7. SAFE TEXT DISPLAY

function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// 8. DISPLAY ROOMS

function displayRooms() {
    const list = document.getElementById("roomList");

    if (!list) return;

    updateRoomStatus();

    list.innerHTML = "";

    if (rooms.length === 0) {
        list.innerHTML = `
            <tr>
                <td colspan="5">No rooms available.</td>
            </tr>
        `;
        return;
    }

    rooms.forEach((room, index) => {
        list.innerHTML += `
            <tr>
                <td>${safeText(room.number)}</td>
                <td>${safeText(room.type)}</td>
                <td>${peso}${Number(room.price || 0).toLocaleString()}</td>
                <td>${safeText(room.status)}</td>
                <td>
                    <button onclick="deleteRoom(${index})">
                        Delete
                    </button>
                </td>
            </tr>
        `;
    });
}


// 9. ADD ROOM

function addRoom() {
    const number = prompt("Enter Room Number:");

    if (!number || !number.trim()) return;

    if (rooms.some(room =>
        String(room.number).toLowerCase() === number.trim().toLowerCase()
    )) {
        alert("Room already exists!");
        return;
    }

    const type = prompt("Enter Room Type:");

    if (!type || !type.trim()) return;

    const price = Number(prompt("Enter Room Price:"));

    if (!Number.isFinite(price) || price <= 0) {
        alert("Invalid price!");
        return;
    }

    rooms.push({
        number: number.trim(),
        type: type.trim(),
        price,
        status: "Available"
    });

    saveRooms();
    refreshAll();

    alert("Room added successfully!");
}


// 10. DELETE ROOM

function deleteRoom(index) {
    const room = rooms[index];

    if (!room) return;

    const hasReservation = getReservations().some(reservation =>
        String(reservation.room) === String(room.number) &&
        isActiveReservation(reservation)
    );

    if (hasReservation) {
        alert("Cannot delete a room with an active reservation!");
        return;
    }

    if (!confirm("Delete this room?")) return;

    rooms.splice(index, 1);

    saveRooms();
    refreshAll();

    alert("Room deleted successfully!");
}


// 11. DISPLAY CUSTOMERS

function displayCustomers() {
    const list = document.getElementById("customerList");

    if (!list) return;

    const search = (
        document.getElementById("searchCustomer")?.value || ""
    ).toLowerCase().trim();

    const customers = getCustomers().filter(customer => {
        return (
            String(customer.name || "").toLowerCase().includes(search) ||
            String(customer.email || "").toLowerCase().includes(search)
        );
    });

    list.innerHTML = "";

    if (customers.length === 0) {
        list.innerHTML = `
            <tr>
                <td colspan="3">No customers found.</td>
            </tr>
        `;
        return;
    }

    customers.forEach(customer => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${safeText(customer.name)}</td>
            <td>${safeText(customer.email)}</td>
            <td>
                <button data-id="${safeText(customer.id)}" onclick="deleteCustomer(this.dataset.id)">
                    Delete
                </button>
            </td>
        `;

        list.appendChild(row);
    });
}


// 12. SEARCH CUSTOMERS

function searchCustomers() {
    displayCustomers();
}


// 13. DELETE CUSTOMER

function deleteCustomer(id) {
    if (!confirm("Are you sure you want to delete this customer?")) {
        return;
    }

    const users = getUsers();

    const customer = users.find(user =>
        String(user.id) === String(id) &&
        user.role === "user"
    );

    if (!customer) {
        alert("Customer not found!");
        return;
    }

    const updatedUsers = users.filter(user =>
        !(
            String(user.id) === String(id) &&
            user.role === "user"
        )
    );

    saveData("gh_users", updatedUsers);

    refreshAll();

    alert("Customer deleted successfully!");
}


// 14. DISPLAY RESERVATIONS

function displayReservations() {
    const list = document.getElementById("reservationList");

    if (!list) return;

    const search = (
        document.getElementById("searchReservation")?.value || ""
    ).toLowerCase().trim();

    const reservations = getReservations();

    list.innerHTML = "";

    const filtered = reservations
        .map((reservation, index) => ({ reservation, index }))
        .filter(({ reservation }) => {
            return [
                reservation.customer,
                reservation.name,
                reservation.room,
                reservation.checkIn,
                reservation.checkOut,
                reservation.status || "Pending"
            ].some(value =>
                String(value || "").toLowerCase().includes(search)
            );
        });

    if (filtered.length === 0) {
        list.innerHTML = `
            <tr>
                <td colspan="5">No reservations found.</td>
            </tr>
        `;
        return;
    }

    filtered.forEach(({ reservation, index }) => {
        const status = reservation.status || "Pending";
        const current = normalizeStatus(status);

        let actions = "";

        if (current === "pending") {
            actions = `
                <button onclick="updateReservation(${index}, 'Confirmed')">
                    Approve
                </button>

                <button onclick="updateReservation(${index}, 'Cancelled')">
                    Cancel
                </button>
            `;
        }

        if (
            ["confirmed", "approved"].includes(current) &&
            reservation.checkIn <= getToday()
        ) {
            actions += `
                <button onclick="updateReservation(${index}, 'Checked-in')">
                    Check-in
                </button>
            `;
        }

        if (current === "checked-in") {
            actions += `
                <button onclick="updateReservation(${index}, 'Checked-out')">
                    Check-out
                </button>
            `;
        }

        actions += `
            <button onclick="deleteReservation(${index})">
                Delete
            </button>
        `;

        list.innerHTML += `
            <tr>
                <td>${safeText(reservation.customer || reservation.name || "Unknown")}</td>
                <td>${safeText(reservation.room)}</td>
                <td>${safeText(reservation.checkIn)}</td>
                <td>${safeText(reservation.checkOut)}</td>
                <td>
                    ${safeText(status)}
                    <br>
                    ${actions}
                </td>
            </tr>
        `;
    });
}


// 15. UPDATE RESERVATION

function updateReservation(index, status) {
    const reservations = getReservations();

    if (!reservations[index]) return;

    if (status === "Confirmed") {
        const selected = reservations[index];

        if (
            !selected.checkIn ||
            !selected.checkOut ||
            selected.checkOut <= selected.checkIn
        ) {
            alert("Please check the reservation dates first.");
            return;
        }

        // Pending reservations do not block approval,
        // para hindi mag-block ang dalawang pending sa isa't isa.
        const conflict = reservations.some((reservation, i) => {
            if (i === index) return false;

            if (
                !isActiveReservation(reservation) ||
                normalizeStatus(reservation.status) === "pending"
            ) return false;

            if (
                String(reservation.room) !== String(selected.room)
            ) return false;

            if (!reservation.checkIn || !reservation.checkOut) {
                return true;
            }

            return (
                selected.checkIn < reservation.checkOut &&
                selected.checkOut > reservation.checkIn
            );
        });

        if (conflict) {
            alert("This room is already reserved for those dates!");
            return;
        }

        if (hasMaintenance(selected.room, selected.checkIn, selected.checkOut)) {
            alert("This room is under maintenance on those dates!");
            return;
        }
    }

    reservations[index].status = status;

    saveData("reservations", reservations);

    refreshAll();

    alert("Reservation updated to " + status + "!");
}


// 16. DELETE RESERVATION

function deleteReservation(index) {
    const reservations = getReservations();

    if (!reservations[index]) return;

    if (!confirm("Permanently delete this reservation?")) {
        return;
    }

    reservations.splice(index, 1);

    saveData("reservations", reservations);

    refreshAll();

    alert("Reservation deleted successfully!");
}


// 17. DISPLAY PAYMENTS

function displayPayments() {
    const list = document.getElementById("paymentList");

    if (!list) return;

    const payments = getPayments();

    list.innerHTML = "";

    if (payments.length === 0) {
        list.innerHTML = `
            <tr>
                <td colspan="7">No payments yet.</td>
            </tr>
        `;
        return;
    }

    payments.forEach((payment, index) => {
        const status = normalizeStatus(payment.status);

        let actions = "-";

        if (status === "pending") {
            actions = `
                <button onclick="updatePayment(${index}, 'Paid')">
                    Approve
                </button>

                <button onclick="updatePayment(${index}, 'Rejected')">
                    Reject
                </button>
            `;
        }

        list.innerHTML += `
            <tr>
                <td>${safeText(payment.customer || payment.name || "Unknown")}</td>
                <td>${safeText(payment.reservation || ("Room " + (payment.room || "")))}</td>
                <td>${peso}${Number(payment.amount || 0).toLocaleString()}</td>
                <td>${safeText(payment.method || "-")}</td>
                <td>${safeText(payment.date || "-")}</td>
                <td>${safeText(payment.status || "Pending")}</td>
                <td>${actions}</td>
            </tr>
        `;
    });
}


// 18. UPDATE PAYMENT

function updatePayment(index, status) {
    const payments = getPayments();

    if (!payments[index]) return;

    payments[index].status = status;

    // Itala kung kailan na-Paid, para sa report.
    if (status === "Paid") {
        payments[index].paidDate = getToday();
    }

    saveData("payments", payments);

    refreshAll();

    alert("Payment updated to " + status + "!");
}


// 19. NAVIGATION

function showPage(page) {
    // Iba ang id ng Calendar at Reports sections.
    const pageId = ({ calendar: "calendarPage", reports: "reportsPage" })[page] || page;

    document.querySelectorAll(".page").forEach(section => {
        section.style.display = "none";
        section.classList.add("hidden");
    });

    const selectedPage = document.getElementById(pageId);

    if (selectedPage) {
        selectedPage.classList.remove("hidden");
        selectedPage.style.display = "block";
    }

    const titles = {
        dashboard: "Dashboard",
        rooms: "Room Management",
        reservations: "Reservations",
        customers: "Customers",
        payments: "Payment Management",
        reports: "Reports",
        calendar: "Calendar"
    };

    const title = document.getElementById("pageTitle");

    if (title) {
        title.textContent = titles[page] || "Dashboard";
    }

    document.querySelectorAll("[data-page]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    refreshAll();
}


// 20. REFRESH ALL

function refreshAll() {
    rooms = getRooms();

    updateDashboard();

    displayRooms();
    displayCustomers();
    displayReservations();
    displayPayments();

    if (window.renderReports) window.renderReports();

    if (window.renderCalendar) window.renderCalendar();
}


// 21. LOGOUT

function logout() {
    localStorage.removeItem("gh_session");
    window.location.href = "index.html";
}


// 22. NAVIGATION EVENTS

document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", function() {
        showPage(button.dataset.page);
    });
});


// 23. AUTO REFRESH FROM OTHER TABS

window.addEventListener("storage", function(event) {
    if (
        event.key === "gh_users" ||
        event.key === "reservations" ||
        event.key === "payments" ||
        event.key === "rooms" ||
        event.key === "ghMaintenance"
    ) {
        refreshAll();
    }
});


// 24. AUTOMATIC DATE CHECK

setInterval(function() {
    if (admin) {
        refreshAll();
    }
}, 60000);


// 25. INITIALIZE

if (admin) {
    refreshAll();
    showPage("dashboard");
}

/* ===== EXTRA DASHBOARD FEATURES ===== */

(function () {
    const dashboard = document.querySelector(".dashboard-cards");
    if (!dashboard || document.getElementById("occupiedRooms")) return;

    dashboard.insertAdjacentHTML("beforeend", `
        <div class="card">
            <h3>Occupied Rooms</h3>
            <h2 id="occupiedRooms">0</h2>
        </div>

        <div class="card">
            <h3>Occupancy Rate</h3>
            <h2 id="occupancyRate">0%</h2>
        </div>
    `);

    function updateExtraDashboard() {
        const list = getRooms();
        const occupied = list.filter(room => room.status === "Booked").length;
        const rate = list.length > 0
            ? Math.round((occupied / list.length) * 100)
            : 0;

        document.getElementById("occupiedRooms").textContent = occupied;
        document.getElementById("occupancyRate").textContent = rate + "%";
    }

    updateExtraDashboard();
    setInterval(updateExtraDashboard, 1000);
})();

/* ===== GRAND HAVEN HOTEL - ROOM CALENDAR ===== */

(function () {
    if (!admin || document.getElementById("calendarPage")) return;

    const main = document.querySelector("main");
    if (!main) return;

    const style = document.createElement("style");
    style.textContent = `
        #calendarPage { padding: 20px; }
        #calendarPage.hidden { display: none; }
        .calendar-controls { display:flex; gap:10px; flex-wrap:wrap; margin:20px 0; }
        .calendar-controls button { padding:12px 20px; border:1px solid #ddd; border-radius:9px; background:white; color:#222; cursor:pointer; }
        .calendar-controls button.mode-on { background:#d1a94f; }
        .calendar-legend { display:flex; gap:10px; flex-wrap:wrap; padding:20px; background:white; border-radius:15px; margin:20px 0; }
        .calendar-legend span { padding:8px 14px; border-radius:20px; color:white; font-weight:bold; }
        #calendarPage .booked { background:#2166a5 !important; color:white !important; }
        #calendarPage .checked-in { background:#218653 !important; color:white !important; }
        #calendarPage .checked-out { background:#9299a3 !important; color:white !important; }
        #calendarPage .maintenance { background:#e5e7eb !important; color:#222 !important; }
        .calendar-table-wrap { overflow-x:auto; background:white; color:#222; border-radius:12px; }
        #calendarTable { border-collapse:collapse; min-width:850px; width:100%; }
        #calendarTable th, #calendarTable td { border:1px solid #ddd; padding:12px 8px; text-align:center; min-width:75px; }
        #calendarTable th { background:#f5f6f8; color:#222; }
        #calendarTable .room-name { text-align:left; min-width:120px; font-weight:bold; }
        #calendarTable td button { width:100%; min-height:55px; border:0; cursor:pointer; border-radius:3px; }
        #calendarTable td button.empty { background:white; }
        #calendarTable td button:hover { outline:2px solid #d1a94f; }
        #calendarPage .today { background:#fff6d9; }
    `;
    document.head.appendChild(style);

    main.insertAdjacentHTML("beforeend", `
        <section id="calendarPage" class="page hidden" style="display:none">
            <h1>Calendar</h1>
            <p>14-day room timeline. Click an empty cell to book, or a colored cell for details.</p>

            <div class="calendar-controls">
                <button type="button" id="calPrev">← Prev</button>
                <button type="button" id="calToday">Today</button>
                <button type="button" id="calNext">Next →</button>
                <button type="button" id="calMaintenance">Maintenance Mode: OFF</button>
            </div>

            <div class="calendar-legend">
                <span style="background:#2166a5">Booked</span>
                <span style="background:#218653">Checked-in</span>
                <span style="background:#9299a3">Checked-out</span>
                <span style="background:#e5e7eb;color:#222">Maintenance</span>
            </div>

            <div class="calendar-table-wrap">
                <table id="calendarTable"></table>
            </div>
        </section>
    `);

    // Add Calendar button to existing navigation
    const navButtons = document.querySelectorAll("[data-page]");
    const nav = navButtons.length
        ? navButtons[navButtons.length - 1].parentElement
        : document.querySelector("nav");

    if (nav && !document.querySelector('[data-page="calendar"]')) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "📅 Calendar";
        btn.dataset.page = "calendar";
        if (navButtons.length) {
            btn.className = navButtons[navButtons.length - 1].className;
            btn.classList.remove("active");
        }
        btn.addEventListener("click", () => showPage("calendar"));
        nav.appendChild(btn);
    }

    let offset = 0;
    let maintenanceMode = false;

    function getCalendarData(keys) {
        for (const key of keys) {
            try {
                const value = JSON.parse(localStorage.getItem(key));
                if (Array.isArray(value)) return value;
            } catch (e) {}
        }
        return null;
    }

    function getCalendarRooms() {
        // Sample rooms lang kung wala pang naka-save na data.
        return getCalendarData(["rooms", "hotelRooms", "grandHavenRooms"]) || [
            { roomNumber: "101", type: "Standard" },
            { roomNumber: "102", type: "Standard" },
            { roomNumber: "103", type: "Standard" },
            { roomNumber: "201", type: "Deluxe" },
            { roomNumber: "202", type: "Deluxe" }
        ];
    }

    function getCalendarReservations() {
        return getCalendarData(["reservations", "hotelReservations", "bookings"]) || [];
    }

    function value(obj, names) {
        for (const name of names) {
            if (obj[name] !== undefined && obj[name] !== "") return obj[name];
        }
        return "";
    }

    function dateOnly(date) {
        if (!date) return "";
        if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
        const d = new Date(date);
        return isNaN(d) ? "" : formatDate(d);
    }

    function guestName(booking) {
        return value(booking, ["guestName", "customerName", "customer", "name"]);
    }

    function bookingStatus(booking) {
        return String(value(booking, ["status", "bookingStatus"]) || "Pending").toLowerCase();
    }

    function findBooking(room, date) {
        const matches = getCalendarReservations().filter(r => {
            if (["cancelled", "canceled", "rejected", "expired"].includes(bookingStatus(r))) {
                return false;
            }

            const rRoom = value(r, ["roomNumber", "room", "roomNo"]);
            const checkIn = dateOnly(value(r, ["checkIn", "checkin", "check_in", "startDate"]));
            const checkOut = dateOnly(value(r, ["checkOut", "checkout", "check_out", "endDate"]));

            return String(rRoom) === String(room) &&
                checkIn && checkOut && date >= checkIn && date < checkOut;
        });

        // Unahin ang active booking kaysa sa tapos na.
        return matches.find(r => !["checked-out", "completed"].includes(bookingStatus(r))) ||
            matches[0];
    }

    function renderCalendar() {
        const table = document.getElementById("calendarTable");
        const calendarRooms = getCalendarRooms();
        const maintenance = getMaintenance();
        const today = getToday();
        const start = addDays(today, offset);

        let html = "<thead><tr><th>ROOM</th>";

        for (let i = 0; i < 14; i++) {
            const current = addDays(start, i);
            const day = new Date(current + "T00:00:00");

            html += `<th class="${current === today ? "today" : ""}">
                ${day.toLocaleDateString("en-US", { weekday: "short" })}<br>
                ${day.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </th>`;
        }

        html += "</tr></thead><tbody>";

        calendarRooms.forEach(room => {
            const roomNo = value(room, ["roomNumber", "room", "number", "id"]);
            const type = value(room, ["type", "roomType", "category"]);

            html += `<tr><td class="room-name">${safeText(roomNo)}<br><small>${safeText(type)}</small></td>`;

            for (let i = 0; i < 14; i++) {
                const current = addDays(start, i);
                const booking = findBooking(roomNo, current);
                const isMaintenance = maintenance.includes(`${roomNo}_${current}`);

                let className = "empty";
                let label = "";
                let action = "book";

                if (isMaintenance) {
                    className = "maintenance";
                    label = "Maintenance";
                    action = "toggleMaintenance";
                } else if (booking) {
                    const status = bookingStatus(booking);

                    if (["checked-out", "completed"].includes(status)) {
                        className = "checked-out";
                    } else if (status === "checked-in") {
                        className = "checked-in";
                    } else {
                        className = "booked";
                    }

                    label = guestName(booking) || "Booked";
                    if (status === "pending") label += " (Pending)";
                    action = "details";
                }

                html += `<td><button type="button" class="${className}"
                    data-action="${action}" data-room="${safeText(roomNo)}"
                    data-date="${current}">${safeText(label)}</button></td>`;
            }

            html += "</tr>";
        });

        if (calendarRooms.length === 0) {
            html += `<tr><td colspan="15">No rooms available.</td></tr>`;
        }

        table.innerHTML = html + "</tbody>";
    }

    window.renderCalendar = renderCalendar;

    window.book = function (room, date) {
        if (maintenanceMode) {
            window.toggleMaintenance(room, date);
            return;
        }

        const booking = findBooking(room, date);

        // Puwedeng i-book ulit ang room kung nag-check-out na.
        if (booking && isActiveReservation(booking)) return;

        if (date < getToday()) {
            alert("You cannot book a past date.");
            return;
        }

        const guest = prompt("Enter guest name:");
        if (!guest || !guest.trim()) return;

        const checkOut = prompt("Enter check-out date (YYYY-MM-DD):", addDays(date, 1));
        if (!checkOut) return;

        if (!isValidDate(checkOut.trim()) || checkOut.trim() <= date) {
            alert("Invalid check-out date!");
            return;
        }

        const end = checkOut.trim();
        const reservations = getReservations();

        const conflict = reservations.some(r =>
            String(r.room) === String(room) &&
            isActiveReservation(r) &&
            (!r.checkIn || !r.checkOut || (date < r.checkOut && end > r.checkIn))
        );

        if (conflict) {
            alert("This room is already reserved for those dates!");
            return;
        }

        if (hasMaintenance(room, date, end)) {
            alert("This room is under maintenance on those dates!");
            return;
        }

        reservations.push({
            id: Date.now(),
            customer: guest.trim(),
            room: room,
            checkIn: date,
            checkOut: end,
            status: "Pending"
        });

        saveData("reservations", reservations);
        refreshAll();

        alert("Booking saved!\nRoom: " + room + "\nGuest: " + guest.trim() +
            "\nCheck-in: " + date + "\nCheck-out: " + end);
    };

    window.details = function (room, date) {
        const booking = findBooking(room, date);
        if (!booking) return;

        alert("Guest: " + (guestName(booking) || "Guest") +
            "\nRoom: " + room +
            "\nCheck-in: " + value(booking, ["checkIn", "checkin", "check_in", "startDate"]) +
            "\nCheck-out: " + value(booking, ["checkOut", "checkout", "check_out", "endDate"]) +
            "\nStatus: " + (value(booking, ["status", "bookingStatus"]) || "Pending"));

        // Ang natapos na booking ay puwedeng palitan ng bago.
        if (bookingStatus(booking) === "checked-out" && date >= getToday() &&
            confirm("Room is checked out. Create a new booking?")) {
            window.book(room, date);
        }
    };

    window.toggleMaintenance = function (room, date) {
        const maintenance = getMaintenance();
        const key = `${room}_${date}`;
        const index = maintenance.indexOf(key);

        if (index >= 0) {
            if (!confirm("Remove maintenance for this date?")) return;
            maintenance.splice(index, 1);
        } else {
            maintenance.push(key);
        }

        saveData("ghMaintenance", maintenance);
        refreshAll();
    };

    document.getElementById("calendarTable").addEventListener("click", e => {
        const button = e.target.closest("button[data-action]");
        if (!button) return;

        const { action, room, date } = button.dataset;
        window[action](room, date);
    });

    document.getElementById("calPrev").onclick = () => {
        offset -= 14;
        renderCalendar();
    };

    document.getElementById("calNext").onclick = () => {
        offset += 14;
        renderCalendar();
    };

    document.getElementById("calToday").onclick = () => {
        offset = 0;
        renderCalendar();
    };

    document.getElementById("calMaintenance").onclick = e => {
        maintenanceMode = !maintenanceMode;
        e.target.textContent = "Maintenance Mode: " + (maintenanceMode ? "ON" : "OFF");
        e.target.classList.toggle("mode-on", maintenanceMode);
    };

    renderCalendar();
})();

/* ===== GRAND HAVEN HOTEL - PAYMENT REPORTS ===== */

(function () {
    if (!admin || document.getElementById("reportsPage")) return;

    const main = document.querySelector("main");
    if (!main) return;

    const style = document.createElement("style");
    style.textContent = `
        #reportsPage { padding: 20px; }
        #reportsPage.hidden { display: none; }
        .report-summary { display:flex; gap:15px; flex-wrap:wrap; margin:20px 0; }
        .report-summary div { flex:1; min-width:160px; padding:20px; background:white; color:#222; border-radius:12px; }
        .report-table-wrap { overflow-x:auto; background:white; color:#222; border-radius:12px; }
        #reportsPage table { border-collapse:collapse; width:100%; min-width:650px; }
        #reportsPage th, #reportsPage td { border:1px solid #ddd; padding:12px; text-align:left; color:#222; }
        #reportsPage th { background:#f5f6f8; }
    `;
    document.head.appendChild(style);

    main.insertAdjacentHTML("beforeend", `
        <section id="reportsPage" class="page hidden" style="display:none">
            <h1>Payment Report</h1>

            <div class="report-summary">
                <div><h3>Total Revenue</h3><h2 id="reportTotal"></h2></div>
                <div><h3>Today</h3><h2 id="reportToday"></h2></div>
                <div><h3>This Month</h3><h2 id="reportMonth"></h2></div>
                <div><h3>Paid Transactions</h3><h2 id="reportCount"></h2></div>
            </div>

            <div class="report-table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Customer</th>
                            <th>Reservation</th>
                            <th>Amount</th>
                            <th>Method</th>
                            <th>Date Paid</th>
                        </tr>
                    </thead>
                    <tbody id="reportList"></tbody>
                </table>
            </div>
        </section>
    `);

    // Add Reports button to existing navigation
    const navButtons = document.querySelectorAll("[data-page]");
    const nav = navButtons.length
        ? navButtons[navButtons.length - 1].parentElement
        : document.querySelector("nav");

    if (nav && !document.querySelector('[data-page="reports"]')) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "📊 Reports";
        btn.dataset.page = "reports";
        if (navButtons.length) {
            btn.className = navButtons[navButtons.length - 1].className;
            btn.classList.remove("active");
        }
        btn.addEventListener("click", () => showPage("reports"));
        nav.appendChild(btn);
    }

    function money(amount) {
        return peso + amount.toLocaleString();
    }

    function total(list) {
        return list.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
    }

    function paidOn(payment) {
        return String(payment.paidDate || payment.date || "");
    }

    window.renderReports = function () {
        const paid = getPayments().filter(
            payment => normalizeStatus(payment.status) === "paid"
        );
        const today = getToday();

        document.getElementById("reportTotal").textContent = money(total(paid));
        document.getElementById("reportToday").textContent = money(total(
            paid.filter(payment => paidOn(payment).startsWith(today))
        ));
        document.getElementById("reportMonth").textContent = money(total(
            paid.filter(payment => paidOn(payment).startsWith(today.slice(0, 7)))
        ));
        document.getElementById("reportCount").textContent = paid.length;

        document.getElementById("reportList").innerHTML = paid.length
            ? paid.map(payment => `
                <tr>
                    <td>${safeText(payment.customer || payment.name || "Unknown")}</td>
                    <td>${safeText(payment.reservation || ("Room " + (payment.room || "")))}</td>
                    <td>${money(Number(payment.amount) || 0)}</td>
                    <td>${safeText(payment.method || "-")}</td>
                    <td>${safeText(paidOn(payment) || "-")}</td>
                </tr>
            `).join("")
            : `<tr><td colspan="5">No paid payments yet.</td></tr>`;
    };

    window.renderReports();
})();
