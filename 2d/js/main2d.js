import {
  FORMAT_RP, FORMAT_RP_SHORT, FORMAT_CLOCK,
  DIFFICULTIES, PARTS, TOOLS, SHOP_UPGRADES, STAFF, STEP_META, RATING_QUOTES,
} from '../../js/data.js';
import {
  getSlotSummary, deleteSlot, loadSlot, saveGame, createNewGame, freshDailyStats,
  getDiff, getLevelInfo, getQueueCap, getPartPrice, addLedger, getNextDueInstallment,
  getDailyUtilityCost, getDailyWages, computeAcceptChance, spawnCustomer,
} from '../../js/state.js';
import { mountMinigameHD } from './minigames2d.js';
import { sound } from '../../js/audio.js';

const $ = (id) => document.getElementById(id);
const DEV_IMG = (id) => `./assets/dev_${id}.webp`;
const CHAR_IMG = (id) => `./assets/char_${id}.webp`;

let state = null;
let screen = 'title';
let timeSpeed = 1;
const speedBtnOptions = [1, 2, 0];
let speedIdx = 0;
let spawnTimer = 4.0;
let autosaveTimer = 0;
let activeJobId = null;
let cleanupMinigame = null;
let selectedSlotForNew = 1;
let selectedDifficulty = 'sedang';
let currentPosTab = 'buy';
let currentUpgTab = 'tools';
let lastFrameTime = performance.now();

// Atmospheric FX Canvas (floating sunbeam motes + heavy rain streaks + lightning)
const fxCanvas = $('hd-shop-fx');
const fxCtx = fxCanvas.getContext('2d');
const motes = Array.from({ length: 24 }, () => ({
  x: Math.random() * 0.45,
  y: 0.12 + Math.random() * 0.72,
  r: 1.5 + Math.random() * 2.5,
  vx: 0.012 + Math.random() * 0.016,
  vy: 0.008 + Math.random() * 0.014,
  phase: Math.random() * 6.28,
}));
const rain = Array.from({ length: 95 }, () => ({
  x: Math.random(),
  y: Math.random(),
  len: 18 + Math.random() * 18,
  spd: 0.85 + Math.random() * 0.55,
}));

function resizeFx() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  fxCanvas.width = Math.floor(window.innerWidth * dpr);
  fxCanvas.height = Math.floor(window.innerHeight * dpr);
  fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeFx);
resizeFx();

// Gentle pointer parallax on HD illustrated shop background
window.addEventListener('pointermove', (e) => {
  if (screen === 'workbench') return;
  const px = (e.clientX / window.innerWidth - 0.5) * -14;
  const py = (e.clientY / window.innerHeight - 0.5) * -10;
  $('hd-shop-bg').style.transform = `translate3d(${px}px, ${py}px, 0)`;
});

function drawShopFX(dt, now) {
  const W = window.innerWidth;
  const H = window.innerHeight;
  fxCtx.clearRect(0, 0, W, H);
  const mins = state ? state.minutes : 570;
  const isEvening = mins >= 1020;
  const isRaining = state?.eventToday === 'rain';
  const powerOut = state?.powerCutActive && !state?.powerCutFixed;

  // Atmospheric lighting grade
  const lightEl = $('hd-shop-lighting');
  lightEl.className = 'hd-shop-lighting ' + (
    powerOut ? 'powerout' : isRaining ? 'rain' : isEvening ? 'evening' : mins >= 840 ? 'afternoon' : 'morning'
  );

  // Floating warm dust motes in window sunbeams
  if (!isEvening && !isRaining && !powerOut) {
    fxCtx.fillStyle = 'rgba(255, 244, 198, 0.52)';
    for (const m of motes) {
      m.x += m.vx * dt * 0.35;
      m.y += m.vy * dt * 0.35;
      if (m.x > 0.56 || m.y > 0.88) { m.x = 0.04 + Math.random() * 0.16; m.y = 0.16 + Math.random() * 0.25; }
      const rx = m.x * W + Math.sin(now * 0.001 + m.phase) * 8;
      const ry = m.y * H;
      fxCtx.beginPath(); fxCtx.arc(rx, ry, m.r, 0, Math.PI * 2); fxCtx.fill();
    }
  }

  // Heavy rain streaks across left window & exterior
  if (isRaining) {
    fxCtx.strokeStyle = 'rgba(215, 238, 255, 0.58)';
    fxCtx.lineWidth = 1.6;
    for (const d of rain) {
      d.y += d.spd * dt * 1.45;
      d.x -= d.spd * dt * 0.25;
      if (d.y > 1.05) { d.y = -0.05; d.x = Math.random() * 1.25; }
      fxCtx.beginPath();
      fxCtx.moveTo(d.x * W, d.y * H);
      fxCtx.lineTo(d.x * W - 6, d.y * H + d.len);
      fxCtx.stroke();
    }
  }
}

// ============ UI HELPERS ============
function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = msg;
  $('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 2950);
}
function showModal(id) { $(id).classList.remove('hidden'); }
function hideModal(id) { $(id).classList.add('hidden'); }
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function anyBlockingModalOpen() {
  return ['customer-modal', 'handover-modal', 'pos-modal', 'upgrade-modal', 'ledger-modal', 'overtime-modal', 'eod-modal', 'pause-modal', 'help-modal', 'endgame-modal', 'new-game-modal']
    .some((id) => !$(id).classList.contains('hidden'));
}
function updateMuteLabels() {
  $('title-sound-label').textContent = sound.muted ? 'Mati' : 'Hidup';
  $('btn-mute').innerHTML = sound.muted
    ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
    : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
}

// ============ TITLE & SLOTS ============
function renderSaveSlots() {
  const box = $('save-slots');
  box.innerHTML = '';
  for (let i = 1; i <= 3; i++) {
    const sum = getSlotSummary(i);
    const card = document.createElement('div');
    card.className = 'slot-card';
    if (sum) {
      const diff = DIFFICULTIES[sum.difficulty] || DIFFICULTIES.sedang;
      card.innerHTML = `
        <div>
          <div class="slot-head"><span class="slot-num">Slot ${i}</span><span class="slot-diff-tag ${diff.tagClass}">${diff.name}</span></div>
          <h3 class="slot-title">${escapeHtml(sum.playerName)}</h3>
          <div class="slot-stats">Hari ${sum.day} &bull; Lv.${sum.level}<br/>Kas: ${FORMAT_RP(sum.cash)}<br/>Rep: ${Math.round(sum.rep)} &bull; Skor: ${sum.score}</div>
        </div>
        <div class="slot-btns">
          <button type="button" class="btn btn-primary btn-sm" style="flex:1" data-load="${i}">Lanjut</button>
          <button type="button" class="btn btn-danger-ghost btn-sm" data-del="${i}">&times;</button>
        </div>`;
    } else {
      card.innerHTML = `
        <div><div class="slot-head"><span class="slot-num">Slot ${i}</span></div><h3 class="slot-title">Kosong</h3><p class="slot-empty-text">Mulai kios baru warisan Bapak.</p></div>
        <div class="slot-btns"><button type="button" class="btn btn-amber btn-sm btn-block" data-new="${i}">+ Permainan Baru</button></div>`;
    }
    box.appendChild(card);
  }
  box.querySelectorAll('[data-load]').forEach((b) => b.onclick = () => { sound.click(); state = loadSlot(Number(b.dataset.load)); if (state) enterShop(); });
  box.querySelectorAll('[data-new]').forEach((b) => b.onclick = () => { sound.click(); selectedSlotForNew = Number(b.dataset.new); $('new-game-slot-num').textContent = String(selectedSlotForNew); renderDifficultyGrid(); showModal('new-game-modal'); });
  box.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { const idx = Number(b.dataset.del); if (confirm(`Hapus Slot ${idx}?`)) { deleteSlot(idx); renderSaveSlots(); } });
}

