const DEFAULT_STAFF = 'Siti Aminah';

function initStaffLogin() {
  const loginUser = document.getElementById('loginUser');
  const loginPassword = document.getElementById('loginPassword');
  
  if (loginUser) {
    loginUser.value = DEFAULT_STAFF;
  }
  
  if (loginPassword) {
    loginPassword.value = 'staff123';
  }
}

function loginSubmit() {
  const username = document.getElementById('loginUser').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!username) {
    alert('Nama/ID Akun tidak boleh kosong.');
    return;
  }
  if (!password) {
    alert('Password tidak boleh kosong.');
    return;
  }

  // Check simulated password
  if (password !== 'staff123') {
    alert('Password salah.');
    return;
  }

  const query = new URLSearchParams({
    name: username
  }).toString();
  
  const targetPage = `staff_dashboard.php?${query}`;

  fetch('set_session.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'staff', name: username })
  })
  .then(() => {
    window.location.href = targetPage;
  })
  .catch(err => {
    console.error('Session error:', err);
    window.location.href = targetPage;
  });
}

/* Dark/Light Mode Theme Functions for Login Page */
function initTheme() {
  const currentTheme = localStorage.getItem('klinikonline_theme') || 'light';
  const icon = document.getElementById('theme-toggle-icon');
  const text = document.getElementById('theme-toggle-text');
  
  if (currentTheme === 'dark') {
    document.body.classList.add('dark-theme');
    if (icon) icon.className = 'ti ti-sun';
    if (text) text.textContent = 'Light Mode';
  } else {
    document.body.classList.remove('dark-theme');
    if (icon) icon.className = 'ti ti-moon';
    if (text) text.textContent = 'Dark Mode';
  }
}

function toggleTheme() {
  const isDark = document.body.classList.contains('dark-theme');
  if (isDark) {
    localStorage.setItem('klinikonline_theme', 'light');
  } else {
    localStorage.setItem('klinikonline_theme', 'dark');
  }
  initTheme();
}

// Initial setup on script load
initTheme();
initStaffLogin();
