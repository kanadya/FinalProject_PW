function clearDemoData() {
  if (!confirm('Apakah Anda yakin ingin menghapus semua data demo? Ini akan mereset slot, antrian, resep, dan pasien ke kondisi awal.')) {
    return;
  }

  // 1. Reset MySQL Database via backend
  fetch('../finpro_backend/reset_database.php')
    .then(response => response.json())
    .then(data => {
      if (data.status === 'success') {
        // 2. Reset LocalStorage
        const keysToRemove = [
          'klinikonline_booked_slots',
          'klinikonline_queue_map',
          'klinikonline_patients',
          'klinikonline_prescriptions',
          'klinikonline_transactions',
          'klinikonline_doctors',
          'klinikonline_pharmacy_completed'
        ];

        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key) {
            if (key.startsWith('klinikonline_queue_') && key !== 'klinikonline_queue_map') {
              keysToRemove.push(key);
            }
            if (key.startsWith('klinikonline_booked_slots_')) {
              keysToRemove.push(key);
            }
          }
        }

        keysToRemove.forEach(key => localStorage.removeItem(key));
        alert('Semua data demo dan database berhasil direset. Halaman akan dialihkan ke login.');
        window.location.href = 'login.php';
      } else {
        alert('Gagal mereset database: ' + data.message);
      }
    })
    .catch(err => {
      console.error('Error resetting database:', err);
      alert('Gagal terhubung ke server untuk mereset database.');
    });
}

function generateQueueNumber(nik) {
  const stored = localStorage.getItem(`klinikonline_queue_${nik}`);
  if (stored) {
    return stored;
  }

  const queueMap = localStorage.getItem('klinikonline_queue_map');
  const queues = queueMap ? JSON.parse(queueMap) : {};
  const existingQueues = Object.values(queues);
  let queueNum = 1;
  while (existingQueues.includes(`A-${String(queueNum).padStart(3, '0')}`)) {
    queueNum++;
  }

  const queueNumber = `A-${String(queueNum).padStart(3, '0')}`;
  queues[nik] = queueNumber;
  localStorage.setItem(`klinikonline_queue_${nik}`, queueNumber);
  localStorage.setItem('klinikonline_queue_map', JSON.stringify(queues));
  return queueNumber;
}

function getUrlParam(name) {
  return new URLSearchParams(window.location.search).get(name) || '';
}

function loadBookedSlots(nik) {
  const key = nik ? `klinikonline_booked_slots_${nik}` : 'klinikonline_booked_slots';
  const stored = localStorage.getItem(key);
  const booked = stored ? JSON.parse(stored) : [];
  
  document.querySelectorAll('.slot').forEach(button => {
    button.classList.remove('busy', 'selected');
    button.classList.add('available');
    button.disabled = false;
    const stateEl = button.querySelector('.slot-state');
    if (stateEl) {
      stateEl.textContent = 'Tersedia';
    }
  });

  document.querySelectorAll('.slot').forEach(button => {
    const start = button.dataset.start;
    const end = button.dataset.end;
    if (booked.some(slot => slot.start === start && slot.end === end)) {
      button.classList.remove('available', 'selected');
      button.classList.add('busy');
      button.disabled = true;
      const stateEl = button.querySelector('.slot-state');
      if (stateEl) {
        stateEl.textContent = 'Tidak Tersedia';
      }
    }
  });
}

function loadPrescriptionForPatient(nik) {
  const prescriptions = localStorage.getItem('klinikonline_prescriptions');
  const prescMap = prescriptions ? JSON.parse(prescriptions) : {};
  const prescription = prescMap[nik];

  if (prescription) {
    document.getElementById('resep-nama-obat').textContent = prescription.namaObat;
    document.getElementById('resep-aturan').textContent = prescription.aturan;
    document.getElementById('resep-container').style.display = 'block';
    
    const statusEl = document.getElementById('status-resep-pasien');
    if (statusEl) {
      statusEl.textContent = prescription.status || 'Status: Menunggu Validasi Farmasi';
      if (prescription.status === 'Status: Siap Diambil') {
        statusEl.className = 'pill pill-teal';
      } else {
        statusEl.className = 'pill pill-amber';
      }
    }
  } else {
    document.getElementById('resep-container').style.display = 'none';
  }
}

function savePatientRecord(record) {
  if (!record || !record.nik) return;
  const stored = localStorage.getItem('klinikonline_patients');
  const patients = stored ? JSON.parse(stored) : {};
  const previous = patients[record.nik] || {};
  const createdAt = previous.createdAt || record.createdAt || new Date().toISOString();

  patients[record.nik] = {
    name: record.name,
    nik: record.nik,
    keluhan: record.keluhan,
    queueNumber: record.queueNumber,
    poli: record.poli || previous.poli || 'Poli Umum',
    penjamin: record.penjamin || previous.penjamin || 'Umum / Mandiri',
    createdAt,
    status: previous.status || record.status || 'waiting'
  };
  localStorage.setItem('klinikonline_patients', JSON.stringify(patients));
}

function clearAllPatientRecords() {
  localStorage.removeItem('klinikonline_patients');
  localStorage.removeItem('klinikonline_queue_map');
  // optionally remove per-patient queue keys if any
}

function getAllPatientRecords() {
  const stored = localStorage.getItem('klinikonline_patients');
  return stored ? JSON.parse(stored) : {};
}
let activeChatPatientNik = null;

function renderChatMessages(nik) {
  const isPatient = (document.body.dataset.role === 'pasien');
  const stored = localStorage.getItem('klinikonline_chat_messages_' + nik);
  const messages = stored ? JSON.parse(stored) : [];

  const formatChatTime = (isoStr) => {
    if (!isoStr) return '';
    const date = new Date(isoStr);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const currentLocalTime = formatChatTime(new Date());

  if (isPatient) {
    const box = document.getElementById('chat-pasien-box');
    if (!box) return;
    
    let html = '';
    if (messages.length === 0) {
      const name = getUrlParam('name') || 'Pasien';
      const keluhan = getUrlParam('keluhan') || 'Pemeriksaan Umum';
      html += `
        <div class="chat-bubble incoming" id="chat-pasien-welcome-ai">
          <div class="chat-msg-text">Halo ${name}, Anda terhubung ke Ruang Chat bersama Dokter. Keluhan Anda: "${keluhan}". Silakan tulis pesan atau pertanyaan Anda di sini.</div>
          <span class="chat-msg-time" style="display: block; text-align: right; font-size: 10px; margin-top: 4px; margin-bottom: -6px; opacity: 0.65; color: var(--muted);">${currentLocalTime}</span>
        </div>
      `;
    } else {
      messages.forEach(msg => {
        const bubbleClass = msg.sender === 'doctor' ? 'incoming' : 'outgoing';
        const timeStr = formatChatTime(msg.timestamp);
        const timeColor = msg.sender === 'doctor' ? 'var(--muted)' : 'var(--td)';
        html += `
          <div class="chat-bubble ${bubbleClass}">
            <div class="chat-msg-text">${msg.text}</div>
            <span class="chat-msg-time" style="display: block; text-align: right; font-size: 10px; margin-top: 4px; margin-bottom: -6px; opacity: 0.65; color: ${timeColor};">${timeStr}</span>
          </div>
        `;
      });
    }
    box.innerHTML = html;
    box.scrollTop = box.scrollHeight;
  } else {
    const box = document.getElementById('box-chat-dokter-area');
    if (!box) return;

    let html = '';
    html += `
      <div class="chat-bubble incoming">
        <div class="chat-msg-text">Pasien sedang terhubung. Silakan berikan konsultasi atau masukan E-Resep.</div>
        <span class="chat-msg-time" style="display: block; text-align: right; font-size: 10px; margin-top: 4px; margin-bottom: -6px; opacity: 0.65; color: var(--muted);">${currentLocalTime}</span>
      </div>
    `;
    
    messages.forEach(msg => {
      const bubbleClass = msg.sender === 'patient' ? 'incoming' : 'outgoing';
      const timeStr = formatChatTime(msg.timestamp);
      const timeColor = msg.sender === 'patient' ? 'var(--muted)' : 'var(--td)';
      html += `
        <div class="chat-bubble ${bubbleClass}">
          <div class="chat-msg-text">${msg.text}</div>
          <span class="chat-msg-time" style="display: block; text-align: right; font-size: 10px; margin-top: 4px; margin-bottom: -6px; opacity: 0.65; color: ${timeColor};">${timeStr}</span>
        </div>
      `;
    });
    box.innerHTML = html;
    box.scrollTop = box.scrollHeight;
  }
}

function selectChatPatient(nik) {
  document.querySelectorAll('.chat-user-node').forEach(node => node.classList.remove('active'));
  document.querySelector(`[data-chat-nik="${nik}"]`)?.classList.add('active');
  activeChatPatientNik = nik;

  // TEMBAK KE PATH BACKEND YANG BENER
  fetch('../finpro_backend/get_antrian.php')
    .then(response => response.json())
    .then(patients => {
      const patient = patients.find(p => p.nik === nik);
      if (!patient) return;

      document.getElementById('chat-patient-name').textContent = patient.nama;
      document.getElementById('chat-patient-sub').textContent = `Keluhan: ${patient.keluhan || '-'} | NIK: ${patient.nik}`;
      
      renderChatMessages(nik);
      
      const resepNikInput = document.getElementById('input-resep-nik');
      if (resepNikInput) resepNikInput.value = patient.nama;

      // Render action button in the chat header actions
      const actionsContainer = document.getElementById('chat-patient-actions');
      if (actionsContainer) {
        if (patient.status_antrian === 'serving') {
          actionsContainer.innerHTML = `
            <button class="btn btn-p" style="font-size:12px; padding:6px 12px; border-radius:8px; display:flex; align-items:center; gap:6px; font-weight: bold;" onclick="doctorMoveToStatus('${patient.nik}', 'done')">
              <i class="ti ti-check"></i> Selesai Konsultasi
            </button>
          `;
        } else {
          actionsContainer.innerHTML = `
            <button class="btn btn-ghost" style="border-color:var(--teal); color:var(--td); font-size:12px; padding:6px 12px; border-radius:8px; display:flex; align-items:center; gap:6px; font-weight: bold;" onclick="doctorMoveToStatus('${patient.nik}', 'serving')">
              <i class="ti ti-play"></i> Mulai Konsultasi
            </button>
          `;
        }
      }
    })
    .catch(err => console.error('Error memilih pasien chat:', err));
}

function getPast7Days() {
  const days = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(d);
  }
  return days;
}

function formatDayLabel(date) {
  return `${date.getDate()} ${date.toLocaleString('id-ID', { month: 'short' })}`;
}

function renderVisitsChart(patients) {
  const labels = getPast7Days();
  const counts = labels.map(() => 0);

  patients.forEach(patient => {
    const createdAt = patient.createdAt ? new Date(patient.createdAt) : null;
    if (!createdAt) return;

    labels.forEach((label, index) => {
      if (createdAt.toDateString() === label.toDateString()) {
        counts[index] += 1;
      }
    });
  });

  const chartGrid = document.getElementById('visits-chart-grid');
  const chartLabels = document.getElementById('visits-chart-labels');
  if (!chartGrid || !chartLabels) return;

  chartGrid.innerHTML = '';
  chartLabels.innerHTML = '';

  const maxCount = Math.max(1, ...counts);
  const hasVisits = counts.some(count => count > 0);

  labels.forEach((label, index) => {
    const percentage = counts[index] / maxCount;
    const barHeight = Math.max(32, Math.round(percentage * 140));
    const bar = document.createElement('div');
    bar.className = 'chart-bar-item';
    bar.style.height = `${barHeight}px`;
    bar.style.opacity = counts[index] === 0 ? '0.35' : '1';
    bar.innerHTML = `<span>${counts[index]}</span>`;
    chartGrid.appendChild(bar);

    const labelItem = document.createElement('span');
    labelItem.textContent = formatDayLabel(label);
    chartLabels.appendChild(labelItem);
  });

  if (!hasVisits) {
    chartGrid.innerHTML = '<div class="chart-empty">Belum ada kunjungan dalam 7 hari terakhir</div>';
    chartLabels.innerHTML = labels.map(label => `<span>${formatDayLabel(label)}</span>`).join('');
  }
}

function renderBusyHoursChart(patients) {
  const hours = Array.from({ length: 11 }, (_, i) => 7 + i);
  const counts = hours.map(() => 0);

  patients.forEach(patient => {
    const createdAt = patient.createdAt ? new Date(patient.createdAt) : null;
    if (!createdAt) return;
    const hour = createdAt.getHours();
    if (hour >= 7 && hour <= 17) {
      counts[hour - 7] += 1;
    }
  });

  const hasData = counts.some(c => c > 0);
  const fallbackCounts = [1, 4, 8, 11, 14, 10, 9, 6, 5, 3, 2];
  const displayCounts = hasData ? counts : fallbackCounts;

  const chartGrid = document.getElementById('busy-hours-grid');
  const chartLabels = document.getElementById('busy-hours-labels');
  if (!chartGrid || !chartLabels) return;
  chartGrid.innerHTML = '';
  chartLabels.innerHTML = '';

  const maxCount = Math.max(1, ...displayCounts);
  const busiestIndex = displayCounts.indexOf(Math.max(...displayCounts));

  displayCounts.forEach((count, index) => {
    const bar = document.createElement('div');
    bar.className = 'busy-hour-bar';
    bar.style.height = `${Math.max(32, Math.round((count / maxCount) * 140))}px`;
    if (index === busiestIndex) bar.classList.add('active');
    bar.innerHTML = `<span>${count}</span>`;
    chartGrid.appendChild(bar);

    const labelItem = document.createElement('span');
    labelItem.textContent = `${hours[index]}:00`;
    chartLabels.appendChild(labelItem);
  });
}

/* Activity log helpers */
function getActivities() {
  const stored = localStorage.getItem('klinikonline_activities');
  return stored ? JSON.parse(stored) : [];
}

function saveActivity(activity) {
  const activities = getActivities();
  activities.unshift({ ...activity, ts: activity.ts || new Date().toISOString() });
  // keep last 50
  localStorage.setItem('klinikonline_activities', JSON.stringify(activities.slice(0, 50)));
}

