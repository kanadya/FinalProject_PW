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
  <title>Login Pasien - MyKlinik</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css">
  <link rel="stylesheet" href="assets/css/login.css?v=<?php echo time(); ?>">
</head>
<body>
  <div style="position: fixed; top: 20px; right: 20px; z-index: 10; display: flex; gap: 10px;">
    <button class="btn btn-ghost" id="theme-toggle-btn" onclick="toggleTheme()" style="background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); color: #fff; cursor: pointer; display: flex; align-items: center; gap: 6px; padding: 6px 12px; font-size: 11px; min-height: unset; height: 32px; border-radius: 12px;">
      <i class="ti ti-moon" id="theme-toggle-icon" style="color: #fff;"></i> <span id="theme-toggle-text" style="color: #fff;">Dark Mode</span>
    </button>
  </div>
  <div class="login-screen">
    <div class="login-card">
      <div style="text-align: center; margin-bottom: 12px; display: flex; justify-content: center; align-items: center; gap: 2px;">
        <span style="color:#008ecc; font-style:italic; font-family:serif; font-size:36px; font-weight:800; letter-spacing:-1.5px;">My</span><span style="color:#9ccd2a; font-size:36px; font-weight:800; font-family:'Plus Jakarta Sans',sans-serif;">klinik</span>
      </div>
      <div style="display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 24px; color: var(--teal); font-weight: 700;">
        <i class="ti ti-user-heart" style="font-size: 20px;"></i>
        <span>Portal Pasien</span>
      </div>
      <p>Silakan daftar baru atau masuk untuk membuka rekam medis elektronik Anda.</p>

      <div id="additional-pasien-fields">
        <!-- Patient Auth Mode Toggle -->
        <div style="display: flex; background: var(--bg); padding: 4px; border-radius: 12px; margin-bottom: 20px; border: 1px solid var(--border);">
          <button type="button" id="btn-patient-register" class="btn" style="flex: 1; padding: 8px; border-radius: 8px; font-size: 12px; font-weight: 700; background: var(--surface); color: var(--text); border: none; min-height: unset; height: 32px; box-shadow: 0 2px 6px rgba(0,0,0,0.05);" onclick="setPatientAuthMode('register')">Daftar Baru</button>
          <button type="button" id="btn-patient-signin" class="btn" style="flex: 1; padding: 8px; border-radius: 8px; font-size: 12px; font-weight: 700; background: transparent; color: var(--muted); border: none; min-height: unset; height: 32px;" onclick="setPatientAuthMode('signin')">Sign In</button>
        </div>

        <!-- Mode Pendaftaran Baru (Register) -->
        <div id="patient-register-form">
          <div class="fmb">
            <label class="flabel">Username / Nama Lengkap</label>
            <input type="text" id="loginRegUser" placeholder="Masukkan Username Anda" >
          </div>
          <div class="fmb">
            <label class="flabel">Email</label>
            <input type="text" id="loginRegEmail" placeholder="Masukkan Email Anda" >
          </div>
          <div class="fmb">
            <label class="flabel">Password</label>
            <input type="password" id="loginRegPassword" placeholder="Masukkan Password Anda" >
          </div>
        </div>

        <!-- Mode Masuk (Sign In) -->
        <div id="patient-signin-form" style="display: none;">
          <div class="fmb">
            <label class="flabel">Email</label>
            <input type="text" id="loginSignInEmail" placeholder="Masukkan email terdaftar Anda">
          </div>
          <div class="fmb">
            <label class="flabel">Password</label>
            <input type="password" id="loginSignInPassword" placeholder="Masukkan password Anda">
          </div>
        </div>


      </div>

      <button class="btn btn-p" onclick="loginSubmit()" style="margin-top: 20px;">
        <i class="ti ti-login"></i> Masuk Ke Dashboard Pasien
      </button>
    </div>
  </div>

  <script src="assets/js/login_pasien.js?v=<?php echo time(); ?>"></script>
</body>
</html>
