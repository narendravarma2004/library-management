// js/adminDashboard.js

const token = localStorage.getItem("jwtToken");
if (!token) {
  alert("Please login first.");
  window.location.href = "login.html";
}

document.getElementById("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem("jwtToken");
  window.location.href = "login.html";
});

// Attach search/clear listeners (more reliable than inline onclicks)
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("btnSearch").addEventListener("click", searchBooks);
  document.getElementById("btnClear").addEventListener("click", clearSearch);

  // initial load
  loadBooks();
  loadUsers();
});

/**
 * Normalize filters and call backend.
 * Only append filters that have valid values.
 */
async function loadBooks(filters = {}) {
  // Normalize filters
  const title = filters.title?.trim();
  const author = filters.author?.trim();

  // Convert availability to boolean if string 'true'/'false', otherwise treat undefined
  let available;
  if (filters.available === true || filters.available === false) {
    available = filters.available;
  } else if (typeof filters.available === "string") {
    if (filters.available.toLowerCase() === "true") available = true;
    else if (filters.available.toLowerCase() === "false") available = false;
    else available = undefined;
  } else {
    available = undefined;
  }

  const params = new URLSearchParams();
  if (title) params.append("title", title);
  if (author) params.append("author", author);
  if (filters.categoryId) params.append("categoryId", filters.categoryId);
  // only append available if it's explicitly true/false
  if (available === true || available === false) params.append("available", available);

  const query = params.toString();
  const url = `http://localhost:8080/api/books${query ? "?" + query : ""}`;

  try {
    const response = await fetch(url, {
      headers: { Authorization: "Bearer " + token },
    });

    if (!response.ok) {
      // try to parse backend error if possible
      let msg = `Failed to load books (${response.status})`;
      try {
        const err = await response.json();
        if (err && err.message) msg = `Failed to load books: ${err.message}`;
      } catch (e) { /* ignore json parse errors */ }
      throw new Error(msg);
    }

    const books = await response.json();
    renderBooks(books);
  } catch (error) {
    alert(error.message);
  }
}

function renderBooks(books) {
  const container = document.getElementById("booksList");
  container.innerHTML = "";

  if (!Array.isArray(books) || books.length === 0) {
    container.innerHTML = `<div style="grid-column:1/-1; text-align:center; color:#666; padding:20px;">No books found.</div>`;
    return;
  }

  books.forEach(book => {
    const card = document.createElement("div");
    card.className = "book-card";

    const img = document.createElement("img");
    img.src = book.imagePath || "default.jpg";
    img.alt = book.title || "Book image";
    card.appendChild(img);

    const title = document.createElement("div");
    title.className = "title";
    title.textContent = book.title;
    card.appendChild(title);

    const availability = document.createElement("div");
    availability.className = "availability " + (book.available ? "available" : "not-available");
    availability.textContent = book.available ? "Available" : "Not Available";
    card.appendChild(availability);

    // Buttons section
    const actionsDiv = document.createElement("div");
    actionsDiv.className = "book-actions";

    const updateBtn = document.createElement("button");
    updateBtn.textContent = "Update";
    updateBtn.onclick = (e) => {
      e.stopPropagation();
      updateBook(book.id);
    };
    actionsDiv.appendChild(updateBtn);

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.onclick = (e) => {
      e.stopPropagation();
      deleteBook(book.id);
    };
    actionsDiv.appendChild(deleteBtn);

    const toggleBtn = document.createElement("button");
    toggleBtn.textContent = book.available ? "Mark Unavailable" : "Mark Available";
    // use inline style only for quick visual cue: green for mark available, orange for mark unavailable
    toggleBtn.style.background = book.available ? "#e67e22" : "#27ae60";
    toggleBtn.onclick = (e) => {
      e.stopPropagation();
      toggleAvailability(book.id);
    };
    actionsDiv.appendChild(toggleBtn);

    card.appendChild(actionsDiv);
    container.appendChild(card);
  });
}

/* Add Book */
async function addBook() {
  const title = document.getElementById("bookTitle").value.trim();
  const author = document.getElementById("bookAuthor").value.trim();
  const imagePath = document.getElementById("bookImageUrl").value.trim();
  const available = document.getElementById("bookAvailable").checked;

  if (!title || !author || !imagePath) {
    alert("Please fill all book fields.");
    return;
  }

  try {
    const response = await fetch("http://localhost:8080/api/books", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title, author, imagePath, available }),
    });

    if (!response.ok) {
      let msg = "Failed to add book";
      try {
        const err = await response.json();
        if (err && err.message) msg = err.message;
      } catch (e) {}
      throw new Error(msg);
    }

    alert("Book added successfully!");
    document.getElementById("bookTitle").value = "";
    document.getElementById("bookAuthor").value = "";
    document.getElementById("bookImageUrl").value = "";
    document.getElementById("bookAvailable").checked = true;

    // reload with current search filters cleared (you can change this to keep filters if desired)
    loadBooks();
  } catch (error) {
    alert(error.message);
  }
}