function renderDifficultyGrid() {
  const grid = $('difficulty-grid');
  grid.innerHTML = '';
  Object.values(DIFFICULTIES).forEach((d) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `diff-card ${selectedDifficulty === d.id ? 'selected' : ''}`;
    card.innerHTML = `<div class="slot-head"><h3>${d.name}</h3><span class="slot-diff-tag ${d.tagClass}">×${d.priceMult}</span></div><p>${d.desc}</p><div class="diff-stats"><span>Modal: ${FORMAT_RP(d.startCash)}</span><span>Stok part awal: ${Object.values(d.startParts).reduce((a, b) => a + b, 0)}</span></div>`;
    card.onclick = () => { sound.click(); selectedDifficulty = d.id; renderDifficultyGrid(); };
    grid.appendChild(card);
  });
}

function enterShop() {
  screen = 'shop';
  $('title-screen').classList.add('hidden');
  $('workbench-screen').classList.add('hidden');
  $('game-hud').classList.remove('hidden');
  $('queue-dock').classList.remove('hidden');
  $('hd-raka-standee').classList.remove('hidden');
  $('hd-raka-label').textContent = state.playerName || 'Mas Raka';
  $('hd-sign-sub').textContent = `BENGKEL ELEKTRONIK • ${(state.playerName || 'MAS RAKA').toUpperCase()}`;
  spawnTimer = 2.6;
  timeSpeed = 1;
  speedIdx = 0;
  if (state.eventToday === 'rain') sound.startRain(); else sound.stopRain();
  renderHUD();
  renderQueueDock();
  renderStaffStrip();
  renderEventBanner();
}

function returnToTitle() {
  if (state) saveGame(state);
  sound.stopRain();
  if (cleanupMinigame) { cleanupMinigame(); cleanupMinigame = null; }
  screen = 'title';
  state = null;
  ['game-hud', 'queue-dock', 'counter-callout', 'power-cut-banner', 'event-toast-card', 'workbench-screen', 'hd-raka-standee', 'hd-customer-standee', 'hd-rival-banner'].forEach((id) => $(id).classList.add('hidden'));
  ['pause-modal', 'pos-modal', 'upgrade-modal', 'ledger-modal', 'eod-modal', 'endgame-modal', 'customer-modal', 'handover-modal', 'overtime-modal'].forEach(hideModal);
  $('title-screen').classList.remove('hidden');
  renderSaveSlots();
}

