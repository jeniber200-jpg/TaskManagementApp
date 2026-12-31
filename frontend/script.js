
const API_URL = "http://localhost:5000/api";

let tasks = [];
let editingTaskId = null;
let authToken = localStorage.getItem("token");

// Elements
const authSection = document.getElementById("auth-section");
const dashboardSection = document.getElementById("dashboard-section");

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

const loginTab = document.getElementById("login-tab");
const registerTab = document.getElementById("register-tab");

const authMessage = document.getElementById("auth-message");
const taskForm = document.getElementById("task-form");
const taskFormContainer = document.getElementById("task-form-container");
const taskList = document.getElementById("task-list");


// Authentication Tabs
loginTab.addEventListener("click", () => {
    loginForm.hidden = false;
    registerForm.hidden = true;

    loginTab.classList.add("active");
    registerTab.classList.remove("active");
    authMessage.textContent = "";
});

registerTab.addEventListener("click", () => {
    registerForm.hidden = false;
    loginForm.hidden = true;

    registerTab.classList.add("active");
    loginTab.classList.remove("active");
    authMessage.textContent = "";
});


// API Request Helper
async function apiRequest(endpoint, method = "GET", body = null) {
    const options = {
        method,
        headers: {}
    };

    if (body) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }

    if (authToken) {
        options.headers.Authorization = `Bearer ${authToken}`;
    }

    const response = await fetch(API_URL + endpoint, options);

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}


// Show Messages
function showMessage(message, success = false) {
    authMessage.textContent = message;
    authMessage.style.color = success ? "green" : "red";
}


// User Registration
registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("register-name").value.trim();
    const email = document.getElementById("register-email").value.trim();
    const password = document.getElementById("register-password").value;

    try {
        await apiRequest("/auth/register", "POST", {
            name,
            email,
            password
        });

        showMessage("Registration successful! Please login.", true);

        registerForm.reset();
        loginTab.click();

    } catch (error) {
        showMessage(error.message);
    }
});


// User Login
loginForm.addEventListener("submit", async (e) => {
    console.log("Login button clicked!");
    e.preventDefault();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    try {
        console.log("Sending login request...");
        const data = await apiRequest("/auth/login", "POST", {
            email,
            password
            
        });
        console.log("Login response:", JSON.stringify(data, null, 2));

        if (!data.token) {
            throw new Error("Login response did not contain a token");
        }

        authToken = data.token;
        localStorage.setItem("token", authToken);

        await openDashboard(data.user);

    } catch (error) {
        showMessage(error.message);
    }
});


// Dashboard
async function openDashboard(user) {
    authSection.hidden = true;
    dashboardSection.hidden = false;

    document.getElementById("welcome-user").textContent =
        "Welcome, " + (user?.name || "User");

    await loadTasks();
}


// Load Tasks
async function loadTasks() {
    try {
        const data = await apiRequest("/tasks");

        tasks = Array.isArray(data) ? data : data.tasks || [];

        renderTasks();
        updateSummary();

    } catch (error) {
        taskList.textContent = error.message;
    }
}


// Render Tasks
function renderTasks() {
    taskList.innerHTML = "";

    const filter = document.getElementById("filter-status").value;

    const filteredTasks = filter === "All"
        ? tasks
        : tasks.filter(task => task.status === filter);

    if (filteredTasks.length === 0) {
        const message = document.createElement("p");
        message.textContent = "No tasks available. Add your first task!";
        taskList.appendChild(message);
        return;
    }

    filteredTasks.forEach(task => {
        const card = document.createElement("div");
        card.className = "task-card";

        const title = document.createElement("h3");
        title.textContent = task.title;

        const description = document.createElement("p");
        description.textContent = task.description || "No description";

        const dueDate = document.createElement("p");
        dueDate.className = "task-meta";
        dueDate.textContent = "Due: " +
            (task.due_date ? String(task.due_date).slice(0, 10) : "Not set");

        const status = document.createElement("span");
        status.className = "status " +
            task.status.toLowerCase().replace(/\s+/g, "-");
        status.textContent = task.status;

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const editButton = document.createElement("button");
        editButton.className = "edit-btn";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editTask(task.id));

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteTask(task.id));

        actions.append(editButton, deleteButton);
        card.append(title, description, dueDate, status, actions);
        taskList.appendChild(card);
    });
}


// Update Dashboard Summary
function updateSummary() {
    document.getElementById("total-count").textContent = tasks.length;

    document.getElementById("pending-count").textContent =
        tasks.filter(t => t.status === "Pending").length;

    document.getElementById("progress-count").textContent =
        tasks.filter(t => t.status === "In Progress").length;

    document.getElementById("completed-count").textContent =
        tasks.filter(t => t.status === "Completed").length;
}


// Show Task Form
document.getElementById("add-task-btn").addEventListener("click", () => {
    editingTaskId = null;

    taskForm.reset();
    document.getElementById("task-id").value = "";
    document.getElementById("task-form-title").textContent = "Create New Task";

    taskFormContainer.hidden = false;
});


// Create or Update Task
taskForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const taskData = {
        title: document.getElementById("task-title").value.trim(),
        description: document.getElementById("task-description").value.trim(),
        due_date: document.getElementById("task-date").value,
        status: document.getElementById("task-status").value
    };

    try {
        if (editingTaskId !== null) {
            await apiRequest(`/tasks/${editingTaskId}`, "PUT", taskData);
            alert("Task updated successfully!");
        } else {
            await apiRequest("/tasks", "POST", taskData);
            alert("Task created successfully!");
        }

        taskForm.reset();
        taskFormContainer.hidden = true;
        editingTaskId = null;

        await loadTasks();

    } catch (error) {
        alert(error.message);
    }
});


// Edit Task
function editTask(id) {
    const task = tasks.find(t => String(t.id) === String(id));

    if (!task) return;

    editingTaskId = task.id;

    document.getElementById("task-form-title").textContent = "Edit Task";
    document.getElementById("task-title").value = task.title;
    document.getElementById("task-description").value = task.description || "";
    document.getElementById("task-date").value =
        task.due_date ? String(task.due_date).slice(0, 10) : "";
    document.getElementById("task-status").value = task.status;

    taskFormContainer.hidden = false;
    taskFormContainer.scrollIntoView({ behavior: "smooth" });
}


// Delete Task
async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;

    try {
        await apiRequest(`/tasks/${id}`, "DELETE");

        alert("Task deleted successfully!");
        await loadTasks();

    } catch (error) {
        alert(error.message);
    }
}


// Cancel Task Form
document.getElementById("cancel-task-btn").addEventListener("click", () => {
    taskForm.reset();
    taskFormContainer.hidden = true;
    editingTaskId = null;
});


// Task Filter
document.getElementById("filter-status").addEventListener("change", renderTasks);


// Logout
document.getElementById("logout-btn").addEventListener("click", () => {
    authToken = null;
    tasks = [];

    localStorage.removeItem("token");

    dashboardSection.hidden = true;
    authSection.hidden = false;

    loginForm.reset();
    registerForm.reset();
    showMessage("You have logged out successfully.", true);
});


// Check Existing Login
async function checkLogin() {
    if (!authToken) return;

    try {
        const data = await apiRequest("/auth/me");
        await openDashboard(data.user);

    } catch (error) {
        authToken = null;
        localStorage.removeItem("token");
    }
}

checkLogin();
