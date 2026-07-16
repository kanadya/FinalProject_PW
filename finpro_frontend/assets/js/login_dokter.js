const DEFAULT_DOCTOR = 'dr. Rizky, Sp.PD';
localStorage.removeItem('klinikonline_doctors');

const ID_MAP = {
  'doc-ayu': '1001',
  'doc-bagas': '1002',
  'doc-budi': '1003',
  'doc-dian': '1004',
  'doc-haryo': '1005',
  'doc-hendra': '1006',
  'doc-indah': '1007',
  'doc-rini': '1008',
  'doc-tele': '1009',
  'doc-rizky': '1010'
};

async function getDoctorsListForLogin() {
  try {
    const res = await fetch('../finpro_backend/get_dokter.php');
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      const mapped = data.map (d => ({ 
        id: ID_MAP[d.id_dokter] || d.id_dokter, 
        name: d.nama_dokter, 
        spec: d.spesialisasi 
      }));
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
    { id: '1010', name: 'dr. Rizky, Sp.PD', spec: 'Dokter Spesialis Dalam' },
    { id: '1004', name: 'dr. Dian P., Sp.S', spec: 'Spesialis Saraf' },
    { id: '1003', name: 'dr. Budi Kusuma, Sp.BM', spec: 'Spesialis Bedah Mulut / Gigi' },
    { id: '1005', name: 'dr. Haryo K., Sp.KJ', spec: 'Spesialis Kedokteran Jiwa' },
    { id: '1007', name: 'dr. Indah S., Sp.A', spec: 'Spesialis Anak' },
    { id: '1006', name: 'dr. Hendra S., Sp.THT-KL', spec: 'Spesialis THT-KL' },
    { id: '1008', name: 'dr. Rini A.', spec: 'Dokter Vaksinasi' },
    { id: '1009', name: 'dr. Rizky, Sp.PD', spec: 'Telekonsultasi Dokter Umum' },
    { id: '1001', name: 'dr. Ayu P., Sp.OG', spec: 'Spesialis Obstetri & Ginekologi' },
    { id: '1002', name: 'dr. Bagas H., Sp.JP', spec: 'Spesialis Jantung & Pembuluh Darah' }
  ];
}

async function initDoctorLogin() {
  const loginUserId = document.getElementById('loginUserId');
  const loginPassword = document.getElementById('loginPassword');
  
  if (loginUserId) {
    loginUserId.value = '1010'; // Default ID for demo simulation
  }
  
  if (loginPassword) {
    loginPassword.value = 'dokter123';
  }
}

async function loginSubmit() {
  const enteredId = document.getElementById('loginUserId').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!enteredId) {
    alert('Masukkan ID Dokter Anda.');
    return;
  }
  if (!password) {
    alert('Password tidak boleh kosong.');
    return;
  }

  // Fetch doctors list and match the entered ID
  const doctors = await getDoctorsListForLogin();
  const matchedDoctor = doctors.find(d => String(d.id) === String(enteredId));

  if (!matchedDoctor) {
    alert('ID Dokter tidak ditemukan.');
    return;
  }

  // Check simulated password
  if (password !== 'dokter123') {
    alert('Password salah.');
    return;
  }

  const username = matchedDoctor.name;
  const query = new URLSearchParams({
    name: username
  }).toString();
  
  const targetPage = `dokter_dashboard.php?${query}`;

  fetch('set_session.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'dokter', name: username })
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
initDoctorLogin();
