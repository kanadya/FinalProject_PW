<?php
$required_role = 'dokter';
require_once 'auth_check.php';
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dashboard Dokter - MyKlinik</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css">
  <link rel="stylesheet" href="assets/css/dashboard.css?v=<?php echo time(); ?>">
</head>
<body data-role="dokter" onload="initDoctorDashboard()">
  <div class="dashboard-app">
    <aside class="sidebar">
      <div class="sidebar-brand">
        <span class="brand-my">My</span><span class="brand-klinik">klinik</span>
      </div>
      <div class="sb-hdr">
        <div class="sb-icon"><i class="ti ti-stethoscope"></i></div>
        <div>
          <div class="main-name" id="app-profile-name">dr. Rizky, Sp.PD</div>
          <div class="sub-name">Dokter Spesialis Dalam</div>
        </div>
      </div>

      <nav class="nav-list">
        <div class="nav-label">Fitur Dokter</div>
        <button class="nav-item active" id="nav-dash" onclick="switchSection('dokter-dash')"><i class="ti ti-notes"></i> Antrian Pasien</button>
        <button class="nav-item" id="nav-chat" onclick="switchSection('dokter-chat')"><i class="ti ti-messages"></i> Chat Konsultasi</button>
        <button class="nav-item" id="nav-resep" onclick="switchSection('dokter-resep')"><i class="ti ti-pill"></i> Resep & ICD-10</button>
        <button class="nav-item" id="nav-calc" onclick="switchSection('dokter-calc')"><i class="ti ti-calculator"></i> Kalkulator Medis</button>
      </nav>

      <div class="sb-ft">
        <button class="btn btn-ghost" id="theme-toggle-btn" onclick="toggleTheme()" style="margin-bottom:8px; font-size:11px; display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:8px 12px; min-height:unset; height:32px;">
          <i class="ti ti-moon" id="theme-toggle-icon"></i> <span id="theme-toggle-text">Dark Mode</span>
        </button>
        <button class="btn btn-ghost" onclick="location.href='logout.php?role=dokter';" style="font-size:11px; display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:8px 12px; min-height:unset; height:32px;">
          <i class="ti ti-logout"></i> Logout
        </button>
      </div>
    </aside>

    <main class="main-content">
      <header class="top-header">
        <h1 id="global-header-title">Manajemen Antrian Dokter</h1>
        <span class="pill pill-blue">Sesi Dokter</span>
      </header>

      <section class="page-container">
        <article id="dokter-dash" class="section-page active">
          <div class="grid-main">
            <div class="card">
              <div class="card-hdr"><span class="card-title">Antrian Pemeriksaan</span></div>
              <div class="list-card" id="doctor-queue-list">
                <!-- Daftar pasien akan dibangun secara dinamis dari localStorage -->
              </div>
            </div>
            <div class="card">
              <div class="card-hdr"><span class="card-title">Status Ruangan Klinis</span></div>
              <div class="status-banner">Sesi Konsultasi Kamar 01 Aktif</div>
            </div>
          </div>
        </article>

        <article id="dokter-chat" class="section-page">
          <div class="chat-layout">
            <div class="chat-sidebar" id="doctor-chat-list">
              <!-- Daftar pasien konsultasi akan dibangun secara dinamis -->
            </div>
            <div class="chat-main">
              <div class="chat-header" id="chat-patient-header" style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                  <div class="item-title" id="chat-patient-name">Pilih pasien untuk konsultasi</div>
                  <div class="item-sub" id="chat-patient-sub">Data pasien dan keluhan akan tampil di sini.</div>
                </div>
                <div id="chat-patient-actions"></div>
              </div>
              <div class="chat-messages" id="box-chat-dokter-area"></div>
              <div class="chat-input-area">
                <input type="text" id="input-chat-dokter" placeholder="Ketik balasan atau resep klinis...">
                <button class="btn btn-p" onclick="sendDoctorReply()"><i class="ti ti-send"></i></button>
              </div>
            </div>
          </div>
        </article>

        <article id="dokter-resep" class="section-page">
          <div class="card">
            <div class="card-hdr"><span class="card-title">E-Resep & ICD-10</span></div>
            <div class="field-group">
              <label class="lbl">Nama Pasien (Tujuan Resep)</label>
              <input type="text" id="input-resep-nik" placeholder="Masukkan nama pasien yang akan diberi resep">
            </div>
            <div class="field-group"><label class="lbl">Diagnosis Utama</label><input type="text" id="input-icd10" value="J00 - Acute nasopharyngitis [common cold]"></div>
            <div class="grid-2 field-group">
              <div><label class="lbl">Nama Obat</label><input type="text" id="input-nama-obat-resep" value="Paracetamol 500mg"></div>
              <div><label class="lbl">Aturan Pakai</label><input type="text" id="input-aturan-resep" value="3 x Sehari Sesudah Makan"></div>
            </div>
            <button class="btn btn-p full-width" onclick="savePrescriptionForPatient()">Kirim Resep ke Pasien</button>
          </div>
        </article>

        <article id="dokter-calc" class="section-page">
          <div class="grid-2">
            <div class="card">
              <div class="card-hdr"><span class="card-title">Kalkulator GFR</span></div>
              <div class="grid-2 field-group">
                <div><label class="lbl">Kreatinin Serum (mg/dL)</label><input type="text" id="calc-gfr-kr" value="1.2"></div>
                <div><label class="lbl">Usia (Tahun)</label><input type="text" id="calc-gfr-usia" value="45"></div>
              </div>
              <div class="field-group">
                <label class="lbl">Jenis Kelamin</label>
                <select id="calc-gfr-jk"><option value="laki">Laki-laki</option><option value="perempuan">Perempuan</option></select>
              </div>
              <button class="btn btn-p full-width" onclick="calculateGFR()">Hitung GFR</button>
            </div>
            <div class="card">
              <div class="card-hdr"><span class="card-title">Kalkulator BMI</span></div>
              <div class="grid-2 field-group">
                <div><label class="lbl">Berat Badan (Kg)</label><input type="text" id="calc-bmi-bb" value="70"></div>
                <div><label class="lbl">Tinggi Badan (Cm)</label><input type="text" id="calc-bmi-tb" value="175"></div>
              </div>
              <div class="field-group"><span class="lbl result-label" id="label-hasil-bmi"></span></div>
              <button class="btn btn-p full-width" onclick="calculateBMI()">Hitung BMI</button>
            </div>
          </div>
        </article>
      </section>
    </main>
  </div>

  <script src="assets/js/dashboard.js?v=<?php echo time(); ?>"></script>
</body>
</html>
