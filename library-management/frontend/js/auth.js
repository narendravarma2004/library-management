let userData = {};

function registerAndSendOtp() {
  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();
  const role = document.getElementById("role").value;

  if (!name || !email || !password) {
    alert("Please fill all fields.");
    return;
  }

  userData = { name, email, password, role };

  fetch("http://localhost:8080/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData),
  })
    .then(res => res.json())
    .then(data => {
      alert(data.message || "OTP sent to your email");
      document.getElementById("otp-section").style.display = "block";
    })
    .catch(err => console.error("Register error:", err));
}

function verifyOtp() {
  const otp = document.getElementById("otp").value.trim();
  if (!otp) {
    alert("Enter OTP");
    return;
  }

  fetch(`http://localhost:8080/api/auth/verify-otp?email=${userData.email}&otp=${otp}`, {
    method: "POST",
  })
    .then(res => res.json())
    .then(data => {
      alert(data.message || "Verification successful!");
      if (data.message.toLowerCase().includes("verified")) {
        window.location.href = "login.html";
      }
    })
    .catch(err => console.error("OTP verify error:", err));
}

function loginUser() {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();
  if (!email || !password) return alert("Enter email & password");

  fetch("http://localhost:8080/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  })
    .then(res => res.json())
    .then(data => {
      if (data.token) {
        localStorage.setItem("jwtToken", data.token);
        localStorage.setItem("role", data.role);
        window.location.href = "dashboard.html";
      } else {
        alert(data.message || "Invalid credentials");
      }
    })
    .catch(err => console.error("Login error:", err));
}
