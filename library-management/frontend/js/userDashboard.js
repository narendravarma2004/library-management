// Get token from localStorage
const token = localStorage.getItem("jwtToken");
if (!token) {
  alert("Please login first.");
  window.location.href = "login.html";
}

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem("jwtToken");
  window.location.href = "login.html";
});

// Search & Clear buttons
document.getElementById("searchBtn").addEventListener("click", () => searchBooks());
document.getElementById("clearBtn").addEventListener("click", () => clearSearch());

// Pay fine button
document.getElementById("payFineBtn").addEventListener("click", () => {
  alert("Fine payment feature coming soon 💳");
});

// Load books with optional filters
async function loadAvailableBooks(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.title) params.append("title", filters.title);
    if (filters.author) params.append("author", filters.author);
    if (filters.available !== undefined && filters.available !== "")
      params.append("available", filters.available);

    const response = await fetch(`http://localhost:8080/api/books?${params.toString()}`, {
      headers: { Authorization: "Bearer " + token },
    });

    if (!response.ok) throw new Error("Failed to load books");

    const books = await response.json();
    const container = document.getElementById("availableBooks");
    container.innerHTML = "";

    if (books.length === 0) {
      container.innerHTML = "<p style='color:#666;font-size:16px;'>No books found 📚</p>";
      return;
    }

    books.forEach((book) => {
      const card = document.createElement("div");
      card.className = "book-card";

      const img = document.createElement("img");
      if (book.imagePath?.startsWith("http")) {
        img.src = book.imagePath;
      } else if (book.imagePath) {
        img.src = `http://localhost:8080/uploads/book-images/${book.imagePath}`;
      } else {
        img.src = "default.jpg";
      }
      card.appendChild(img);

      const title = document.createElement("div");
      title.className = "title";
      title.textContent = book.title;
      card.appendChild(title);

      const author = document.createElement("div");
      author.className = "author";
      author.textContent = "By: " + (book.author || "Unknown");
      card.appendChild(author);

      const availability = document.createElement("div");
      availability.className = "availability " + (book.available ? "available" : "not-available");
      availability.textContent = book.available ? "Available ✅" : "Not Available ❌";
      card.appendChild(availability);

      container.appendChild(card);
    });
  } catch (err) {
    console.error(err);
    alert("Error loading books. Please try again.");
  }
}

// Search books
function searchBooks() {
  const filters = {
    title: document.getElementById("searchTitle").value.trim(),
    author: document.getElementById("searchAuthor").value.trim(),
    available: document.getElementById("searchAvailable").value,
  };
  loadAvailableBooks(filters);
}

// Clear search
function clearSearch() {
  document.getElementById("searchTitle").value = "";
  document.getElementById("searchAuthor").value = "";
  document.getElementById("searchAvailable").value = "";
  loadAvailableBooks();
}

// Load fines
async function loadFines() {
  try {
    const response = await fetch("http://localhost:8080/api/user/profile", {
      headers: { Authorization: "Bearer " + token },
    });
    if (!response.ok) throw new Error("Failed to load user info");

    const user = await response.json();
    const fineList = document.getElementById("myFines");
    fineList.innerHTML = "";

    const fineAmount = Number(user.fineAmount) || 0;

    if (fineAmount <= 0) {
      fineList.innerHTML = "<li>No fines due 🎉</li>";
    } else {
      fineList.innerHTML = `<li>Pending Fine: ₹${fineAmount.toFixed(2)}</li>`;
    }
  } catch (error) {
    console.error(error);
    const fineList = document.getElementById("myFines");
    if (fineList) {
      fineList.innerHTML = "<li style='color:red;'>Error loading fines ⚠️</li>";
    }
    alert("Error loading fines. Check console for details.");
  }
}

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  loadAvailableBooks();
  loadFines();
});
