<?php
$required_role = 'staff';
require_once 'auth_check.php';
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dashboard Staff - MyKlinik</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css">
  <link rel="stylesheet" href="assets/css/dashboard.css?v=<?php echo time(); ?>">
</head>
<body data-role="staff" onload="initStaffDashboard()">
  <div class="dashboard-app">
    <aside class="sidebar">
      <div class="sidebar-brand">
        <span class="brand-my">My</span><span class="brand-klinik">klinik</span>
      </div>
      <div class="sb-hdr">
        <div class="sb-icon"><i class="ti ti-users"></i></div>
        <div>
          <div class="main-name" id="app-profile-name">Siti Aminah</div>
          <div class="sub-name">Front-Office Staff</div>
        </div>
      </div>

      <nav class="nav-list">
        <div class="nav-label">Loket Pendaftaran</div>
        <button class="nav-item active" id="nav-dash" onclick="switchSection('staff-dash')"><i class="ti ti-layout-dashboard"></i> Dashboard</button>

        <button class="nav-item" id="nav-antrian" onclick="switchSection('staff-antrian')"><i class="ti ti-list-numbers"></i> Alur Antrian</button>
        <div class="nav-label">Medis</div>
        <button class="nav-item" id="nav-triage" onclick="switchSection('staff-triage')"><i class="ti ti-heartbeat"></i> Triage AI</button>
        <button class="nav-item" id="nav-records" onclick="switchSection('staff-records')"><i class="ti ti-file-text"></i> Rekam Medis</button>
        <button class="nav-item" id="nav-dokter-online" onclick="switchSection('staff-dokter')"><i class="ti ti-stethoscope"></i> Dokter Online</button>
        <div class="nav-label">Laporan & Analitik</div>
        <button class="nav-item" id="nav-report" onclick="switchSection('staff-report')"><i class="ti ti-file-chart"></i> Laporan & Analitik</button>
        <div class="nav-label">Apotek Internal</div>
        <button class="nav-item" id="nav-farmasi" onclick="switchSection('staff-farmasi')"><i class="ti ti-hourglass"></i> Persiapan Obat</button>
        <div class="nav-label">Keuangan</div>
        <button class="nav-item" id="nav-kasir" onclick="switchSection('staff-kasir')"><i class="ti ti-cash-register"></i> Kasir & Billing</button>
      </nav>

      <div class="sb-ft">
        <button class="btn btn-ghost" id="theme-toggle-btn" onclick="toggleTheme()" style="margin-bottom:8px; font-size:11px; display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:8px 12px; min-height:unset; height:32px;">
          <i class="ti ti-moon" id="theme-toggle-icon"></i> <span id="theme-toggle-text">Dark Mode</span>
        </button>
        <button class="btn btn-ghost" onclick="location.href='logout.php?role=staff';" style="font-size:11px; display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:8px 12px; min-height:unset; height:32px;">
          <i class="ti ti-logout"></i> Logout
        </button>
      </div>
    </aside>

    <main class="main-content">
      <header class="top-header">
        <div>
          <div class="top-badge">KlinikOnline</div>
          <h1 id="global-header-title">Dashboard Staff Administrasi</h1>
          <p class="top-subtitle">Kelola pendaftaran, antrian, dan farmasi dalam satu tampilan terpadu.</p>
        </div>
        <div class="top-actions">
          <div class="search-box">
            <i class="ti ti-search"></i>
            <input type="search" id="global-search-input" placeholder="Cari pasien, rekam medis...">
          </div>
        </div>
      </header>

      <section class="page-container">
        <article id="staff-dash" class="section-page active">
          <div class="stats-grid">
            <div class="stats-card">
              <div class="card-title">Antrian Hari Ini</div>
              <div class="big-number" id="stat-queue-today">0</div>
              <div class="item-sub" id="stat-queue-today-label">Jumlah pasien terdaftar hari ini</div>
            </div>
            <div class="stats-card card-warning">
              <div class="card-title">Triage Darurat</div>
              <div class="big-number" id="stat-triage-emergency">0</div>
              <div class="item-sub">Perlu tindakan segera</div>
            </div>
            <div class="stats-card">
              <div class="card-title">Dokter Online</div>
              <div class="big-number" id="stat-doctor-online">7</div>
              <div class="item-sub">dari 12 terdaftar</div>
            </div>
            <div class="stats-card card-success">
              <div class="card-title">Konsultasi Selesai</div>
              <div class="big-number" id="stat-consults-finished">0</div>
              <div class="item-sub">pasien selesai ditangani</div>
            </div>
          </div>

          <div class="grid-main">
            <div class="card chart-card">
              <div class="card-hdr"><span class="card-title">Kunjungan 7 Hari Terakhir</span><button class="btn btn-ghost">Export</button></div>
              <div class="chart-placeholder chart-bar" id="visits-chart">
                <div class="chart-grid" id="visits-chart-grid"></div>
                <div class="chart-labels" id="visits-chart-labels"></div>
              </div>
            </div>
            <div class="card">
              <div class="card-hdr"><span class="card-title">Sebaran Spesialisasi</span></div>
              <div class="chart-placeholder chart-donut"></div>
              <div class="chart-legend">
                <div><span class="legend-bullet bg-teal"></span>Umum 38%</div>
                <div><span class="legend-bullet bg-blue"></span>Kandungan 22%</div>
                <div><span class="legend-bullet bg-green"></span>Anak 18%</div>
                <div><span class="legend-bullet bg-amber"></span>Jantung 12%</div>
                <div><span class="legend-bullet bg-muted"></span>Lainnya 10%</div>
              </div>
            </div>
          </div>

          <!-- Board Antrian dipindahkan ke halaman Alur Antrian -->

          <div class="grid-2">
            <div class="card">
              <div class="card-hdr"><span class="card-title">Antrian Aktif</span><a href="#" class="link-small">Lihat semua →</a></div>
              <div class="list-card" id="staff-queue-active">
                <div class="placeholder-card">
                  <p>Belum ada pasien yang terdaftar dalam antrian.</p>
                </div>
              </div>
            </div>
            <div class="card card-highlight">
              <div class="card-hdr"><span class="card-title">Alert Triage AI</span><span class="pill pill-red">3 Darurat</span></div>
              <div class="status-banner"><strong>Ahmad Fauzi</strong> — Gejala jantung. Dirujuk IGD RSUD Sardjito.</div>
              <div class="status-banner" style="background:var(--bl);color:var(--td);"><strong>Yuni Astuti</strong> — Demam tinggi, observasi prioritas.</div>
            </div>
          </div>
          <div class="grid-2">
            <div class="card">
              <div class="card-hdr"><span class="card-title">Jam Paling Sibuk</span></div>
              <div class="chart-placeholder chart-hours" id="busy-hours-chart">
                <div class="busy-hours-grid" id="busy-hours-grid"></div>
                <div class="chart-labels hours" id="busy-hours-labels"></div>
              </div>
            </div>

            <div class="card">
              <div class="card-hdr"><span class="card-title">Aktivitas Terkini</span></div>
              <div class="activity-list" id="activity-list">
                <!-- items akan dirender di sini -->
              </div>
            </div>
          </div>
        </article>



        <article id="staff-triage" class="section-page">
          <div class="card">
            <div class="card-hdr"><span class="card-title">Form Analisis Gejala (Triage AI)</span></div>
            <div class="field-group">
              <div><label class="lbl">Nama pasien</label><input id="triage-name" type="text" placeholder="Masukkan nama..."></div>
              <div><label class="lbl">Usia</label><select id="triage-age"><option>0-5 tahun</option><option>6-17 tahun</option><option selected>18-59 tahun</option><option>60+ tahun</option></select></div>
              <div><label class="lbl">Jenis kelamin</label><select id="triage-gender"><option>Laki-laki</option><option>Perempuan</option></select></div>
            </div>
            <div class="field-group">
              <label class="lbl">Gejala utama</label>
              <input id="triage-symptom" type="text" placeholder="Contoh: demam, sesak napas">
            </div>
            <div class="field-group">
              <label class="lbl">Durasi gejala</label>
              <select id="triage-duration"><option>Baru saja (&lt; 1 jam)</option><option>Beberapa jam</option><option>Beberapa hari</option></select>
            </div>
            <button class="btn btn-p" onclick="analyzeTriageAI()">Analisis Triage AI</button>
          </div>
          <div class="card">
            <div class="card-hdr"><span class="card-title">Riwayat Triage</span></div>
            <div id="triage-history">
              <!-- hasil analisis akan muncul di sini -->
            </div>
          </div>
        </article>

        <article id="staff-records" class="section-page">
          <div class="card">
            <div class="card-hdr">
              <span class="card-title">Rekam Medis Pasien</span>
              <button class="btn btn-p" onclick="alert('Fitur tambah rekam sedang dalam pengembangan.')">+ Tambah Rekam</button>
            </div>
            <div class="field-group">
              <input id="records-filter" type="search" placeholder="Cari nama atau NIK..." oninput="renderRecordsList()">
            </div>
            <div id="records-list" class="records-list">
              <!-- daftar rekam medis akan diisi oleh JS -->
            </div>
          </div>
        </article>

        <article id="staff-dokter" class="section-page">
          <!-- Stats Grid for Doctors -->
          <div class="stats-grid" style="margin-bottom: 20px;">
            <div class="stats-card">
              <div class="card-title">Total Dokter</div>
              <div class="big-number" id="stats-total-dokter">0</div>
              <div class="item-sub">Terdaftar di sistem</div>
            </div>
            <div class="stats-card">
              <div class="card-title">Online (Tersedia)</div>
              <div class="big-number" id="stats-online-dokter" style="color: var(--teal);">0</div>
              <div class="item-sub">Siap melayani pasien</div>
            </div>
            <div class="stats-card">
              <div class="card-title">Sibuk (Melayani)</div>
              <div class="big-number" id="stats-busy-dokter" style="color: var(--amber);">0</div>
              <div class="item-sub">Sedang dalam sesi chat</div>
            </div>
            <div class="stats-card">
              <div class="card-title">Offline</div>
              <div class="big-number" id="stats-offline-dokter" style="color: var(--muted);">0</div>
              <div class="item-sub">Tidak bertugas</div>
            </div>
          </div>

          <!-- Filter & Search Section -->
          <div class="card" style="margin-bottom: 20px;">
            <div style="padding: 15px; display: flex; flex-wrap: wrap; gap: 15px; justify-content: space-between; align-items: center;">
              <div style="flex: 1; min-width: 250px; position: relative;">
                <input id="staff-dokter-search" type="search" placeholder="Cari nama dokter atau spesialisasi..." class="search-input" oninput="filterStaffDokterList()" style="width: 100%; padding-left: 35px;">
                <i class="ti ti-search" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none;"></i>
              </div>
              <div class="filter-tabs" style="display: flex; gap: 8px;">
                <button class="filter-tab active" data-status="all" onclick="setStaffDokterFilter('all')">Semua</button>
                <button class="filter-tab" data-status="online" onclick="setStaffDokterFilter('online')">Online</button>
                <button class="filter-tab" data-status="busy" onclick="setStaffDokterFilter('busy')">Sibuk</button>
                <button class="filter-tab" data-status="offline" onclick="setStaffDokterFilter('offline')">Offline</button>
              </div>
            </div>
          </div>

          <!-- Doctor Grid -->
          <div id="staff-dokter-grid" class="doctor-grid">
            <!-- Dokter-dokter akan dirender secara dinamis di sini -->
          </div>
        </article>

        <article id="staff-report" class="section-page">
          <div class="stats-grid stats-grid-report">
            <div class="stats-card report-card">
              <div class="card-title">Total Kunjungan</div>
              <div class="big-number" id="report-stat-visits">342</div>
              <div class="item-sub report-sub" id="report-stat-visits-sub">↑ 18% vs bulan lalu</div>
            </div>
            <div class="stats-card report-card">
              <div class="card-title">Pasien Baru</div>
              <div class="big-number" id="report-stat-new-patients">87</div>
              <div class="item-sub report-sub" id="report-stat-new-patients-sub">↑ 9% vs bulan lalu</div>
            </div>
            <div class="stats-card report-card">
              <div class="card-title">Pendapatan Klinik</div>
              <div class="big-number" id="report-stat-revenue">Rp 4,2jt</div>
              <div class="item-sub report-sub" id="report-stat-revenue-sub">↑ 24% vs bulan lalu</div>
            </div>
            <div class="stats-card report-card">
              <div class="card-title">Kepuasan Pasien</div>
              <div class="big-number" id="report-stat-satisfaction">96%</div>
              <div class="item-sub report-sub" id="report-stat-satisfaction-sub">★ 4.8 / 5.0</div>
            </div>
          </div>

          <div class="grid-main report-grid">
            <div class="card report-chart-card">
              <div class="card-hdr"><span class="card-title">Tren Kunjungan Bulanan</span><div class="report-pill">Bar</div></div>
              <div class="report-chart report-bar-chart" id="report-visits-chart"></div>
              <div class="chart-labels report-chart-labels" id="report-visits-labels"></div>
            </div>
            <div class="card report-chart-card">
              <div class="card-hdr"><span class="card-title">10 Penyakit Terbanyak</span></div>
              <div class="report-legend-list" id="report-disease-list"></div>
            </div>
          </div>

          <div class="grid-2 report-bottom-grid">
            <div class="card report-small-card">
              <div class="card-hdr"><span class="card-title">Top Dokter Bulan Ini</span></div>
              <div class="report-doctor-list" id="report-doctor-list"></div>
            </div>

            <div class="card report-small-card">
              <div class="card-hdr"><span class="card-title">Kepuasan per Layanan</span></div>
              <div class="report-satisfaction-list" id="report-satisfaction-list"></div>
            </div>
          </div>

          <div class="card" style="margin-top:20px;">
            <div class="card-hdr"><span class="card-title"><i class="ti ti-messages" style="color:var(--blue)"></i> Ulasan & Masukan Pasien</span></div>
            <div id="report-recent-feedbacks" style="display:flex; flex-direction:column; gap:12px;">
              <!-- Ulasan nyata akan dimuat di sini -->
            </div>
          </div>
        </article>

        <article id="staff-antrian" class="section-page">
          <div class="card">
            <div class="card-hdr"><span class="card-title">Board Antrian</span><a href="#" class="link-small">Sinkronkan</a></div>
            <div class="antrian-board" id="antrian-board">
              <div class="antrian-col">
                <div class="col-hdr">Menunggu <span class="col-count" id="count-waiting">0</span></div>
                <div class="col-body" id="col-waiting">
                  <div class="empty">Tidak ada pasien dalam antrian menunggu</div>
                </div>
              </div>

              <div class="antrian-col">
                <div class="col-hdr">Sedang Dilayani <span class="col-count" id="count-serving">0</span></div>
                <div class="col-body" id="col-serving">
                  <div class="empty">Tidak ada pasien sedang dilayani</div>
                </div>
              </div>

              <div class="antrian-col">
                <div class="col-hdr">Selesai <span class="col-count" id="count-done">0</span></div>
                <div class="col-body" id="col-done">
                  <div class="empty">Belum ada pasien selesai</div>
                </div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-hdr"><span class="card-title">Tabel Alur Antrian</span></div>
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr><th>No. Karcis</th><th>Nama Pasien</th><th>Tujuan Medis</th><th>Status</th><th>Aksi</th></tr>
                </thead>
                <tbody id="staff-antrian-body">
                  <!-- diisi oleh renderAntrianTable() -->
                </tbody>
              </table>
            </div>
          </div>
        </article>

        <article id="staff-farmasi" class="section-page">
          <div class="card card-highlight" id="card-farmasi-penyiapan">
            <div class="card-hdr"><span class="card-title"><i class="ti ti-hourglass" style="color:var(--amber)"></i> Penyiapan Farmasi</span></div>
            <div class="prescription-box">
              <div class="item-sub">IDENTITAS: <strong id="staff-farmasi-p-name">Budi Santoso (45 Th) — dr. Rizky</strong></div>
              <div class="item-title" id="staff-farmasi-med">💊 Paracetamol 500mg (10 Tablet)</div>
              <p id="staff-farmasi-rules">Aturan Pakai: 3 x Sehari Setelah Makan</p>
            </div>
            <button class="btn btn-amber full-width" onclick="completePharmacy()">Tandai Obat Siap Diambil</button>
          </div>
          <div class="placeholder-card" id="staff-farmasi-empty" style="display:none; text-align:center; padding: 40px 20px;">
            <i class="ti ti-checklist" style="font-size:48px; margin-bottom:12px; display:block; color:var(--teal)"></i>
            Semua penyiapan resep obat telah selesai diproses.
          </div>
        </article>

        <article id="staff-kasir" class="section-page">
          <div id="staff-kasir-container">
            <!-- Dinamis via JavaScript -->
          </div>
        </article>
      </section>
    </main>
  </div>

  <!-- Modal Rujukan Pasien -->
  <div id="modal-rujuk" class="modal-overlay">
    <div class="modal-content">
      <div class="modal-hdr">
        <h3 class="modal-title">Rujuk Pasien ke Dokter</h3>
        <button class="modal-close" onclick="closeRujukModal()">&times;</button>
      </div>
      <div class="modal-body">
        <p style="font-size: 13px; color: var(--muted); margin-bottom: 15px;">Pilih pasien dari antrian Loket yang akan dirujuk ke <strong id="modal-doctor-name">-</strong> (<span id="modal-doctor-poli">-</span>):</p>
        <div class="field-group" style="margin-bottom: 0;">
          <label class="lbl">Pasien Menunggu</label>
          <select id="modal-rujuk-patient-select" style="width:100%; padding: 8px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text);">
            <!-- diisi dinamis oleh JS -->
          </select>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="closeRujukModal()">Batal</button>
        <button class="btn btn-p" onclick="submitRujukPasien()">Rujuk Sekarang</button>
      </div>
    </div>
  </div>

  <!-- Modal Detail Antrian Dokter -->
  <div id="modal-antrian-dokter" class="modal-overlay">
    <div class="modal-content">
      <div class="modal-hdr">
        <h3 class="modal-title">Daftar Antrian Dokter</h3>
        <button class="modal-close" onclick="closeAntrianModal()">&times;</button>
      </div>
      <div class="modal-body">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;">
          <div>
            <h4 id="modal-antrian-doc-name" style="margin:0; font-size:15px; font-weight:800;">-</h4>
            <span id="modal-antrian-doc-spec" style="font-size:12px; color:var(--muted);">-</span>
          </div>
          <span class="pill pill-teal" id="modal-antrian-doc-count">0 Pasien</span>
        </div>
        <div style="border-top:1px solid var(--border); padding-top:10px; max-height:250px; overflow-y:auto;" id="modal-antrian-list">
          <!-- daftar antrian dokter akan dirender di sini -->
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-p" onclick="closeAntrianModal()">Tutup</button>
      </div>
    </div>
  </div>

  <!-- Modal Detail Rekam Medis Pasien -->
  <div id="modal-rekam-medis" class="modal-overlay">
    <div class="modal-content" style="max-width: 550px;">
      <div class="modal-hdr">
        <h3 class="modal-title">Detail Rekam Medis</h3>
        <button class="modal-close" onclick="closeRecordDetailModal()">&times;</button>
      </div>
      <div class="modal-body" style="padding-top: 15px;">
        <!-- Header Profil Pasien Singkat -->
        <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 20px; background: var(--bg); padding: 16px; border-radius: 16px; border: 1px solid var(--border);">
          <div style="background: var(--teal); color: #fff; width: 48px; height: 48px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 800;" id="mrm-avatar">RM</div>
          <div style="flex: 1;">
            <h4 style="margin: 0 0 4px 0; font-size: 16px; font-weight: 800; color: var(--text);" id="mrm-nama">-</h4>
            <span style="font-size: 12px; color: var(--muted);" id="mrm-nik">-</span>
          </div>
          <span class="pill pill-green" id="mrm-status">Aktif</span>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 20px;">
          <div>
            <label class="lbl" style="font-size: 11px; margin-bottom: 2px;">Poli Tujuan</label>
            <div style="font-weight: 700; color: var(--text); font-size: 13px;" id="mrm-poli">-</div>
          </div>
          <div>
            <label class="lbl" style="font-size: 11px; margin-bottom: 2px;">Nomor Antrian</label>
            <div style="font-weight: 700; color: var(--teal); font-size: 13px;" id="mrm-antrian">-</div>
          </div>
          <div>
            <label class="lbl" style="font-size: 11px; margin-bottom: 2px;">Penjamin</label>
            <div style="font-weight: 700; color: var(--text); font-size: 13px;" id="mrm-penjamin">-</div>
          </div>
          <div>
            <label class="lbl" style="font-size: 11px; margin-bottom: 2px;">Keluhan Utama</label>
            <div style="font-weight: 700; color: var(--text); font-size: 13px;" id="mrm-keluhan">-</div>
          </div>
        </div>

        <div style="border-top: 1px solid var(--border); padding-top: 18px; margin-top: 15px;">
          <h4 style="margin: 0 0 10px 0; font-size: 14px; font-weight: 700; color: var(--text);">Resep & Rencana Pengobatan</h4>
          <div id="mrm-resep-container">
            <!-- Isi resep dinamis -->
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-p" onclick="closeRecordDetailModal()">Tutup Detail</button>
      </div>
    </div>
  </div>

  <script src="assets/js/dashboard.js?v=<?php echo time(); ?>"></script>
</body>
</html>
