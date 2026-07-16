if (localStorage.getItem('klinikonline_logged_role') === 'pasien') {
  const target = localStorage.getItem('klinikonline_patient_dashboard_url') || 'pasien_dashboard.php';
  window.location.href = target;
}

let patientAuthMode = 'register';

function setPatientAuthMode(mode) {
  patientAuthMode = mode;
  const regBtn = document.getElementById('btn-patient-register');
  const signinBtn = document.getElementById('btn-patient-signin');
  const regForm = document.getElementById('patient-register-form');
  const signinForm = document.getElementById('patient-signin-form');

  if (!regBtn || !signinBtn || !regForm || !signinForm) return;

  if (mode === 'register') {
    regBtn.style.background = 'var(--surface)';
    regBtn.style.color = 'var(--text)';
    regBtn.style.boxShadow = '0 2px 6px rgba(0,0,0,0.05)';
    signinBtn.style.background = 'transparent';
    signinBtn.style.color = 'var(--muted)';
    signinBtn.style.boxShadow = 'none';
    regForm.style.display = 'block';
    signinForm.style.display = 'none';
  } else {
    signinBtn.style.background = 'var(--surface)';
    signinBtn.style.color = 'var(--text)';
    signinBtn.style.boxShadow = '0 2px 6px rgba(0,0,0,0.05)';
    regBtn.style.background = 'transparent';
    regBtn.style.color = 'var(--muted)';
    regBtn.style.boxShadow = 'none';
    regForm.style.display = 'none';
    signinForm.style.display = 'block';
  }
}

async function loadFeedbacksForLogin() {
  const container = document.getElementById('feedback-list-login');
  if (!container) return;

  let feedbacks = [];

  try {
    const res = await fetch('../finpro_backend/get_feedback.php');
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      feedbacks = data.map(item => ({
        name: item.nama_pasien,
        rating: item.rating,
        comment: item.komentar,
        date: item.created_at
      }));
    }
  } catch (err) {
    console.error('Gagal ambil feedback dari server, pakai fallback lokal:', err);
  }

  if (feedbacks.length === 0) {
    const stored = localStorage.getItem('klinikonline_feedbacks');
    feedbacks = stored ? JSON.parse(stored) : [];
  }

  if (feedbacks.length === 0) {
    feedbacks = [
      { name: 'Dewi Kartika', rating: 5, comment: 'Sangat praktis! Booking kunjungan online menghemat waktu tunggu di klinik.', date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() },
      { name: 'Ahmad Fauzi', rating: 4, comment: 'Sistem Triage AI memberikan arahan poli yang sangat membantu dan akurat.', date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
      { name: 'Siti Rahma', rating: 5, comment: 'Dokter sangat ramah dan resep obat elektronik langsung terintegrasi.', date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() }
    ];
  }

  container.innerHTML = feedbacks.map(item => {
    let starsHtml = '';
    for (let i = 1; i <= 5; i++) {
      if (i <= item.rating) {
        starsHtml += '<i class="ti ti-star-filled"></i>';
      } else {
        starsHtml += '<i class="ti ti-star"></i>';
      }
    }
    const dateStr = item.date ? new Date(item.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
    return `
      <div class="feedback-item">
        <div class="feedback-item-hdr">
          <span class="feedback-item-name">${item.name}</span>
          <span class="feedback-item-stars">${starsHtml}</span>
        </div>
        <div class="feedback-item-comment">"${item.comment}"</div>
        <div class="feedback-item-date">${dateStr}</div>
      </div>
    `;
  }).join('');
}

function loginSubmit() {
  let targetPage = 'pasien_dashboard.php';
  let loginName = '';
  let loginNik = '';

  if (patientAuthMode === 'register') {
    const username = document.getElementById('loginRegUser').value.trim();
    const email = document.getElementById('loginRegEmail').value.trim();
    const password = document.getElementById('loginRegPassword').value.trim();
    
    // Auto-generate 16 digit NIK for MySQL compatibility
    const nik = '3174' + Math.floor(100000000000 + Math.random() * 900000000000);
    const keluhan = 'Pemeriksaan Umum';

    if (!username) { alert('Harap isi Username / Nama Lengkap Anda.'); return; }
    if (!email) { alert('Harap isi Email Anda.'); return; }
    if (!password) { alert('Harap isi Password Anda.'); return; }

    // Simpan akun ke localStorage
    const regPatients = JSON.parse(localStorage.getItem('klinikonline_registered_patients') || '[]');
    if (regPatients.some(p => p.email === email)) {
      alert('Email ini sudah pernah didaftarkan. Silakan gunakan tab "Sign In".');
      return;
    }

    regPatients.push({ name: username, email, password, nik });
    localStorage.setItem('klinikonline_registered_patients', JSON.stringify(regPatients));
    loginName = username;
    loginNik = nik;

    const query = new URLSearchParams({
      name: username,
      nik: nik,
      keluhan: keluhan
    }).toString();
    targetPage += `?${query}`;

  } else {
    // Sign In mode
    const email = document.getElementById('loginSignInEmail').value.trim();
    const password = document.getElementById('loginSignInPassword').value.trim();
    const keluhan = 'Pemeriksaan Umum';

    if (!email) { alert('Harap isi Email Anda.'); return; }
    if (!password) { alert('Harap isi Password Anda.'); return; }

    const regPatients = JSON.parse(localStorage.getItem('klinikonline_registered_patients') || '[]');
    
    // Auto-register default account Budi Santoso for convenience
    let matchedAccount = regPatients.find(p => p.email === email && p.password === password);
    if (!matchedAccount && email === 'budi.santoso@gmail.com' && password === 'budi123') {
      matchedAccount = { name: 'Budi Santoso', email: 'budi.santoso@gmail.com', password: 'budi123', nik: '3174012345670001' };
      regPatients.push(matchedAccount);
      localStorage.setItem('klinikonline_registered_patients', JSON.stringify(regPatients));
    }

    if (!matchedAccount) {
      alert('Email atau password salah, atau akun belum terdaftar.');
      return;
    }
    loginName = matchedAccount.name;
    loginNik = matchedAccount.nik;

    const query = new URLSearchParams({
      name: matchedAccount.name,
      nik: matchedAccount.nik,
      keluhan: keluhan
    }).toString();
    targetPage += `?${query}`;
  }

  localStorage.setItem('klinikonline_logged_role', 'pasien');
  localStorage.setItem('klinikonline_patient_dashboard_url', targetPage);

  fetch('set_session.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'pasien', name: loginName, nik: loginNik })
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
setPatientAuthMode('register');