function timeAgo(iso) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff} detik lalu`;
  if (diff < 3600) return `${Math.floor(diff/60)} menit lalu`;
  if (diff < 86400) return `${Math.floor(diff/3600)} jam lalu`;
  return `${Math.floor(diff/86400)} hari lalu`;
}

function renderActivities() {
  const container = document.getElementById('activity-list');
  if (!container) return;
  const activities = getActivities();
  if (!activities || activities.length === 0) {
    // fallback sample
    const sample = [
      { dot: 'green', title: 'Konsultasi #018 selesai — dr. Rizky', ts: new Date(Date.now() - 2*60*1000).toISOString() },
      { dot: 'red', title: 'Triage AI — Ahmad F. terdeteksi darurat', ts: new Date(Date.now() - 12*60*1000).toISOString() },
      { dot: 'blue', title: 'Rekam medis Dewi K. diperbarui', ts: new Date(Date.now() - 28*60*1000).toISOString() },
      { dot: 'amber', title: 'dr. Ayu bergabung sebagai dokter online', ts: new Date(Date.now() - 60*60*1000).toISOString() }
    ];
    container.innerHTML = sample.map(a => `
      <div class="activity-item">
        <div class="activity-dot ${a.dot}"></div>
        <div class="activity-text">
          <div class="activity-title">${a.title}</div>
          <div class="activity-sub">${timeAgo(a.ts)}</div>
        </div>
      </div>
    `).join('');
    return;
  }

  container.innerHTML = activities.map(a => `
    <div class="activity-item">
      <div class="activity-dot ${a.dot || 'green'}"></div>
      <div class="activity-text">
        <div class="activity-title">${a.title}</div>
        <div class="activity-sub">${timeAgo(a.ts)}</div>
      </div>
    </div>
  `).join('');
}

function initStaffDashboard() {
  refreshDoctorsFromDB(); 
  const patients = Object.values(getAllPatientRecords()).sort((a, b) => {
    const aNum = parseInt(a.queueNumber?.replace('A-', '') || '0', 10);
    const bNum = parseInt(b.queueNumber?.replace('A-', '') || '0', 10);
    return aNum - bNum;
  });

  document.getElementById('stat-queue-today').textContent = patients.length;
  const emergencyCount = patients.filter(p => /jantung|sesak|darurat|pingsan|sakit kepala|nyeri|demam/i.test(p.keluhan || '')).length;
  document.getElementById('stat-triage-emergency').textContent = emergencyCount;
  document.getElementById('stat-consults-finished').textContent = patients.filter(p => p.completed).length;

  const queueActive = document.getElementById('staff-queue-active');
  queueActive.innerHTML = '';

  if (patients.length === 0) {
    queueActive.innerHTML = '<div class="placeholder-card"><p>Belum ada pasien yang terdaftar dalam antrian.</p></div>';
  } else {
    patients.slice(0, 6).forEach((patient, index) => {
      const item = document.createElement('div');
      item.className = 'list-item' + (index === 0 ? ' active' : '');
      const statusText = index === 0 ? 'Sedang dilayani' : 'Menunggu';
      item.innerHTML = `
        <div class="badge-number">${patient.queueNumber || String(index + 1).padStart(3, '0')}</div>
        <div>
          <div class="item-title">${patient.name}${patient.age ? `, ${patient.age}th` : ''}</div>
          <div class="item-sub">${patient.poli || 'Poli Umum'} — ${statusText}</div>
        </div>
        <span class="pill ${index === 0 ? 'pill-teal' : 'pill-muted'}">${statusText.toUpperCase()}</span>
      `;
      queueActive.appendChild(item);
    });
  }

  renderVisitsChart(patients);
  renderBusyHoursChart(patients);
  renderActivities();
  initStaffFarmasiPage();
}

function initStaffFarmasiPage() {
  // Inisialisasi antrian resep bawaan jika belum ada data resep pending sama sekali
  if (!localStorage.getItem('klinikonline_pending_prescriptions') && !localStorage.getItem('klinikonline_pharmacy_completed')) {
    const defaultPending = [
      {
        nik: '3174012345670001',
        nama: 'Budi Santoso',
        dokter: 'dr. Rizky, Sp.PD',
        namaObat: 'Paracetamol 500mg (10 Tablet)',
        aturan: '3 x Sehari Setelah Makan'
      }
    ];
    localStorage.setItem('klinikonline_pending_prescriptions', JSON.stringify(defaultPending));
  }

  const pending = localStorage.getItem('klinikonline_pending_prescriptions') ? JSON.parse(localStorage.getItem('klinikonline_pending_prescriptions')) : [];
  const card = document.getElementById('card-farmasi-penyiapan');
  const empty = document.getElementById('staff-farmasi-empty');

  if (card && empty) {
    if (pending.length > 0) {
      const rx = pending[0];
      const pNameEl = document.getElementById('staff-farmasi-p-name');
      const medEl = document.getElementById('staff-farmasi-med');
      const rulesEl = document.getElementById('staff-farmasi-rules');

      if (pNameEl) pNameEl.textContent = `${rx.nama} — ${rx.dokter}`;
      if (medEl) medEl.textContent = `💊 ${rx.namaObat}`;
      if (rulesEl) rulesEl.textContent = `Aturan Pakai: ${rx.aturan}`;

      card.style.display = 'block';
      empty.style.display = 'none';
    } else {
      card.style.display = 'none';
      empty.style.display = 'block';
    }
  }
}



function fetchDoctorQueueAndChat(targetPoli) {
  const queueContainer = document.getElementById('doctor-queue-list');
  const chatList = document.getElementById('doctor-chat-list');
  if (!queueContainer) return;

  fetch(`../finpro_backend/get_antrian.php?poli=${encodeURIComponent(targetPoli)}&t=${Date.now()}`)
    .then(response => response.json())
    .then(patients => {
      // Filter di sisi frontend: Ambil pasien yang status_antrian-nya 'serving' (sudah dipanggil/dikonfirmasi staf)
      const activePatients = patients.filter(p => p.status_antrian === 'serving');

      if (activePatients.length === 0) {
        queueContainer.innerHTML = '<div class="card" style="border:none; box-shadow:none; background:transparent;"><p style="padding:10px 0; color:var(--muted); font-size:13px;">Belum ada pasien dalam antrian poli ini.</p></div>';
        if (chatList) {
          chatList.innerHTML = '<div class="card" style="border:none; box-shadow:none; background:transparent;"><p style="padding:10px 0; color:var(--muted); font-size:13px;">Belum ada pasien aktif di chat.</p></div>';
        }
        if (activeChatPatientNik) {
          resetDoctorChatArea();
        }
        return;
      }

      queueContainer.innerHTML = '';
      if (chatList) chatList.innerHTML = '';

      let hasActiveInList = false;
      if (activeChatPatientNik) {
        hasActiveInList = activePatients.some(p => p.nik === activeChatPatientNik);
      }

      activePatients.forEach((patient, index) => {
        const queueItem = document.createElement('div');
        const isServing = patient.status_antrian === 'serving' || (index === 0 && patient.status_antrian === 'waiting');
        const statusText = patient.status_antrian === 'serving' ? 'Sedang Diperiksa' : 'Menunggu';
        const statusClass = patient.status_antrian === 'serving' ? 'pill-teal' : 'pill-muted';

        let actionBtnHtml = '';
        if (patient.status_antrian === 'serving') {
          actionBtnHtml = `<button class="btn btn-p" style="padding: 6px 12px; font-size: 12px; border-radius: 8px; font-weight: bold;" onclick="doctorMoveToStatus('${patient.nik}', 'done')"><i class="ti ti-check"></i> Selesai</button>`;
        } else {
          actionBtnHtml = `<button class="btn btn-ghost" style="padding: 6px 12px; font-size: 12px; border-radius: 8px; border-color: var(--teal); color: var(--td); font-weight: bold;" onclick="doctorMoveToStatus('${patient.nik}', 'serving')"><i class="ti ti-play"></i> Mulai</button>`;
        }

        queueItem.className = 'list-item' + (isServing ? ' active' : '');
        queueItem.innerHTML = `
          <div class="badge-number">${patient.queue_number || String(index + 1).padStart(3, '0')}</div>
          <div style="flex: 1;">
            <div class="item-title" style="font-weight:700;">${patient.nama}</div>
            <div class="item-sub">Keluhan: ${patient.keluhan || '-'} | NIK: ${patient.nik}</div>
          </div>
          <div style="display: flex; align-items: center; gap: 10px;">
            <span class="pill ${statusClass}">${statusText}</span>
            ${actionBtnHtml}
          </div>
        `;
        queueContainer.appendChild(queueItem);

        if (chatList) {
          const isNodeActive = hasActiveInList ? (patient.nik === activeChatPatientNik) : isServing;

          const chatItem = document.createElement('button');
          chatItem.type = 'button';
          chatItem.className = 'chat-user-node' + (isNodeActive ? ' active' : '');
          chatItem.dataset.chatNik = patient.nik;
          chatItem.onclick = () => selectChatPatient(patient.nik);

          const initials = patient.nama.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

          chatItem.innerHTML = `
            <div class="avatar">${initials}</div>
            <div style="text-align: left;">
              <div class="item-title" style="font-weight:700;">${patient.nama}</div>
              <div class="item-sub">Keluhan: ${patient.keluhan || '-'}</div>
            </div>
          `;
          chatList.appendChild(chatItem);

          if (isNodeActive && !hasActiveInList) {
            selectChatPatient(patient.nik);
          }
        }
      });
    })
    .catch(err => console.error('Error memuat antrian di dashboard dokter:', err));
}

function initDoctorDashboard() {
  refreshDoctorsFromDB(); 
  const queueContainer = document.getElementById('doctor-queue-list');
  if (!queueContainer) return;

  // Get logged in doctor name from URL parameter 'name'
  const doctorName = getUrlParam('name') || 'dr. Rizky, Sp.PD';
  const doctors = getDoctorsList();
  const currentDoc = doctors.find(d => d.name === doctorName) || doctors[0];

  // Update Doctor profile header in sidebar dynamically
  const profileNameEl = document.getElementById('app-profile-name');
  if (profileNameEl) profileNameEl.textContent = currentDoc.name;
  
  const profileSpecEl = document.querySelector('.sidebar .sb-hdr .sub-name');
  if (profileSpecEl) profileSpecEl.textContent = currentDoc.spec;

  // Filter queue by current doctor's active poli
  const targetPoli = currentDoc.poli;

  // Ambil data pertama kali
  fetchDoctorQueueAndChat(targetPoli);

  // Set up Enter key listener for doctor chat input
  const inputDoc = document.getElementById('input-chat-dokter');
  if (inputDoc && !inputDoc.dataset.listenerBound) {
    inputDoc.dataset.listenerBound = 'true';
    inputDoc.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') sendDoctorReply();
    });
  }

  // Poll chat messages for doctor side
  if (!window.doctorChatIntervalSet) {
    window.doctorChatIntervalSet = true;
    setInterval(() => {
      if (activeChatPatientNik) {
        renderChatMessages(activeChatPatientNik);
      }
    }, 1500);
  }

  // Poll doctor queue and chat list every 5 seconds
  if (!window.doctorQueueIntervalSet) {
    window.doctorQueueIntervalSet = true;
    setInterval(() => {
      fetchDoctorQueueAndChat(targetPoli);
    }, 5000);
  }
}

function updateQueueCardInfo(poli) {
  const infoEl = document.getElementById('patient-queue-info');
  if (!infoEl) return;
  
  const poliDoctorMap = {
    'Poli Umum': 'dr. Rizky, Sp.PD',
    'Poli Saraf': 'dr. Dian P., Sp.S',
    'Poli Gigi': 'dr. Budi Kusuma, Sp.BM',
    'Poli Jiwa': 'dr. Haryo K., Sp.KJ',
    'Poli Anak': 'dr. Indah S., Sp.A',
    'Poli THT': 'dr. Hendra S., Sp.THT-KL',
    'Poli Vaksinasi': 'dr. Rini A.',
    'Telekonsultasi': 'dr. Rizky, Sp.PD',
    'Poli Kandungan': 'dr. Ayu P., Sp.OG'
  };
   
  const dName = poliDoctorMap[poli] || 'dr. Rizky, Sp.PD';
  infoEl.textContent = `${poli} — ${dName}`;
}

function initPatientDashboard() {
  refreshDoctorsFromDB(); 
  const name = getUrlParam('name');
  const nik = getUrlParam('nik');
  const keluhan = getUrlParam('keluhan');

  if (name) {
    document.getElementById('app-profile-name').textContent = name;
    document.getElementById('dash-pasien-welcome-name').textContent = `Halo, ${name}`;
  }
  if (nik) {
    const nikEl = document.getElementById('dash-pasien-welcome-nik');
    if (nikEl) {
      nikEl.textContent = `NIK: ${nik}`;
    }
    const queueNumber = generateQueueNumber(nik);
    document.getElementById('patient-queue-number').textContent = queueNumber;
    
    // Preserve existing local storage values if available
    const patientsStored = localStorage.getItem('klinikonline_patients');
    let existingPoli = 'Poli Umum';
    let existingPenjamin = 'Umum / Mandiri';
    if (patientsStored) {
      const patients = JSON.parse(patientsStored);
      if (patients[nik]) {
        existingPoli = patients[nik].poli || 'Poli Umum';
        existingPenjamin = patients[nik].penjamin || 'Umum / Mandiri';
      }
    }
    
    savePatientRecord({ name, nik, keluhan, queueNumber, poli: existingPoli, penjamin: existingPenjamin });
    initTransaction(nik, name, existingPoli, existingPenjamin);
    loadPrescriptionForPatient(nik);

    // Set initial select values in the dropdowns
    window.userChangedPoli = false;
    window.userChangedPenjamin = false;

    const bookingPoliSelect = document.getElementById('booking-poli');
    if (bookingPoliSelect) {
      bookingPoliSelect.value = existingPoli;
    }
    const bookingPenjaminSelect = document.getElementById('booking-penjamin');
    if (bookingPenjaminSelect) {
      bookingPenjaminSelect.value = existingPenjamin;
    }

    // Set initial doctor info display based on the selected poli
    updateQueueCardInfo(existingPoli);

    // Add change event listener to update doctor info in real-time when patient selects a different poli
    if (bookingPoliSelect) {
      bookingPoliSelect.addEventListener('change', function() {
        window.userChangedPoli = true;
        updateQueueCardInfo(this.value);
      });
    }

    if (bookingPenjaminSelect) {
      bookingPenjaminSelect.addEventListener('change', function() {
        window.userChangedPenjamin = true;
      });
    }

    // Check status from MySQL DB
    checkPatientStatusFromDB(nik);
    // Poll every 5 seconds for status updates
    setInterval(() => checkPatientStatusFromDB(nik), 5000);

    // Poll chat messages
    renderChatMessages(nik);
    setInterval(() => renderChatMessages(nik), 1500);

    // Set up Enter key listener for patient chat input
    const inputPat = document.getElementById('input-chat-pasien');
    if (inputPat && !inputPat.dataset.listenerBound) {
      inputPat.dataset.listenerBound = 'true';
      inputPat.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') sendPatientChat();
      });
    }

    if (keluhan) {
      const keluhanEl = document.getElementById('dash-pasien-keluhan-text');
      if (keluhanEl) {
        if (keluhanEl.tagName === 'TEXTAREA' || keluhanEl.tagName === 'INPUT') {
          keluhanEl.value = keluhan;
        } else {
          keluhanEl.textContent = keluhan;
        }
      }
      const welcomeAI = document.getElementById('chat-pasien-welcome-ai');
      if (welcomeAI) {
        welcomeAI.textContent = `Halo ${name || 'Pasien'}, Anda terhubung ke Ruang Chat bersama Dokter. Keluhan Anda: "${keluhan}". Silakan tulis pesan atau pertanyaan Anda di sini.`;
      }
    }
  }

  loadBookedSlots(nik);
}

function switchSection(sectionId) {
  document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
  document.querySelectorAll('.section-page').forEach(page => page.classList.remove('active'));

  // Hide/Show global search container based on active section
  const globalSearchContainer = document.querySelector('.top-actions .search-box');
  if (globalSearchContainer) {
    if (['staff-dash', 'staff-triage', 'staff-report', 'staff-farmasi'].includes(sectionId)) {
      globalSearchContainer.style.display = 'none';
      const globalSearch = document.getElementById('global-search-input');
      if (globalSearch) {
        globalSearch.value = '';
      }
    } else {
      globalSearchContainer.style.display = 'flex';
    }
  }

  const sectionMap = {
    'pasien-dash': 'nav-dash',
    'pasien-triage': 'nav-triage',
    'pasien-transaksi': 'nav-transaksi',
    'dokter-dash': 'nav-dash',
    'dokter-chat': 'nav-chat',
    'dokter-resep': 'nav-resep',
    'dokter-calc': 'nav-calc',
    'staff-dash': 'nav-dash',
    'staff-antrian': 'nav-antrian',
    'staff-triage': 'nav-triage',
    'staff-records': 'nav-records',
    'staff-dokter': 'nav-dokter-online',
    'staff-report': 'nav-report',
    'staff-farmasi': 'nav-farmasi',
    'staff-kasir': 'nav-kasir'
  };

  document.getElementById(sectionMap[sectionId])?.classList.add('active');
  document.getElementById(sectionId)?.classList.add('active');

  const titles = {
    'pasien-dash': 'Ringkasan Medis Pasien',
    'pasien-triage': 'Room Chat bersama Dokter',
    'pasien-transaksi': 'Transaksi & Pembayaran Pasien',
    'dokter-dash': 'Manajemen Antrian Dokter',
    'dokter-chat': 'Chat Konsultasi Pasien',
    'dokter-resep': 'Form Resep & ICD-10',
    'dokter-calc': 'Kalkulator Medis',
    'staff-dash': 'Dashboard Staff',
    'staff-antrian': 'Pemantauan Antrian Loket',
    'staff-triage': 'Triage AI',
    'staff-records': 'Rekam Medis',
    'staff-dokter': 'Dokter Online',
    'staff-report': 'Laporan & Analitik',
    'staff-farmasi': 'Manajemen Farmasi',
    'staff-kasir': 'Kasir & Billing Klinik'
  };

  if (sectionId === 'pasien-triage') {
    const nik = getUrlParam('nik');
    let doctorName = 'Dokter';
    if (nik) {
      const patientsStored = localStorage.getItem('klinikonline_patients');
      if (patientsStored) {
        const patients = JSON.parse(patientsStored);
        if (patients[nik] && patients[nik].poli) {
          const patientPoli = patients[nik].poli;
          const doctors = getDoctorsList();
          const matchedDoc = doctors.find(d => d.poli === patientPoli);
          if (matchedDoc) {
            doctorName = matchedDoc.name;
          }
        }
      }
    }
    document.getElementById('global-header-title').textContent = `Room Chat bersama ${doctorName}`;
  } else {
    document.getElementById('global-header-title').textContent = titles[sectionId] || 'Dashboard';
  }
  // If opening the Antrian page, render the board and table
if (sectionId === 'staff-antrian') {
  renderAntrianBoard(); 
  renderAntrianTable(); 
}
  if (sectionId === 'staff-triage') initStaffTriagePage();
  if (sectionId === 'staff-records') renderRecordsList();
  if (sectionId === 'staff-dokter') initStaffDokterPage();
  if (sectionId === 'staff-report') initStaffReportPage();
  if (sectionId === 'staff-farmasi') initStaffFarmasiPage();
  if (sectionId === 'pasien-transaksi') renderPatientTransaction();
  if (sectionId === 'staff-kasir') renderStaffKasir();

  // Re-apply global search filter if there is a query typed in
  const globalSearch = document.getElementById('global-search-input');
  if (globalSearch && globalSearch.value) {
    setTimeout(() => {
      globalSearch.dispatchEvent(new Event('input'));
    }, 300);
  }
}

let selectedSlotButton = null;

function selectSlot(button) {
  if (button.classList.contains('busy') || button.classList.contains('selected')) {
    return;
  }

  if (selectedSlotButton && selectedSlotButton !== button) {
    selectedSlotButton.classList.remove('selected');
    selectedSlotButton.classList.add('available');
    selectedSlotButton.querySelector('.slot-state').textContent = 'Tersedia';
  }

  selectedSlotButton = button;
  button.classList.remove('available');
  button.classList.add('selected');
  button.querySelector('.slot-state').textContent = 'Sesi Anda';
}

function confirmSlot() {
  if (!selectedSlotButton) {
    alert('Pilih terlebih dahulu satu jam kunjungan.');
    return;
  }

  const start = selectedSlotButton.dataset.start;
  const end = selectedSlotButton.dataset.end;
  const nik = getUrlParam('nik');
  const key = nik ? `klinikonline_booked_slots_${nik}` : 'klinikonline_booked_slots';
  const stored = localStorage.getItem(key);
  const booked = stored ? JSON.parse(stored) : [];

  if (!booked.some(slot => slot.start === start && slot.end === end)) {
    booked.push({ start, end });
    localStorage.setItem(key, JSON.stringify(booked));
  }

  selectedSlotButton.classList.remove('selected');
  selectedSlotButton.classList.add('busy');
  selectedSlotButton.querySelector('.slot-state').textContent = 'Tidak Tersedia';
  selectedSlotButton.disabled = true;
  selectedSlotButton = null;

  // --- SAVE PASIEN TO MYSQL DATABASE ---
  const name = getUrlParam('name');
  const keluhanInput = document.getElementById('dash-pasien-keluhan-text');
  const keluhanVal = keluhanInput ? keluhanInput.value.trim() : (getUrlParam('keluhan') || 'Booking Slot');

  if (nik && name) {
    const selectedPoli = document.getElementById('booking-poli')?.value || 'Poli Umum';
    const selectedPenjamin = document.getElementById('booking-penjamin')?.value || 'Umum / Mandiri';

    let dataForm = new FormData();
    dataForm.append('nik', nik);
    dataForm.append('name', name);
    dataForm.append('age', '25'); // default age
    dataForm.append('keluhan', keluhanVal);
    dataForm.append('poli', selectedPoli);
    dataForm.append('penjamin', selectedPenjamin);

    fetch('../finpro_backend/daftar_pasien.php', {
      method: 'POST',
      body: dataForm
    })
    .then(response => response.json())
    .then(data => {
      if (data.status === 'success') {
        alert('Booking kunjungan berhasil dikonfirmasi! Silakan lakukan pembayaran terlebih dahulu pada menu Transaksi & Pembayaran.');
        
        window.userChangedPoli = false;
        window.userChangedPenjamin = false;

        // Update local patient record
        savePatientRecord({ name, nik, keluhan, queueNumber: data.queue_number, poli: selectedPoli, penjamin: selectedPenjamin });

        // Update local transaction
        const storedTx = localStorage.getItem('klinikonline_transactions');
        if (storedTx) {
          const transactions = JSON.parse(storedTx);
          delete transactions[nik];
          localStorage.setItem('klinikonline_transactions', JSON.stringify(transactions));
        }
        initTransaction(nik, name, selectedPoli, selectedPenjamin);

        // Refresh patient status card
        checkPatientStatusFromDB(nik);

        // Redirect to transaction section immediately
        switchSection('pasien-transaksi');
      } else {
        alert('Gagal memasukkan data antrian ke server: ' + data.message);
      }
    })
    .catch(err => {
      console.error('Error input antrian database:', err);
      alert('Gagal menyelaraskan antrian dengan server. Jam booking dikonfirmasi secara lokal.');
    });
  } else {
    alert('Jam kunjungan sudah dikonfirmasi secara lokal.');
  }

  // Show service feedback card after slot confirmation (transaction)
  const fbCard = document.getElementById('feedback-transaction-card');
  if (fbCard) {
    fbCard.style.display = 'block';
    fbCard.scrollIntoView({ behavior: 'smooth' });
  }
}

let selectedFeedbackRatingVal = 0;

function selectFeedbackRating(rating) {
  selectedFeedbackRatingVal = rating;
  const stars = document.querySelectorAll('.feedback-star');
  stars.forEach((star, idx) => {
    if (idx < rating) {
      star.classList.add('active');
      star.classList.remove('ti-star');
      star.classList.add('ti-star-filled');
    } else {
      star.classList.remove('active');
      star.classList.remove('ti-star-filled');
      star.classList.add('ti-star');
    }
  });
}

function submitFeedback() {
  if (selectedFeedbackRatingVal === 0) {
    alert('Harap pilih rating bintang terlebih dahulu.');
    return;
  }

  const commentText = document.getElementById('feedback-comment')?.value.trim() || '';
  const patientName = getUrlParam('name') || 'Pasien Anonim';
  const finalComment = commentText || 'Sangat puas dengan kemudahan antrian online.';

  const dataForm = new FormData();
  dataForm.append('nama_pasien', patientName);
  dataForm.append('rating', selectedFeedbackRatingVal);
  dataForm.append('komentar', finalComment);

  fetch('../finpro_backend/simpan_feedback.php', {
    method: 'POST',
    body: dataForm
  })
  .then(response => response.json())
  .then(data => {
    if (data.status !== 'success') {
      alert('Gagal mengirim feedback ke server: ' + data.message);
      return;
    }

    saveActivity({
      dot: 'green',
      title: `Ulasan Baru — ${patientName} memberikan ★${selectedFeedbackRatingVal}`
    });

    const fbCard = document.getElementById('feedback-transaction-card');
    if (fbCard) {
      fbCard.innerHTML = `
        <div class="feedback-success">
          <i class="ti ti-circle-check"></i>
          <h4>Terima Kasih!</h4>
          <p>Ulasan Anda telah dikirim dan sangat membantu kami meningkatkan pelayanan.</p>
        </div>
      `;
    }
  })
  .catch(err => {
    console.error('Error mengirim feedback:', err);
    alert('Gagal menyambungkan feedback ke server.');
  });
}

function sendPatientChat() {
  const input = document.getElementById('input-chat-pasien');
  const text = input?.value.trim();
  if (!text) return;

  const nik = getUrlParam('nik');
  if (nik) {
    const stored = localStorage.getItem('klinikonline_chat_messages_' + nik);
    const messages = stored ? JSON.parse(stored) : [];
    messages.push({ sender: 'patient', text, timestamp: new Date().toISOString() });
    localStorage.setItem('klinikonline_chat_messages_' + nik, JSON.stringify(messages));
    
    renderChatMessages(nik);
  }
  if (input) input.value = '';
}

function sendDoctorReply() {
  const input = document.getElementById('input-chat-dokter');
  const text = input?.value.trim();
  if (!text) return;

  if (activeChatPatientNik) {
    const stored = localStorage.getItem('klinikonline_chat_messages_' + activeChatPatientNik);
    const messages = stored ? JSON.parse(stored) : [];
    messages.push({ sender: 'doctor', text, timestamp: new Date().toISOString() });
    localStorage.setItem('klinikonline_chat_messages_' + activeChatPatientNik, JSON.stringify(messages));
    
    renderChatMessages(activeChatPatientNik);
  }
  if (input) input.value = '';
}

function calculateBMI() {
  const bb = parseFloat(document.getElementById('calc-bmi-bb').value || '0');
  const tb = parseFloat(document.getElementById('calc-bmi-tb').value || '0') / 100;
  if (!bb || !tb) { alert('Masukkan berat badan dan tinggi badan valid.'); return; }
  const bmi = bb / (tb * tb);
  document.getElementById('label-hasil-bmi').textContent = `Hasil BMI: ${bmi.toFixed(1)}`;
}

function calculateGFR() {
  const kr = parseFloat(document.getElementById('calc-gfr-kr').value || '0');
  const usia = parseFloat(document.getElementById('calc-gfr-usia').value || '0');
  const jk = document.getElementById('calc-gfr-jk').value;
  if (!kr || !usia) { alert('Masukkan nilai kreatinin dan usia valid.'); return; }
  const kappa = jk === 'perempuan' ? 0.7 : 0.9;
  const alfa = jk === 'perempuan' ? -0.241 : -0.302;
  const genderMod = jk === 'perempuan' ? 1.012 : 1;
  const gfr = 142 * Math.pow(Math.min(kr / kappa, 1), alfa) * Math.pow(Math.max(kr / kappa, 1), -1.200) * Math.pow(0.9938, usia) * genderMod;
  alert(`Hasil GFR CKD-EPI: ${gfr.toFixed(1)} mL/min/1.73 m²`);
}

function completePharmacy() {
  alert('Obat telah ditandai siap diambil.');
  
  // 1. Ambil resep pertama yang selesai diproses
  const pending = localStorage.getItem('klinikonline_pending_prescriptions') ? JSON.parse(localStorage.getItem('klinikonline_pending_prescriptions')) : [];
  if (pending.length > 0) {
    const rx = pending.shift(); // Hapus dari antrian staff
    localStorage.setItem('klinikonline_pending_prescriptions', JSON.stringify(pending));

    // 2. Kirim data resep ke dashboard pasien (localStorage)
    const prescriptions = localStorage.getItem('klinikonline_prescriptions') ? JSON.parse(localStorage.getItem('klinikonline_prescriptions')) : {};
    prescriptions[rx.nik] = {
      namaObat: rx.namaObat,
      aturan: rx.aturan,
      status: 'Status: Siap Diambil'
    };
    localStorage.setItem('klinikonline_prescriptions', JSON.stringify(prescriptions));
  }

  // 3. Set status di staff farmasi menjadi selesai/completed (jika tidak ada sisa antrian)
  if (pending.length === 0) {
    localStorage.setItem('klinikonline_pharmacy_completed', 'true');
  }

  // 4. Update DOM dengan memanggil fungsi initStaffFarmasiPage
  initStaffFarmasiPage();
}

function savePrescriptionForPatient() {
  const patientNameInput = document.getElementById('input-resep-nik')?.value.trim();
  const icd10 = document.getElementById('input-icd10')?.value.trim();
  const namaObat = document.getElementById('input-nama-obat-resep')?.value.trim();
  const aturan = document.getElementById('input-aturan-resep')?.value.trim();

  if (!patientNameInput || !namaObat || !aturan) {
    alert('Harap lengkapi semua data resep terlebih dahulu.');
    return;
  }

  // Look up NIK from the patient name
  let nik = '';
  const patientsStore = localStorage.getItem('klinikonline_patients') ? JSON.parse(localStorage.getItem('klinikonline_patients')) : {};
  const foundPatient = Object.values(patientsStore).find(p => p.name && p.name.toLowerCase() === patientNameInput.toLowerCase());
  
  if (foundPatient) {
    nik = foundPatient.nik;
  } else {
    // Check registered patients
    const regPatients = localStorage.getItem('klinikonline_registered_patients') ? JSON.parse(localStorage.getItem('klinikonline_registered_patients')) : [];
    const foundReg = regPatients.find(p => p.name && p.name.toLowerCase() === patientNameInput.toLowerCase());
    if (foundReg) {
      nik = foundReg.nik;
    } else {
      alert('Pasien dengan nama tersebut tidak ditemukan di sistem.');
      return;
    }
  }

  let dataForm = new FormData();
  dataForm.append('nik', nik);
  dataForm.append('icd10', icd10);
  dataForm.append('nama_obat', namaObat);
  dataForm.append('aturan', aturan);

  const doctorName = getUrlParam('name') || 'dr. Rizky, Sp.PD';
  const doctors = getDoctorsList();
  const currentDoc = doctors.find(d => d.name === doctorName) || doctors[0];
  const doctorId = currentDoc ? currentDoc.id : 'doc-rizky';
  dataForm.append('id_dokter', doctorId);

  fetch('../finpro_backend/simpan_resep.php', {
    method: 'POST',
    body: dataForm
  })
  .then(response => response.json())
  .then(data => {
    if (data.status === 'success') {
      alert('E-Resep dan ICD-10 berhasil dikirim ke database!');
      
      // 1. Simpan ke antrian staff farmasi (localStorage)
      const pending = localStorage.getItem('klinikonline_pending_prescriptions') ? JSON.parse(localStorage.getItem('klinikonline_pending_prescriptions')) : [];
      
      // Cari nama pasien dari daftar pasien terdaftar di localStorage
      const patientsStore = localStorage.getItem('klinikonline_patients') ? JSON.parse(localStorage.getItem('klinikonline_patients')) : {};
      
      // Coba cari kecocokan NIK
      let patientName = 'Pasien Baru';
      if (patientsStore[nik]) {
        patientName = patientsStore[nik].name;
      } else {
        const found = Object.values(patientsStore).find(p => p.nik === nik);
        if (found) {
          patientName = found.name;
        } else if (nik === '3174012345670001') {
          patientName = 'Budi Santoso';
        }
      }
      
      pending.push({
        nik: nik,
        nama: patientName,
        dokter: doctorName,
        namaObat: namaObat,
        aturan: aturan
      });
      localStorage.setItem('klinikonline_pending_prescriptions', JSON.stringify(pending));
      
      // Hapus status completed lama agar kartu muncul kembali jika sebelumnya disembunyikan
      localStorage.removeItem('klinikonline_pharmacy_completed');

      document.getElementById('input-resep-nik').value = '';
    } else {
      alert('Gagal mengirim resep: ' + data.message);
    }
  })
  .catch(err => console.error('Error menyimpan resep:', err));
}

/* --- Medis pages: Triage, Rekam Medis, Dokter Online --- */
function analyzeTriageAI() {
  const name = document.getElementById('triage-name')?.value.trim() || 'Pasien';
  const symptom = document.getElementById('triage-symptom')?.value.trim() || '-';
  const duration = document.getElementById('triage-duration')?.value || '';
  // crude severity detection
  const s = symptom.toLowerCase();
  let level = 'Ringan';
  if (/sesak|darah|nyeri jantung|pingsan|berhenti/i.test(s) || duration.includes('hari')) level = 'Darurat';
  else if (/demam|muntah|sakit kepala|nyeri/i.test(s)) level = 'Sedang';

  const entry = { name, symptom, duration, level, ts: new Date().toISOString() };
  // append to triage history in DOM
  const hist = document.getElementById('triage-history');
  if (hist) {
    const node = document.createElement('div');
    node.className = 'list-item';
    node.innerHTML = `<div><strong>${name}</strong> — ${level}</div><div class="item-sub">${symptom} • ${timeAgo(entry.ts)}</div>`;
    hist.prepend(node);
  }
  saveActivity({ dot: level==='Darurat' ? 'red' : (level==='Sedang' ? 'amber' : 'green'), title: `Triage: ${name} — ${level}` });
  alert(`Triage selesai: ${name} → ${level}`);
}

function initStaffTriagePage() {
  // render last 10 triage activities from activity log that start with 'Triage'
  const hist = document.getElementById('triage-history');
  if (!hist) return;
  const activities = getActivities().filter(a => a.title && a.title.startsWith('Triage')).slice(0,20);
  hist.innerHTML = activities.map(a=>`<div class="list-item"><div><strong>${a.title.replace('Triage: ','')}</strong></div><div class="item-sub">${timeAgo(a.ts)}</div></div>`).join('') || '<div class="placeholder-card">Belum ada riwayat triage.</div>';
}

function renderRecordsList() {
  const container = document.getElementById('records-list');
  if (!container) return;
  const q = (document.getElementById('records-filter')?.value || '').toLowerCase();
  const patients = Object.values(getAllPatientRecords()).filter(p => (p.name||'').toLowerCase().includes(q) || (p.nik||'').includes(q));
  if (patients.length === 0) {
    container.innerHTML = '<div class="placeholder-card">Tidak ada rekam medis ditemukan.</div>';
    return;
  }
  container.innerHTML = patients.map(p => {
    const initials = (p.name || '').split(' ').map(part => part[0]).join('').slice(0,2).toUpperCase() || 'PS';
    const status = p.status === 'done' ? 'Selesai' : (p.status === 'serving' ? 'Dalam antrian' : 'Aktif');
    const statusClass = p.status === 'done' ? 'blue' : (p.status === 'serving' ? 'amber' : 'green');
    const lastVisit = p.createdAt ? new Date(p.createdAt).toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric' }) : '-';
    const detail = p.keluhan || p.poli || 'Belum ada riwayat';
    return `
      <div class="record-card">
        <div class="record-media">
          <div class="record-avatar">${initials}</div>
          <div class="record-body">
            <div class="record-title">${p.name || '-'} — No. ${p.nik || '-'}</div>
            <div class="record-meta">${detail} · Terakhir: ${lastVisit}</div>
          </div>
        </div>
        <div class="record-footer">
          <span class="record-pill ${statusClass}">${status}</span>
          <button class="btn btn-ghost" onclick="viewRecordDetail('${p.nik}')">Lihat</button>
        </div>
      </div>
    `;
  }).join('');
}

function viewRecordDetail(nik) {
  const patientsStored = localStorage.getItem('klinikonline_patients');
  if (!patientsStored) return;
  const patients = JSON.parse(patientsStored);
  const patient = patients[nik];
  if (!patient) {
    alert('Data pasien tidak ditemukan.');
    return;
  }

  // Get prescription if exists
  const prescStored = localStorage.getItem('klinikonline_prescriptions');
  const prescMap = prescStored ? JSON.parse(prescStored) : {};
  const prescription = prescMap[nik];

  const modal = document.getElementById('modal-rekam-medis');
  if (!modal) return;

  const initials = (patient.name || '').split(' ').map(part => part[0]).join('').slice(0,2).toUpperCase() || 'RM';
  document.getElementById('mrm-avatar').textContent = initials;
  document.getElementById('mrm-nama').textContent = patient.name || '-';
  document.getElementById('mrm-nik').textContent = 'NIK: ' + (patient.nik || '-');
  document.getElementById('mrm-status').className = 'pill ' + (patient.status === 'done' ? 'pill-blue' : (patient.status === 'serving' ? 'pill-amber' : 'pill-green'));
  document.getElementById('mrm-status').textContent = patient.status === 'done' ? 'Selesai' : (patient.status === 'serving' ? 'Dalam Antrian' : 'Menunggu');
  
  document.getElementById('mrm-poli').textContent = patient.poli || '-';
  document.getElementById('mrm-antrian').textContent = patient.queueNumber || '-';
  document.getElementById('mrm-keluhan').textContent = patient.keluhan || '-';
  document.getElementById('mrm-penjamin').textContent = patient.penjamin || 'Umum / Mandiri';

  const resepContainer = document.getElementById('mrm-resep-container');
  if (prescription) {
    resepContainer.innerHTML = `
      <div style="background: var(--tl); border: 1px solid var(--teal); padding: 14px; border-radius: 12px; margin-top: 10px;">
        <div style="font-weight: 700; color: var(--teal); font-size: 13px; margin-bottom: 6px;">💊 Resep Terintegrasi (${prescription.dokter || 'Dokter'}):</div>
        <div style="font-weight: 700; color: var(--text); font-size: 14px; margin-bottom: 4px;">${prescription.namaObat}</div>
        <div style="font-size: 12px; color: var(--muted); line-height: 1.4;">${prescription.aturan}</div>
      </div>
    `;
  } else {
    resepContainer.innerHTML = `
      <div style="background: var(--bg); border: 1px solid var(--border); padding: 14px; border-radius: 12px; text-align: center; color: var(--muted); font-size: 13px; margin-top: 10px;">
        Belum ada resep obat yang diresepkan oleh dokter.
      </div>
    `;
  }

  modal.classList.add('active');
}

function closeRecordDetailModal() {
  const modal = document.getElementById('modal-rekam-medis');
  if (modal) modal.classList.remove('active');
}

let cachedDoctorsFromDB = null;

function refreshDoctorsFromDB() {
  fetch('../finpro_backend/get_dokter.php')
    .then(res => res.json())
    .then(data => {
      if (Array.isArray(data) && data.length > 0) {
        cachedDoctorsFromDB = data.map(d => ({
          id: d.id_dokter,
          name: d.nama_dokter,
          spec: d.spesialisasi,
          status: d.status_online,
          poli: d.poli,
          hours: d.jam_praktek,
          initial: d.initials,
          queue: d.queue
        }));
        localStorage.setItem('klinikonline_doctors', JSON.stringify(cachedDoctorsFromDB));
      }
    })
    .catch(err => console.error('Gagal ambil data dokter dari server:', err));
}

function getDoctorsList() {
  if (cachedDoctorsFromDB) return cachedDoctorsFromDB;
  const stored = localStorage.getItem('klinikonline_doctors');
  if (stored) {
    const list = JSON.parse(stored);
    if (list.length >= 10) return list;
  }

  const initialDoctors = [
    {
      id: 'doc-rizky',
      name: 'dr. Rizky, Sp.PD',
      spec: 'Dokter Spesialis Dalam',
      status: 'online',
      poli: 'Poli Umum',
      hours: '08:00 - 14:00',
      initial: 'RK'
    },
    {
      id: 'doc-dian',
      name: 'dr. Dian P., Sp.S',
      spec: 'Spesialis Saraf',
      status: 'online',
      poli: 'Poli Saraf',
      hours: '09:00 - 14:00',
      initial: 'DP'
    },
    {
      id: 'doc-budi',
      name: 'dr. Budi Kusuma, Sp.BM',
      spec: 'Spesialis Bedah Mulut / Gigi',
      status: 'online',
      poli: 'Poli Gigi',
      hours: '10:00 - 15:00',
      initial: 'BK'
    },
    {
      id: 'doc-haryo',
      name: 'dr. Haryo K., Sp.KJ',
      spec: 'Spesialis Kedokteran Jiwa',
      status: 'busy',
      poli: 'Poli Jiwa',
      hours: '10:00 - 14:00',
      initial: 'HK'
    },
    {
      id: 'doc-indah',
      name: 'dr. Indah S., Sp.A',
      spec: 'Spesialis Anak',
      status: 'online',
      poli: 'Poli Anak',
      hours: '08:00 - 12:00',
      initial: 'IS'
    },
    {
      id: 'doc-hendra',
      name: 'dr. Hendra S., Sp.THT-KL',
      spec: 'Spesialis THT-KL',
      status: 'online',
      poli: 'Poli THT',
      hours: '08:00 - 13:00',
      initial: 'HS'
    },
    {
      id: 'doc-rini',
      name: 'dr. Rini A.',
      spec: 'Dokter Vaksinasi',
      status: 'online',
      poli: 'Poli Vaksinasi',
      hours: '08:00 - 14:00',
      initial: 'RA'
    },
    {
      id: 'doc-tele',
      name: 'dr. Rizky, Sp.PD',
      spec: 'Telekonsultasi Dokter Umum',
      status: 'online',
      poli: 'Telekonsultasi',
      hours: '08:00 - 20:00',
      initial: 'RK'
    },
    {
      id: 'doc-ayu',
      name: 'dr. Ayu P., Sp.OG',
      spec: 'Spesialis Obstetri & Ginekologi',
      status: 'busy',
      poli: 'Poli Kandungan',
      hours: '09:00 - 13:00',
      initial: 'AP'
    },
    {
      id: 'doc-bagas',
      name: 'dr. Bagas H., Sp.JP',
      spec: 'Spesialis Jantung & Pembuluh Darah',
      status: 'offline',
      poli: 'Poli Jantung',
      hours: '14:00 - 18:00',
      initial: 'BH'
    }
  ];

  localStorage.setItem('klinikonline_doctors', JSON.stringify(initialDoctors));
  return initialDoctors;
}

let currentDoctorFilter = 'all';

function initStaffDokterPage() {
  const grid = document.getElementById('staff-dokter-grid');
  if (!grid) return;

  const doctors = getDoctorsList();
  const patients = Object.values(getAllPatientRecords());

  // Hitung jumlah antrian per dokter secara dinamis berdasarkan poli yang aktif
  doctors.forEach(doc => {
    const docPatients = patients.filter(p => p.poli === doc.poli && p.status !== 'done');
    doc.queue = docPatients.length;
    if (doc.status !== 'offline') {
      const isServing = docPatients.some(p => p.status === 'serving');
      doc.status = isServing ? 'busy' : 'online';
    }
  });

  // Hitung statistik
  const total = doctors.length;
  const online = doctors.filter(d => d.status === 'online').length;
  const busy = doctors.filter(d => d.status === 'busy').length;
  const offline = doctors.filter(d => d.status === 'offline').length;

  document.getElementById('stats-total-dokter').textContent = total;
  document.getElementById('stats-online-dokter').textContent = online;
  document.getElementById('stats-busy-dokter').textContent = busy;
  document.getElementById('stats-offline-dokter').textContent = offline;

  // Render list dokter online
  filterStaffDokterList();
}

function filterStaffDokterList() {
  const grid = document.getElementById('staff-dokter-grid');
  if (!grid) return;

  const doctors = getDoctorsList();
  const patients = Object.values(getAllPatientRecords());

  // Recalculate queue & status
  doctors.forEach(doc => {
    const docPatients = patients.filter(p => p.poli === doc.poli && p.status !== 'done');
    doc.queue = docPatients.length;
    if (doc.status !== 'offline') {
      const isServing = docPatients.some(p => p.status === 'serving');
      doc.status = isServing ? 'busy' : 'online';
    }
  });

  const query = document.getElementById('staff-dokter-search').value.toLowerCase().trim();

  const filtered = doctors.filter(doc => {
    // filter by tab
    if (currentDoctorFilter === 'online' && doc.status !== 'online') return false;
    if (currentDoctorFilter === 'busy' && doc.status !== 'busy') return false;
    if (currentDoctorFilter === 'offline' && doc.status !== 'offline') return false;

    // filter by search query
    if (query) {
      const nameMatch = doc.name.toLowerCase().includes(query);
      const specMatch = doc.spec.toLowerCase().includes(query);
      const poliMatch = doc.poli.toLowerCase().includes(query);
      return nameMatch || specMatch || poliMatch;
    }
    return true;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--muted);">
        <i class="ti ti-search-off" style="font-size: 48px; margin-bottom: 12px; display: block; color: var(--muted);"></i>
        <strong>Dokter tidak ditemukan</strong>
        <p style="font-size: 13px; margin: 4px 0 0 0;">Coba cari dengan kata kunci lain atau ubah filter status.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map(doc => {
    let statusText = 'Tersedia';
    let statusClass = 'online';
    let actionBtn = '';

    if (doc.status === 'online') {
      statusText = 'Tersedia';
      statusClass = 'online';
      actionBtn = `<button class="doctor-action-btn btn-online" onclick="openRujukModal('${doc.name}', '${doc.poli}')"><i class="ti ti-user-share"></i> Rujuk Pasien</button>`;
    } else if (doc.status === 'busy') {
      statusText = 'Melayani Sesi';
      statusClass = 'busy';
      actionBtn = `<button class="doctor-action-btn btn-busy" onclick="openAntrianModal('${doc.name}', '${doc.spec}', '${doc.poli}')"><i class="ti ti-list"></i> Lihat Antrian</button>`;
    } else {
      statusText = 'Offline';
      statusClass = 'offline';
      actionBtn = `<button class="doctor-action-btn btn-offline" disabled><i class="ti ti-power-off"></i> Offline</button>`;
    }

    return `
      <div class="doctor-profile-card">
        <div>
          <div class="doctor-card-top">
            <div class="doctor-avatar-wrapper">
              <div class="doctor-avatar">${doc.initial}</div>
              <span class="status-dot ${statusClass}"></span>
            </div>
            <div class="doctor-info">
              <h4 class="doctor-name">${doc.name}</h4>
              <p class="doctor-spec">${doc.spec}</p>
            </div>
          </div>
          <div class="doctor-details-list">
            <div class="doctor-detail-item">
              <span class="doctor-detail-label">Ruang Poli</span>
              <span class="doctor-detail-value">${doc.poli}</span>
            </div>
            <div class="doctor-detail-item">
              <span class="doctor-detail-label">Jam Praktek</span>
              <span class="doctor-detail-value">${doc.hours}</span>
            </div>
            <div class="doctor-detail-item">
              <span class="doctor-detail-label">Jumlah Antrian</span>
              <span class="doctor-detail-value" style="${doc.queue > 0 ? 'color: var(--teal); font-weight: 800;' : ''}">${doc.queue} Pasien</span>
            </div>
            <div class="doctor-detail-item">
              <span class="doctor-detail-label">Status</span>
              <span class="doctor-detail-value" style="color: var(--${statusClass === 'online' ? 'teal' : (statusClass === 'busy' ? 'amber' : 'muted')}); font-weight: 700;">${statusText}</span>
            </div>
          </div>
        </div>
        <div>
          ${actionBtn}
        </div>
      </div>
    `;
  }).join('');
}

function setStaffDokterFilter(status) {
  currentDoctorFilter = status;
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.classList.toggle('active', tab.getAttribute('data-status') === status);
  });
  filterStaffDokterList();
}

let selectedRujukDoctorPoli = '';
let selectedRujukDoctorName = '';

function openRujukModal(doctorName, doctorPoli) {
  selectedRujukDoctorName = doctorName;
  selectedRujukDoctorPoli = doctorPoli;

  document.getElementById('modal-doctor-name').textContent = doctorName;
  document.getElementById('modal-doctor-poli').textContent = doctorPoli;

  const select = document.getElementById('modal-rujuk-patient-select');
  select.innerHTML = '';

  const patients = Object.values(getAllPatientRecords()).filter(p => p.status === 'waiting');

  if (patients.length === 0) {
    select.innerHTML = '<option value="" disabled selected>Tidak ada pasien di antrian tunggu</option>';
  } else {
    patients.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.nik;
      opt.textContent = `${p.queueNumber || '---'} - ${p.name} (Asal: ${p.poli || 'Poli Umum'})`;
      select.appendChild(opt);
    });
  }

  document.getElementById('modal-rujuk').classList.add('active');
}

function closeRujukModal() {
  document.getElementById('modal-rujuk').classList.remove('active');
}

function submitRujukPasien() {
  const select = document.getElementById('modal-rujuk-patient-select');
  const nik = select.value;
  if (!nik) {
    alert('Pilih pasien terlebih dahulu.');
    return;
  }

  const patients = getAllPatientRecords();
  const patient = patients[nik];
  if (!patient) return;

  const originalPoli = patient.poli;
  patient.poli = selectedRujukDoctorPoli;
  
  localStorage.setItem('klinikonline_patients', JSON.stringify(patients));

  saveActivity({
    dot: 'blue',
    title: `Merujuk ${patient.queueNumber} — ${patient.name} dari ${originalPoli} ke ${selectedRujukDoctorPoli} (${selectedRujukDoctorName})`
  });

  closeRujukModal();
  alert(`Pasien ${patient.name} berhasil dirujuk ke ${selectedRujukDoctorName} (${selectedRujukDoctorPoli})`);

  initStaffDokterPage();
  initStaffDashboard();
  renderActivities();
}

function openAntrianModal(doctorName, doctorSpec, doctorPoli) {
  document.getElementById('modal-antrian-doc-name').textContent = doctorName;
  document.getElementById('modal-antrian-doc-spec').textContent = doctorSpec;

  const listContainer = document.getElementById('modal-antrian-list');
  listContainer.innerHTML = '';

  const patients = Object.values(getAllPatientRecords()).filter(p => p.poli === doctorPoli && p.status !== 'done');
  
  document.getElementById('modal-antrian-doc-count').textContent = `${patients.length} Pasien`;

  if (patients.length === 0) {
    listContainer.innerHTML = '<p style="text-align:center; padding:20px; color:var(--muted); font-size:13px;">Tidak ada pasien aktif di antrian poli ini.</p>';
  } else {
    patients.sort((a, b) => {
      if (a.status === 'serving' && b.status !== 'serving') return -1;
      if (a.status !== 'serving' && b.status === 'serving') return 1;
      const an = parseInt(a.queueNumber?.replace('A-','')||'0', 10);
      const bn = parseInt(b.queueNumber?.replace('A-','')||'0', 10);
      return an - bn;
    });

    listContainer.innerHTML = patients.map((p, idx) => {
      const isServing = p.status === 'serving';
      const badge = isServing ? '<span class="pill pill-teal">Melayani</span>' : '<span class="pill pill-muted">Menunggu</span>';
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid var(--border);">
          <div style="display:flex; align-items:center; gap:10px;">
            <strong style="font-size:14px; color:var(--text);">${p.queueNumber || String(idx+1).padStart(3,'0')}</strong>
            <div>
              <div style="font-size:13px; font-weight:700; color:var(--text);">${p.name}</div>
              <div style="font-size:11px; color:var(--muted);">${p.keluhan || 'Tidak ada keluhan'}</div>
            </div>
          </div>
          ${badge}
        </div>
      `;
    }).join('');
  }

  document.getElementById('modal-antrian-dokter').classList.add('active');
}

