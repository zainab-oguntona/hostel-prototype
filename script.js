// ─────────────────────────────────────────
//  DATA STORE (simulates DB + Supabase RT)
// ─────────────────────────────────────────

const PRICES = { 3: 95000, 4: 75000 }; // Naira per bed

const rooms = [
  { id: 'A101', name: 'Room A101', block: 'Block A (Zion Hall)', floor: '1st Floor', type: 3, capacity: 3, occupied: 1 },
  { id: 'A102', name: 'Room A102', block: 'Block A (Zion Hall)', floor: '1st Floor', type: 3, capacity: 3, occupied: 0 },
  { id: 'A201', name: 'Room A201', block: 'Block A (Zion Hall)', floor: '2nd Floor', type: 3, capacity: 3, occupied: 3 },
  { id: 'A202', name: 'Room A202', block: 'Block A (Zion Hall)', floor: '2nd Floor', type: 3, capacity: 3, occupied: 2 },
  { id: 'B101', name: 'Room B101', block: 'Block B (Grace Hall)', floor: '1st Floor', type: 4, capacity: 4, occupied: 2 },
  { id: 'B102', name: 'Room B102', block: 'Block B (Grace Hall)', floor: '1st Floor', type: 4, capacity: 4, occupied: 4 },
  { id: 'B201', name: 'Room B201', block: 'Block B (Grace Hall)', floor: '2nd Floor', type: 4, capacity: 4, occupied: 1 },
  { id: 'B202', name: 'Room B202', block: 'Block B (Grace Hall)', floor: '2nd Floor', type: 4, capacity: 4, occupied: 0 },
  { id: 'C101', name: 'Room C101', block: 'Block C (Faith Hall)', floor: '1st Floor', type: 3, capacity: 3, occupied: 2 },
  { id: 'C102', name: 'Room C102', block: 'Block C (Faith Hall)', floor: '1st Floor', type: 4, capacity: 4, occupied: 3 },
  { id: 'C201', name: 'Room C201', block: 'Block C (Faith Hall)', floor: '2nd Floor', type: 3, capacity: 3, occupied: 0 },
  { id: 'C202', name: 'Room C202', block: 'Block C (Faith Hall)', floor: '2nd Floor', type: 4, capacity: 4, occupied: 2 },
];

// bookings storage (demo: in-memory)
let bookings = [
  { ref: 'UH-2024-001', name: 'Adaeze Nwosu', reg: 'CSC/2021/045', room: 'B101', roomId: 'B101', dept: 'Computer Science', level: '400', phone: '08012345678', amount: 75000, status: 'paid', date: '2024-10-01' },
  { ref: 'UH-2024-002', name: 'Emeka Obi', reg: 'EEE/2022/012', room: 'A101', roomId: 'A101', dept: 'Electrical Engineering', level: '300', phone: '08098765432', amount: 95000, status: 'paid', date: '2024-10-02' },
  { ref: 'UH-2024-003', name: 'Ngozi Adeleke', reg: 'LAW/2020/088', room: 'C102', roomId: 'C102', dept: 'Law', level: '500', phone: '08055566677', amount: 75000, status: 'pending', date: '2024-10-03' },
];

let currentBookingData = {};
let currentFilter = 'all';
let adminLoggedIn = false;

// ─────────────────────────────────────────
//  FORMAT HELPERS
// ─────────────────────────────────────────
const fmt = n => '₦' + Number(n).toLocaleString('en-NG');
const genRef = () => 'UH-' + Date.now().toString().slice(-6);
const today = () => new Date().toLocaleDateString('en-NG');

// ─────────────────────────────────────────
//  RENDER ROOMS
// ─────────────────────────────────────────
function getRoomData(id) { return rooms.find(r => r.id === id); }

