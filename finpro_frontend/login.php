<!DOCTYPE html>
<html lang="id">
<head>
  <script>
    if (localStorage.getItem('klinikonline_logged_role') === 'pasien') {
      const target = localStorage.getItem('klinikonline_patient_dashboard_url') || 'pasien_dashboard.php';
      window.location.href = target;
    }
  </script>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Login Portal - MyKlinik</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css">
  <link rel="stylesheet" href="assets/css/login.css?v=<?php echo time(); ?>">
</head>
<body>
  <div style="position: fixed; top: 20px; right: 20px; z-index: 10;">
    <button class="btn btn-ghost" id="theme-toggle-btn" onclick="toggleTheme()" style="background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.15); color: #fff; cursor: pointer; display: flex; align-items: center; gap: 6px; padding: 6px 12px; font-size: 11px; min-height: unset; height: 32px;">
      <i class="ti ti-moon" id="theme-toggle-icon" style="color: #fff;"></i> <span id="theme-toggle-text" style="color: #fff;">Dark Mode</span>
    </button>
  </div>
  <div class="login-screen">
    <div class="login-card">
      <div style="text-align: center; margin-bottom: 24px; display: flex; justify-content: center; align-items: center; gap: 2px;">
        <span style="color:#008ecc; font-style:italic; font-family:serif; font-size:36px; font-weight:800; letter-spacing:-1.5px;">My</span><span style="color:#9ccd2a; font-size:36px; font-weight:800; font-family:'Plus Jakarta Sans',sans-serif;">klinik</span>
      </div>
      <p>Silakan pilih peran Anda untuk masuk ke sistem.</p>

      <div class="role-box">
        <button type="button" class="role-opt" id="opt-pasien" onclick="location.href='login_pasien.php'">
          <i class="ti ti-user-heart" style="color: var(--teal);"></i>
          <div class="role-info">
            <h4 style="font-weight: 700;">Masuk sebagai Pasien</h4>
            <p>Ambil antrian mandiri, konsultasi Triage AI & cek status e-resep</p>
          </div>
        </button>

        <button type="button" class="role-opt" id="opt-dokter" onclick="location.href='login_dokter.php'">
          <i class="ti ti-stethoscope" style="color: var(--teal);"></i>
          <div class="role-info">
            <h4 style="font-weight: 700;">Masuk sebagai Dokter</h4>
            <p>Kelola rekam medis pasien, e-resep, dan kode ICD-10</p>
          </div>
        </button>

        <button type="button" class="role-opt" id="opt-staff" onclick="location.href='login_staff.php'">
          <i class="ti ti-users" style="color: var(--teal);"></i>
          <div class="role-info">
            <h4 style="font-weight: 700;">Masuk sebagai Staff / Administrasi</h4>
            <p>Registrasi pasien baru, urus antrian & persiapkan farmasi</p>
          </div>
        </button>
      </div>
    </div>
  </div>

  <script>
    /* Dark/Light Mode Theme Functions for Login Portal Page */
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
  </script>
</body>
</html>
