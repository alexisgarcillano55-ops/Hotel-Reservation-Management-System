


// GET USER ACCOUNT
var users = JSON.parse(localStorage.getItem("gh_users")) || [];
var session = localStorage.getItem("gh_session");

var currentUser = users.find(function(user) {
  return user.id === session && user.role === "user";
});

if (!currentUser) {
  window.location.href = "index.html";
}

// SYSTEM DATA
var rooms = [];
var reservations = [];
var payments = [];

var peso = "\u20B1";

// LOAD DATA
function loadData() {
  rooms = JSON.parse(localStorage.getItem("rooms")) || [];
  reservations = JSON.parse(localStorage.getItem("reservations")) || [];
  payments = JSON.parse(localStorage.getItem("payments")) || [];
}

// NAVIGATION
function showPage(page) {
  document.querySelectorAll(".page").forEach(function(section) {
    section.classList.add("hidden");
  });

  document.getElementById(page).classList.remove("hidden");

  document.querySelectorAll(".sidebar button[data-page]").forEach(function(button) {
    button.classList.remove("active");

    if (button.dataset.page === page) {
      button.classList.add("active");
    }
  });
}

// DASHBOARD
function displayDashboard() {
  document.getElementById("welcomeName").textContent = currentUser.name;

  var available = rooms.filter(function(room) {
    return room.status !== "Booked";
  });

  var mine = reservations.filter(function(reservation) {
    return reservation.userId === currentUser.id;
  });

  document.getElementById("availableRooms").textContent = available.length;
  document.getElementById("myReservations").textContent = mine.length;
}

// DISPLAY ROOMS
function displayRooms() {
  var list = document.getElementById("roomList");
  list.innerHTML = "";

  var availableRooms = rooms.filter(function(room) {
    return room.status !== "Booked";
  });

  if (availableRooms.length === 0) {
    list.textContent = "No available rooms.";
    return;
  }

  availableRooms.forEach(function(room) {
    var card = document.createElement("div");
    card.className = "room-card";

    var title = document.createElement("h3");
    title.textContent = "Room " + room.number;

    var type = document.createElement("p");
    type.textContent = "Type: " + room.type;

    var price = document.createElement("p");
    price.textContent = "Price: " + peso + Number(room.price).toLocaleString();

    var button = document.createElement("button");
    button.textContent = "Book Now";

    button.addEventListener("click", function() {
      bookRoom(room);
    });

    card.appendChild(title);
    card.appendChild(type);
    card.appendChild(price);
    card.appendChild(button);

    list.appendChild(card);
  });
}

// BOOK ROOM
function bookRoom(room) {
  var checkIn = prompt("Enter check-in date (YYYY-MM-DD):");
  if (!checkIn) return;

  var checkOut = prompt("Enter check-out date (YYYY-MM-DD):");
  if (!checkOut) return;

  var start = new Date(checkIn + "T00:00:00");
  var end = new Date(checkOut + "T00:00:00");

  if (
    isNaN(start.getTime()) ||
    isNaN(end.getTime()) ||
    end <= start
  ) {
    alert("Invalid dates. Check-out must be after check-in.");
    return;
  }

  var newReservation = {
    id: "res_" + Date.now(),
    userId: currentUser.id,
    customer: currentUser.name,
    name: currentUser.name,
    room: room.number,
    checkIn: checkIn,
    checkOut: checkOut,
    status: "Pending"
  };

  reservations.push(newReservation);

  localStorage.setItem("reservations", JSON.stringify(reservations));

  alert("Booking submitted! Waiting for admin approval.");

  displayAll();
  showPage("reservations");
}

// RESERVATION HISTORY
function displayReservations() {
  var list = document.getElementById("reservationList");
  list.innerHTML = "";

  var mine = reservations.filter(function(reservation) {
    return reservation.userId === currentUser.id;
  });

  if (mine.length === 0) {
    list.innerHTML = '<tr><td colspan="4">No reservations yet.</td></tr>';
    return;
  }

  mine.forEach(function(reservation) {
    var row = document.createElement("tr");

    [
      "Room " + reservation.room,
      reservation.checkIn,
      reservation.checkOut,
      reservation.status
    ].forEach(function(value) {
      var cell = document.createElement("td");
      cell.textContent = value || "-";
      row.appendChild(cell);
    });

    list.appendChild(row);
  });
}

