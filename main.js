



// ==================================
// 1. GET AND SAVE USERS
// ==================================

function getUsers() {
    try {
        return JSON.parse(localStorage.getItem("gh_users")) || [];
    } catch (error) {
        return [];
    }
}

function saveUsers(users) {
    localStorage.setItem("gh_users", JSON.stringify(users));
}


// ==================================
// 2. CREATE ADMIN ACCOUNT
// ==================================

function createAdmin() {
    let users = getUsers();

    let adminExists = users.some(user =>
        user.email === "admin@hotel.com"
    );

    if (!adminExists) {
        users.push({
            id: "admin",
            name: "Hotel Admin",
            email: "admin@hotel.com",
            password: "admin123",
            role: "admin"
        });

        saveUsers(users);
    }
}

createAdmin();


// ==================================
// 3. GET HTML ELEMENTS
// ==================================

let loginForm = document.getElementById("loginForm");
let signupForm = document.getElementById("signupForm");
let msg = document.getElementById("msg");

let tabLogin = document.getElementById("tabLogin");
let tabSignup = document.getElementById("tabSignup");


// ==================================
// 4. SHOW MESSAGE
// ==================================

function showMessage(message) {
    msg.textContent = message;
    msg.classList.add("error");
}

function clearMessage() {
    msg.textContent = "";
    msg.classList.remove("error");
}


// ==================================
// 5. SWITCH LOGIN AND SIGN UP
// ==================================

function showLogin() {
    loginForm.classList.remove("hidden");
    signupForm.classList.add("hidden");

    tabLogin.setAttribute("aria-selected", "true");
    tabSignup.setAttribute("aria-selected", "false");

    clearMessage();
}

function showSignup() {
    loginForm.classList.add("hidden");
    signupForm.classList.remove("hidden");

    tabLogin.setAttribute("aria-selected", "false");
    tabSignup.setAttribute("aria-selected", "true");

    clearMessage();
}

tabLogin.addEventListener("click", showLogin);
tabSignup.addEventListener("click", showSignup);


// ==================================
// 6. CUSTOMER SIGN UP
// ==================================

signupForm.addEventListener("submit", function(event) {

    event.preventDefault();

    let name = document.getElementById("signName").value.trim();
    let email = document.getElementById("signEmail").value.trim().toLowerCase();
    let password = document.getElementById("signPass").value;
    let confirmPassword = document.getElementById("signConfirm").value;

    let users = getUsers();

    // Check empty fields
    if (!name || !email || !password || !confirmPassword) {
        showMessage("Please complete all fields.");
        return;
    }

    // Check password length
    if (password.length < 6) {
        showMessage("Password must be at least 6 characters.");
        return;
    }

    // Check password confirmation
    if (password !== confirmPassword) {
        showMessage("Passwords do not match.");
        return;
    }

    // Check existing email
    let emailExists = users.some(user =>
        user.email.toLowerCase() === email
    );

    if (emailExists) {
        showMessage("Email is already registered.");
        return;
    }

    // Create customer account
    let newCustomer = {
        id: "user_" + Date.now(),
        name: name,
        email: email,
        password: password,
        role: "user"
    };

    // Save account
    users.push(newCustomer);
    saveUsers(users);

    alert("Account created successfully! Please login.");

    // Clear sign up form
    signupForm.reset();

    // Put email in login form
    document.getElementById("loginEmail").value = email;

    // Return to Login tab
    showLogin();
});


// ==================================
// 7. CUSTOMER AND ADMIN LOGIN
// ==================================

loginForm.addEventListener("submit", function(event) {

    event.preventDefault();

    let email = document.getElementById("loginEmail").value.trim().toLowerCase();
    let password = document.getElementById("loginPassword").value;

    let users = getUsers();

    let user = users.find(account =>
        account.email.toLowerCase() === email &&
        account.password === password
    );

    // Check account
    if (!user) {
        showMessage("Incorrect email or password.");
        return;
    }

    // Save login session
    localStorage.setItem("gh_session", user.id);

    // Go to correct dashboard
    if (user.role === "admin") {
        window.location.href = "admin.html";
    } else {
        window.location.href = "user.html";
    }
});


// ==================================
// 8. SHOW LOGIN FIRST
// ==================================

showLogin();
