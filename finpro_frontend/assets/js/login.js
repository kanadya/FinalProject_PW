const AKUN_SIMULASI = {
  pasien: { user: 'Budi Santoso', roleText: 'Pasien Rawat Jalan', icon: 'ti-user-heart' },
  dokter: { user: 'dr. Rizky, Sp.PD', roleText: 'Dokter Spesialis Dalam', icon: 'ti-stethoscope' },
  staff: { user: 'Siti Aminah', roleText: 'Front-Office Staff', icon: 'ti-users' }
};
let selectedRole = 'pasien';

async function getDoctorsListForLogin() {
  try {
    const res = await fetch('../finpro_backend/get_dokter.php');
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      const mapped = data.map(d => ({ id: d.id_dokter, name: d.nama_dokter, spec: d.spesialisasi }));
      localStorage.setItem('klinikonline_doctors', JSON.stringify(mapped));
      return mapped;
    }
  } catch (err) {
    console.error('Gagal ambil data dokter dari server, pakai fallback lokal:', err);
  }

  const stored = localStorage.getItem('klinikonline_doctors');
  if (stored) {
    const list = JSON.parse(stored);
    if (list.length >= 10) return list;
  }
  return [
    { name: 'dr. Rizky, Sp.PD', spec: 'Dokter Spesialis Dalam' },
    { name: 'dr. Dian P., Sp.S', spec: 'Spesialis Saraf' },
    { name: 'dr. Budi Kusuma, Sp.BM', spec: 'Spesialis Bedah Mulut / Gigi' },
    { name: 'dr. Haryo K., Sp.KJ', spec: 'Spesialis Kedokteran Jiwa' },
    { name: 'dr. Indah S., Sp.A', spec: 'Spesialis Anak' },
    { name: 'dr. Hendra S., Sp.THT-KL', spec: 'Spesialis THT-KL' },
    { name: 'dr. Rini A.', spec: 'Dokter Vaksinasi' },
    { name: 'dr. Rizky, Sp.PD', spec: 'Telekonsultasi Dokter Umum' },
    { name: 'dr. Ayu P., Sp.OG', spec: 'Spesialis Obstetri & Ginekologi' },
    { name: 'dr. Bagas H., Sp.JP', spec: 'Spesialis Jantung & Pembuluh Darah' }
  ];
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

async function selectRole(role) {
  selectedRole = role;
  document.querySelectorAll('.role-opt').forEach(el => el.classList.remove('sel'));
  document.getElementById(`opt-${role}`).classList.add('sel');
  
  const loginUser = document.getElementById('loginUser');
  const loginUserSelect = document.getElementById('loginUserSelect');
  const containerLoginUser = document.getElementById('container-loginUser');
  const containerLoginPassword = document.getElementById('container-loginPassword');
  const loginPassword = document.getElementById('loginPassword');
  
  if (role === 'pasien') {
    if (containerLoginUser) containerLoginUser.style.display = 'none';
    if (containerLoginPassword) containerLoginPassword.style.display = 'none';
  } else {
    if (containerLoginUser) containerLoginUser.style.display = 'block';
    if (containerLoginPassword) containerLoginPassword.style.display = 'block';
    if (role === 'dokter') {
      loginUser.style.display = 'none';
      loginUserSelect.style.display = 'block';
      const doctors = await getDoctorsListForLogin();
      loginUserSelect.innerHTML = doctors.map(d => `<option value="${d.name}" data-id="${d.id || ''}">${d.name} (${d.spec})</option>`).join('');
      loginUserSelect.value = AKUN_SIMULASI.dokter.user;
      if (loginPassword) loginPassword.value = 'dokter123';
    } else {
      loginUser.style.display = 'block';
      loginUserSelect.style.display = 'none';
      loginUser.value = AKUN_SIMULASI[role].user;
      if (loginPassword) loginPassword.value = 'staff123';
    }
  }
  
  document.getElementById('additional-pasien-fields').style.display = role === 'pasien' ? 'block' : 'none';
  if (role === 'pasien') {
    loadFeedbacksForLogin();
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
  const isDoc = selectedRole === 'dokter';
  
  let targetPage = {
    pasien: 'pasien_dashboard.php',
    dokter: 'dokter_dashboard.php',
    staff: 'staff_dashboard.php'
  }[selectedRole];

  if (selectedRole === 'pasien') {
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

      const query = new URLSearchParams({
        name: matchedAccount.name,
        nik: matchedAccount.nik,
        keluhan: keluhan
      }).toString();
      targetPage += `?${query}`;
    }
  } else {
    // Dokter atau Staff
    const username = (isDoc ? document.getElementById('loginUserSelect').value : document.getElementById('loginUser').value).trim();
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
    const expectedPassword = isDoc ? 'dokter123' : 'staff123';
    if (password !== expectedPassword) {
      alert('Password salah.');
      return;
    }

    const query = new URLSearchParams({
      name: username
    }).toString();
    targetPage += `?${query}`;
  }

  window.location.href = targetPage;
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
selectRole(selectedRole);

