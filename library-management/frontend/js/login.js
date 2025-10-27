document.getElementById('loginBtn').addEventListener('click', async () => {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  if (!email || !password) {
    alert('Please enter email and password.');
    return;
  }

  try {
    const response = await fetch('http://localhost:8080/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok || !data.token) {
      alert(data.message || 'Invalid credentials');
      return;
    }

    // Store token
    localStorage.setItem('jwtToken', data.token);

    // Parse token payload
    const payload = parseJwt(data.token);

    // Extract role safely
    let roleClaim = payload?.role || '';
    roleClaim = roleClaim.replace(/^ROLE_/, '').toUpperCase();

    // Redirect based on role
    if (roleClaim === 'ADMIN' || roleClaim === 'LIBRARIAN') {
      window.location.href = 'adminDashboard.html';
    } else if (roleClaim === 'USER') {
      window.location.href = 'userDashboard.html';
    } else {
      alert('Unauthorized: No role assigned.');
    }
  } catch (err) {
    alert('Network error: ' + err.message);
  }
});

// Function to decode JWT
function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(window.atob(base64));
  } catch {
    return null;
  }
}