function closeAntrianModal() {
  document.getElementById('modal-antrian-dokter').classList.remove('active');
}

function initStaffReportPage() {
  const visitChart = document.getElementById('report-visits-chart');
  const visitLabels = document.getElementById('report-visits-labels');
  const diseaseList = document.getElementById('report-disease-list');
  const doctorList = document.getElementById('report-doctor-list');
  const satisfactionList = document.getElementById('report-satisfaction-list');

  // Load patient records & transactions
  const patients = Object.values(getAllPatientRecords());
  const transactionsStored = localStorage.getItem('klinikonline_transactions');
  const transactions = transactionsStored ? JSON.parse(transactionsStored) : {};

  // 1. Total Kunjungan (Total Visits)
  const totalVisitsBase = 342;
  const totalVisitsCurrent = totalVisitsBase + patients.length;
  const statVisits = document.getElementById('report-stat-visits');
  if (statVisits) {
    statVisits.textContent = totalVisitsCurrent;
  }
  const statVisitsSub = document.getElementById('report-stat-visits-sub');
  if (statVisitsSub) {
    const pct = Math.round((patients.length / totalVisitsBase) * 100) + 18;
    statVisitsSub.textContent = `↑ ${pct}% vs bulan lalu`;
  }

  // 2. Pasien Baru (New Patients)
  const newPatientsBase = 87;
  const newPatientsCurrent = newPatientsBase + patients.length;
  const statNewPatients = document.getElementById('report-stat-new-patients');
  if (statNewPatients) {
    statNewPatients.textContent = newPatientsCurrent;
  }
  const statNewPatientsSub = document.getElementById('report-stat-new-patients-sub');
  if (statNewPatientsSub) {
    const pct = Math.round((patients.length / newPatientsBase) * 100) + 9;
    statNewPatientsSub.textContent = `↑ ${pct}% vs bulan lalu`;
  }

  // 3. Pendapatan Klinik (Total Revenue)
  let totalRevenueFromTransactions = 0;
  Object.values(transactions).forEach(t => {
    if (t.status === 'Lunas') {
      totalRevenueFromTransactions += (t.total || 0);
    }
  });
  const revenueBase = 4200000; // 4.2jt
  const totalRevenueCurrent = revenueBase + totalRevenueFromTransactions;
  const statRevenue = document.getElementById('report-stat-revenue');
  if (statRevenue) {
    if (totalRevenueCurrent >= 1000000) {
      statRevenue.textContent = `Rp ${(totalRevenueCurrent / 1000000).toFixed(1)}jt`;
    } else {
      statRevenue.textContent = 'Rp ' + totalRevenueCurrent.toLocaleString('id-ID');
    }
  }
  const statRevenueSub = document.getElementById('report-stat-revenue-sub');
  if (statRevenueSub) {
    const pct = Math.round((totalRevenueFromTransactions / revenueBase) * 100) + 24;
    statRevenueSub.textContent = `↑ ${pct}% vs bulan lalu`;
  }

  // 4. Tren Kunjungan Bulanan (Monthly Visit Trend Chart)
  if (visitChart && visitLabels) {
    const data = [200, 240, 190, 280, 330];
    const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei'];
    
    // Add Juni with active patients
    labels.push('Jun');
    data.push(120 + patients.length * 15); // Dynamic factor to look proportional

    // Set grid columns dynamically based on data length (6 months)
    visitChart.style.gridTemplateColumns = `repeat(${data.length}, 1fr)`;
    visitLabels.style.gridTemplateColumns = `repeat(${labels.length}, 1fr)`;

    visitChart.innerHTML = '';
    visitLabels.innerHTML = '';
    const max = Math.max(...data);
    data.forEach((value, index) => {
      const bar = document.createElement('span');
      bar.style.height = `${Math.max(40, (value / max) * 180)}px`;
      bar.setAttribute('title', value);
      bar.textContent = value;
      visitChart.appendChild(bar);
      const label = document.createElement('div');
      label.textContent = labels[index];
      visitLabels.appendChild(label);
    });
  }

  // 5. 10 Penyakit Terbanyak (Top Diseases)
  if (diseaseList) {
    // Count actual diagnoses/complaints from patients
    const diseaseCounts = {
      'ISPA': 89,
      'Hipertensi': 62,
      'Diabetes': 46,
      'Demam': 54,
      'Diare': 38,
      'Kulit': 29
    };

    // Increment based on active patient complaints
    patients.forEach(p => {
      const kel = (p.keluhan || '').toLowerCase();
      if (kel.includes('flu') || kel.includes('ispa') || kel.includes('batuk') || kel.includes('pilek') || kel.includes('tenggorokan')) {
        diseaseCounts['ISPA']++;
      } else if (kel.includes('darah tinggi') || kel.includes('tensi') || kel.includes('hipertensi')) {
        diseaseCounts['Hipertensi']++;
      } else if (kel.includes('gula') || kel.includes('diabetes') || kel.includes('kencing manis')) {
        diseaseCounts['Diabetes']++;
      } else if (kel.includes('demam') || kel.includes('panas')) {
        diseaseCounts['Demam']++;
      } else if (kel.includes('diare') || kel.includes('mencret') || kel.includes('lambung') || kel.includes('perut')) {
        diseaseCounts['Diare']++;
      } else if (kel.includes('gatal') || kel.includes('kulit') || kel.includes('alergi')) {
        diseaseCounts['Kulit']++;
      } else {
        // general demam / ISPA increment as default
        diseaseCounts['Demam']++;
      }
    });

    const diseases = [
      {name:'ISPA', value:diseaseCounts['ISPA'], color:'bg-blue'},
      {name:'Demam', value:diseaseCounts['Demam'], color:'bg-green'},
      {name:'Hipertensi', value:diseaseCounts['Hipertensi'], color:'bg-teal'},
      {name:'Diabetes', value:diseaseCounts['Diabetes'], color:'bg-amber'},
      {name:'Diare', value:diseaseCounts['Diare'], color:'bg-muted'},
      {name:'Kulit', value:diseaseCounts['Kulit'], color:'bg-blue'}
    ];

    // Sort by count descending
    diseases.sort((a,b) => b.value - a.value);

    diseaseList.innerHTML = diseases.map(item => `
      <div class="report-legend-item">
        <div><span class="legend-bullet ${item.color}"></span><span class="item-title">${item.name}</span></div>
        <div>${item.value}</div>
      </div>
    `).join('');
  }

  // 6. Top Dokter Bulan Ini (Doctor Patient Count)
  if (doctorList) {
    const doctors = getDoctorsList();
    const docCounts = {};

    // Base counts
    doctors.forEach(d => {
      if (d.id === 'doc-rizky') docCounts[d.name] = 54;
      else if (d.id === 'doc-ayu') docCounts[d.name] = 43;
      else if (d.id === 'doc-indah') docCounts[d.name] = 38;
      else if (d.id === 'doc-budi') docCounts[d.name] = 31;
      else docCounts[d.name] = 12;
    });

    // Add actual patients
    patients.forEach(p => {
      // Find matching doctor spec/poli
      const matchedDoc = doctors.find(d => d.poli === p.poli);
      if (matchedDoc) {
        docCounts[matchedDoc.name] = (docCounts[matchedDoc.name] || 0) + 1;
      }
    });

    // Transform to array and sort
    const docArray = Object.keys(docCounts).map(name => {
      return { name, count: docCounts[name] };
    }).sort((a,b) => b.count - a.count);

    // Show top 3
    doctorList.innerHTML = docArray.slice(0, 3).map(d => `
      <div class="report-doctor-item">
        <div><strong>${d.name}</strong></div>
        <div>${d.count} pasien</div>
      </div>
    `).join('');
  }

  // Load and render patient feedbacks
  const stored = localStorage.getItem('klinikonline_feedbacks');
  let feedbacks = stored ? JSON.parse(stored) : [];

  if (feedbacks.length === 0) {
    feedbacks = [
      { name: 'Dewi Kartika', rating: 5, comment: 'Sangat praktis! Booking kunjungan online menghemat waktu tunggu di klinik.', date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() },
      { name: 'Ahmad Fauzi', rating: 4, comment: 'Sistem Triage AI memberikan arahan poli yang sangat membantu dan akurat.', date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
      { name: 'Siti Rahma', rating: 5, comment: 'Dokter sangat ramah dan resep obat elektronik langsung terintegrasi.', date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() }
    ];
    localStorage.setItem('klinikonline_feedbacks', JSON.stringify(feedbacks));
  }

  // Calculate dynamic average rating and satisfaction score
  const totalRating = feedbacks.reduce((acc, curr) => acc + curr.rating, 0);
  const avgRating = totalRating / feedbacks.length;
  const satisfactionPct = Math.round((avgRating / 5) * 100);

  const statSatisfaction = document.getElementById('report-stat-satisfaction');
  const statSatisfactionSub = document.getElementById('report-stat-satisfaction-sub');
  if (statSatisfaction) {
    statSatisfaction.textContent = `${satisfactionPct}%`;
  }
  if (statSatisfactionSub) {
    statSatisfactionSub.textContent = `★ ${avgRating.toFixed(1)} / 5.0`;
  }

  if (satisfactionList) {
    const services = [
      {label:'Chat Dokter', score:`${Math.min(100, Math.round(satisfactionPct * 1.01))}%`},
      {label:'Triage AI', score:`${Math.min(100, Math.round(satisfactionPct * 0.98))}%`},
      {label:'Antrian Online', score:`${satisfactionPct}%`},
      {label:'Forum Kesehatan', score:'88%'}
    ];
    satisfactionList.innerHTML = services.map(s => `
      <div class="report-doctor-item">
        <div>${s.label}</div>
        <div>${s.score}</div>
      </div>
    `).join('');
  }

  // Render recent patient feedbacks list in staff dashboard report page
  const feedbackListReport = document.getElementById('report-recent-feedbacks');
  if (feedbackListReport) {
    feedbackListReport.innerHTML = feedbacks.map(item => {
      let starsHtml = '';
      for (let i = 1; i <= 5; i++) {
        if (i <= item.rating) {
          starsHtml += '<i class="ti ti-star-filled" style="color:#fbbf24; font-size:14px; margin-right:2px;"></i>';
        } else {
          starsHtml += '<i class="ti ti-star" style="color:#d1d5db; font-size:14px; margin-right:2px;"></i>';
        }
      }
      const dateStr = item.date ? new Date(item.date).toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '';
      return `
        <div class="list-item" style="display:flex; flex-direction:column; align-items:flex-start; gap:6px; padding:14px; background:var(--surface);">
          <div style="display:flex; justify-content:space-between; width:100%; align-items:center;">
            <strong class="item-title" style="flex:1;">${item.name}</strong>
            <span style="font-size:11px; color:var(--muted);">${dateStr}</span>
          </div>
          <div>${starsHtml}</div>
          <div class="item-sub" style="font-style:italic; font-size:13px; color:var(--text); margin-top:4px;">"${item.comment}"</div>
        </div>
      `;
    }).join('');
  }
}

/* Queue board (Antrian) rendering and interactions */
function renderAntrianBoard() {
  const map = { 
    waiting: document.getElementById('col-waiting'), 
    serving: document.getElementById('col-serving'), 
    done: document.getElementById('col-done') 
  };
  if (!map.waiting) return;

  // DIKEI TANDA KRETEK ( / ) NANG NGAREP BIAR BALIK NENG ROOT LOCALHOST
  fetch(`../finpro_backend/get_antrian.php?t=${Date.now()}`) 
    .then(response => response.json())
    .then(patients => {
      Object.values(map).forEach(el => { el.innerHTML = ''; });
      const counts = { waiting: 0, serving: 0, done: 0 };

      patients.forEach(p => {
        const status = p.status_antrian || 'waiting'; 
        counts[status] = (counts[status] || 0) + 1;

        const card = document.createElement('div');
        card.className = 'antrian-card';
        card.draggable = true;
        card.dataset.nik = p.nik;
        
        card.ondragstart = (e) => { 
          e.dataTransfer.setData('text/plain', p.nik); 
          card.classList.add('dragging'); 
        };
        card.ondragend = () => card.classList.remove('dragging');
        
        let actionsHtml = '';
        if (status === 'waiting') {
          actionsHtml = `
            <button class="btn" onclick="alert('Memanggil ${p.queue_number} ke ruang pemeriksaan')">Panggil</button>
            <button class="btn btn-p" onclick="moveToStatus('${p.nik}','serving')">Mulai</button>
          `;
        } else if (status === 'serving') {
          actionsHtml = `
            <button class="btn" onclick="alert('Memanggil ${p.queue_number} ke ruang pemeriksaan')">Panggil</button>
            <button class="btn btn-ghost" onclick="moveToStatus('${p.nik}','done')">Selesai</button>
          `;
        } else if (status === 'done') {
          actionsHtml = `
            <span class="pill pill-blue" style="font-size: 11px;">Selesai Konsultasi</span>
          `;
        }

        card.innerHTML = `
          <div class="card-left">
            <div class="badge-number">${p.queue_number || ''}</div>
            <div>
              <div class="item-title">${p.nama}</div>
              <div class="card-meta">${p.poli_tujuan || '-'} • ${p.keluhan || ''}</div>
            </div>
          </div>
          <div class="card-actions">
            ${actionsHtml}
          </div>
        `;
        if (map[status]) map[status].appendChild(card);
      });

      Object.keys(map).forEach(k => {
        if (!map[k].hasChildNodes()) {
          const d = document.createElement('div'); 
          d.className = 'empty'; 
          d.textContent = 'Kosong'; 
          map[k].appendChild(d);
        }
      });

      document.getElementById('count-waiting').textContent = counts.waiting || 0;
      document.getElementById('count-serving').textContent = counts.serving || 0;
      document.getElementById('count-done').textContent = counts.done || 0;
    })
    .catch(err => console.error('Error mengambil data antrian:', err));
}

function moveToStatus(nik, status) {
  let dataForm = new FormData();
  dataForm.append('nik', nik);
  dataForm.append('status', status);

  fetch('../finpro_backend/update_status_antrian.php', {
    method: 'POST',
    body: dataForm
  })
  .then(response => response.json())
  .then(data => {
    if (data.status === 'success') {
      if (status === 'done') {
        localStorage.removeItem('klinikonline_chat_messages_' + nik);
      }
      alert(`Status antrian pasien berhasil diubah menjadi ${status === 'done' ? 'Selesai' : 'Sedang Dilayani'}.`);
      renderAntrianBoard();
      renderAntrianTable();
    } else {
      alert('Gagal update status: ' + data.message);
    }
  })
  .catch(err => console.error('Error update status antrian:', err));
}

function doctorMoveToStatus(nik, status) {
  let dataForm = new FormData();
  dataForm.append('nik', nik);
  dataForm.append('status', status);

  const doctorName = getUrlParam('name') || '';
  const doctors = getDoctorsList();
  const currentDoc = doctors.find(d => d.name === doctorName);
  if (currentDoc) {
    dataForm.append('id_dokter', currentDoc.id);
  }

  fetch('../finpro_backend/update_status_antrian.php', {
    method: 'POST',
    body: dataForm
  })
  .then(response => response.json())
  .then(data => {
    if (data.status === 'success') {
      alert(`Status pasien berhasil diubah menjadi ${status === 'done' ? 'Selesai Konsultasi' : 'Sedang Diperiksa'}.`);
      if (status === 'done') {
        localStorage.removeItem('klinikonline_chat_messages_' + nik);
      }
      initDoctorDashboard();
      
      // If we mark the currently active chat patient as done, reset chat area
      const activeChatNode = document.querySelector('.chat-user-node.active');
      if (activeChatNode && activeChatNode.dataset.chatNik === nik && status === 'done') {
        resetDoctorChatArea();
      }
    } else {
      alert('Gagal update status: ' + data.message);
    }
  })
  .catch(err => console.error('Error update status antrian oleh dokter:', err));
}

function resetDoctorChatArea() {
  document.getElementById('chat-patient-name').textContent = 'Pilih pasien untuk konsultasi';
  document.getElementById('chat-patient-sub').textContent = 'Data pasien dan keluhan akan tampil di sini.';
  document.getElementById('box-chat-dokter-area').innerHTML = '';
  const resepNikInput = document.getElementById('input-resep-nik');
  if (resepNikInput) resepNikInput.value = '';
  
  const actionsContainer = document.getElementById('chat-patient-actions');
  if (actionsContainer) actionsContainer.innerHTML = '';
  activeChatPatientNik = null;
}

function checkPatientStatusFromDB(nik) {
  fetch(`../finpro_backend/get_antrian.php?t=${Date.now()}`)
    .then(response => response.json())
    .then(patients => {
      const patient = patients.find(p => p.nik === nik);
      
      // Sync local transaction status with DB state
      let txStatusUpdated = false;
      const storedTx = localStorage.getItem('klinikonline_transactions');
      if (storedTx) {
        const transactions = JSON.parse(storedTx);
        if (transactions[nik] && patient) {
          let needsUpdate = false;
          if (patient.status_pembayaran && transactions[nik].status !== patient.status_pembayaran) {
            const oldStatus = transactions[nik].status;
            transactions[nik].status = patient.status_pembayaran;
            transactions[nik].paymentMethod = patient.metode_pembayaran || '';
            needsUpdate = true;

            if (patient.status_pembayaran === 'Lunas' && oldStatus !== 'Lunas') {
              setTimeout(() => {
                switchSection('pasien-triage');
              }, 600);
            }
          }
          if (patient.penjamin && transactions[nik].penjamin !== patient.penjamin) {
            transactions[nik].penjamin = patient.penjamin;
            needsUpdate = true;
          }
          if (needsUpdate) {
            localStorage.setItem('klinikonline_transactions', JSON.stringify(transactions));
            txStatusUpdated = true;
          }
        }
      }
      
      // Re-render patient transactions page if updated and active
      if (txStatusUpdated && document.getElementById('pasien-transaksi')?.classList.contains('active')) {
        renderPatientTransaction();
      }

      const statusCard = document.querySelector('.status-card');
      if (statusCard) {
        if (patient) {
          if (patient.status_pembayaran !== 'Lunas') {
            // Reset chat title to default
            const chatTitleEl = document.getElementById('chat-title-text');
            if (chatTitleEl) {
              chatTitleEl.textContent = 'Chat Konsultasi';
            }

            // Render locked state (waiting for payment / verification)
            statusCard.innerHTML = `
              <span class="lbl">Nomor Antrian Anda</span>
              <div style="text-align: center; padding: 24px 0;">
                <i class="ti ti-lock" style="font-size: 48px; color: var(--amber); margin-bottom: 12px; display: block;"></i>
                <strong style="font-size: 15px; color: var(--text);">Antrian Belum Aktif</strong>
                <p style="font-size: 12px; color: var(--muted); margin: 6px 0 0 0; line-height: 1.5;">Silakan selesaikan pembayaran di menu <strong>Transaksi & Pembayaran</strong> untuk mengaktifkan nomor antrian Anda.</p>
              </div>
            `;
          } else {
            // Render active queue details (Paid / Lunas)
            let doctorName = 'dr. Rizky, Sp.PD'; // fallback
            const doctors = getDoctorsList();
            const matchedDoc = doctors.find(d => d.poli === patient.poli_tujuan);
            if (matchedDoc) {
              doctorName = matchedDoc.name;
            }

            // Update chat title to doctor's name
            const chatTitleEl = document.getElementById('chat-title-text');
            if (chatTitleEl) {
              chatTitleEl.textContent = doctorName;
            }
            
            let statusText = 'MENUNGGU ANTRIAN';
            let statusClass = 'pill-muted';
            if (patient.status_antrian === 'serving') {
              statusText = 'SEDANG DIPERIKSA';
              statusClass = 'pill-teal';
            } else if (patient.status_antrian === 'done') {
              statusText = 'SELESAI KONSULTASI';
              statusClass = 'pill-blue';

              // Clear chat room messages for next consultation
              if (localStorage.getItem('klinikonline_chat_messages_' + nik)) {
                localStorage.removeItem('klinikonline_chat_messages_' + nik);
                renderChatMessages(nik);
              }
            }
            
            statusCard.innerHTML = `
              <span class="lbl">Nomor Antrian Anda</span>
              <div class="big-number" id="patient-queue-number">${patient.queue_number}</div>
              <p id="patient-queue-info">${patient.poli_tujuan || 'Poli Umum'} — ${doctorName}</p>
              <div style="margin-top: 12px; display: flex; align-items: center; gap: 8px;">
                <span class="lbl" style="margin-bottom: 0;">Status:</span>
                <span class="pill ${statusClass}" id="patient-status-pill">${statusText}</span>
              </div>
            `;
          }

          // Sync select dropdown ONLY if the user hasn't manually changed the dropdown in this session
          if (!window.userChangedPoli) {
            const bookingPoliSelect = document.getElementById('booking-poli');
            if (bookingPoliSelect && bookingPoliSelect.value !== patient.poli_tujuan) {
              bookingPoliSelect.value = patient.poli_tujuan;
            }
          }

          if (!window.userChangedPenjamin) {
            const bookingPenjaminSelect = document.getElementById('booking-penjamin');
            if (bookingPenjaminSelect) {
              const patientsStored = localStorage.getItem('klinikonline_patients');
              if (patientsStored) {
                const patientsList = JSON.parse(patientsStored);
                if (patientsList[nik] && patientsList[nik].penjamin && bookingPenjaminSelect.value !== patientsList[nik].penjamin) {
                  bookingPenjaminSelect.value = patientsList[nik].penjamin;
                }
              }
            }
          }

          // Sync local storage patient records with current DB state
          const patientsStored = localStorage.getItem('klinikonline_patients');
          if (patientsStored) {
            const patientsList = JSON.parse(patientsStored);
            if (patientsList[nik]) {
              let updated = false;
              if (patientsList[nik].poli !== patient.poli_tujuan) {
                patientsList[nik].poli = patient.poli_tujuan;
                updated = true;
              }
              if (patientsList[nik].queueNumber !== patient.queue_number) {
                patientsList[nik].queueNumber = patient.queue_number;
                updated = true;
              }
              if (patientsList[nik].status !== patient.status_antrian) {
                patientsList[nik].status = patient.status_antrian;
                updated = true;
              }
              if (updated) {
                localStorage.setItem('klinikonline_patients', JSON.stringify(patientsList));
                
                // also update transaction poli
                const storedTx = localStorage.getItem('klinikonline_transactions');
                if (storedTx) {
                  const transactions = JSON.parse(storedTx);
                  if (transactions[nik]) {
                    transactions[nik].poli = patient.poli_tujuan;
                    // recalculate fee
                    let fee = 50000;
                    if (['Poli Kandungan', 'Poli Anak', 'Poli Jantung', 'Poli Saraf', 'Poli Jiwa', 'Poli THT'].includes(patient.poli_tujuan)) {
                      fee = 150000;
                    } else if (['Poli Gigi', 'Poli Vaksinasi'].includes(patient.poli_tujuan)) {
                      fee = 75000;
                    }
                    transactions[nik].consultationFee = fee;
                    transactions[nik].total = fee + transactions[nik].adminFee + transactions[nik].medicationFee;
                    localStorage.setItem('klinikonline_transactions', JSON.stringify(transactions));
                  }
                }
              }
            }
          }
        } else {
          // Reset chat title to default
          const chatTitleEl = document.getElementById('chat-title-text');
          if (chatTitleEl) {
            chatTitleEl.textContent = 'Chat Konsultasi';
          }

          // Render no booking state
          statusCard.innerHTML = `
            <span class="lbl">Nomor Antrian Anda</span>
            <div style="text-align: center; padding: 24px 0;">
              <i class="ti ti-calendar" style="font-size: 48px; color: var(--muted); margin-bottom: 12px; display: block;"></i>
              <strong style="font-size: 15px; color: var(--text);">Belum Ada Booking</strong>
              <p style="font-size: 12px; color: var(--muted); margin: 6px 0 0 0; line-height: 1.5;">Pilih slot kunjungan dan konfirmasi sesi untuk mendaftar antrian.</p>
            </div>
          `;
        }
      }
    })
    .catch(err => console.error('Error fetching patient status from DB:', err));
}

function renderAntrianTable() {
  const tbody = document.getElementById('staff-antrian-body');
  if (!tbody) return;

  fetch(`../finpro_backend/get_antrian.php?t=${Date.now()}`)
    .then(response => response.json())
    .then(patients => {
      tbody.innerHTML = '';
      if (patients.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="color:var(--muted);padding:14px">Belum ada pasien terdaftar.</td></tr>';
        return;
      }

      patients.forEach(p => {
        const tr = document.createElement('tr');
        const statusLabel = p.status_antrian === 'serving' 
          ? '<span class="pill pill-teal">Sedang Dilayani</span>' 
          : (p.status_antrian === 'done' ? '<span class="pill">Selesai</span>' : '<span class="pill pill-muted">Menunggu Antrian</span>');
        
        const isDone = p.status_antrian === 'done';
        const isServing = p.status_antrian === 'serving';

        tr.innerHTML = `
          <td><strong>${p.queue_number || ''}</strong></td>
          <td>${p.nama}</td>
          <td>${p.poli_tujuan || ''}</td>
          <td>${statusLabel}</td>
          <td>
            <button class="btn" onclick="alert('Memanggil ${p.queue_number} ke ruang pemeriksaan')"><i class="ti ti-volume"></i> Panggil</button>
            <button class="btn" onclick="moveToStatus('${p.nik}','serving')" ${isDone || isServing ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''}>Mulai</button>
            <button class="btn btn-ghost" onclick="moveToStatus('${p.nik}','done')" ${isDone ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''}>Selesai</button>
          </td>
        `;
        tbody.appendChild(tr);
      });
    })
    .catch(err => console.error('Error mengambil data tabel antrian:', err));
}

/* --- TRANSACTION & BILLING (KASIR) SYSTEM --- */

function initTransaction(nik, name, poli, penjamin) {
  const stored = localStorage.getItem('klinikonline_transactions');
  const transactions = stored ? JSON.parse(stored) : {};
  
  if (transactions[nik]) {
    if (penjamin && transactions[nik].penjamin !== penjamin) {
      transactions[nik].penjamin = penjamin;
      localStorage.setItem('klinikonline_transactions', JSON.stringify(transactions));
    }
    return transactions[nik];
  }

  if (!penjamin) {
    const patientsStored = localStorage.getItem('klinikonline_patients');
    if (patientsStored) {
      const patients = JSON.parse(patientsStored);
      if (patients[nik]) {
        penjamin = patients[nik].penjamin;
      }
    }
  }
  if (!penjamin) {
    penjamin = 'Umum / Mandiri';
  }

  let consultationFee = 50000;
  if (['Poli Kandungan', 'Poli Anak', 'Poli Jantung', 'Poli Saraf', 'Poli Jiwa', 'Poli THT'].includes(poli)) {
    consultationFee = 150000;
  } else if (['Poli Gigi', 'Poli Vaksinasi'].includes(poli)) {
    consultationFee = 75000;
  }

  const adminFee = 10000;
  const medicationFee = 0;
  const total = consultationFee + adminFee + medicationFee;

  const isAutoLunas = (penjamin === 'BPJS Kesehatan' || penjamin === 'Asuransi Perusahaan');

  transactions[nik] = {
    nik,
    name,
    poli,
    penjamin,
    consultationFee,
    medicationFee,
    adminFee,
    total,
    paymentMethod: isAutoLunas ? penjamin : '',
    status: isAutoLunas ? 'Lunas' : 'Menunggu Pembayaran',
    date: new Date().toISOString()
  };

  localStorage.setItem('klinikonline_transactions', JSON.stringify(transactions));
  return transactions[nik];
}

function updateMedicationFee(nik, fee) {
  const stored = localStorage.getItem('klinikonline_transactions');
  if (!stored) return;
  const transactions = JSON.parse(stored);
  if (transactions[nik]) {
    transactions[nik].medicationFee = fee;
    transactions[nik].total = transactions[nik].consultationFee + transactions[nik].adminFee + fee;
    localStorage.setItem('klinikonline_transactions', JSON.stringify(transactions));
  }
}

let activePaymentMethod = '';

function selectPaymentMethod(element, method, nik) {
  document.querySelectorAll('.payment-option').forEach(el => el.classList.remove('selected'));
  element.classList.add('selected');
  activePaymentMethod = method;

  const detailsEl = document.getElementById('payment-details-area');
  const submitBtn = document.getElementById('btn-submit-payment');
  if (!detailsEl) return;

  detailsEl.style.display = 'block';

  // Find total billing amount from local storage
  let total = 60000;
  const stored = localStorage.getItem('klinikonline_transactions');
  if (stored) {
    const transactions = JSON.parse(stored);
    if (transactions[nik]) {
      total = transactions[nik].total;
    }
  }

  if (method === 'BPJS Kesehatan' || method === 'Asuransi Perusahaan') {
    detailsEl.style.display = 'none';
    return;
  }

  if (method === 'QRIS / GoPay') {
    detailsEl.innerHTML = `
      <div style="text-align: center; padding: 12px 0; border-top: 1px solid var(--border); margin-top: 15px;">
        <p style="font-size: 13px; color: var(--muted); margin: 0 0 14px 0; line-height: 1.5;">Pindai kode QRIS di bawah ini menggunakan aplikasi e-wallet (GoPay, OVO, Dana) atau Mobile Banking Anda.</p>
        <div style="background: #fff; padding: 16px; border-radius: 20px; display: inline-block; box-shadow: 0 4px 12px rgba(0,0,0,0.05); margin-bottom: 14px; border: 1px solid rgba(0,0,0,0.08);">
          <img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&color=0f766e&data=KlinikOnline-TX-${nik}" alt="QRIS Code" style="display: block; width: 180px; height: 180px;">
        </div>
      </div>
    `;
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="ti ti-shield-check"></i> Saya Sudah Membayar';
    }
  } else if (method === 'Transfer BCA') {
    detailsEl.innerHTML = `
      <div style="padding: 14px; border-top: 1px solid var(--border); margin-top: 15px; background: var(--bg); border-radius: 12px; border: 1px solid var(--border); font-size: 13px; text-align: left;">
        <div style="margin-bottom: 6px; color: var(--text);">Bank Penerima: <strong>BCA (Bank Central Asia)</strong></div>
        <div style="margin-bottom: 6px; color: var(--text);">Nomor Rekening: <strong style="font-family: monospace; font-size: 14px; color: var(--teal);">882-049-1224</strong></div>
        <div style="color: var(--text);">Atas Nama: <strong>KlinikOnline Medical Hub</strong></div>
      </div>
    `;
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="ti ti-shield-check"></i> Saya Sudah Transfer via BCA';
    }
  } else if (method === 'Transfer Mandiri') {
    detailsEl.innerHTML = `
      <div style="padding: 14px; border-top: 1px solid var(--border); margin-top: 15px; background: var(--bg); border-radius: 12px; border: 1px solid var(--border); font-size: 13px; text-align: left;">
        <div style="margin-bottom: 6px; color: var(--text);">Bank Penerima: <strong>Bank Mandiri</strong></div>
        <div style="margin-bottom: 6px; color: var(--text);">Nomor Rekening: <strong style="font-family: monospace; font-size: 14px; color: var(--teal);">137-00-1122-3344</strong></div>
        <div style="color: var(--text);">Atas Nama: <strong>KlinikOnline Medical Hub</strong></div>
      </div>
    `;
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="ti ti-shield-check"></i> Saya Sudah Transfer via Mandiri';
    }
  } else if (method === 'Kartu Kredit') {
    detailsEl.innerHTML = `
      <div style="padding: 14px; border-top: 1px solid var(--border); margin-top: 15px; font-size: 13px; text-align: left; display: flex; flex-direction: column; gap: 8px;">
        <div>
          <label class="lbl" style="font-size: 11px; margin-bottom: 4px;">Nomor Kartu Kredit</label>
          <input type="text" placeholder="xxxx-xxxx-xxxx-xxxx" style="width: 100%; padding: 8px 12px; font-size: 12px; border-radius: 8px; background: var(--surface); color: var(--text); border: 1px solid var(--border);">
        </div>
        <div style="display: flex; gap: 10px;">
          <div style="flex: 1;">
            <label class="lbl" style="font-size: 11px; margin-bottom: 4px;">Masa Berlaku</label>
            <input type="text" placeholder="MM/YY" style="width: 100%; padding: 8px 12px; font-size: 12px; border-radius: 8px; background: var(--surface); color: var(--text); border: 1px solid var(--border);">
          </div>
          <div style="flex: 1;">
            <label class="lbl" style="font-size: 11px; margin-bottom: 4px;">CVV</label>
            <input type="password" placeholder="xxx" style="width: 100%; padding: 8px 12px; font-size: 12px; border-radius: 8px; background: var(--surface); color: var(--text); border: 1px solid var(--border);">
          </div>
        </div>
      </div>
    `;
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="ti ti-credit-card"></i> Bayar Sekarang via Kartu Kredit';
    }
  }
}