// ============ MAIN LOOP ============
function loop(now) {
  const dt = Math.min(0.1, (now - lastFrameTime) / 1000);
  lastFrameTime = now;
  if (screen !== 'workbench') drawShopFX(dt, now);

  if (state && (screen === 'shop' || screen === 'workbench') && !state.gameOver && !anyBlockingModalOpen() && timeSpeed > 0) {
    const prevMin = state.minutes;
    state.minutes += dt * (screen === 'workbench' ? 1.45 : 3.4) * timeSpeed;

    if (state.waitingCustomer) {
      state.waitingCustomer.patience -= dt * timeSpeed * (screen === 'workbench' ? 0.5 : 1.0);
      if (state.waitingCustomer.patience <= 0) {
        toast(`${state.waitingCustomer.name} bosan menunggu dan pergi.`, 'warn');
        state.waitingCustomer = null;
        state.rep = Math.max(0, state.rep - 0.8);
        state.dailyStats.rejectedCount++;
        updateCustomerViews();
      } else {
        updateCustomerViews();
      }
    } else if (state.minutes < 1005) {
      spawnTimer -= dt * timeSpeed;
      if (spawnTimer <= 0) {
        state.waitingCustomer = spawnCustomer(state);
        sound.doorBell();
        updateCustomerViews();
        const promo = state.upgrades?.papan_promo ? 0.72 : 1;
        const radio = state.upgrades?.iklan_radio ? 0.76 : 1;
        spawnTimer = (7.5 + Math.random() * 5.0) * promo * radio;
      }
    }

    if (!state.eventFiredToday && state.day >= 2 && state.minutes >= 640 && state.minutes <= 780) {
      state.eventFiredToday = true;
      triggerMidDayEvent();
    }

    tickStaff(dt * timeSpeed);

    if (prevMin < 1020 && state.minutes >= 1020 && !state.overtimeOffered) {
      state.overtimeOffered = true;
      if (state.queue.length > 0 && screen === 'shop') offerOvertime();
      else if (screen === 'shop') toast('Pukul 17:00 — toko siap ditutup!', 'ok');
    }

    if (!state.overtime && state.minutes >= 1080) finishDay();
    else if (state.overtime && state.minutes >= 1260) { toast('Batas lembur berakhir!', 'warn'); finishDay(); }

    autosaveTimer += dt;
    if (autosaveTimer >= 12) { autosaveTimer = 0; saveGame(state); }

    renderHUD();
    if (screen === 'workbench') $('wb-clock').textContent = FORMAT_CLOCK(state.minutes);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function tickStaff(dt) {
  const hired = Object.keys(state.staff || {}).filter((id) => state.staff[id] && id !== 'kasir_sari');
  if (!hired.length || !state.queue.length) return;
  for (const sid of hired) {
    const maxDiff = sid === 'asisten_yoga' ? 1 : sid === 'teknisi_dimas' ? 3 : 5;
    const rate = sid === 'asisten_yoga' ? 0.045 : sid === 'teknisi_dimas' ? 0.065 : 0.095;
    let job = state.queue.find((j) => j.assignedTo === sid);
    if (!job) {
      job = state.queue.find((j) => !j.assignedTo && j.id !== activeJobId && j.fault.diff <= maxDiff);
      if (job) job.assignedTo = sid;
    }
    if (!job || job.id === activeJobId) continue;
    job.staffProgress = (job.staffProgress || 0) + dt * rate;
    if (job.staffProgress >= 1) {
      const q = sid === 'teknisi_slamet' ? 0.94 : sid === 'teknisi_dimas' ? 0.87 : 0.82;
      completeJob(job, q, job.steps.map((s) => ({ type: s.type, grade: q >= 0.92 ? 'perfect' : 'good', score: q })), true);
    }
  }
  renderQueueDock();
}

function renderStaffStrip() {
  const strip = $('hd-staff-strip');
  strip.innerHTML = STAFF.filter((s) => state.staff?.[s.id])
    .map((s) => `<span class="hd-staff-badge">${s.icon} ${s.name}</span>`).join('');
}

function renderHUD() {
  if (!state) return;
  const lv = getLevelInfo(state.xp);
  $('hud-day-num').textContent = String(state.day);
  $('hud-clock').textContent = FORMAT_CLOCK(state.minutes);
  $('hud-phase-label').textContent = state.overtime ? 'LEMBUR' : state.minutes >= 1005 ? 'TUTUP' : 'BUKA';
  $('hud-clock-chip').classList.toggle('overtime', !!state.overtime);
  $('hud-cash').textContent = FORMAT_RP(state.cash);
  $('hud-rep').textContent = String(Math.round(state.rep));
  $('hud-level-label').textContent = `LV.${lv.level}`;
  $('hud-xp-fill').style.width = `${Math.round(lv.progress * 100)}%`;

  const due = getNextDueInstallment(state);
  const loanChip = $('hud-loan-chip');
  if (due) {
    const left = due.dueDay - state.day;
    $('hud-loan-label').textContent = left <= 0 ? 'JATUH TEMPO!' : `CICILAN H${due.dueDay}`;
    $('hud-loan-amount').textContent = FORMAT_RP_SHORT(due.amount);
    loanChip.classList.toggle('urgent', left <= 2);
    loanChip.classList.remove('paid');
  } else {
    $('hud-loan-label').textContent = 'KOPERASI';
    $('hud-loan-amount').textContent = 'LUNAS!';
    loanChip.classList.remove('urgent');
    loanChip.classList.add('paid');
  }
  $('hud-speed-label').textContent = timeSpeed === 0 ? 'II' : `${timeSpeed}x`;
  $('btn-speed-toggle').classList.toggle('paused', timeSpeed === 0);
  $('btn-close-early').classList.toggle('hidden', !(state.queue.length === 0 && !state.waitingCustomer));
  $('power-cut-banner').classList.toggle('hidden', !(state.powerCutActive && !state.powerCutFixed && screen === 'shop'));
  $('hd-rival-banner').classList.toggle('hidden', !(state.rivalActive && screen === 'shop'));
}

function renderEventBanner() {
  const badge = $('hud-event-badge');
  const txt = state.eventToday === 'rain' ? 'Hujan Deras' : state.eventToday === 'price_surge' ? 'Harga Part +25%' : state.rivalActive ? 'Toko Saingan Aktif' : '';
  if (txt) { badge.textContent = txt; badge.classList.remove('hidden'); }
  else badge.classList.add('hidden');
}

function renderQueueDock() {
  const list = $('queue-list');
  const cap = getQueueCap(state);
  $('queue-count').textContent = `${state.queue.length} / ${cap}`;
  if (!state.queue.length) {
    list.innerHTML = `<p class="dock-empty">Belum ada servisan. Sambut pelanggan di konter!</p>`;
    return;
  }
  list.innerHTML = state.queue.map((j) => {
    const pct = j.assignedTo ? Math.round((j.staffProgress || 0) * 100) : Math.round((j.stepIdx / j.steps.length) * 100);
    const stObj = j.assignedTo ? STAFF.find((s) => s.id === j.assignedTo) : null;
    return `
      <div class="queue-item">
        <div class="queue-item-top">
          <span class="queue-item-title">${j.device.short} &bull; ${escapeHtml(j.customerName)}</span>
          ${j.isRush ? '<span class="queue-item-tag rush">KILAT</span>' : stObj ? `<span class="queue-item-tag staff">${stObj.name}</span>` : `<span class="queue-item-tag">${FORMAT_RP_SHORT(j.agreedPrice)}</span>`}
        </div>
        <div class="queue-item-sub">${j.fault.complaint.length > 44 ? j.fault.complaint.slice(0, 44).trim() + '…' : j.fault.complaint}</div>
        <div class="queue-progress"><div style="width:${pct}%"></div></div>
        <div class="queue-item-actions">
          <span style="font-family:monospace;font-size:0.7rem;color:#6f6557">${stObj ? `Dikerjakan (${pct}%)` : `Langkah ${j.stepIdx}/${j.steps.length}`}</span>
          <button type="button" class="btn btn-primary btn-sm" data-work="${j.id}">${stObj ? 'Ambil Alih' : 'Kerjakan'}</button>
        </div>
      </div>`;
  }).join('');
  list.querySelectorAll('[data-work]').forEach((b) => b.onclick = () => { sound.click(); openWorkbench(Number(b.dataset.work)); });
}

let lastStandeeId = null;
function updateCustomerViews() {
  const c = state?.waitingCustomer;
  const standee = $('hd-customer-standee');
  const callout = $('counter-callout');
  if (!c || screen !== 'shop') {
    standee.classList.add('hidden');
    callout.classList.add('hidden');
    lastStandeeId = null;
    return;
  }
  const pct = Math.max(0, Math.min(100, (c.patience / c.maxPatience) * 100));
  const color = pct > 50 ? '#1f9d55' : pct > 25 ? '#d97706' : '#c53030';

  if (lastStandeeId !== c.id) {
    lastStandeeId = c.id;
    standee.style.animation = 'none';
    void standee.offsetWidth;
    standee.style.animation = '';
    $('hd-cust-sprite').src = CHAR_IMG(c.archetype.id);
    $('hd-cust-dev-icon').src = DEV_IMG(c.device.id);
    $('callout-avatar').innerHTML = `<img src="${CHAR_IMG(c.archetype.id)}" alt="${escapeHtml(c.name)}" />`;
  }
  standee.classList.remove('hidden');
  $('hd-cust-dev-name').textContent = `${c.device.short} • Klik!`;
  $('hd-cust-bar-fill').style.width = `${pct}%`;
  $('hd-cust-bar-fill').style.background = color;

  callout.classList.remove('hidden');
  $('callout-name').textContent = c.name;
  $('callout-device').textContent = `${c.device.short} • ${c.isWarranty ? 'Klaim Garansi' : c.isRush ? 'Servis Kilat!' : (c.fault.complaint.length > 28 ? c.fault.complaint.slice(0, 28).trim() + '…' : c.fault.complaint)}`;
  $('callout-patience').style.width = `${pct}%`;
  $('callout-patience').style.background = color;
}

// ============ COUNTER & HAGGLING ============
function openCustomerModal() {
  const c = state.waitingCustomer;
  if (!c) return;
  sound.click();
  $('cust-portrait').innerHTML = `<img src="${CHAR_IMG(c.archetype.id)}" alt="${escapeHtml(c.name)}" />`;
  $('cust-modal-title').textContent = c.name;
  $('cust-archetype-hint').textContent = `${c.archetype.label} • ${c.archetype.hint}`;
  $('cust-device-preview').innerHTML = `<img src="${DEV_IMG(c.device.id)}" alt="${escapeHtml(c.device.name)}" />`;
  $('cust-complaint').textContent = `"${c.fault.complaint}"`;
  $('cust-device-name').textContent = c.device.name;
  $('cust-est-time').textContent = `${c.fault.estMin} menit`;
  $('cust-difficulty-stars').textContent = '★'.repeat(c.fault.diff) + '☆'.repeat(5 - c.fault.diff);
  $('cust-parts-req').innerHTML = c.fault.parts.map((pid) => {
    const have = state.parts?.[pid] || 0;
    const nm = PARTS[pid]?.name || pid;
    return have > 0 ? `${nm} (${have})` : `<span style="color:#c53030">${nm} (0!)</span>`;
  }).join(', ') || 'Tanpa part';

  const badges = [];
  if (c.isRush) badges.push('<span class="badge rush">SERVIS KILAT (+30%)</span>');
  if (c.isWarranty) badges.push('<span class="badge warranty">KLAIM GARANSI</span>');
  $('cust-badges').innerHTML = badges.join('');

  const missingTool = c.fault.reqTool && !(state.tools?.[c.fault.reqTool] > 0) ? c.fault.reqTool : null;
  const warn = $('cust-tool-warning');
  if (missingTool) { warn.innerHTML = `Belum punya <strong>${TOOLS[missingTool].name}</strong>! Beli di Upgrade atau tolak gratis.`; warn.classList.remove('hidden'); }
  else warn.classList.add('hidden');

  const wPanel = $('cust-warranty-panel');
  if (c.isWarranty) {
    wPanel.classList.remove('hidden');
    $('warranty-check-result').textContent = '';
    $('btn-check-warranty').disabled = false;
    $('btn-check-warranty').onclick = () => {
      c.warrantyChecked = true;
      $('btn-check-warranty').disabled = true;
      $('warranty-check-result').innerHTML = c.isFakeWarranty
        ? '<span style="color:#c53030">NOTA PALSU! Tolak gratis!</span>'
        : '<span style="color:#1f9d55">Nota asli (+reputasi)!</span>';
      c.isFakeWarranty ? sound.miss() : sound.good();
    };
  } else wPanel.classList.add('hidden');

  const cap = getQueueCap(state);
  const full = state.queue.length >= cap;
  $('cust-queue-note').textContent = full ? `Antrian penuh (${state.queue.length}/${cap})` : `Slot antrian tersedia: ${cap - state.queue.length}`;

  const tiersEl = $('price-tiers');
  tiersEl.innerHTML = '';
  if (c.isWarranty) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tier-btn fair'; b.style.gridColumn = 'span 3'; b.disabled = full || !!missingTool;
    b.innerHTML = `<span class="tier-name">Terima Klaim Garansi</span><span class="tier-price">Rp0 (Gratis)</span><span class="tier-chance">Reputasi ×1,25</span>`;
    b.onclick = () => acceptCustomer('warranty', 0);
    tiersEl.appendChild(b);
  } else {
    [
      { id: 'cheap', name: 'Murah', mult: 0.8, cls: 'cheap', note: '+0,4 Bintang' },
      { id: 'fair', name: 'Wajar', mult: 1.0, cls: 'fair', note: 'Seimbang' },
      { id: 'expensive', name: 'Mahal', mult: 1.3, cls: 'expensive', note: '-0,5 Bintang' },
    ].forEach((t) => {
      const price = Math.round((c.basePrice * t.mult * (c.isRush ? 1.3 : 1)) / 1000) * 1000;
      const chance = Math.round(computeAcceptChance(state, c.archetype, t.id) * 100);
      const b = document.createElement('button');
      b.type = 'button'; b.className = `tier-btn ${t.cls}`; b.disabled = full || !!missingTool;
      b.innerHTML = `<span class="tier-name">${t.name}</span><span class="tier-price">${FORMAT_RP(price)}</span><span class="tier-chance">Peluang: ${chance}% &bull; ${t.note}</span>`;
      b.onclick = () => {
        if (Math.random() * 100 <= chance) acceptCustomer(t.id, price);
        else { sound.miss(); toast(`${c.name}: "Kemahalan, Mas!"`, 'warn'); state.waitingCustomer = null; state.dailyStats.rejectedCount++; hideModal('customer-modal'); updateCustomerViews(); }
      };
      tiersEl.appendChild(b);
    });
  }

  $('btn-reject-customer').onclick = () => {
    sound.click();
    const free = !!missingTool || (c.isWarranty && c.warrantyChecked && c.isFakeWarranty);
    if (!free) state.rep = Math.max(0, state.rep - 0.5);
    if (c.isWarranty && c.warrantyChecked && c.isFakeWarranty) { state.rep += 1; toast('Garansi palsu ditolak! +1 Reputasi', 'ok'); }
    else toast(free ? 'Ditolak tanpa penalti.' : `${c.name} pulang.`);
    state.waitingCustomer = null;
    state.dailyStats.rejectedCount++;
    hideModal('customer-modal');
    updateCustomerViews();
  };
  showModal('customer-modal');
}

function acceptCustomer(tier, price) {
  const c = state.waitingCustomer;
  if (!c) return;
  sound.cash();
  state.queue.push({
    id: state.nextJobId++, customerName: c.name, archetype: c.archetype, device: c.device, fault: c.fault,
    tier, agreedPrice: price, isRush: c.isRush, isWarranty: c.isWarranty,
    deadlineMin: c.isRush ? state.minutes + Math.max(55, c.fault.estMin + 25) : 1260,
    steps: c.fault.steps.map((s) => ({ ...s })), stepIdx: 0, results: [], assignedTo: null, staffProgress: 0,
  });
  state.waitingCustomer = null;
  hideModal('customer-modal');
  updateCustomerViews();
  renderQueueDock();
  toast(`Diterima: ${c.device.short} (${tier === 'warranty' ? 'Garansi' : FORMAT_RP(price)})`, 'ok');
}

// ============ WORKBENCH ============
function openWorkbench(jobId) {
  const job = state.queue.find((j) => j.id === jobId);
  if (!job) return;
  job.assignedTo = null;
  activeJobId = jobId;
  screen = 'workbench';
  $('workbench-screen').classList.remove('hidden');
  $('counter-callout').classList.add('hidden');
  $('hd-customer-standee').classList.add('hidden');
  $('power-cut-banner').classList.add('hidden');
  renderWorkbenchStep(job);
}

function exitWorkbench() {
  if (cleanupMinigame) { cleanupMinigame(); cleanupMinigame = null; }
  activeJobId = null;
  screen = 'shop';
  $('workbench-screen').classList.add('hidden');
  renderQueueDock();
  updateCustomerViews();
  renderHUD();
}

function renderWorkbenchStep(job) {
  if (cleanupMinigame) { cleanupMinigame(); cleanupMinigame = null; }
  $('wb-device-title').textContent = job.device.name;
  $('wb-complaint-sub').textContent = `${job.fault.complaint} • ${job.customerName}`;
  $('wb-clock').textContent = FORMAT_CLOCK(state.minutes);
  const avgQ = job.results.length ? Math.round((job.results.reduce((s, r) => s + r.score, 0) / job.results.length) * 100) : 100;
  $('wb-quality-pct').textContent = `${avgQ}%`;
  $('wb-step-strip').innerHTML = job.steps.map((s, i) => `<span class="wb-step-chip ${i < job.stepIdx ? 'done' : i === job.stepIdx ? 'active' : ''}">${i + 1}. ${(STEP_META[s.type]?.label) || s.type}</span>`).join('');

  if (job.stepIdx >= job.steps.length) {
    completeJob(job, job.results.reduce((s, r) => s + r.score, 0) / Math.max(1, job.results.length), job.results, false);
    return;
  }
  const curStep = job.steps[job.stepIdx];
  const meta = STEP_META[curStep.type] || STEP_META.screws;
  const toolDef = TOOLS[meta.tool] || TOOLS.obeng;
  $('wb-active-tool-card').innerHTML = `<div class="active-tool-icon">${meta.icon}</div><div class="active-tool-meta"><strong>${toolDef.name}</strong><span>Level ${state.tools?.[meta.tool] || 1}</span></div>`;
  $('wb-step-instruction').textContent = meta.desc;
  $('wb-stage-banner').innerHTML = `<span>Langkah ${job.stepIdx + 1}/${job.steps.length}: <strong>${meta.label.toUpperCase()}</strong></span><span>${job.device.short}</span>`;

  cleanupMinigame = mountMinigameHD($('wb-minigame-mount'), curStep, state, job.device.id, {
    showTip: (t) => { $('wb-guide-tip').textContent = t; },
    onOpenPos: () => openPosModal(),
    onMiss: (label) => flashFeedback(label, 'miss'),
    onComplete: (score, grade, label) => {
      flashFeedback(label, grade);
      job.results.push({ type: curStep.type, score, grade });
      job.stepIdx++;
      setTimeout(() => { if (activeJobId === job.id) renderWorkbenchStep(job); }, 520);
    },
  });
}

function flashFeedback(text, grade) {
  const el = $('wb-feedback-pop');
  el.textContent = text;
  el.className = `wb-feedback-pop ${grade}`;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 650);
}

