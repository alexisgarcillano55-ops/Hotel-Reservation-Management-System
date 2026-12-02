
// ==================================
// 1. GET DATA SAFELY
// ==================================

function getData(key, fallback) {
    try {
        let data = JSON.parse(localStorage.getItem(key));
        return data || fallback;
    } catch {
        return fallback;
    }
}

function getUsers() {
    return getData("gh_users", []);
}

function getCustomers() {
    return getUsers().filter(user => user.role === "user");
}

function getReservations() {
    return getData("reservations", []);
}

function getPayments() {
    return getData("payments", []);
}

function getRooms() {
    return getData("rooms", []);
}

let peso = "\u20B1";


// ==================================
// 2. ADMIN LOGIN CHECK
// ==================================

let sessionId = localStorage.getItem("gh_session");

let admin = getUsers().find(user =>
    String(user.id) === String(sessionId) &&
    user.role === "admin"
);

if (!admin) {
    alert("Please login as Admin first.");
    window.location.href = "index.html";
}


// ==================================
// 3. DEFAULT ROOMS
// ==================================

let defaultRooms = [
    { number: 101, type: "Single", price: 1500, status: "Available" },
    { number: 102, type: "Single", price: 1500, status: "Available" },
    { number: 103, type: "Single", price: 1500, status: "Available" },
    { number: 104, type: "Double", price: 2000, status: "Available" },
    { number: 105, type: "Double", price: 2000, status: "Available" },
    { number: 106, type: "Double", price: 2000, status: "Available" },
    { number: 107, type: "Deluxe", price: 2500, status: "Available" },
    { number: 108, type: "Deluxe", price: 2500, status: "Available" },
    { number: 109, type: "Family", price: 3500, status: "Available" },
    { number: 110, type: "Family", price: 3500, status: "Available" }
];

let savedRooms = getRooms();
let rooms = savedRooms.length > 0 ? savedRooms : defaultRooms;

function saveRooms() {
    localStorage.setItem("rooms", JSON.stringify(rooms));
}


// ==================================
// 4. UPDATE ROOM STATUS
// ==================================

function updateRoomStatus() {
    let reservations = getReservations();

    rooms.forEach(room => {
        let booked = reservations.some(reservation =>
            String(reservation.room) === String(room.number) &&
            ["Pending", "Confirmed", "Approved"].includes(
                String(reservation.status).toLowerCase()
                    .replace(/^./, letter => letter.toUpperCase())
            )
        );

        room.status = booked ? "Booked" : "Available";
    });

    saveRooms();
}


// ==================================
// 5. UPDATE DASHBOARD
// ==================================

function updateDashboard() {
    updateRoomStatus();

    let totalRooms = document.getElementById("totalRooms");
    let availableRooms = document.getElementById("availableRooms");
    let totalReservations = document.getElementById("totalReservations");
    let totalCustomers = document.getElementById("totalCustomers");

    if (totalRooms) totalRooms.textContent = rooms.length;

    if (availableRooms) {
        availableRooms.textContent =
            rooms.filter(room => room.status === "Available").length;
    }

    if (totalReservations) {
        totalReservations.textContent = getReservations().length;
    }

    if (totalCustomers) {
        totalCustomers.textContent = getCustomers().length;
    }
}


// ==================================
// 6. DISPLAY ROOMS
// ==================================

function displayRooms() {
    let list = document.getElementById("roomList");
    if (!list) return;

    updateRoomStatus();
    list.innerHTML = "";

    rooms.forEach((room, index) => {
        list.innerHTML += `
            <tr>
                <td>${room.number}</td>
                <td>${room.type}</td>
                <td>${peso}${Number(room.price).toLocaleString()}</td>
                <td>${room.status}</td>
                <td>
                    <button onclick="deleteRoom(${index})">Delete</button>
                </td>
            </tr>
        `;
    });
}


// ==================================
// 7. ADD ROOM
// ==================================

function addRoom() {
    let number = prompt("Enter Room Number:");

    if (!number || !number.trim()) return;

    if (rooms.some(room => String(room.number) === number.trim())) {
        alert("Room already exists!");
        return;
    }

    let type = prompt("Enter Room Type:");
    if (!type || !type.trim()) return;

    let price = Number(prompt("Enter Room Price:"));

    if (!Number.isFinite(price) || price <= 0) {
        alert("Invalid price!");
        return;
    }

    rooms.push({
        number: number.trim(),
        type: type.trim(),
        price: price,
        status: "Available"
    });

    saveRooms();
    refreshAll();

    alert("Room added successfully!");
}


// ==================================
// 8. DELETE ROOM
// ==================================

function deleteRoom(index) {
    if (!confirm("Delete this room?")) return;

    rooms.splice(index, 1);

    saveRooms();
    refreshAll();
}


// ==================================
// 9. DISPLAY CUSTOMERS
// ==================================

