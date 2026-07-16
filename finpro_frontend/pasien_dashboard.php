<?php
$required_role = 'pasien';
require_once 'auth_check.php';

// Sync URL parameters with secure PHP session to prevent account viewing mismatch or parameter hijacking
$url_nik = isset($_GET['nik']) ? trim($_GET['nik']) : '';

if (isset($_SESSION['nik']) && $_SESSION['nik'] !== '' && $_SESSION['nik'] !== $url_nik) {
    $correct_name = urlencode($_SESSION['name']);
    $correct_nik = urlencode($_SESSION['nik']);
    header("Location: pasien_dashboard.php?name={$correct_name}&nik={$correct_nik}&keluhan=Pemeriksaan+Umum");
    exit();
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dashboard Pasien - MyKlinik</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css">
  <link rel="stylesheet" href="assets/css/dashboard.css?v=<?php echo time(); ?>">
</head>
<body data-role="pasien" onload="initPatientDashboard()">
  <div class="dashboard-app">
    <aside class="sidebar">
      <div class="sidebar-brand">
        <span class="brand-my">My</span><span class="brand-klinik">klinik</span>
      </div>
      <div class="sb-hdr">
        <div class="sb-icon"><i class="ti ti-user-heart"></i></div>
        <div>
          <div class="main-name" id="app-profile-name">Budi Santoso</div>
          <div class="sub-name">Pasien Rawat Jalan</div>
        </div>
      </div>

      <nav class="nav-list">
        <div class="nav-label">Fitur Pasien</div>
        <button class="nav-item active" id="nav-dash" onclick="switchSection('pasien-dash')"><i class="ti ti-layout-dashboard"></i> Ringkasan Medis</button>
        <button class="nav-item" id="nav-triage" onclick="switchSection('pasien-triage')"><i class="ti ti-messages"></i> Chat Konsultasi</button>
        <button class="nav-item" id="nav-transaksi" onclick="switchSection('pasien-transaksi')"><i class="ti ti-receipt-2"></i> Transaksi & Pembayaran</button>
      </nav>

      <div class="sb-ft">
        <button class="btn btn-ghost" id="theme-toggle-btn" onclick="toggleTheme()" style="margin-bottom:8px; font-size:11px; display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:8px 12px; min-height:unset; height:32px;">
          <i class="ti ti-moon" id="theme-toggle-icon"></i> <span id="theme-toggle-text">Dark Mode</span>
        </button>
        <button class="btn btn-ghost" onclick="localStorage.removeItem('klinikonline_logged_role'); localStorage.removeItem('klinikonline_patient_dashboard_url'); location.href='logout.php?role=pasien';" style="font-size:11px; display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:8px 12px; min-height:unset; height:32px;">
          <i class="ti ti-logout"></i> Logout
        </button>
      </div>
    </aside>

    <main class="main-content">
      <header class="top-header">
        <h1 id="global-header-title">Ringkasan Medis Pasien</h1>
        <span class="pill pill-blue">Sesi Aktif</span>
      </header>

      <section class="page-container">
        <article id="pasien-dash" class="section-page active">
          <div class="welcome-card">
            <div>
              <h2 id="dash-pasien-welcome-name">Halo, Budi Santoso</h2>
            </div>
          </div>

          <div class="grid-main">
            <div>
              <div class="card">
                <div class="card-hdr"><span class="card-title"><i class="ti ti-calendar" style="color:var(--teal)"></i> Booking Kunjungan</span></div>
                <div class="session-label" style="font-size: 13px; font-weight: 700; color: var(--text); margin-bottom: 8px;">Sesi 1 (Pagi)</div>
                <div class="slot-grid" id="slot-grid-1" style="margin-bottom: 20px;">
                  <button type="button" class="slot available" data-start="08:00" data-end="09:00" onclick="selectSlot(this)">
                    <span class="slot-state">Tersedia</span>
                    <span class="slot-time">08:00 - 09:00</span>
                  </button>
                  <button type="button" class="slot available" data-start="09:15" data-end="10:00" onclick="selectSlot(this)">
                    <span class="slot-state">Tersedia</span>
                    <span class="slot-time">09:15 - 10:00</span>
                  </button>
                  <button type="button" class="slot available" data-start="10:00" data-end="11:00" onclick="selectSlot(this)">
                    <span class="slot-state">Tersedia</span>
                    <span class="slot-time">10:15 - 11:00</span>
                  </button>
                  <button type="button" class="slot available" data-start="11:15" data-end="12:00" onclick="selectSlot(this)">
                    <span class="slot-state">Tersedia</span>
                    <span class="slot-time">11:15 - 12:00</span>
                  </button>
                </div>

                <div class="session-label" style="font-size: 13px; font-weight: 700; color: var(--text); margin-bottom: 8px;">Sesi 2 (Sore - Malam)</div>
                <div class="slot-grid" id="slot-grid-2">
                  <button type="button" class="slot available" data-start="15:00" data-end="16:00" onclick="selectSlot(this)">
                    <span class="slot-state">Tersedia</span>
                    <span class="slot-time">15:00 - 16:00</span>
                  </button>
                  <button type="button" class="slot available" data-start="16:15" data-end="17:00" onclick="selectSlot(this)">
                    <span class="slot-state">Tersedia</span>
                    <span class="slot-time">16:15 - 17:00</span>
                  </button>
                  <button type="button" class="slot available" data-start="17:00" data-end="18:00" onclick="selectSlot(this)">
                    <span class="slot-state">Tersedia</span>
                    <span class="slot-time">17:15 - 18:00</span>
                  </button>
                  <button type="button" class="slot available" data-start="18:15" data-end="19:00" onclick="selectSlot(this)">
                    <span class="slot-state">Tersedia</span>
                    <span class="slot-time">18:15 - 19:00</span>
                  </button>
                  <button type="button" class="slot available" data-start="19:00" data-end="20:00" onclick="selectSlot(this)">
                    <span class="slot-state">Tersedia</span>
                    <span class="slot-time">19:15 - 20:00</span>
                  </button>
                </div>
                
                <div class="grid-2 field-group" style="margin-top: 18px;">
                  <div>
                    <label class="lbl">Poli Tujuan</label>
                    <select id="booking-poli">
                      <option>Poli Umum</option>
                      <option>Poli Saraf</option>
                      <option>Poli Gigi</option>
                      <option>Poli Jiwa</option>
                      <option>Poli Anak</option>
                      <option>Poli THT</option>
                      <option>Poli Vaksinasi</option>
                      <option>Telekonsultasi</option>
                      <option>Poli Kandungan</option>
                    </select>
                  </div>
                  <div>
                    <label class="lbl">Jenis Penjamin</label>
                    <select id="booking-penjamin">
                      <option>BPJS Kesehatan</option>
                      <option>Umum / Mandiri</option>
                      <option>Asuransi Perusahaan</option>
                    </select>
                  </div>
                </div>

                <button class="btn btn-p full-width" onclick="confirmSlot()">Konfirmasi Sesi</button>
              </div>

              <!-- Card Feedback Transaksi (Awalnya tersembunyi) -->
              <div class="card" id="feedback-transaction-card" style="display:none; border: 1px solid var(--teal); background: var(--tl);">
                <div class="card-hdr"><span class="card-title" style="color:var(--td)"><i class="ti ti-heart-handshake" style="color:var(--teal)"></i> Berikan Ulasan Layanan Kami</span></div>
                <p style="font-size: 13px; color: var(--muted); margin: -10px 0 16px 0;">Bagaimana pengalaman Anda dengan layanan KlinikOnline hari ini?</p>
                <div class="rating-stars">
                  <i class="ti ti-star feedback-star" data-rating="1" onclick="selectFeedbackRating(1)"></i>
                  <i class="ti ti-star feedback-star" data-rating="2" onclick="selectFeedbackRating(2)"></i>
                  <i class="ti ti-star feedback-star" data-rating="3" onclick="selectFeedbackRating(3)"></i>
                  <i class="ti ti-star feedback-star" data-rating="4" onclick="selectFeedbackRating(4)"></i>
                  <i class="ti ti-star feedback-star" data-rating="5" onclick="selectFeedbackRating(5)"></i>
                </div>
                <div class="field-group" style="margin-bottom: 14px;">
                  <textarea id="feedback-comment" rows="3" placeholder="Tulis masukan atau pesan Anda di sini (opsional)..." style="background:#fff; color:#1a1d23; font-size:13px; border-radius:12px; padding:12px;"></textarea>
                </div>
                <button class="btn btn-p full-width" onclick="submitFeedback()">Kirim Ulasan</button>
              </div>

              <div class="card">
                <div class="card-hdr"><span class="card-title"><i class="ti ti-clipboard-list" style="color:var(--amber)"></i> Keluhan Awal</span></div>
                <textarea id="dash-pasien-keluhan-text" rows="3" placeholder="Tuliskan keluhan awal Anda di sini..." style="width: 100%; border: 1px solid var(--border); border-radius: 12px; padding: 12px; background: var(--surface); color: var(--text); font-size: 13px; font-family: inherit; resize: vertical; box-sizing: border-box;"></textarea>
              </div>
            </div>

            <div>
              <div class="card status-card">
                <span class="lbl">Nomor Antrian Anda</span>
                <div class="big-number" id="patient-queue-number">A-000</div>
                <p id="patient-queue-info">Poli Umum — dr. Rizky</p>
                <div style="margin-top: 12px; display: flex; align-items: center; gap: 8px;">
                  <span class="lbl" style="margin-bottom: 0;">Status:</span>
                  <span class="pill pill-muted" id="patient-status-pill">MENUNGGU ANTRIAN</span>
                </div>
              </div>

              <div class="card" id="resep-container" style="display:none;">
                <div class="card-hdr"><span class="card-title">E-Resep Elektronik</span></div>
                <div class="prescription-box">
                  <strong id="resep-nama-obat">-</strong>
                  <p id="resep-aturan">-</p>
                  <div class="pill pill-amber" id="status-resep-pasien">Status: Menunggu Validasi Farmasi</div>
                </div>
              </div>
            </div>
          </div>
        </article>

        <article id="pasien-triage" class="section-page">
          <div class="card">
            <div class="card-hdr"><span class="card-title"><i class="ti ti-messages" style="color:var(--blue)"></i> <span id="chat-title-text">Chat Konsultasi</span></span></div>
            <div class="chat-panel" id="chat-pasien-box">
              <div class="chat-bubble incoming" id="chat-pasien-welcome-ai">Halo, Anda terhubung ke Ruang Chat bersama Dokter. Silakan tuliskan keluhan atau pertanyaan Anda di sini.</div>
            </div>
 
            <div class="chat-controls">
              <input type="text" id="input-chat-pasien" placeholder="Tulis pesan Anda untuk dokter di sini...">
              <button class="btn btn-p" onclick="sendPatientChat()"><i class="ti ti-send"></i></button>
            </div>
          </div>
        </article>

        <article id="pasien-transaksi" class="section-page">
          <div id="patient-transaction-container">
            <!-- Dinamis via JavaScript -->
          </div>
        </article>
      </section>
    </main>
  </div>

  <script src="assets/js/dashboard.js?v=<?php echo time(); ?>"></script>
</body>
</html>