function completeJob(job, quality, results, byStaff) {
  state.queue = state.queue.filter((j) => j.id !== job.id);
  let stars = Math.round((1 + 4 * quality) * 2) / 2;
  if (job.tier === 'cheap') stars += 0.4;
  if (job.tier === 'expensive') stars -= 0.5;
  if (job.isRush) stars += state.minutes <= job.deadlineMin ? 0.5 : -1.5;
  stars = Math.max(1, Math.min(5, Math.round(stars * 2) / 2));
  const label = quality >= 0.92 ? 'SEMPURNA!' : quality >= 0.78 ? 'BAGUS!' : quality >= 0.55 ? 'LUMAYAN' : quality >= 0.35 ? 'KURANG RAPI' : 'GAGAL';
  const pay = quality < 0.3 ? 0 : job.agreedPrice;
  const tip = !job.isWarranty && stars >= 4.5 && Math.random() < 0.72 ? Math.round((pay * (0.08 + Math.random() * 0.08)) / 1000) * 1000 : 0;
  let repGain = (stars - 3) * 1.1;
  if (job.isWarranty) repGain *= 1.25;
  if (state.upgrades?.garansi_30) repGain *= 1.25;
  state.rep = Math.max(0, Math.min(100, state.rep + repGain));
  const prevLv = getLevelInfo(state.xp).level;
  const xpGain = Math.max(2, Math.round(8 * job.fault.diff * (0.6 + 0.8 * quality) * (job.isWarranty ? 0.5 : 1)));
  state.xp += xpGain;
  const scoreGain = Math.min(75, Math.round(job.fault.diff * 10 * (stars / 5)));
  state.careerScore += scoreGain;
  state.cash += pay + tip;
  state.dailyStats.incomeService += pay;
  state.dailyStats.incomeTips += tip;
  quality < 0.3 ? (state.dailyStats.failedCount++, state.totalJobsFailed++) : (state.dailyStats.doneCount++, state.totalJobsDone++);
  addLedger(state, `Servis ${job.device.short} (${job.customerName})`, pay + tip, 'in');
  saveGame(state);
  if (getLevelInfo(state.xp).level > prevLv) toast(`Naik ke Level ${getLevelInfo(state.xp).level}!`, 'ok');

  if (byStaff) { toast(`Staf menyelesaikan ${job.device.short}: +${FORMAT_RP(pay + tip)}`, 'ok'); sound.cash(); renderQueueDock(); renderHUD(); return; }

  exitWorkbench();
  sound.starFanfare(stars);
  $('handover-meta').textContent = `${job.device.name} • ${job.customerName}`;
  $('handover-label').textContent = label;
  const fs = Math.floor(stars), half = stars % 1 >= 0.5;
  $('handover-stars').textContent = '★'.repeat(fs) + (half ? '⯪' : '') + '☆'.repeat(5 - fs - (half ? 1 : 0)) + ` (${stars.toFixed(1)})`;
  const qp = stars >= 4.5 ? RATING_QUOTES.perfect : stars >= 3.5 ? RATING_QUOTES.good : stars >= 2.5 ? RATING_QUOTES.ok : RATING_QUOTES.bad;
  $('handover-quote').textContent = `"${qp[Math.floor(Math.random() * qp.length)]}"`;
  $('handover-lines').innerHTML = `
    <div class="receipt-row"><span>Mutu Kerja</span><span>${Math.round(quality * 100)}%</span></div>
    <div class="receipt-row"><span>Bayaran Servis</span><span>${FORMAT_RP(pay)}</span></div>
    ${tip > 0 ? `<div class="receipt-row pos"><span>Tip Pelanggan</span><span>+${FORMAT_RP(tip)}</span></div>` : ''}
    <div class="receipt-row"><span>XP / Skor</span><span>+${xpGain} XP / +${scoreGain}</span></div>
    <div class="receipt-row total"><span>Total Diterima</span><span>${FORMAT_RP(pay + tip)}</span></div>`;
  $('handover-steps').innerHTML = results.map((r) => `<span class="step-pill ${r.grade}">${STEP_META[r.type]?.label || r.type}: ${r.grade.toUpperCase()}</span>`).join('');
  showModal('handover-modal');
}

