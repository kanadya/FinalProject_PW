<!DOCTYPE html>
<html lang="id">
<head>

  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Login Staff - MyKlinik</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css">
  <link rel="stylesheet" href="assets/css/login.css?v=<?php echo time(); ?>">
</head>
<body>
  <div style="position: fixed; top: 20px; right: 20px; z-index: 10; display: flex; gap: 10px;">
    <button class="btn btn-ghost" onclick="location.href='login.php'" style="background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); color: #fff; cursor: pointer; display: flex; align-items: center; gap: 6px; padding: 6px 12px; font-size: 11px; min-height: unset; height: 32px; border-radius: 12px;">
      <i class="ti ti-arrow-left"></i> <span>Portal Peran</span>
    </button>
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
        <i class="ti ti-users" style="font-size: 20px;"></i>
        <span>Portal Staff / Administrasi</span>
      </div>
      <p>Silakan masukkan nama lengkap / ID akun dan password Anda.</p>

      <div class="fmb">
        <label class="flabel">Nama Lengkap / ID Akun</label>
        <input type="text" id="loginUser" placeholder="Masukkan ID atau nama staff Anda">
      </div>

      <div class="fmb">
        <label class="flabel">Password</label>
        <input type="password" id="loginPassword" placeholder="Masukkan password Anda">
      </div>

      <button class="btn btn-p" onclick="loginSubmit()" style="margin-top: 20px;">
        <i class="ti ti-login"></i> Masuk Ke Dashboard Staff
      </button>
    </div>
  </div>

  <script src="assets/js/login_staff.js?v=<?php echo time(); ?>"></script>
</body>
</html>