// PAYMENT OPTIONS
function displayPaymentOptions() {
  var select = document.getElementById("paymentReservation");
  select.innerHTML = '<option value="">Select reservation</option>';

  var mine = reservations.filter(function(reservation) {
    return reservation.userId === currentUser.id &&
      (reservation.status === "Confirmed" ||
       reservation.status === "Approved");
  });

  mine.forEach(function(reservation) {
    var room = rooms.find(function(item) {
      return String(item.number) === String(reservation.room);
    });

    var option = document.createElement("option");
    option.value = reservation.id;

    option.textContent = "Room " + reservation.room +
      " - " + peso + (room ? Number(room.price).toLocaleString() : "0");

    select.appendChild(option);
  });
}

// SUBMIT PAYMENT
function submitPayment() {
  var reservationId = document.getElementById("paymentReservation").value;
  var method = document.getElementById("paymentMethod").value;
  var message = document.getElementById("paymentMessage");

  if (!reservationId) {
    message.textContent = "Please select a reservation.";
    return;
  }

  var reservation = reservations.find(function(item) {
    return item.id === reservationId &&
      item.userId === currentUser.id;
  });

  if (!reservation) {
    message.textContent = "Reservation not found.";
    return;
  }

  var existingPayment = payments.find(function(payment) {
    return payment.reservationId === reservationId;
  });

  if (existingPayment) {
    message.textContent = "Payment already submitted.";
    return;
  }

  var room = rooms.find(function(item) {
    return String(item.number) === String(reservation.room);
  });

  var amount = room ? Number(room.price) : 0;

  if (amount <= 0) {
    message.textContent = "Room price is not available.";
    return;
  }

  var newPayment = {
    id: "pay_" + Date.now(),
    reservationId: reservation.id,
    userId: currentUser.id,
    customer: currentUser.name,
    reservation: "Room " + reservation.room,
    amount: amount,
    method: method,
    date: new Date().toLocaleDateString(),
    status: "Pending"
  };

  payments.push(newPayment);

  localStorage.setItem("payments", JSON.stringify(payments));

  message.textContent = "Payment submitted! Waiting for admin verification.";

  displayAll();
}

// PAYMENT HISTORY
function displayPayments() {
  var list = document.getElementById("paymentList");
  list.innerHTML = "";

  var mine = payments.filter(function(payment) {
    return payment.userId === currentUser.id;
  });

  if (mine.length === 0) {
    list.innerHTML = '<tr><td colspan="5">No payment history yet.</td></tr>';
  } else {
    mine.forEach(function(payment) {
      var row = document.createElement("tr");

      [
        payment.date,
        payment.reservation,
        peso + Number(payment.amount).toLocaleString(),
        payment.method,
        payment.status
      ].forEach(function(value) {
        var cell = document.createElement("td");
        cell.textContent = value || "-";
        row.appendChild(cell);
      });

      list.appendChild(row);
    });
  }

  displayPaymentOptions();
}

// PROFILE
function displayProfile() {
  document.getElementById("profileName").textContent = currentUser.name;
  document.getElementById("profileEmail").textContent = currentUser.email;
}

// REFRESH ALL DATA
function displayAll() {
  loadData();

  displayDashboard();
  displayRooms();
  displayReservations();
  displayPayments();
  displayProfile();
}

// NAVIGATION BUTTONS
document.querySelectorAll(".sidebar button[data-page]").forEach(function(button) {
  button.addEventListener("click", function() {
    showPage(button.dataset.page);
  });
});

// PAYMENT BUTTON
document.getElementById("submitPayment").addEventListener("click", submitPayment);

// LOGOUT
document.getElementById("logoutBtn").addEventListener("click", function() {
  localStorage.removeItem("gh_session");
  window.location.href = "index.html";
});

// UPDATE WHEN ADMIN CHANGES DATA
window.addEventListener("storage", function(event) {
  if (
    event.key === "reservations" ||
    event.key === "payments" ||
    event.key === "rooms"
  ) {
    displayAll();
  }
});

// START SYSTEM
displayAll();
showPage("dashboard");