function renderRooms() {
  const grid = document.getElementById('roomsGrid');
  let filtered = rooms.filter(r => {
    if (currentFilter === '3') return r.type === 3;
    if (currentFilter === '4') return r.type === 4;
    if (currentFilter === 'available') return r.occupied < r.capacity;
    return true;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">
      <div class="empty-state-icon">🔍</div>
      <h3>No rooms found</h3>
      <p>Try changing your filter.</p>
    </div>`;
    return;
  }

  grid.innerHTML = filtered.map(r => {
    const avail = r.capacity - r.occupied;
    const pct = (r.occupied / r.capacity) * 100;
    const isFull = avail === 0;
    const price = PRICES[r.type];

    const fillClass = pct >= 100 ? 'full' : pct >= 67 ? 'near-full' : '';
    const leftClass = avail === 0 ? 'danger' : avail === 1 ? 'warn' : '';
    const leftText = avail === 0 ? 'FULL' : `${avail} bed${avail > 1 ? 's' : ''} left`;

    const beds = Array.from({ length: r.capacity }, (_, i) =>
      `<div class="bed-slot ${i < r.occupied ? 'occupied' : 'available'}" title="${i < r.occupied ? 'Occupied' : 'Available'}">
        ${i < r.occupied ? '🔴' : '🟢'}
      </div>`
    ).join('');

    return `<div class="room-card ${isFull ? 'is-full' : ''}" id="card-${r.id}">
      <div class="room-card-header">
        <div class="room-number">${r.name}</div>
        <div class="room-type-tag">Room of ${r.type}</div>
        ${isFull ? '<div class="room-full-overlay">FULL</div>' : `<div class="room-available-badge">${avail} left</div>`}
      </div>
      <div class="room-card-body">
        <div class="room-info-row">
          <div class="info-item"><span class="info-label">Block</span><span class="info-value" style="font-size:0.8rem">${r.block}</span></div>
          <div class="info-item" style="text-align:right"><span class="info-label">Floor</span><span class="info-value">${r.floor}</span></div>
        </div>
        <div class="beds-visual">${beds}</div>
        <div class="progress-bar-wrap">
          <div class="progress-bar-fill ${fillClass}" style="width:${pct}%"></div>
        </div>
        <div class="beds-label">
          <span>${r.occupied}/${r.capacity} occupied</span>
          <span class="beds-left-strong ${leftClass}">${leftText}</span>
        </div>
        <div class="room-price">${fmt(price)} <span>/ bed / session</span></div>
        <button class="btn-book ${!isFull ? 'gold' : ''}" ${isFull ? 'disabled' : ''} onclick="openBookingModal('${r.id}')">
          ${isFull ? '🚫 Room Full' : '🛏 Book This Room'}
        </button>
      </div>
    </div>`;
  }).join('');

  updateHeroStats();
}

function updateHeroStats() {
  const available = rooms.filter(r => r.occupied < r.capacity).length;
  const placed = bookings.filter(b => b.status === 'paid').length;
  document.getElementById('heroAvailableRooms').textContent = available;
  document.getElementById('heroStudents').textContent = placed;
}

// ─────────────────────────────────────────
//  FILTER
// ─────────────────────────────────────────
function filterRooms(type, btn) {
  currentFilter = type;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderRooms();
}

// ─────────────────────────────────────────
//  BOOKING MODAL
// ─────────────────────────────────────────
function openBookingModal(roomId) {
  currentBookingData = { roomId };
  goToStep(1);
  openModal('bookingModal');
}

function openModal(id) {
  document.getElementById(id).classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  document.body.style.overflow = '';
}

function goToStep(n) {
  document.querySelectorAll('.modal-step').forEach(s => s.classList.remove('active'));
  document.getElementById('step' + n).classList.add('active');
  currentBookingData.step = n;
}

function proceedStep1() {
  const reg = document.getElementById('regNumInput').value.trim().toUpperCase();
  const errEl = document.getElementById('regNumError');

  if (!reg || reg.length < 5) {
    errEl.textContent = 'Please enter a valid matriculation number.';
    errEl.classList.add('show');
    document.getElementById('regNumInput').classList.add('error');
    return;
  }

  // Check for existing booking
  const existing = bookings.find(b => b.reg === reg && b.status === 'paid');
  if (existing) {
    errEl.textContent = `Active booking found: ${existing.room}. Each student can only book once.`;
    errEl.classList.add('show');
    document.getElementById('regNumInput').classList.add('error');
    return;
  }

  errEl.classList.remove('show');
  document.getElementById('regNumInput').classList.remove('error');

  const room = getRoomData(currentBookingData.roomId);
  currentBookingData.reg = reg;

  // Recheck room still available
  if (room.occupied >= room.capacity) {
    showToast('⚠️ This room just filled up!', 'warning');
    closeModal('bookingModal');
    renderRooms();
    return;
  }

  document.getElementById('chipRoomName').textContent = `${room.name} — ${room.block}`;
  document.getElementById('chipRoomPrice').textContent = fmt(PRICES[room.type]);
  goToStep(2);
}

function proceedStep2() {
  const name = document.getElementById('studentName').value.trim();
  const dept = document.getElementById('studentDept').value;
  const level = document.getElementById('studentLevel').value;
  const phone = document.getElementById('studentPhone').value.trim();

  let valid = true;

  const check = (val, id, msg) => {
    const el = document.getElementById(id);
    if (!val) { el.textContent = msg; el.classList.add('show'); valid = false; }
    else el.classList.remove('show');
  };

  check(name, 'nameError', 'Please enter your full name.');
  check(dept, 'deptError', 'Please select your department.');
  check(level, 'levelError', 'Please select your level.');

  const phoneErr = document.getElementById('phoneError');
  if (!phone || !/^0[789][01]\d{8}$/.test(phone)) {
    phoneErr.classList.add('show');
    valid = false;
  } else phoneErr.classList.remove('show');

  if (!valid) return;

  currentBookingData = { ...currentBookingData, name, dept, level, phone };

  const room = getRoomData(currentBookingData.roomId);
  const price = PRICES[room.type];

  document.getElementById('psStuName').textContent = name;
  document.getElementById('psRegNum').textContent = currentBookingData.reg;
  document.getElementById('psRoom').textContent = room.name + ' — ' + room.block;
  document.getElementById('psType').textContent = `Room of ${room.type}`;
  document.getElementById('psAmount').textContent = fmt(price);

  goToStep(3);
}

function initiatePayment() {
  const room = getRoomData(currentBookingData.roomId);

  // Final race-condition check
  if (room.occupied >= room.capacity) {
    showToast('🚫 Room just filled up while you were booking!', 'error');
    closeModal('bookingModal');
    renderRooms();
    return;
  }

  const btn = document.getElementById('payNowBtn');
  btn.innerHTML = '<span class="spinner"></span>Connecting to Paystack…';
  btn.disabled = true;

  // Simulate Paystack payment flow
  setTimeout(() => {
    btn.innerHTML = '<span class="spinner"></span>Processing payment…';
    setTimeout(() => {
      // Simulate successful payment
      const ref = genRef();
      const price = PRICES[room.type];

      // Confirm booking
      room.occupied++;
      const booking = {
        ref,
        name: currentBookingData.name,
        reg: currentBookingData.reg,
        room: room.name,
        roomId: room.id,
        dept: currentBookingData.dept,
        level: currentBookingData.level,
        phone: currentBookingData.phone,
        amount: price,
        status: 'paid',
        date: today(),
      };
      bookings.unshift(booking);

      // Update receipt
      document.getElementById('rcRef').textContent = ref;
      document.getElementById('rcName').textContent = currentBookingData.name;
      document.getElementById('rcReg').textContent = currentBookingData.reg;
      document.getElementById('rcRoom').textContent = room.name;
      document.getElementById('rcFloor').textContent = room.floor + ' · ' + room.block;
      document.getElementById('rcAmount').textContent = fmt(price);
      document.getElementById('rcDate').textContent = today();

      btn.innerHTML = 'Pay Now';
      btn.disabled = false;

      goToStep(4);

      // Simulate real-time update to all users
      simulateRealtimeUpdate(room.id);
      showToast('🎉 Booking confirmed! Room secured.', 'success');

    }, 2200);
  }, 1000);
}

function simulateRealtimeUpdate(roomId) {
  // Re-render rooms to reflect live update
  renderRooms();

  // Flash the updated room card
  setTimeout(() => {
    const card = document.getElementById('card-' + roomId);
    if (card) {
      card.style.outline = '3px solid var(--gold)';
      card.style.transition = 'outline 0.3s';
      setTimeout(() => { card.style.outline = ''; }, 2000);
    }
  }, 100);
}

function resetBookingFlow() {
  document.getElementById('regNumInput').value = '';
  document.getElementById('studentName').value = '';
  document.getElementById('studentDept').value = '';
  document.getElementById('studentLevel').value = '';
  document.getElementById('studentPhone').value = '';
  currentBookingData = {};
}

// ─────────────────────────────────────────
//  CHECK EXISTING BOOKING
// ─────────────────────────────────────────
function checkExistingBooking() {
  const reg = document.getElementById('checkRegInput').value.trim().toUpperCase();
  const resultEl = document.getElementById('checkResult');

  if (!reg) {
    showToast('Please enter a reg number.', 'warning');
    return;
  }

  const booking = bookings.find(b => b.reg === reg && b.status === 'paid');

  if (booking) {
    resultEl.className = 'check-result show has-booking';
    resultEl.innerHTML = `✅ <strong>Active booking found!</strong> Room: ${booking.room} | Ref: ${booking.ref}`;
    // Show modal with details
    setTimeout(() => openCheckModal(booking), 300);
  } else {
    resultEl.className = 'check-result show no-booking';
    resultEl.innerHTML = '🔍 No active booking found for this reg number. You can book a room below.';
  }
}

function openCheckBookingModal() {
  const reg = prompt('Enter your matriculation/registration number:');
  if (!reg) return;
  const booking = bookings.find(b => b.reg === reg.trim().toUpperCase() && b.status === 'paid');
  if (booking) {
    openCheckModal(booking);
  } else {
    showToast('No active booking found for: ' + reg.toUpperCase(), 'warning');
  }
}

function openCheckModal(booking) {
  const room = getRoomData(booking.roomId);
  document.getElementById('checkReceiptCard').innerHTML = `
    <div class="receipt-row"><span class="receipt-key">Reference</span><span class="receipt-val receipt-ref">${booking.ref}</span></div>
    <div class="receipt-row"><span class="receipt-key">Student</span><span class="receipt-val">${booking.name}</span></div>
    <div class="receipt-row"><span class="receipt-key">Reg Number</span><span class="receipt-val">${booking.reg}</span></div>
    <div class="receipt-row"><span class="receipt-key">Room</span><span class="receipt-val">${booking.room}</span></div>
    <div class="receipt-row"><span class="receipt-key">Block/Floor</span><span class="receipt-val">${room ? room.block + ' · ' + room.floor : '—'}</span></div>
    <div class="receipt-row"><span class="receipt-key">Amount Paid</span><span class="receipt-val">${fmt(booking.amount)}</span></div>
    <div class="receipt-row"><span class="receipt-key">Date</span><span class="receipt-val">${booking.date}</span></div>
    <div class="receipt-row"><span class="receipt-key">Status</span><span class="receipt-val"><span class="status-badge status-paid">PAID ✓</span></span></div>
  `;
  openModal('checkModal');
}

// ─────────────────────────────────────────
//  PAGE NAV
// ─────────────────────────────────────────
function showPage(page) {
  document.querySelectorAll('.page-view').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.page-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.getElementById('tab-' + page).classList.add('active');

  if (page === 'admin' && adminLoggedIn) renderAdminDashboard();
}

// ─────────────────────────────────────────
//  ADMIN
// ─────────────────────────────────────────
function adminLogin() {
  const user = document.getElementById('adminUser').value.trim();
  const pass = document.getElementById('adminPass').value.trim();
  if (user === 'admin' && pass === 'admin123') {
    adminLoggedIn = true;
    document.getElementById('adminLogin').style.display = 'none';
    document.getElementById('adminDashboard').classList.add('visible');
    renderAdminDashboard();
    showToast('Welcome back, Admin!', 'success');
  } else {
    showToast('Invalid credentials. Try admin / admin123', 'error');
  }
}

function adminLogout() {
  adminLoggedIn = false;
  document.getElementById('adminLogin').style.display = '';
  document.getElementById('adminDashboard').classList.remove('visible');
  document.getElementById('adminUser').value = '';
  document.getElementById('adminPass').value = '';
}

function renderAdminDashboard() {
  const totalRooms = rooms.length;
  const availRooms = rooms.filter(r => r.occupied < r.capacity).length;
  const paidBookings = bookings.filter(b => b.status === 'paid');
  const totalRevenue = paidBookings.reduce((s, b) => s + b.amount, 0);
  const totalBeds = rooms.reduce((s, r) => s + r.capacity, 0);
  const occupiedBeds = rooms.reduce((s, r) => s + r.occupied, 0);
  const occupancyRate = Math.round((occupiedBeds / totalBeds) * 100);

  document.getElementById('adminStats').innerHTML = `
    <div class="stat-card"><div class="stat-card-label">Total Bookings</div><div class="stat-card-value">${bookings.length}</div></div>
    <div class="stat-card"><div class="stat-card-label">Confirmed</div><div class="stat-card-value green">${paidBookings.length}</div></div>
    <div class="stat-card"><div class="stat-card-label">Revenue</div><div class="stat-card-value gold">${fmt(totalRevenue)}</div></div>
    <div class="stat-card"><div class="stat-card-label">Occupancy Rate</div><div class="stat-card-value">${occupancyRate}%</div></div>
    <div class="stat-card"><div class="stat-card-label">Available Rooms</div><div class="stat-card-value">${availRooms}/${totalRooms}</div></div>
    <div class="stat-card"><div class="stat-card-label">Beds Filled</div><div class="stat-card-value">${occupiedBeds}/${totalBeds}</div></div>
  `;

  const tbody = document.getElementById('bookingsTableBody');
  if (bookings.length === 0) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;color:var(--muted);padding:32px;">No bookings yet.</td></tr>';
    return;
  }
  tbody.innerHTML = bookings.map((b, i) => `
    <tr>
      <td><strong>${b.ref}</strong></td>
      <td>${b.name}</td>
      <td>${b.reg}</td>
      <td>${b.room}</td>
      <td>${b.dept}</td>
      <td>${b.level}</td>
      <td>${fmt(b.amount)}</td>
      <td><span class="status-badge status-${b.status}">${b.status.toUpperCase()}</span></td>
      <td>${b.date}</td>
      <td>
        ${b.status !== 'paid' ? `<button class="action-btn" onclick="markPaid(${i})">✓ Mark Paid</button>` : ''}
        <button class="action-btn danger" onclick="cancelBooking(${i})">✕ Cancel</button>
      </td>
    </tr>
  `).join('');
}

function markPaid(idx) {
  const b = bookings[idx];
  if (b.status === 'paid') return;
  b.status = 'paid';
  const room = getRoomData(b.roomId);
  if (room && room.occupied < room.capacity) room.occupied++;
  renderAdminDashboard();
  renderRooms();
  showToast('Booking marked as paid.', 'success');
}

function cancelBooking(idx) {
  const b = bookings[idx];
  if (!confirm(`Cancel booking for ${b.name}?`)) return;
  if (b.status === 'paid') {
    const room = getRoomData(b.roomId);
    if (room && room.occupied > 0) room.occupied--;
  }
  bookings.splice(idx, 1);
  renderAdminDashboard();
  renderRooms();
  showToast('Booking cancelled.', 'warning');
}

function exportCSV() {
  const headers = ['Ref', 'Name', 'Reg Number', 'Room', 'Department', 'Level', 'Phone', 'Amount', 'Status', 'Date'];
  const rows = bookings.map(b =>
    [b.ref, b.name, b.reg, b.room, b.dept, b.level, b.phone, b.amount, b.status, b.date].join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'hostel_bookings.csv';
  a.click();
  showToast('CSV downloaded!', 'success');
}

// ─────────────────────────────────────────
//  TOAST
// ─────────────────────────────────────────
function showToast(msg, type = 'info') {
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span>${msg}`;
  container.appendChild(toast);
  requestAnimationFrame(() => { requestAnimationFrame(() => { toast.classList.add('show'); }); });
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

// ─────────────────────────────────────────
//  CLOSE MODAL ON OVERLAY CLICK
// ─────────────────────────────────────────
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeModal(overlay.id);
  });
});

// ─────────────────────────────────────────
//  SIMULATE REALTIME (another user books)
// ─────────────────────────────────────────
function simulateOtherUserBooking() {
  const available = rooms.filter(r => r.occupied < r.capacity);
  if (available.length === 0) return;
  const room = available[Math.floor(Math.random() * available.length)];
  room.occupied++;
  renderRooms();
  showToast(`🔴 Room ${room.id} just had a bed taken!`, 'info');
}
// Simulate another student booking every 25 seconds (demo)
setInterval(simulateOtherUserBooking, 25000);

// ─────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────
renderRooms();