// ============ POS, UPGRADE, LEDGER ============
function openPosModal() { sound.click(); renderPos(); showModal('pos-modal'); }
function renderPos() {
  $('pos-cash').textContent = FORMAT_RP(state.cash);
  $('pos-price-note').textContent = state.priceSurgeActive ? 'Harga naik +25% hari ini!' : 'Harga grosir normal';
  const box = $('pos-content'), diff = getDiff(state);
  if (currentPosTab === 'buy') {
    box.innerHTML = `<div class="catalog-grid">${Object.values(PARTS).map((p) => {
      const price = getPartPrice(state, p.id), stock = state.parts?.[p.id] || 0;
      return `<div class="catalog-item"><div class="ci-info"><strong>${p.name}</strong><small>${p.desc}</small><span class="ci-stock ${stock === 0 ? 'low' : ''}">Stok: ${stock}</span></div><div class="ci-buy"><span class="ci-price">${FORMAT_RP(price)}</span><button type="button" class="btn btn-primary btn-sm" data-buy="${p.id}" ${state.cash >= price ? '' : 'disabled'}>Beli +${p.packQty}</button></div></div>`;
    }).join('')}</div>`;
    box.querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => {
      const p = PARTS[b.dataset.buy], price = getPartPrice(state, p.id);
      if (state.cash < price) return;
      sound.cash(); state.cash -= price; state.parts[p.id] = (state.parts[p.id] || 0) + p.packQty; state.dailyStats.spendParts += price;
      addLedger(state, `Beli ${p.name} (×${p.packQty})`, price, 'out');
      renderPos(); renderHUD();
      if (screen === 'workbench' && activeJobId) { const j = state.queue.find((x) => x.id === activeJobId); if (j) renderWorkbenchStep(j); }
    });
  } else {
    if (diff.returnRate === 0) { box.innerHTML = `<p class="modal-text">Mode Mudah tidak menyediakan retur part.</p>`; return; }
    const rem = Math.max(0, diff.returnLimit - state.returnsUsedToday);
    box.innerHTML = `<p class="modal-sub" style="margin-bottom:10px">Retur dibayar ${Math.round(diff.returnRate * 100)}%. Sisa: <strong>${rem}/${diff.returnLimit}</strong></p><div class="catalog-grid">${Object.values(PARTS).map((p) => {
      const stock = state.parts?.[p.id] || 0, sell = Math.round((p.packPrice / p.packQty) * diff.returnRate / 100) * 100;
      return `<div class="catalog-item"><div class="ci-info"><strong>${p.name}</strong><span class="ci-stock">Stok: ${stock}</span></div><div class="ci-buy"><span class="ci-price">${FORMAT_RP(sell)}</span><button type="button" class="btn btn-amber btn-sm" data-ret="${p.id}" ${stock > 0 && rem > 0 ? '' : 'disabled'}>Retur 1</button></div></div>`;
    }).join('')}</div>`;
    box.querySelectorAll('[data-ret]').forEach((b) => b.onclick = () => {
      const p = PARTS[b.dataset.ret], sell = Math.round((p.packPrice / p.packQty) * diff.returnRate / 100) * 100;
      sound.cash(); state.parts[p.id]--; state.returnsUsedToday++; state.cash += sell; state.dailyStats.incomeOther += sell;
      addLedger(state, `Retur 1 ${p.name}`, sell, 'in'); renderPos(); renderHUD();
    });
  }
}

