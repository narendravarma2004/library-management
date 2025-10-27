function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(window.atob(base64));
  } catch {
    return null;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("jwtToken");
  if (!token) {
    alert("Please login first.");
    window.location.href = "login.html";
    return;
  }

  const payload = parseJwt(token);
  const userRole = payload?.role || "USER";

  document.getElementById("userRole").textContent = userRole;

  const adminPanelLink = document.getElementById("adminPanelLink");
  const librarianPanelLink = document.getElementById("librarianPanelLink");
  const userPanelLink = document.getElementById("userPanelLink");

  // Show/hide panels based on role
  switch(userRole) {
    case "ADMIN":
      adminPanelLink.style.display = "block";
      document.getElementById("adminPanel").style.display = "block";
      break;
    case "LIBRARIAN":
      librarianPanelLink.style.display = "block";
      document.getElementById("librarianPanel").style.display = "block";
      break;
    case "USER":
    default:
      userPanelLink.style.display = "block";
      document.getElementById("userPanel").style.display = "block";
  }

  fetchProfile(token);

  setupNavigation();

  document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("jwtToken");
    window.location.href = "login.html";
  });
});

function fetchProfile(token) {
  fetch("http://localhost:8080/api/user/profile", {
    headers: { Authorization: "Bearer " + token }
  })
    .then((res) => {
      if (!res.ok) throw new Error("Session expired.");
      return res.json();
    })
    .then((data) => {
      document.getElementById("userName").textContent = data.name;
      document.getElementById("userEmail").textContent = data.email;
    })
    .catch(() => {
      alert("Session expired. Please login again.");
      localStorage.removeItem("jwtToken");
      window.location.href = "login.html";
    });
}

function setupNavigation() {
  const links = document.querySelectorAll("nav ul li a");
  links.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      document.querySelector("nav ul li a.active").classList.remove("active");
      link.classList.add("active");

      document.querySelector(".dashboard-section.active").classList.remove("active");

      const targetId = link.id === "adminPanelLink" ? "adminPanel" :
        link.id === "librarianPanelLink" ? "librarianPanel" :
        link.id === "userPanelLink" ? "userPanel" :
        link.dataset.target;

      document.getElementById(targetId).classList.add("active");
    });
  });
}

// Admin function: Add book
function adminAddBook() {
  const title = document.getElementById("adminBookTitle").value.trim();
  const author = document.getElementById("adminBookAuthor").value.trim();
  const imagePath = document.getElementById("adminBookImageUrl").value.trim();
  const available = document.getElementById("adminBookAvailable").checked;

  if (!title || !author || !imagePath) {
    alert("Please fill all book fields.");
    return;
  }

  const bookData = { title, author, imagePath, available };
  const token = localStorage.getItem("jwtToken");

  fetch("http://localhost:8080/api/books", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(bookData),
  })
    .then((res) => {
      if (!res.ok) throw new Error("Failed to add book");
      return res.json();
    })
    .then((data) => {
      alert(`Book "${data.title}" added successfully!`);
      document.getElementById("adminBookTitle").value = "";
      document.getElementById("adminBookAuthor").value = "";
      document.getElementById("adminBookImageUrl").value = "";
      document.getElementById("adminBookAvailable").checked = true;
    })
    .catch((err) => alert(err.message));
}

// Admin function: Load users
function loadAdminUsers() {
  const token = localStorage.getItem("jwtToken");
  fetch("http://localhost:8080/api/users", {
    headers: { Authorization: "Bearer " + token },
  })
    .then((res) => res.json())
    .then((users) => {
      const ul = document.getElementById("adminUserList");
      ul.innerHTML = "";
      users.forEach((user) => {
        const li = document.createElement("li");
        li.textContent = `${user.name} (${user.email}) - Role: ${user.role}`;
        ul.appendChild(li);
      });
    })
    .catch(() => alert("Failed to load users"));
}

// Admin function: Impose fine (dummy example)
function imposeFine() {
  const email = document.getElementById("fineUserEmail").value.trim();
  const amount = document.getElementById("fineAmount").value;

  if (!email || !amount) {
    alert("Please enter email and amount.");
    return;
  }

  alert(`Imposed fine of $${amount} on ${email}. (Implement API call)`);
}

// User function: Load fines (dummy example)
function loadUserFines() {
  // Fetch user's fines from backend (if implemented)
  const ul = document.getElementById("userFinesList");
  ul.innerHTML = "<li>No fines due</li>"; // placeholder
}

// User function: Pay fines
function payFines() {
  alert("Pay fines feature to implement.");
}

// Call loadAdminUsers when admin panel is shown
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("adminPanelLink").addEventListener("click", loadAdminUsers);
});