function executePatientPayment(nik) {
  const stored = localStorage.getItem('klinikonline_transactions');
  if (!stored) return;
  const transactions = JSON.parse(stored);

  if (transactions[nik]) {
    transactions[nik].paymentMethod = activePaymentMethod;
    transactions[nik].status = 'Menunggu Verifikasi';
    transactions[nik].date = new Date().toISOString();
    localStorage.setItem('klinikonline_transactions', JSON.stringify(transactions));
    
    saveActivity({
      dot: 'blue',
      title: `Pembayaran ${transactions[nik].name} — Menunggu Verifikasi Staf`
    });

    alert('Pembayaran berhasil dikirim! Silakan tunggu staf kasir memverifikasi pembayaran Anda.');
    renderPatientTransaction();
  }
}

function processPatientPayment(nik) {
  if (!activePaymentMethod) {
    alert('Harap pilih salah satu metode pembayaran terlebih dahulu.');
    return;
  }
  executePatientPayment(nik);
}

function refreshPatientStatus(nik) {
  checkPatientStatusFromDB(nik);
  setTimeout(() => {
    renderPatientTransaction();
  }, 400);
}

function renderPatientTransaction() {
  const nik = getUrlParam('nik');
  const name = getUrlParam('name');
  const container = document.getElementById('patient-transaction-container');
  if (!container) return;

  if (!nik) {
    container.innerHTML = `
      <div class="placeholder-card">
        <i class="ti ti-alert-circle" style="font-size:32px; color:var(--muted); margin-bottom:8px; display:block;"></i>
        <p>Silakan login/masuk dengan NIK yang valid untuk melihat informasi pembayaran.</p>
      </div>
    `;
    return;
  }

  const stored = localStorage.getItem('klinikonline_transactions');
  const transactions = stored ? JSON.parse(stored) : {};
  let tx = transactions[nik];

  if (!tx) {
    tx = initTransaction(nik, name || 'Pasien', 'Poli Umum');
  }

  // Check if patient has prescription to show medication details
  const prescStored = localStorage.getItem('klinikonline_prescriptions');
  const prescMap = prescStored ? JSON.parse(prescStored) : {};
  const prescription = prescMap[nik];

  if (prescription && tx.medicationFee === 0) {
    // dynamically sync if medication was added later
    updateMedicationFee(nik, 45000);
    tx.medicationFee = 45000;
    tx.total = tx.consultationFee + tx.adminFee + 45000;
  }

  const formatRupiah = (val) => {
    return 'Rp ' + val.toLocaleString('id-ID');
  };

  let coverageLabel = '';
  let coverageVal = 0;
  let finalTotal = tx.total;

  if (tx.penjamin === 'BPJS Kesehatan') {
    coverageLabel = 'Ditanggung BPJS Kesehatan';
    coverageVal = tx.total;
    finalTotal = 0;
  } else if (tx.penjamin === 'Asuransi Perusahaan') {
    coverageLabel = 'Ditanggung Asuransi';
    coverageVal = tx.total;
    finalTotal = 0;
  }

  if (tx.status === 'Menunggu Pembayaran') {
    let paymentSectionHtml = '';
    if (tx.penjamin === 'BPJS Kesehatan') {
      paymentSectionHtml = `
        <div class="card">
          <div class="card-hdr">
            <span class="card-title"><i class="ti ti-shield-check" style="color:var(--teal)"></i> Verifikasi BPJS Kesehatan</span>
          </div>
          <p style="font-size: 13px; color: var(--muted); margin-bottom: 16px;">Sesi kunjungan Anda dijamin oleh BPJS Kesehatan. Silakan ajukan verifikasi klaim BPJS untuk menyelesaikan administrasi.</p>
          <button class="btn btn-p full-width" onclick="selectPaymentMethod(this, 'BPJS Kesehatan'); processPatientPayment('${tx.nik}')">
            <i class="ti ti-shield-check"></i> Ajukan Verifikasi BPJS
          </button>
        </div>
      `;
    } else if (tx.penjamin === 'Asuransi Perusahaan') {
      paymentSectionHtml = `
        <div class="card">
          <div class="card-hdr">
            <span class="card-title"><i class="ti ti-shield-check" style="color:var(--teal)"></i> Verifikasi Asuransi Perusahaan</span>
          </div>
          <p style="font-size: 13px; color: var(--muted); margin-bottom: 16px;">Sesi kunjungan Anda dijamin oleh Asuransi Perusahaan. Silakan ajukan verifikasi kartu asuransi Anda untuk menyelesaikan administrasi.</p>
          <button class="btn btn-p full-width" onclick="selectPaymentMethod(this, 'Asuransi Perusahaan'); processPatientPayment('${tx.nik}')">
            <i class="ti ti-shield-check"></i> Ajukan Verifikasi Asuransi
          </button>
        </div>
      `;
    } else {
      paymentSectionHtml = `
        <div class="card">
          <div class="card-hdr">
            <span class="card-title"><i class="ti ti-credit-card" style="color:var(--blue)"></i> Pilih Metode Pembayaran</span>
          </div>
          
          <div class="payment-grid">
            <div class="payment-option" onclick="selectPaymentMethod(this, 'QRIS / GoPay', '${tx.nik}')">
              <i class="ti ti-qrcode"></i>
              <span>QRIS / GoPay</span>
            </div>
            <div class="payment-option" onclick="selectPaymentMethod(this, 'Transfer BCA', '${tx.nik}')">
              <i class="ti ti-building-bank"></i>
              <span>Transfer BCA</span>
            </div>
            <div class="payment-option" onclick="selectPaymentMethod(this, 'Transfer Mandiri', '${tx.nik}')">
              <i class="ti ti-building-bank"></i>
              <span>Mandiri</span>
            </div>
            <div class="payment-option" onclick="selectPaymentMethod(this, 'Kartu Kredit', '${tx.nik}')">
              <i class="ti ti-credit-card"></i>
              <span>Kartu Kredit</span>
            </div>
          </div>
          
          <!-- Dynamic payment info area -->
          <div id="payment-details-area" style="margin-top: 15px; display: none;"></div>

          <button class="btn btn-p full-width" style="margin-top: 15px;" id="btn-submit-payment" onclick="processPatientPayment('${tx.nik}')">
            <i class="ti ti-shield-check"></i> Bayar Sekarang
          </button>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="grid-main">
        <div>
          <div class="card">
            <div class="card-hdr">
              <span class="card-title"><i class="ti ti-wallet" style="color:var(--teal)"></i> Tagihan Aktif Anda</span>
              <span class="badge-status unpaid">Belum Dibayar</span>
            </div>
            
            <div class="receipt-body" style="margin-bottom: 20px;">
              <div class="receipt-row">
                <span class="receipt-label">Nama Pasien</span>
                <span class="receipt-value">${tx.name}</span>
              </div>
              <div class="receipt-row">
                <span class="receipt-label">Poli Pemeriksaan</span>
                <span class="receipt-value">${tx.poli}</span>
              </div>
              <div class="receipt-row">
                <span class="receipt-label">Penjamin</span>
                <span class="receipt-value">${tx.penjamin || 'Umum / Mandiri'}</span>
              </div>
              
              <div style="border-top: 1px solid var(--border); margin: 10px 0;"></div>
              
              <div class="receipt-row">
                <span class="receipt-label">Biaya Konsultasi</span>
                <span class="receipt-value">${formatRupiah(tx.consultationFee)}</span>
              </div>
              <div class="receipt-row">
                <span class="receipt-label">Biaya Administrasi</span>
                <span class="receipt-value">${formatRupiah(tx.adminFee)}</span>
              </div>
              <div class="receipt-row">
                <span class="receipt-label">Biaya Obat & Farmasi</span>
                <span class="receipt-value">${formatRupiah(tx.medicationFee)}</span>
              </div>
              ${prescription ? `<div style="font-size:11px; color:var(--teal); margin-top:-6px; font-style:italic;">*Terintegrasi: ${prescription.namaObat}</div>` : ''}
              
              ${coverageLabel ? `
              <div class="receipt-row" style="color:var(--teal); font-weight:600; margin-top: 6px;">
                <span class="receipt-label">${coverageLabel}</span>
                <span class="receipt-value">-${formatRupiah(coverageVal)}</span>
              </div>
              ` : ''}
              
              <div style="border-top: 1px dashed var(--border); margin: 10px 0;"></div>
              
              <div class="receipt-row total-row">
                <span class="receipt-label">Total Pembayaran Pasien</span>
                <span class="receipt-value total-val">${formatRupiah(finalTotal)}</span>
              </div>
            </div>
          </div>
        </div>

        <div>
          ${paymentSectionHtml}
        </div>
      </div>
    `;
    activePaymentMethod = '';
  } else if (tx.status === 'Menunggu Verifikasi') {
    container.innerHTML = `
      <div class="receipt-wrapper">
        <div class="card" style="text-align: center; border-bottom: 4px solid var(--blue);">
          <i class="ti ti-clock-hour-4" style="font-size: 52px; color: var(--blue); margin-bottom: 14px; display: block;"></i>
          <h3 style="margin: 0 0 8px 0; color: var(--text);">Pembayaran Sedang Diverifikasi</h3>
          <p style="font-size: 13px; color: var(--muted); margin: 0 0 20px 0;">Staf klinik sedang memeriksa pembayaran Anda via <strong>${tx.paymentMethod}</strong>. Mohon tunggu sejenak atau konfirmasi ke loket administrasi.</p>
          
          <div class="receipt-body" style="text-align: left; background: var(--bg); padding: 18px; border-radius: 18px;">
            <div class="receipt-row">
              <span class="receipt-label">No. Transaksi</span>
              <span class="receipt-value" style="font-family: monospace;">TX-${tx.nik.slice(-6).toUpperCase()}</span>
            </div>
            <div class="receipt-row">
              <span class="receipt-label">Metode Pembayaran</span>
              <span class="receipt-value">${tx.paymentMethod}</span>
            </div>
            <div class="receipt-row">
              <span class="receipt-label">Total Nominal</span>
              <span class="receipt-value" style="color:var(--blue);">${formatRupiah(tx.total)}</span>
            </div>
          </div>
          
          <button class="btn btn-ghost full-width" style="margin-top: 20px;" onclick="refreshPatientStatus('${tx.nik}')">
            <i class="ti ti-refresh"></i> Refresh Status
          </button>
        </div>
      </div>
    `;
  } else if (tx.status === 'Lunas') {
    const formattedDate = new Date(tx.date).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const patientsStored = localStorage.getItem('klinikonline_patients');
    const patientsList = patientsStored ? JSON.parse(patientsStored) : {};
    const patient = patientsList[nik] || {};
    const qNum = patient.queueNumber || 'A-001';
    const qPoli = patient.poli || tx.poli || 'Poli Umum';
    
    const poliDoctorMap = {
      'Poli Umum': 'dr. Rizky, Sp.PD',
      'Poli Saraf': 'dr. Dian P., Sp.S',
      'Poli Gigi': 'dr. Budi Kusuma, Sp.BM',
      'Poli Jiwa': 'dr. Haryo K., Sp.KJ',
      'Poli Anak': 'dr. Indah S., Sp.A',
      'Poli THT': 'dr. Hendra S., Sp.THT-KL',
      'Poli Vaksinasi': 'dr. Rini A.',
      'Telekonsultasi': 'dr. Rizky, Sp.PD',
      'Poli Kandungan': 'dr. Ayu P., Sp.OG'
    };
    const qDoc = poliDoctorMap[qPoli] || 'dr. Rizky, Sp.PD';

    container.innerHTML = `
      <div class="grid-main" style="margin-top: 10px;">
        <!-- Kiri: Kwitansi Pembayaran -->
        <div class="receipt-wrapper" style="margin: 0; padding: 0; max-width: 100%;">
          <div class="receipt-card" style="margin: 0; max-width: 100%;">
            <div class="stamp-lunas">Lunas</div>
            
            <div class="receipt-header">
              <div class="receipt-logo"><i class="ti ti-heart-handshake"></i></div>
              <h3 class="receipt-title">Kwitansi Klinik</h3>
              <p class="receipt-sub">KlinikOnline Medical Hub</p>
            </div>
            
            <div class="receipt-body">
              <div class="receipt-row">
                <span class="receipt-label">No. Resi / Transaksi</span>
                <span class="receipt-value" style="font-family: monospace; font-size:14px;">TX-${tx.nik.slice(-6).toUpperCase()}</span>
              </div>
              <div class="receipt-row">
                <span class="receipt-label">Tanggal Pelunasan</span>
                <span class="receipt-value">${formattedDate}</span>
              </div>
              <div class="receipt-row">
                <span class="receipt-label">Nama Pasien</span>
                <span class="receipt-value">${tx.name}</span>
              </div>
              <div class="receipt-row">
                <span class="receipt-label">Poli & Dokter</span>
                <span class="receipt-value">${tx.poli}</span>
              </div>
              <div class="receipt-row">
                <span class="receipt-label">Penjamin</span>
                <span class="receipt-value">${tx.penjamin || 'Umum / Mandiri'}</span>
              </div>
              
              <div style="border-top: 1px solid var(--border); margin: 8px 0;"></div>
              
              <div class="receipt-row">
                <span class="receipt-label">Biaya Medis & Konsultasi</span>
                <span class="receipt-value">${formatRupiah(tx.consultationFee)}</span>
              </div>
              <div class="receipt-row">
                <span class="receipt-label">Biaya Administrasi</span>
                <span class="receipt-value">${formatRupiah(tx.adminFee)}</span>
              </div>
              <div class="receipt-row">
                <span class="receipt-label">Biaya Obat & Farmasi</span>
                <span class="receipt-value">${formatRupiah(tx.medicationFee)}</span>
              </div>
              
              ${coverageLabel ? `
              <div class="receipt-row" style="color:var(--teal); font-weight:600; margin-top: 6px;">
                <span class="receipt-label">${coverageLabel}</span>
                <span class="receipt-value">-${formatRupiah(coverageVal)}</span>
              </div>
              ` : ''}
              
              <div style="border-top: 1px dashed var(--border); margin: 8px 0;"></div>
              
              <div class="receipt-row total-row">
                <span class="receipt-label">Total Pembayaran Pasien</span>
                <span class="receipt-value total-val">${formatRupiah(finalTotal)}</span>
              </div>
              
              <div class="receipt-row" style="margin-top: 10px;">
                <span class="receipt-label">Metode Pembayaran</span>
                <span class="receipt-value"><i class="ti ti-shield-check" style="color:var(--teal)"></i> ${(tx.penjamin === 'BPJS Kesehatan' || tx.penjamin === 'Asuransi Perusahaan') ? tx.penjamin : (tx.paymentMethod || 'Tunai')}</span>
              </div>
            </div>
            
            <div class="receipt-barcode">
              <div class="receipt-barcode-lines"></div>
              <span class="receipt-barcode-text">TX${tx.nik}</span>
            </div>

            <div style="margin-top: 24px; text-align: center;">
              <button class="btn btn-ghost" onclick="window.print()">
                <i class="ti ti-printer"></i> Cetak Kwitansi
              </button>
            </div>
          </div>
        </div>

        <!-- Kanan: Informasi Antrian Aktif -->
        <div>
          <div class="card" style="border: 2px solid var(--teal); background: var(--tl); height: 100%; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 40px 24px; text-align: center; border-radius: 24px;">
            <div style="background: var(--teal); color: #fff; width: 64px; height: 64px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-bottom: 20px; font-size: 28px; box-shadow: 0 4px 12px rgba(20, 184, 166, 0.25);">
              <i class="ti ti-ticket"></i>
            </div>
            <h3 style="margin: 0 0 6px 0; color: var(--text); font-size: 18px; font-weight: 700;">Nomor Antrian Aktif</h3>
            <p style="font-size: 13px; color: var(--muted); margin: 0 0 24px 0; line-height: 1.5; max-width: 280px;">Pembayaran berhasil diverifikasi! Nomor antrian Anda kini telah aktif. Silakan menuju ke klinik.</p>
            
            <div class="big-number" style="font-size: 68px; font-weight: 850; color: var(--teal); line-height: 1; letter-spacing: -2px; margin-bottom: 20px; font-family: monospace;">${qNum}</div>
            
            <div style="background: var(--surface); border: 1px solid var(--border); padding: 16px 24px; border-radius: 18px; width: 100%; max-width: 280px; margin-bottom: 24px; box-shadow: 0 4px 10px rgba(0,0,0,0.02);">
              <div style="font-weight: 700; color: var(--text); font-size: 15px; margin-bottom: 6px;">${qPoli}</div>
              <div style="color: var(--muted); font-size: 13px; font-weight: 500;">${qDoc}</div>
            </div>
            
            <span class="pill pill-teal" style="font-weight: 700; padding: 8px 20px; font-size: 12px; border-radius: 12px;">MENUNGGU ANTRIAN</span>
          </div>
        </div>
      </div>
    `;
  }
}

let staffKasirFilter = 'all';

function renderStaffKasir() {
  const container = document.getElementById('staff-kasir-container');
  if (!container) return;

  fetch(`../finpro_backend/get_antrian.php?t=${Date.now()}`)
    .then(response => response.json())
    .then(patients => {
      const storedTx = localStorage.getItem('klinikonline_transactions') || '{}';
      const transactions = JSON.parse(storedTx);
      let updated = false;

      patients.forEach(p => {
        if (p.status_pembayaran) {
          if (!transactions[p.nik] || transactions[p.nik].status !== p.status_pembayaran) {
            let fee = 50000;
            if (['Poli Kandungan', 'Poli Anak', 'Poli Jantung', 'Poli Saraf', 'Poli Jiwa', 'Poli THT'].includes(p.poli_tujuan)) {
              fee = 150000;
            } else if (['Poli Gigi', 'Poli Vaksinasi'].includes(p.poli_tujuan)) {
              fee = 75000;
            }
            
            const isAuto = (p.penjamin === 'BPJS Kesehatan' || p.penjamin === 'Asuransi Perusahaan');
            transactions[p.nik] = {
              nik: p.nik,
              name: p.nama,
              poli: p.poli_tujuan || 'Poli Umum',
              penjamin: p.penjamin || 'Umum / Mandiri',
              consultationFee: fee,
              adminFee: 10000,
              medicationFee: 0,
              total: fee + 10000,
              status: p.status_pembayaran,
              paymentMethod: isAuto ? p.penjamin : (p.metode_pembayaran || ''),
              date: p.created_at || new Date().toISOString()
            };
            updated = true;
          }
        }
      });

      if (updated) {
        localStorage.setItem('klinikonline_transactions', JSON.stringify(transactions));
      }

      container.innerHTML = `
        <div class="card">
          <div class="card-hdr">
            <span class="card-title"><i class="ti ti-cash-register" style="color:var(--teal)"></i> Keuangan & Kasir Klinik</span>
            <div style="display:flex; gap:10px;">
              <input type="search" id="kasir-search" placeholder="Cari nama atau NIK..." style="width:200px; padding:8px 12px; font-size:12px; border-radius:12px;" oninput="filterStaffKasirList()">
              <select id="kasir-status-filter" style="width:180px; padding:8px 12px; font-size:12px; border-radius:12px; background:var(--surface); color:var(--text); border:1px solid var(--border);" onchange="changeStaffKasirFilter(this.value)">
                <option value="all">Semua Status</option>
                <option value="Menunggu Pembayaran">Menunggu Pembayaran</option>
                <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                <option value="Lunas">Lunas</option>
              </select>
            </div>
          </div>
          
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>No. Transaksi</th>
                  <th>Nama Pasien</th>
                  <th>Poli Pemeriksaan</th>
                  <th>Total Tagihan</th>
                  <th>Metode</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody id="kasir-table-body">
                <!-- Dinamis via filterStaffKasirList -->
              </tbody>
            </table>
          </div>
        </div>
      `;

      filterStaffKasirList();
    })
    .catch(err => {
      console.error('Error syncing staff transactions from DB:', err);
      container.innerHTML = `
        <div class="card">
          <div class="card-hdr">
            <span class="card-title"><i class="ti ti-cash-register" style="color:var(--teal)"></i> Keuangan & Kasir Klinik</span>
            <div style="display:flex; gap:10px;">
              <input type="search" id="kasir-search" placeholder="Cari nama atau NIK..." style="width:200px; padding:8px 12px; font-size:12px; border-radius:12px;" oninput="filterStaffKasirList()">
              <select id="kasir-status-filter" style="width:180px; padding:8px 12px; font-size:12px; border-radius:12px; background:var(--surface); color:var(--text); border:1px solid var(--border);" onchange="changeStaffKasirFilter(this.value)">
                <option value="all">Semua Status</option>
                <option value="Menunggu Pembayaran">Menunggu Pembayaran</option>
                <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                <option value="Lunas">Lunas</option>
              </select>
            </div>
          </div>
          
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>No. Transaksi</th>
                  <th>Nama Pasien</th>
                  <th>Poli Pemeriksaan</th>
                  <th>Total Tagihan</th>
                  <th>Metode</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody id="kasir-table-body">
                <!-- Dinamis via filterStaffKasirList -->
              </tbody>
            </table>
          </div>
        </div>
      `;
      filterStaffKasirList();
    });
}

function changeStaffKasirFilter(filter) {
  staffKasirFilter = filter;
  filterStaffKasirList();
}

function filterStaffKasirList() {
  const searchQuery = (document.getElementById('kasir-search')?.value || '').toLowerCase();
  const tbody = document.getElementById('kasir-table-body');
  if (!tbody) return;

  const storedTx = localStorage.getItem('klinikonline_transactions');
  const transactions = storedTx ? JSON.parse(storedTx) : {};
  let txList = Object.values(transactions).sort((a, b) => new Date(b.date) - new Date(a.date));

  // Filter search
  if (searchQuery) {
    txList = txList.filter(t => t.name.toLowerCase().includes(searchQuery) || t.nik.includes(searchQuery));
  }

  // Filter status
  if (staffKasirFilter !== 'all') {
    txList = txList.filter(t => t.status === staffKasirFilter);
  }

  tbody.innerHTML = '';

  if (txList.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="color:var(--muted); text-align:center; padding:20px;">Tidak ada transaksi ditemukan.</td></tr>';
    return;
  }

  const formatRupiah = (val) => {
    return 'Rp ' + val.toLocaleString('id-ID');
  };

  txList.forEach(t => {
    let statusLabel = '';
    let actionButtons = '';

    if (t.status === 'Menunggu Pembayaran') {
      statusLabel = '<span class="badge-status unpaid">Menunggu Bayar</span>';
      actionButtons = `
        <button class="btn" style="padding:6px 12px; font-size:12px;" onclick="staffVerifyPayment('${t.nik}', 'Tunai Kasir')">
          <i class="ti ti-cash"></i> Terima Tunai
        </button>
      `;
    } else if (t.status === 'Menunggu Verifikasi') {
      statusLabel = '<span class="badge-status verifying">Verifikasi</span>';
      actionButtons = `
        <button class="btn btn-p" style="padding:6px 12px; font-size:12px;" onclick="staffVerifyPayment('${t.nik}', '${t.paymentMethod}')">
          <i class="ti ti-check"></i> Setujui
        </button>
      `;
    } else if (t.status === 'Lunas') {
      statusLabel = '<span class="badge-status paid">Lunas</span>';
      actionButtons = `
        <button class="btn btn-ghost" style="padding:6px 12px; font-size:12px;" onclick="alert('Kwitansi TX-${t.nik.slice(-6).toUpperCase()} siap diprint secara fisik.')">
          <i class="ti ti-printer"></i> Cetak
        </button>
      `;
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong style="font-family:monospace;">TX-${t.nik.slice(-6).toUpperCase()}</strong></td>
      <td>
        <div><strong>${t.name}</strong></div>
        <div style="font-size:11px; color:var(--muted)">NIK: ${t.nik}</div>
      </td>
      <td>${t.poli}</td>
      <td><strong>${formatRupiah(t.total)}</strong></td>
      <td>${(t.penjamin === 'BPJS Kesehatan' || t.penjamin === 'Asuransi Perusahaan') ? t.penjamin : (t.paymentMethod || '-')}</td>
      <td>${statusLabel}</td>
      <td>
        <div style="display:flex; gap:6px;">
          ${actionButtons}
          <button class="btn btn-ghost" style="padding:6px 12px; font-size:12px;" onclick="viewKasirInvoiceDetail('${t.nik}')">
            Detail
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function staffVerifyPayment(nik, method) {
  let dataForm = new FormData();
  dataForm.append('nik', nik);
  dataForm.append('method', method);
  dataForm.append('status', 'Lunas');

  fetch('../finpro_backend/proses_kasir.php', {
    method: 'POST',
    body: dataForm
  })
  .then(response => response.json())
  .then(data => {
    if (data.status === 'success') {
      alert('Transaksi berhasil diverifikasi sebagai LUNAS!');
      
      // Update local storage status to Lunas
      const stored = localStorage.getItem('klinikonline_transactions');
      if (stored) {
        const transactions = JSON.parse(stored);
        if (transactions[nik]) {
          transactions[nik].status = 'Lunas';
          transactions[nik].paymentMethod = method;
          transactions[nik].date = new Date().toISOString();
          localStorage.setItem('klinikonline_transactions', JSON.stringify(transactions));
        }
      }
      
      renderStaffKasir(); // Reload tabel kasir
    } else {
      alert('Gagal verifikasi kasir: ' + data.message);
    }
  })
  .catch(err => console.error('Error memproses kasir:', err));
}

function viewKasirInvoiceDetail(nik) {
  const stored = localStorage.getItem('klinikonline_transactions');
  if (!stored) return;
  const transactions = JSON.parse(stored);
  const t = transactions[nik];
  if (!t) return;

  const formatRupiah = (val) => {
    return 'Rp ' + val.toLocaleString('id-ID');
  };

  alert(
    `RINCIAN TRANSAKSI TX-${nik.slice(-6).toUpperCase()}\n` +
    `----------------------------------------\n` +
    `Nama: ${t.name}\n` +
    `Poli: ${t.poli}\n` +
    `Status: ${t.status}\n` +
    `----------------------------------------\n` +
    `Konsultasi: ${formatRupiah(t.consultationFee)}\n` +
    `Administrasi: ${formatRupiah(t.adminFee)}\n` +
    `Obat/Farmasi: ${formatRupiah(t.medicationFee)}\n` +
    `----------------------------------------\n` +
    `TOTAL TAGIHAN: ${formatRupiah(t.total)}\n` +
    `Metode Bayar: ${t.paymentMethod || '-'}`
  );
}

/* Dark/Light Mode Theme Functions */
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

function setupGlobalSearch() {
  const globalSearch = document.getElementById('global-search-input');
  if (!globalSearch) return;

  globalSearch.addEventListener('input', function(e) {
    const query = e.target.value.toLowerCase();
    
    // 1. Filter Rekam Medis (Medical Records) if in that section
    const recordsFilterInput = document.getElementById('records-filter');
    if (recordsFilterInput) {
      recordsFilterInput.value = e.target.value;
      renderRecordsList();
    }

    // 2. Filter Kasir & Billing if in that section
    const kasirSearchInput = document.getElementById('kasir-search');
    if (kasirSearchInput) {
      kasirSearchInput.value = e.target.value;
      filterStaffKasirList();
    }

    // 3. Filter Alur Antrian Board & Table if in that section
    const sectionAntrian = document.getElementById('staff-antrian');
    if (sectionAntrian && sectionAntrian.classList.contains('active')) {
      // Filter the Board Antrian cards
      document.querySelectorAll('.antrian-card').forEach(card => {
        const title = card.querySelector('.item-title')?.textContent.toLowerCase() || '';
        const meta = card.querySelector('.card-meta')?.textContent.toLowerCase() || '';
        const nik = card.dataset.nik || '';
        if (title.includes(query) || meta.includes(query) || nik.includes(query)) {
          card.style.display = '';
        } else {
          card.style.display = 'none';
        }
      });

      // Filter the Tabel Alur Antrian rows
      const tbody = document.getElementById('staff-antrian-body');
      if (tbody) {
        tbody.querySelectorAll('tr').forEach(row => {
          const text = row.textContent.toLowerCase();
          if (text.includes(query)) {
            row.style.display = '';
          } else {
            row.style.display = 'none';
          }
        });
      }
    }

    // 4. Filter Dashboard Antrian Aktif if on Dashboard
    const sectionDash = document.getElementById('staff-dash');
    if (sectionDash && sectionDash.classList.contains('active')) {
      const listCard = document.getElementById('staff-queue-active');
      if (listCard) {
        listCard.querySelectorAll('.list-item').forEach(item => {
          const text = item.textContent.toLowerCase();
          if (text.includes(query)) {
            item.style.display = '';
          } else {
            item.style.display = 'none';
          }
        });
      }
    }

    // 5. Filter Doctor list if in Doctor section
    const doctorSearchInput = document.getElementById('staff-dokter-search');
    if (doctorSearchInput) {
      doctorSearchInput.value = e.target.value;
      filterStaffDokterList();
    }
  });
}

// Auto-run theme initialization and search setup when JS loads
initTheme();
setupGlobalSearch();

// Fungsi iki sing mbok deleh neng paling ngisor mau
function simpanPasienKeDatabase(nik, nama, umur, keluhan, poli) {
    let dataForm = new FormData();
    dataForm.append('nik', nik);
    dataForm.append('name', nama);
    dataForm.append('age', umur);
    dataForm.append('keluhan', keluhan);
    dataForm.append('poli', poli);

    // PASTEKNO PATH-E WIS BENER MASUK FOLDER BACKEND
    fetch('../finpro_backend/daftar_pasien.php', {
        method: 'POST',
        body: dataForm
    })
    .then(response => response.json())
    .then(data => {
        if (data.status === 'success') {
            alert('Nomer antrian anda: ' + data.queue_number);
            window.location.reload(); 
        } else {
            alert('PHP Gagal menginput: ' + data.message);
        }
    })
    .catch(err => {
        console.error('Error Jaringan:', err);
        alert('Gagal konek ke PHP, Cek konsol browser.');
    });
}