// GET USER ACCOUNT
var users = JSON.parse(localStorage.getItem("gh_users")) || [];
var session = localStorage.getItem("gh_session");

var currentUser = users.find(function(user) {
  return String(user.id) === String(session) && user.role === "user";
});

if (!currentUser) {
  window.location.href = "index.html";
}

// SYSTEM DATA
var rooms = [];
var reservations = [];
var payments = [];

var peso = "\u20B1";

// DEFAULT ROOMS (pareho sa admin)
var defaultRooms = [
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

if (localStorage.getItem("rooms") === null) {
  localStorage.setItem("rooms", JSON.stringify(defaultRooms.map(function(room) {
    return { number: room.number, type: room.type, price: room.price, status: "Available" };
  })));
}

var maintenance = [];

// HELPERS
function isMine(item) {
  return String(item.userId) === String(currentUser.id);
}

function formatDate(date) {
  return date.getFullYear() + "-" +
    String(date.getMonth() + 1).padStart(2, "0") + "-" +
    String(date.getDate()).padStart(2, "0");
}

function getToday() {
  return formatDate(new Date());
}

function addDays(dateText, days) {
  var date = new Date(dateText + "T00:00:00");
  date.setDate(date.getDate() + days);
  return formatDate(date);
}

function isValidDate(text) {
  var date = new Date(text + "T00:00:00");
  return !isNaN(date.getTime()) && formatDate(date) === text;
}

function statusOf(item) {
  return String(item.status || "Pending").toLowerCase();
}

function isActive(reservation) {
  return ["pending", "confirmed", "approved", "checked-in"]
    .indexOf(statusOf(reservation)) !== -1;
}

function hasConflict(roomNumber, checkIn, checkOut) {
  return reservations.some(function(r) {
    return String(r.room) === String(roomNumber) &&
      isActive(r) &&
      (!r.checkIn || !r.checkOut || (checkIn < r.checkOut && checkOut > r.checkIn));
  });
}

function hasMaintenance(roomNumber, checkIn, checkOut) {
  for (var date = checkIn; date < checkOut; date = addDays(date, 1)) {
    if (maintenance.indexOf(roomNumber + "_" + date) !== -1) return true;
  }
  return false;
}

// LOAD DATA
function loadData() {
  rooms = JSON.parse(localStorage.getItem("rooms")) || [];
  reservations = JSON.parse(localStorage.getItem("reservations")) || [];
  payments = JSON.parse(localStorage.getItem("payments")) || [];
  maintenance = JSON.parse(localStorage.getItem("ghMaintenance")) || [];

  // Kalkulahin ang status ng room ngayong araw, kahit hindi bukas ang admin.
  var today = getToday();
  var tomorrow = addDays(today, 1);

  rooms.forEach(function(room) {
    if (hasConflict(room.number, today, tomorrow)) {
      room.status = "Booked";
    } else if (hasMaintenance(room.number, today, tomorrow)) {
      room.status = "Maintenance";
    } else {
      room.status = "Available";
    }
  });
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
    return room.status === "Available";
  });

  var mine = reservations.filter(function(reservation) {
    return isMine(reservation);
  });

  document.getElementById("availableRooms").textContent = available.length;
  document.getElementById("myReservations").textContent = mine.length;
}