/* Toggle availability via backend */
async function toggleAvailability(bookId) {
  try {
    const response = await fetch(`http://localhost:8080/api/books/${bookId}/toggle`, {
      method: "PUT",
      headers: { Authorization: "Bearer " + token },
    });

    if (!response.ok) {
      let msg = "Failed to update availability";
      try {
        const err = await response.json();
        if (err && err.message) msg = err.message;
      } catch (e) {}
      throw new Error(msg);
    }

    // reload current list (keeps any active filters because loadBooks uses the search inputs)
    const currentFilters = getFiltersFromUI();
    loadBooks(currentFilters);
  } catch (error) {
    alert(error.message);
  }
}

/* Update book (simple prompt, replace with modal as needed) */
async function updateBook(id) {
  const newTitle = prompt("Enter new book title:");
  if (!newTitle) return;
  try {
    const response = await fetch(`http://localhost:8080/api/books/${id}`, {
      method: "PUT",
      headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTitle }),
    });
    if (!response.ok) throw new Error("Failed to update");
    // reload with current filters preserved
    loadBooks(getFiltersFromUI());
  } catch (err) {
    alert(err.message || "Failed to update");
  }
}

/* Delete book */
async function deleteBook(id) {
  if (!confirm("Are you sure you want to delete this book?")) return;
  try {
    const response = await fetch(`http://localhost:8080/api/books/${id}`, {
      method: "DELETE",
      headers: { Authorization: "Bearer " + token },
    });
    if (!response.ok) throw new Error("Failed to delete book");
    loadBooks(getFiltersFromUI());
  } catch (err) {
    alert(err.message || "Failed to delete");
  }
}

/* Load users (unchanged) */
async function loadUsers() {
  try {
    const response = await fetch("http://localhost:8080/api/user", {
      headers: { Authorization: "Bearer " + token },
    });
    if (!response.ok) {
      let msg = "Failed to load users";
      try {
        const err = await response.json();
        if (err && err.message) msg = err.message;
      } catch (e) {}
      throw new Error(msg);
    }
    const users = await response.json();
    renderUsers(users);
  } catch (error) {
    alert(error.message);
  }
}

function renderUsers(users) {
  const container = document.getElementById("usersContainer");
  container.innerHTML = "";

  if (!Array.isArray(users) || users.length === 0) {
    container.innerHTML = `<div style="grid-column:1/-1; text-align:center; color:#666; padding:20px;">No users found.</div>`;
    return;
  }

  users.forEach(user => {
    const card = document.createElement("div");
    card.className = "user-card";
    const details = document.createElement("div");
    details.className = "user-details";
    details.innerHTML = `
      <h3>${user.name}</h3>
      <p><strong>Email:</strong> ${user.email}</p>
      <p><strong>Role:</strong> ${user.role}</p>
      <p><strong>Fine:</strong> ₹${user.fineAmount?.toFixed(2) || "0.00"}</p>
    `;
    const actions = document.createElement("div");
    actions.className = "actions";
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "Delete";
    deleteBtn.onclick = () => deleteUser(user.id);
    const fineBtn = document.createElement("button");
    fineBtn.className = "fine-btn";
    fineBtn.textContent = "Impose Fine";
    fineBtn.onclick = () => imposeFine(user.id);
    actions.appendChild(deleteBtn);
    actions.appendChild(fineBtn);
    card.appendChild(details);
    card.appendChild(actions);
    container.appendChild(card);
  });
}

/* Helpers for user actions (placeholders - implement as needed) */
async function deleteUser(userId) {
  if (!confirm("Delete this user?")) return;
  try {
    const response = await fetch(`http://localhost:8080/api/user/${userId}`, {
      method: "DELETE",
      headers: { Authorization: "Bearer " + token },
    });
    if (!response.ok) throw new Error("Failed to delete user");
    loadUsers();
  } catch (err) {
    alert(err.message || "Failed to delete user");
  }
}

async function imposeFine(userId) {
  const amount = prompt("Enter fine amount (₹):");
  if (!amount) return;
  const n = Number(amount);
  if (isNaN(n) || n <= 0) { alert("Enter a valid amount"); return; }
  try {
    const response = await fetch(`http://localhost:8080/api/user/${userId}/fine`, {
      method: "POST",
      headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ amount: n }),
    });
    if (!response.ok) throw new Error("Failed to impose fine");
    loadUsers();
  } catch (err) {
    alert(err.message || "Failed to impose fine");
  }
}

/* Search helpers */
function getFiltersFromUI() {
  const title = document.getElementById("searchTitle").value.trim();
  const author = document.getElementById("searchAuthor").value.trim();
  const availableVal = document.getElementById("searchAvailable").value; // "", "true", "false"

  // convert to boolean if it's "true" or "false"
  let available;
  if (availableVal === "true") available = true;
  else if (availableVal === "false") available = false;
  else available = undefined;

  return { title: title || undefined, author: author || undefined, available };
}

function searchBooks() {
  const filters = getFiltersFromUI();
  loadBooks(filters);
}

function clearSearch() {
  document.getElementById("searchTitle").value = "";
  document.getElementById("searchAuthor").value = "";
  document.getElementById("searchAvailable").value = "";
  loadBooks(); // load without filters
}