function openUpgradeModal() { sound.click(); renderUpgrades(); showModal('upgrade-modal'); }
function renderUpgrades() {
  const lv = getLevelInfo(state.xp).level;
  $('upgrade-cash').textContent = FORMAT_RP(state.cash);
  $('upgrade-level').textContent = String(lv);
  const box = $('upgrade-content');
  if (currentUpgTab === 'tools') {
    box.innerHTML = `<div class="catalog-grid">${Object.values(TOOLS).map((t) => {
      const cur = state.tools?.[t.id] || 0, next = t.levels.find((l) => l.lv === cur + 1);
      return `<div class="catalog-item ${!next ? 'owned' : ''}"><div class="ci-info"><strong>${t.icon} ${t.name} ${cur > 0 ? `(Lv.${cur})` : '(Belum Punya)'}</strong><small>${t.desc}</small></div><div class="ci-buy">${next ? `<span class="ci-price">${FORMAT_RP(next.price)}</span><button type="button" class="btn btn-primary btn-sm" data-tool="${t.id}" ${state.cash >= next.price ? '' : 'disabled'}>${cur === 0 ? 'Beli' : 'Upgrade'}</button>` : '<span class="badge">MAKS</span>'}</div></div>`;
    }).join('')}</div>`;
    box.querySelectorAll('[data-tool]').forEach((b) => b.onclick = () => {
      const t = TOOLS[b.dataset.tool], next = t.levels.find((l) => l.lv === (state.tools?.[t.id] || 0) + 1);
      if (!next || state.cash < next.price) return;
      sound.cash(); state.cash -= next.price; state.tools[t.id] = next.lv; state.dailyStats.spendUpgrades += next.price;
      addLedger(state, `Alat: ${next.name}`, next.price, 'out'); toast(`${next.name} siap dipakai!`, 'ok'); renderUpgrades(); renderHUD();
    });
  } else if (currentUpgTab === 'shop') {
    box.innerHTML = `<div class="catalog-grid">${SHOP_UPGRADES.map((u) => {
      const owned = !!state.upgrades?.[u.id], ok = (!u.requires || !!state.upgrades?.[u.requires]) && lv >= u.minLevel;
      return `<div class="catalog-item ${owned ? 'owned' : !ok ? 'locked' : ''}"><div class="ci-info"><strong>${u.name}</strong><small>${u.desc}</small></div><div class="ci-buy">${owned ? '<span class="badge">DIMILIKI</span>' : `<span class="ci-price">${FORMAT_RP(u.price)}</span><button type="button" class="btn btn-primary btn-sm" data-upg="${u.id}" ${ok && state.cash >= u.price ? '' : 'disabled'}>Beli</button>`}</div></div>`;
    }).join('')}</div>`;
    box.querySelectorAll('[data-upg]').forEach((b) => b.onclick = () => {
      const u = SHOP_UPGRADES.find((x) => x.id === b.dataset.upg);
      if (!u || state.cash < u.price) return;
      sound.cash(); state.cash -= u.price; state.upgrades[u.id] = true; state.dailyStats.spendUpgrades += u.price;
      addLedger(state, `Upgrade: ${u.name}`, u.price, 'out'); toast(`${u.name} terpasang!`, 'ok'); renderUpgrades(); renderHUD(); renderQueueDock();
    });
  } else {
    box.innerHTML = `<div class="catalog-grid">${STAFF.map((s) => {
      const hired = !!state.staff?.[s.id], ok = lv >= s.minLevel;
      return `<div class="catalog-item ${hired ? 'owned' : !ok ? 'locked' : ''}"><div class="ci-info"><strong>${s.icon} ${s.name} &bull; ${s.role}</strong><small>${s.desc}</small></div><div class="ci-buy"><span class="ci-price">${FORMAT_RP(s.wage)}/hr</span>${hired ? `<button type="button" class="btn btn-danger-ghost btn-sm" data-fire="${s.id}">Berhentikan</button>` : `<button type="button" class="btn btn-primary btn-sm" data-hire="${s.id}" ${ok ? '' : 'disabled'}>Rekrut</button>`}</div></div>`;
    }).join('')}</div>`;
    box.querySelectorAll('[data-hire]').forEach((b) => b.onclick = () => { sound.good(); state.staff[b.dataset.hire] = true; renderUpgrades(); renderStaffStrip(); });
    box.querySelectorAll('[data-fire]').forEach((b) => b.onclick = () => { delete state.staff[b.dataset.fire]; renderUpgrades(); renderStaffStrip(); });
  }
}