// DISPLAY ROOMS
function displayRooms() {
  var list = document.getElementById("roomList");
  list.innerHTML = "";

  var availableRooms = rooms.filter(function(room) {
    return room.status === "Available";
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

// DATE PICKER (calendar sa pagpili ng check-in at check-out)
function isNightTaken(roomNumber, date) {
  return hasConflict(roomNumber, date, addDays(date, 1)) ||
    hasMaintenance(roomNumber, date, addDays(date, 1));
}

function openDatePicker(room, selectedDate, onConfirm) {
  loadData();
  closeDatePicker();

  var today = getToday();
  var checkIn = "";
  var checkOut = "";

  if (selectedDate && selectedDate >= today && !isNightTaken(room.number, selectedDate)) {
    checkIn = selectedDate;
  }

  var month = new Date((checkIn || today) + "T00:00:00");
  month.setDate(1);

  var overlay = document.createElement("div");
  overlay.id = "datePicker";
  overlay.innerHTML =
    '<div class="dp-box">' +
      '<h2 id="dpTitle"></h2>' +
      '<p id="dpHint"></p>' +
      '<div class="dp-head">' +
        '<button type="button" id="dpPrev">\u2190</button>' +
        '<strong id="dpMonth"></strong>' +
        '<button type="button" id="dpNext">\u2192</button>' +
      "</div>" +
      '<div class="dp-grid" id="dpGrid"></div>' +
      '<p id="dpSummary"></p>' +
      '<div class="dp-actions">' +
        '<button type="button" id="dpCancel">Cancel</button>' +
        '<button type="button" id="dpConfirm">Confirm Booking</button>' +
      "</div>" +
    "</div>";
  document.body.appendChild(overlay);

  function find(id) {
    return overlay.querySelector("#" + id);
  }

  find("dpTitle").textContent = "Book Room " + room.number;

  // Puwede bang maging check-out ang petsang ito?
  function canCheckOut(date) {
    return checkIn && !checkOut && date > checkIn &&
      !hasConflict(room.number, checkIn, date) &&
      !hasMaintenance(room.number, checkIn, date);
  }

  function pick(date) {
    if (canCheckOut(date)) {
      checkOut = date;
    } else {
      checkIn = date;
      checkOut = "";
    }
    draw();
  }

  function draw() {
    find("dpMonth").textContent = month.toLocaleDateString("en-US", {
      month: "long", year: "numeric"
    });
    find("dpHint").textContent = !checkIn || checkOut
      ? "Pumili ng check-in date."
      : "Pumili ng check-out date.";
    find("dpPrev").disabled = formatDate(month).slice(0, 7) <= today.slice(0, 7);
    find("dpConfirm").disabled = !(checkIn && checkOut);

    var summary = "Check-in: " + (checkIn || "-") + " | Check-out: " + (checkOut || "-");
    if (checkIn && checkOut) {
      var nights = Math.round(
        (new Date(checkOut + "T00:00:00") - new Date(checkIn + "T00:00:00")) / 86400000
      );
      summary += " | " + nights + (nights === 1 ? " night" : " nights");
    }
    find("dpSummary").textContent = summary;

    var grid = find("dpGrid");
    grid.innerHTML = "";

    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach(function(name) {
      var label = document.createElement("span");
      label.textContent = name;
      grid.appendChild(label);
    });

    for (var i = 0; i < month.getDay(); i++) {
      grid.appendChild(document.createElement("span"));
    }

    var days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();

    for (var day = 1; day <= days; day++) {
      (function(date, number) {
        var button = document.createElement("button");
        button.type = "button";
        button.textContent = number;
        button.dataset.date = date;

        var taken = date < today || isNightTaken(room.number, date);
        button.disabled = taken && !canCheckOut(date);

        if (date >= today && taken) button.className = "dp-taken";
        if (date === checkIn || date === checkOut) button.className = "dp-selected";
        else if (checkOut && date > checkIn && date < checkOut) button.className = "dp-range";

        button.addEventListener("click", function() {
          pick(date);
        });
        grid.appendChild(button);
      })(formatDate(new Date(month.getFullYear(), month.getMonth(), day)), day);
    }
  }

  find("dpPrev").addEventListener("click", function() {
    month.setMonth(month.getMonth() - 1);
    draw();
  });

  find("dpNext").addEventListener("click", function() {
    month.setMonth(month.getMonth() + 1);
    draw();
  });

  find("dpCancel").addEventListener("click", closeDatePicker);

  find("dpConfirm").addEventListener("click", function() {
    closeDatePicker();
    onConfirm(checkIn, checkOut);
  });

  draw();
}

function closeDatePicker() {
  var open = document.getElementById("datePicker");
  if (open) open.remove();
}

function addDatePickerStyle() {
  var style = document.createElement("style");
  style.textContent =
    "#datePicker{position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;z-index:9999}" +
    "#datePicker .dp-box{box-sizing:border-box;width:94%;max-width:560px;max-height:95vh;overflow-y:auto;background:white;color:#13294b;border-radius:16px;padding:22px;text-align:center}" +
    "#datePicker h2,#datePicker p{margin:0 0 12px;color:#13294b}" +
    "#datePicker .dp-head,#datePicker .dp-actions{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}" +
    "#datePicker button{width:auto;margin:0;padding:12px 18px;border:1px solid #ddd;border-radius:9px;background:white;color:#13294b;font-size:16px;cursor:pointer}" +
    "#datePicker .dp-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-bottom:14px}" +
    "#datePicker .dp-grid button{padding:14px 0;min-width:0}" +
    "#datePicker button:disabled{opacity:.35;cursor:default}" +
    "#datePicker .dp-grid .dp-taken{background:#e5e7eb;text-decoration:line-through}" +
    "#datePicker .dp-grid .dp-range{background:#f3e6c4}" +
    "#datePicker .dp-grid .dp-selected{background:#13294b;color:white;opacity:1}" +
    "#datePicker .dp-actions button{flex:1}" +
    "#datePicker #dpConfirm{background:#13294b;color:white}";
  document.head.appendChild(style);
}

addDatePickerStyle();

// BOOK ROOM
function bookRoom(room, selectedDate) {
  openDatePicker(room, selectedDate, function(checkIn, checkOut) {
    saveBooking(room, checkIn, checkOut, !selectedDate);
  });
}

function saveBooking(room, checkIn, checkOut, goToReservations) {
  if (!isValidDate(checkIn) || !isValidDate(checkOut) || checkOut <= checkIn) {
    alert("Invalid dates. Check-out must be after check-in.");
    return;
  }

  if (checkIn < getToday()) {
    alert("You cannot book a past date.");
    return;
  }

  loadData();

  if (hasConflict(room.number, checkIn, checkOut)) {
    alert("This room is already reserved for those dates!");
    return;
  }

  if (hasMaintenance(room.number, checkIn, checkOut)) {
    alert("This room is under maintenance on those dates!");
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

  if (goToReservations) showPage("reservations");
}

// RESERVATION HISTORY
function displayReservations() {
  var list = document.getElementById("reservationList");
  list.innerHTML = "";

  var mine = reservations.filter(function(reservation) {
    return isMine(reservation);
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

// May bayad na ba? (puwedeng magbayad ulit kapag Rejected)
function hasPayment(reservationId) {
  return payments.some(function(payment) {
    return String(payment.reservationId) === String(reservationId) &&
      statusOf(payment) !== "rejected";
  });
}

// PAYMENT OPTIONS
function displayPaymentOptions() {
  var select = document.getElementById("paymentReservation");
  var selected = select.value;
  select.innerHTML = '<option value="">Select reservation</option>';

  var mine = reservations.filter(function(reservation) {
    return isMine(reservation) &&
      ["confirmed", "approved", "checked-in", "checked-out", "completed"]
        .indexOf(statusOf(reservation)) !== -1 &&
      !hasPayment(reservation.id);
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

    if (String(reservation.id) === selected) select.value = selected;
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
    return String(item.id) === reservationId &&
      isMine(item);
  });

  if (!reservation) {
    message.textContent = "Reservation not found.";
    return;
  }

  loadData();

  if (hasPayment(reservationId)) {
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
    date: getToday(),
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
    return isMine(payment);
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

// CALENDAR
var calendarOffset = 0;

function setupCalendar() {
  var firstPage = document.querySelector(".page");
  if (!firstPage || document.getElementById("calendar")) return;

  var style = document.createElement("style");
  style.textContent =
    "#calendar.hidden{display:none}" +
    ".cal-controls,.cal-legend{display:flex;gap:10px;flex-wrap:wrap;margin:15px 0}" +
    ".cal-controls button{padding:10px 18px;cursor:pointer}" +
    ".cal-legend span{padding:7px 14px;border-radius:20px;font-weight:bold;border:1px solid #ddd}" +
    ".cal-wrap{overflow-x:auto;background:white;color:#222;border-radius:12px}" +
    "#calendarTable{border-collapse:collapse;width:100%;min-width:850px}" +
    "#calendarTable th,#calendarTable td{border:1px solid #ddd;padding:8px;text-align:center;min-width:75px;color:#222}" +
    "#calendarTable th{background:#f5f6f8}" +
    "#calendarTable td button{width:100%;min-height:50px;margin:0;padding:4px;border:0;border-radius:3px;cursor:pointer}" +
    "#calendarTable td button:disabled{cursor:default}" +
    "#calendar .cal-free{background:white;color:#222}" +
    "#calendar .cal-past{background:#f1f1f1;color:#999}" +
    "#calendar .cal-mine{background:#d1a94f;color:#222}" +
    "#calendar .cal-booked{background:#2166a5;color:white}" +
    "#calendar .cal-in{background:#218653;color:white}" +
    "#calendar .cal-out{background:#9299a3;color:white}" +
    "#calendar .cal-maintenance{background:#e5e7eb;color:#222}";
  document.head.appendChild(style);

  var section = document.createElement("section");
  section.id = "calendar";
  section.className = "page hidden";
  section.innerHTML =
    "<h1>Room Calendar</h1>" +
    "<p>Click an empty cell to book. Click your booking to view details.</p>" +
    '<div class="cal-controls">' +
      '<button type="button" id="calPrev">\u2190 Prev</button>' +
      '<button type="button" id="calToday">Today</button>' +
      '<button type="button" id="calNext">Next \u2192</button>' +
    "</div>" +
    '<div class="cal-legend">' +
      '<span class="cal-mine">My Booking</span>' +
      '<span class="cal-booked">Booked</span>' +
      '<span class="cal-in">Checked-in</span>' +
      '<span class="cal-out">Checked-out</span>' +
      '<span class="cal-maintenance">Maintenance</span>' +
    "</div>" +
    '<div class="cal-wrap"><table id="calendarTable"></table></div>';
  firstPage.parentElement.appendChild(section);

  var buttons = document.querySelectorAll(".sidebar button[data-page]");
  if (buttons.length && !document.querySelector('[data-page="calendar"]')) {
    var last = buttons[buttons.length - 1];
    var navButton = document.createElement("button");
    navButton.type = "button";
    navButton.textContent = "\uD83D\uDCC5 Calendar";
    navButton.className = last.className;
    navButton.classList.remove("active");
    navButton.dataset.page = "calendar";
    last.insertAdjacentElement("afterend", navButton);
  }

  document.getElementById("calPrev").addEventListener("click", function() {
    calendarOffset -= 14;
    displayCalendar();
  });

  document.getElementById("calNext").addEventListener("click", function() {
    calendarOffset += 14;
    displayCalendar();
  });

  document.getElementById("calToday").addEventListener("click", function() {
    calendarOffset = 0;
    displayCalendar();
  });
}

function findBooking(roomNumber, date) {
  var matches = reservations.filter(function(r) {
    return ["cancelled", "rejected", "expired"].indexOf(statusOf(r)) === -1 &&
      String(r.room) === String(roomNumber) &&
      date >= r.checkIn && date < r.checkOut;
  });

  return matches.find(isActive) || matches[0];
}

function displayCalendar() {
  var table = document.getElementById("calendarTable");
  if (!table) return;

  var today = getToday();
  var start = addDays(today, calendarOffset);
  var dates = [];

  for (var i = 0; i < 14; i++) dates.push(addDays(start, i));

  table.innerHTML = "";

  var header = table.insertRow();
  ["ROOM"].concat(dates.map(function(date) {
    return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
      weekday: "short", month: "short", day: "numeric"
    });
  })).forEach(function(text) {
    var th = document.createElement("th");
    th.textContent = text;
    header.appendChild(th);
  });

  rooms.forEach(function(room) {
    var row = table.insertRow();
    row.insertCell().textContent = "Room " + room.number + " (" + room.type + ")";

    dates.forEach(function(date) {
      var booking = findBooking(room.number, date);
      var underMaintenance = maintenance.indexOf(room.number + "_" + date) !== -1;
      var button = document.createElement("button");
      button.type = "button";

      // Pangalan ng ibang guest ay hindi ipinapakita.
      var finished = booking &&
        ["checked-out", "completed"].indexOf(statusOf(booking)) !== -1;

      if (underMaintenance) {
        button.className = "cal-maintenance";
        button.textContent = "Maintenance";
        button.disabled = true;
      } else if (booking && isMine(booking)) {
        button.className = finished ? "cal-out" :
          statusOf(booking) === "checked-in" ? "cal-in" : "cal-mine";
        button.textContent = "Mine (" + (booking.status || "Pending") + ")";
        button.addEventListener("click", function() {
          alert("Room: " + room.number +
            "\nCheck-in: " + booking.checkIn +
            "\nCheck-out: " + booking.checkOut +
            "\nStatus: " + (booking.status || "Pending"));
        });
      } else if (booking && !(statusOf(booking) === "checked-out" && date >= today)) {
        button.className = finished ? "cal-out" :
          statusOf(booking) === "checked-in" ? "cal-in" : "cal-booked";
        button.textContent = finished ? "Checked-out" :
          statusOf(booking) === "checked-in" ? "Checked-in" : "Booked";
        button.disabled = true;
      } else if (date < today) {
        button.className = "cal-past";
        button.textContent = "-";
        button.disabled = true;
      } else {
        button.className = "cal-free";
        button.textContent = "+";
        button.addEventListener("click", function() {
          bookRoom(room, date);
        });
      }

      row.insertCell().appendChild(button);
    });
  });
}

// REFRESH ALL DATA
function displayAll() {
  loadData();

  displayDashboard();
  displayRooms();
  displayReservations();
  displayPayments();
  displayProfile();
  displayCalendar();
}

// GUMAWA NG CALENDAR (bago ikabit ang navigation)
setupCalendar();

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
    event.key === "rooms" ||
    event.key === "ghMaintenance"
  ) {
    displayAll();
  }
});

// AUTO REFRESH (para sa pagpalit ng petsa)
setInterval(displayAll, 60000);

// START SYSTEM
displayAll();
showPage("dashboard");