function displayCustomers() {
    let list = document.getElementById("customerList");
    if (!list) return;

    let customers = getCustomers();
    list.innerHTML = "";

    if (customers.length === 0) {
        list.innerHTML = `
            <tr><td colspan="2">No customers registered yet.</td></tr>
        `;
        return;
    }

    customers.forEach(customer => {
        list.innerHTML += `
            <tr>
                <td>${customer.name || ""}</td>
                <td>${customer.email || ""}</td>
            </tr>
        `;
    });
}


// ==================================
// 10. DISPLAY RESERVATIONS
// ==================================

function displayReservations() {
    let list = document.getElementById("reservationList");
    if (!list) return;

    let reservations = getReservations();
    list.innerHTML = "";

    if (reservations.length === 0) {
        list.innerHTML = `
            <tr><td colspan="5">No reservations yet.</td></tr>
        `;
        return;
    }

    reservations.forEach((reservation, index) => {
        list.innerHTML += `
            <tr>
                <td>${reservation.customer || reservation.name || ""}</td>
                <td>${reservation.room || ""}</td>
                <td>${reservation.checkIn || ""}</td>
                <td>${reservation.checkOut || ""}</td>
                <td>
                    ${reservation.status || "Pending"}
                    <br>
                    ${
                        reservation.status === "Pending"
                        ? `
                            <button onclick="updateReservation(${index}, 'Confirmed')">
                                Approve
                            </button>
                            <button onclick="updateReservation(${index}, 'Cancelled')">
                                Cancel
                            </button>
                        `
                        : "-"
                    }
                </td>
            </tr>
        `;
    });
}


// ==================================
// 11. UPDATE RESERVATION
// ==================================

function updateReservation(index, status) {
    let reservations = getReservations();

    if (!reservations[index]) return;

    reservations[index].status = status;

    localStorage.setItem("reservations", JSON.stringify(reservations));

    refreshAll();
    alert("Reservation updated!");
}


// ==================================
// 12. DISPLAY PAYMENTS
// ==================================

function displayPayments() {
    let list = document.getElementById("paymentList");
    if (!list) return;

    let payments = getPayments();
    list.innerHTML = "";

    if (payments.length === 0) {
        list.innerHTML = `
            <tr><td colspan="7">No payments yet.</td></tr>
        `;
        return;
    }

    payments.forEach((payment, index) => {
        list.innerHTML += `
            <tr>
                <td>${payment.customer || payment.name || "Unknown"}</td>
                <td>${payment.reservation || ("Room " + (payment.room || ""))}</td>
                <td>${peso}${Number(payment.amount || 0).toLocaleString()}</td>
                <td>${payment.method || "-"}</td>
                <td>${payment.date || "-"}</td>
                <td>${payment.status || "Pending"}</td>
                <td>
                    ${
                        payment.status === "Pending"
                        ? `
                            <button onclick="updatePayment(${index}, 'Paid')">
                                Approve
                            </button>
                            <button onclick="updatePayment(${index}, 'Rejected')">
                                Reject
                            </button>
                        `
                        : "-"
                    }
                </td>
            </tr>
        `;
    });
}


// ==================================
// 13. UPDATE PAYMENT
// ==================================

function updatePayment(index, status) {
    let payments = getPayments();

    if (!payments[index]) return;

    payments[index].status = status;

    localStorage.setItem("payments", JSON.stringify(payments));

    refreshAll();

    alert("Payment updated to " + status + "!");
}


// ==================================
// 14. SWITCH ADMIN PAGES
// ==================================

function showPage(page) {
    document.querySelectorAll(".page").forEach(section => {
        section.style.display = "none";
        section.classList.add("hidden");
    });

    let selectedPage = document.getElementById(page);

    if (selectedPage) {
        selectedPage.classList.remove("hidden");
        selectedPage.style.display = "block";
    }

    let titles = {
        dashboard: "Dashboard",
        rooms: "Room Management",
        reservations: "Reservations",
        customers: "Customers",
        payments: "Payments"
    };

    let title = document.getElementById("pageTitle");

    if (title) {
        title.textContent = titles[page] || "Dashboard";
    }

    refreshAll();
}


// ==================================
// 15. REFRESH ALL
// ==================================

function refreshAll() {
    rooms = getRooms().length > 0 ? getRooms() : defaultRooms;

    updateDashboard();
    displayRooms();
    displayCustomers();
    displayReservations();
    displayPayments();
}


// ==================================
// 16. LOGOUT
// ==================================

function logout() {
    localStorage.removeItem("gh_session");
    window.location.href = "index.html";
}


// ==================================
// 17. NAVIGATION BUTTONS
// ==================================

document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", function() {
        showPage(button.dataset.page);
    });
});


// ==================================
// 18. AUTO REFRESH
// ==================================

window.addEventListener("storage", function(event) {
    if (!admin) return;

    if (
        event.key === "gh_users" ||
        event.key === "reservations" ||
        event.key === "payments" ||
        event.key === "rooms"
    ) {
        refreshAll();
    }
});


// ==================================
// 19. INITIAL DISPLAY
// ==================================

if (admin) {
    if (getRooms().length === 0) {
        saveRooms();
    }

    showPage("dashboard");
}