function openLedgerModal() {
  sound.click();
  const ds = state.dailyStats, due = getNextDueInstallment(state);
  const rev = ds.incomeService + ds.incomeTips + ds.incomeOther;
  const exp = ds.spendParts + ds.spendUpgrades + ds.spendWages + ds.spendUtility + ds.spendOvertime + ds.spendLoan;
  $('ledger-content').innerHTML = `
    <div class="ledger-summary-grid">
      <div class="ledger-stat"><span>Pemasukan</span><strong>${FORMAT_RP(rev)}</strong></div>
      <div class="ledger-stat"><span>Pengeluaran</span><strong>${FORMAT_RP(exp)}</strong></div>
      <div class="ledger-stat"><span>Biaya Harian</span><strong>${FORMAT_RP(getDailyUtilityCost(state) + getDailyWages(state))}</strong></div>
    </div>
    <div class="loan-box">
      <h3>Cicilan Koperasi</h3>
      <div class="loan-slots">${state.loanSchedule.map((l, i) => `<div class="loan-slot ${l.paid ? 'paid' : l.dueDay <= state.day ? 'due' : ''}"><strong>Ke-${i + 1} (H${l.dueDay})</strong><br/>${FORMAT_RP(l.amount)}<br/>${l.paid ? 'LUNAS' : 'Belum'}</div>`).join('')}</div>
      ${due ? `<button type="button" id="btn-pay-loan" class="btn btn-primary btn-sm" ${state.cash >= due.amount ? '' : 'disabled'}>Bayar Ke-${due.idx + 1} (${FORMAT_RP(due.amount)})</button>` : '<strong style="color:#1f9d55">LUNAS SEMUA!</strong>'}
    </div>
    <table class="ledger-table"><thead><tr><th>Hari</th><th>Keterangan</th><th>Jumlah</th></tr></thead><tbody>${state.ledger.slice(0, 18).map((e) => `<tr><td>H${e.day}</td><td>${escapeHtml(e.desc)}</td><td style="color:${e.type === 'in' ? '#1f9d55' : '#c53030'};font-weight:700">${e.type === 'in' ? '+' : '-'}${FORMAT_RP(e.amount)}</td></tr>`).join('')}</tbody></table>`;
  const pb = $('btn-pay-loan');
  if (pb) pb.onclick = () => { payInstallment(due); openLedgerModal(); renderHUD(); };
  showModal('ledger-modal');
}

function payInstallment(due) {
  if (!due || due.paid || state.cash < due.amount) return;
  sound.cash(); state.cash -= due.amount; due.paid = true; state.dailyStats.spendLoan += due.amount;
  addLedger(state, `Bayar cicilan ke-${due.idx + 1}`, due.amount, 'out');
  toast(`Cicilan ke-${due.idx + 1} LUNAS!`, 'ok');
  if (state.loanSchedule.every((l) => l.paid) && !state.victoryShown) { state.victoryShown = true; showEndGame(true); }
}

function triggerMidDayEvent() {
  const r = Math.random();
  if (r < 0.4) { state.powerCutActive = true; state.powerCutFixed = false; sound.powerOut(); toast('Mati listrik! Klik Cek Sekring MCB.', 'warn'); renderHUD(); }
  else {
    const card = $('event-toast-card');
    $('event-card-title').textContent = 'Wong Baim Ngevlog!';
    $('event-card-desc').textContent = 'YouTuber lokal mampir merekam bengkelmu! Bonus saweran Rp65.000 & +3 reputasi.';
    $('event-card-actions').innerHTML = `<button type="button" id="ev-ok" class="btn btn-amber btn-sm">Terima +Rp65rb</button>`;
    $('ev-ok').onclick = () => { sound.cash(); state.cash += 65000; state.rep = Math.min(100, state.rep + 3); state.dailyStats.incomeOther += 65000; addLedger(state, 'Saweran vlog', 65000, 'in'); card.classList.add('hidden'); renderHUD(); };
    card.classList.remove('hidden');
  }
}

function offerOvertime() {
  const otCost = Math.round((getDailyWages(state) + 30000) * 0.25 * getDiff(state).overtimeMult / 1000) * 1000;
  $('ot-desc').textContent = `Masih ada ${state.queue.length} servisan. Lembur sampai 21:00 (biaya ${FORMAT_RP(otCost)})?`;
  $('btn-ot-yes').onclick = () => { state.overtime = true; state.cash -= otCost; state.dailyStats.spendOvertime += otCost; hideModal('overtime-modal'); renderHUD(); };
  $('btn-ot-no').onclick = () => { hideModal('overtime-modal'); finishDay(); };
  showModal('overtime-modal');
}

