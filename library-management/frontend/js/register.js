let userData = {};

document.getElementById('registerBtn').addEventListener('click', async () => {
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const role = document.getElementById('role').value;

  if (!name || !email || !password) {
    alert('Please fill all fields.');
    return;
  }

  userData = { name, email, password, role };

  try {
    const res = await fetch('http://localhost:8080/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    const data = await res.json();
    alert(data.message);
    if (data.message.toLowerCase().includes('otp sent')) {
      document.getElementById('otp-section').style.display = 'block';
    }
  } catch {
    alert('Registration error occurred.');
  }
});

document.getElementById('verifyOtpBtn').addEventListener('click', async () => {
  const otp = document.getElementById('otp').value.trim();
  if (!otp) {
    alert('Please enter OTP.');
    return;
  }
  try {
    const res = await fetch(`http://localhost:8080/api/auth/verify-otp?email=${encodeURIComponent(userData.email)}&otp=${encodeURIComponent(otp)}`, {
      method: 'POST'
    });
    const data = await res.json();
    alert(data.message);
    if (data.message.toLowerCase().includes('verified')) {
      window.location.href = 'login.html';
    }
  } catch {
    alert('OTP verification error occurred.');
  }
});