function finishDay() {
  if (screen === 'workbench') exitWorkbench();
  sound.stopRain();
  const util = getDailyUtilityCost(state), wages = getDailyWages(state);
  state.cash -= util + wages;
  state.dailyStats.spendUtility += util; state.dailyStats.spendWages += wages;
  if (util) addLedger(state, 'Listrik & sewa harian', util, 'out');
  if (wages) addLedger(state, 'Gaji staf', wages, 'out');

  const ln = $('eod-loan-notice'); ln.classList.add('hidden'); ln.classList.remove('danger');
  const due = getNextDueInstallment(state);
  if (due && state.day >= due.dueDay) {
    if (state.cash >= due.amount) { payInstallment(due); ln.textContent = `Cicilan ke-${due.idx + 1} terbayar!`; ln.classList.remove('hidden'); }
    else { due.missedCount++; ln.classList.remove('hidden'); ln.classList.add('danger'); ln.textContent = due.missedCount >= 2 ? 'Gagal bayar 2x — toko disita!' : 'Saldo kurang untuk cicilan!'; if (due.missedCount >= 2) state.gameOver = true; }
  }
  const ds = state.dailyStats;
  const net = (ds.incomeService + ds.incomeTips + ds.incomeOther) - (ds.spendParts + ds.spendUpgrades + ds.spendWages + ds.spendUtility + ds.spendOvertime + ds.spendLoan);
  $('eod-title').textContent = `NOTA TUTUP TOKO • HARI ${state.day}`;
  $('eod-lines').innerHTML = `
    <div class="receipt-row"><span>Selesai / Gagal / Tolak</span><span>${ds.doneCount} / ${ds.failedCount} / ${ds.rejectedCount}</span></div>
    <div class="receipt-row pos"><span>Pendapatan Servis</span><span>+${FORMAT_RP(ds.incomeService)}</span></div>
    <div class="receipt-row pos"><span>Tips &amp; Lainnya</span><span>+${FORMAT_RP(ds.incomeTips + ds.incomeOther)}</span></div>
    <div class="receipt-row neg"><span>Part &amp; Upgrade</span><span>-${FORMAT_RP(ds.spendParts + ds.spendUpgrades)}</span></div>
    <div class="receipt-row neg"><span>Listrik, Sewa &amp; Gaji</span><span>-${FORMAT_RP(ds.spendUtility + ds.spendOvertime + ds.spendWages)}</span></div>
    <div class="receipt-row total"><span>Arus Kas Bersih</span><span>${net >= 0 ? '+' : ''}${FORMAT_RP(net)}</span></div>
    <div class="receipt-row"><span>Saldo Akhir</span><span>${FORMAT_RP(state.cash)}</span></div>`;
  const stamp = $('eod-stamp'); stamp.textContent = net >= 0 ? 'UNTUNG' : 'RUGI'; stamp.classList.toggle('loss', net < 0);
  saveGame(state); showModal('eod-modal');
  $('btn-next-day').textContent = state.gameOver ? 'Lihat Hasil Akhir' : `Buka Hari ${state.day + 1} (08:00)`;
  $('btn-next-day').onclick = () => { hideModal('eod-modal'); state.gameOver ? showEndGame(false) : startNextDay(); };
}

function startNextDay() {
  state.day++; state.minutes = 480; state.overtime = false; state.overtimeOffered = false; state.waitingCustomer = null;
  state.returnsUsedToday = 0; state.powerCutActive = false; state.powerCutFixed = false; state.eventFiredToday = false;
  state.dailyStats = freshDailyStats(); state.rivalActive = state.day >= 5;
  const r = Math.random();
  state.eventToday = r < 0.28 ? 'rain' : r < 0.42 && state.day >= 3 ? 'price_surge' : 'normal';
  state.priceSurgeActive = state.eventToday === 'price_surge';
  state.eventToday === 'rain' ? sound.startRain() : sound.stopRain();
  saveGame(state); renderEventBanner(); renderQueueDock(); renderHUD(); updateCustomerViews();
}

function showEndGame(win) {
  $('endgame-title').textContent = win ? 'SELAMAT! CICILAN LUNAS!' : 'TOKO DISITA KOPERASI';
  $('endgame-desc').textContent = win ? `Luar biasa, ${state.playerName}! Bengkel kini milikmu sepenuhnya!` : 'Dua kali gagal bayar cicilan koperasi.';
  $('endgame-stats').innerHTML = `Hari: ${state.day}<br/>Level: ${getLevelInfo(state.xp).level}<br/>Total Servis: ${state.totalJobsDone}<br/>Skor Karier: ${state.careerScore}`;
  $('btn-endgame-keep').classList.toggle('hidden', !win);
  $('btn-endgame-keep').onclick = () => hideModal('endgame-modal');
  $('btn-endgame-menu').onclick = returnToTitle;
  showModal('endgame-modal');
}

// ============ BINDINGS ============
$('btn-confirm-new-game').onclick = () => { sound.click(); state = createNewGame(selectedSlotForNew, selectedDifficulty, $('player-name-input').value.trim() || 'Mas Raka'); hideModal('new-game-modal'); enterShop(); };
$('btn-audio-title').onclick = () => { sound.toggleMute(); updateMuteLabels(); };
$('btn-mute').onclick = () => { sound.toggleMute(); updateMuteLabels(); };
$('btn-speed-toggle').onclick = () => { sound.click(); speedIdx = (speedIdx + 1) % speedBtnOptions.length; timeSpeed = speedBtnOptions[speedIdx]; renderHUD(); };
$('hd-customer-standee').onclick = openCustomerModal;
$('btn-greet-customer').onclick = openCustomerModal;
$('btn-open-pos').onclick = openPosModal;
$('btn-wb-pos').onclick = openPosModal;
$('btn-open-upgrade').onclick = openUpgradeModal;
$('btn-open-ledger').onclick = openLedgerModal;
$('btn-wb-back').onclick = () => { sound.click(); exitWorkbench(); };
$('btn-handover-ok').onclick = () => { sound.click(); hideModal('handover-modal'); };
$('btn-close-early').onclick = () => { sound.click(); finishDay(); };
$('btn-fix-mcb').onclick = () => { sound.powerOn(); state.powerCutFixed = true; toast('MCB normal kembali!', 'ok'); renderHUD(); };
$('btn-pause').onclick = () => { sound.click(); showModal('pause-modal'); };
$('btn-resume-game').onclick = () => { sound.click(); hideModal('pause-modal'); };
$('btn-pause-save').onclick = () => { saveGame(state); toast('Tersimpan!', 'ok'); };
$('btn-pause-help').onclick = () => { hideModal('pause-modal'); showModal('help-modal'); };
$('btn-pause-title').onclick = returnToTitle;
document.querySelectorAll('[data-close-modal]').forEach((b) => b.onclick = () => { sound.click(); hideModal(b.dataset.closeModal); });
document.querySelectorAll('[data-pos-tab]').forEach((b) => b.onclick = () => { sound.click(); currentPosTab = b.dataset.posTab; document.querySelectorAll('[data-pos-tab]').forEach((x) => x.classList.toggle('active', x === b)); renderPos(); });
document.querySelectorAll('[data-upg-tab]').forEach((b) => b.onclick = () => { sound.click(); currentUpgTab = b.dataset.upgTab; document.querySelectorAll('[data-upg-tab]').forEach((x) => x.classList.toggle('active', x === b)); renderUpgrades(); });
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || !state || screen === 'title') return;
  if (e.code === 'Space') { e.preventDefault(); timeSpeed = timeSpeed === 0 ? 1 : 0; renderHUD(); }
  else if (e.key === 'p' || e.key === 'P') openPosModal();
  else if (e.key === 'u' || e.key === 'U') openUpgradeModal();
  else if (e.key === 'Escape') {
    const openOne = ['help-modal', 'pos-modal', 'upgrade-modal', 'ledger-modal', 'customer-modal', 'pause-modal'].find((id) => !$(id).classList.contains('hidden'));
    if (openOne) hideModal(openOne); else showModal('pause-modal');
  }
});

updateMuteLabels();
renderSaveSlots();
