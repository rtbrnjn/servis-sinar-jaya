import {
  FORMAT_RP, FORMAT_RP_SHORT, FORMAT_CLOCK,
  DIFFICULTIES, PARTS, TOOLS, SHOP_UPGRADES, STAFF, STEP_META, RATING_QUOTES,
} from './data.js';
import {
  getSlotSummary, deleteSlot, loadSlot, saveGame, createNewGame, freshDailyStats,
  getDiff, getLevelInfo, getQueueCap, getPartPrice, addLedger, getNextDueInstallment,
  getDailyUtilityCost, getDailyWages, computeAcceptChance, spawnCustomer,
} from './state.js';
import { Shop3D } from './shop3d.js';
import { Workbench3D } from './workbench3d.js';
import { getDeviceSVG } from './devicesArt.js';
import { mountMinigame } from './minigames.js';
import { sound } from './audio.js';

const $ = (id) => document.getElementById(id);

let state = null;
let screen = 'title'; // title | shop | workbench
let timeSpeed = 1; // 0 paused, 1 normal, 2 fast
let speedBtnOptions = [1, 2, 0];
let speedIdx = 0;
let spawnTimer = 4.5;
let autosaveTimer = 0;
let activeJobId = null;
let cleanupMinigame = null;
let selectedSlotForNew = 1;
let selectedDifficulty = 'sedang';
let currentPosTab = 'buy';
let currentUpgTab = 'tools';
let lastFrameTime = performance.now();

const shop3d = new Shop3D($('shop-canvas'), () => state, () => {
  if (state?.waitingCustomer && screen === 'shop') {
    openCustomerModal();
  }
});
const workbench3d = new Workbench3D($('wb-canvas'));
$('cust-3d-bubble').onclick = () => {
  if (state?.waitingCustomer && screen === 'shop') openCustomerModal();
};

// ============ UTILITY UI ============
function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = msg;
  $('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 2950);
}

function showModal(id) { $(id).classList.remove('hidden'); }
function hideModal(id) { $(id).classList.add('hidden'); }

function anyBlockingModalOpen() {
  return ['customer-modal', 'handover-modal', 'pos-modal', 'upgrade-modal', 'ledger-modal', 'overtime-modal', 'eod-modal', 'pause-modal', 'help-modal', 'endgame-modal', 'new-game-modal']
    .some((id) => !$(id).classList.contains('hidden'));
}

function updateMuteLabels() {
  const label = sound.muted ? 'Mati' : 'Hidup';
  $('title-sound-label').textContent = label;
  $('btn-mute').innerHTML = sound.muted
    ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
    : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
}

// ============ TITLE SCREEN & SAVE SLOTS ============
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
          <div class="slot-head">
            <span class="slot-num">Slot ${i}</span>
            <span class="slot-diff-tag ${diff.tagClass}">${diff.name}</span>
          </div>
          <h3 class="slot-title">${escapeHtml(sum.playerName)}</h3>
          <div class="slot-stats">
            Hari ${sum.day} &bull; Lv.${sum.level}<br/>
            Kas: ${FORMAT_RP(sum.cash)}<br/>
            Rep: ${Math.round(sum.rep)} &bull; Skor: ${sum.score}
          </div>
        </div>
        <div class="slot-btns">
          <button type="button" class="btn btn-primary btn-sm" style="flex:1" data-load="${i}">Lanjut</button>
          <button type="button" class="btn btn-danger-ghost btn-sm" data-del="${i}" title="Hapus slot">&times;</button>
        </div>
      `;
    } else {
      card.innerHTML = `
        <div>
          <div class="slot-head"><span class="slot-num">Slot ${i}</span></div>
          <h3 class="slot-title">Kosong</h3>
          <p class="slot-empty-text">Mulai kios baru warisan Bapak.</p>
        </div>
        <div class="slot-btns">
          <button type="button" class="btn btn-amber btn-sm btn-block" data-new="${i}">+ Permainan Baru</button>
        </div>
      `;
    }
    box.appendChild(card);
  }

  box.querySelectorAll('[data-load]').forEach((b) => {
    b.onclick = () => {
      sound.click();
      state = loadSlot(Number(b.dataset.load));
      if (state) enterShop();
    };
  });
  box.querySelectorAll('[data-new]').forEach((b) => {
    b.onclick = () => {
      sound.click();
      selectedSlotForNew = Number(b.dataset.new);
      $('new-game-slot-num').textContent = String(selectedSlotForNew);
      renderDifficultyGrid();
      showModal('new-game-modal');
    };
  });
  box.querySelectorAll('[data-del]').forEach((b) => {
    b.onclick = () => {
      const idx = Number(b.dataset.del);
      if (confirm(`Hapus simpanan di Slot ${idx}?`)) {
        deleteSlot(idx);
        renderSaveSlots();
        toast(`Slot ${idx} dihapus.`);
      }
    };
  });
}

function renderDifficultyGrid() {
  const grid = $('difficulty-grid');
  grid.innerHTML = '';
  Object.values(DIFFICULTIES).forEach((d) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `diff-card ${selectedDifficulty === d.id ? 'selected' : ''}`;
    const partTotal = Object.values(d.startParts).reduce((a, b) => a + b, 0);
    card.innerHTML = `
      <div class="slot-head"><h3>${d.name}</h3><span class="slot-diff-tag ${d.tagClass}">×${d.priceMult}</span></div>
      <p>${d.desc}</p>
      <div class="diff-stats">
        <span>Modal: ${FORMAT_RP(d.startCash)}</span>
        <span>Stok part awal: ${partTotal} item</span>
        <span>Toleransi minigame: ×${d.toleranceMult}</span>
      </div>
    `;
    card.onclick = () => {
      sound.click();
      selectedDifficulty = d.id;
      renderDifficultyGrid();
    };
    grid.appendChild(card);
  });
}

function enterShop() {
  screen = 'shop';
  shop3d.setActive(true);
  workbench3d.setActive(false);
  $('title-screen').classList.add('hidden');
  $('workbench-screen').classList.add('hidden');
  $('game-hud').classList.remove('hidden');
  $('queue-dock').classList.remove('hidden');
  $('orbit-hint').classList.remove('hidden');
  spawnTimer = 2.8;
  timeSpeed = 1;
  speedIdx = 0;
  if (state.eventToday === 'rain') sound.startRain();
  else sound.stopRain();
  renderHUD();
  renderQueueDock();
  renderEventBanner();
}

function returnToTitle() {
  if (state) saveGame(state);
  sound.stopRain();
  if (cleanupMinigame) { cleanupMinigame(); cleanupMinigame = null; }
  screen = 'title';
  state = null;
  shop3d.setActive(true);
  workbench3d.setActive(false);
  $('game-hud').classList.add('hidden');
  $('queue-dock').classList.add('hidden');
  $('counter-callout').classList.add('hidden');
  $('cust-3d-bubble').classList.add('hidden');
  $('orbit-hint').classList.add('hidden');
  $('power-cut-banner').classList.add('hidden');
  $('event-toast-card').classList.add('hidden');
  $('workbench-screen').classList.add('hidden');
  ['pause-modal', 'pos-modal', 'upgrade-modal', 'ledger-modal', 'eod-modal', 'endgame-modal', 'customer-modal', 'handover-modal', 'overtime-modal'].forEach(hideModal);
  $('title-screen').classList.remove('hidden');
  renderSaveSlots();
}

// ============ MAIN SIMULATION LOOP ============
function loop(now) {
  const dt = Math.min(0.1, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  // Render active 3D WebGL scene every frame
  if (screen === 'workbench') {
    workbench3d.renderFrame(dt);
  } else {
    shop3d.renderFrame(dt);
    // Project floating HTML bubble over 3D customer's head
    const bub = $('cust-3d-bubble');
    if (screen === 'shop' && state?.waitingCustomer && !anyBlockingModalOpen()) {
      const p = shop3d.getCustomerBubblePos();
      if (p) {
        bub.classList.remove('hidden');
        bub.style.left = `${p.x}px`;
        bub.style.top = `${p.y}px`;
        $('cust-3d-title').textContent = `${state.waitingCustomer.device.short} • Klik!`;
        const pct = Math.max(0, Math.min(100, (state.waitingCustomer.patience / state.waitingCustomer.maxPatience) * 100));
        const fill = $('cust-3d-fill');
        fill.style.width = `${pct}%`;
        fill.style.background = pct > 50 ? '#1f9d55' : pct > 25 ? '#d97706' : '#c53030';
      } else {
        bub.classList.add('hidden');
      }
    } else {
      bub.classList.add('hidden');
    }
  }

  if (state && (screen === 'shop' || screen === 'workbench') && !state.gameOver && !anyBlockingModalOpen()) {
    const effSpeed = timeSpeed;
    if (effSpeed > 0) {
      // Clock advances ~ 3.4 game minutes per real second at 1x
      const prevMin = state.minutes;
      state.minutes += dt * (screen === 'workbench' ? 1.45 : 3.4) * effSpeed;

      // Customer counter patience decay
      if (state.waitingCustomer) {
        state.waitingCustomer.patience -= dt * effSpeed * (screen === 'workbench' ? 0.5 : 1.0);
        if (state.waitingCustomer.patience <= 0) {
          toast(`${state.waitingCustomer.name} bosan menunggu dan pergi.`, 'warn');
          state.waitingCustomer = null;
          state.rep = Math.max(0, state.rep - 0.8);
          state.dailyStats.rejectedCount++;
          $('counter-callout').classList.add('hidden');
        } else {
          updateCounterCallout();
        }
      } else if (state.minutes < 1005) { // before 16:45
        spawnTimer -= dt * effSpeed;
        if (spawnTimer <= 0) {
          state.waitingCustomer = spawnCustomer(state);
          sound.doorBell();
          updateCounterCallout();
          const hasPromo = state.upgrades?.papan_promo ? 0.72 : 1;
          const hasRadio = state.upgrades?.iklan_radio ? 0.76 : 1;
          const rainSlow = state.eventToday === 'rain' ? 1.25 : 1;
          spawnTimer = (7.5 + Math.random() * 5.5) * hasPromo * hasRadio * rainSlow;
        }
      }

      // Trigger mid-day random event around 10:30–13:00
      if (!state.eventFiredToday && state.day >= 2 && state.minutes >= 640 && state.minutes <= 780) {
        state.eventFiredToday = true;
        triggerMidDayEvent();
      }

      // Staff auto-repair progress
      tickStaff(dt * effSpeed);

      // Clock milestones
      if (prevMin < 1020 && state.minutes >= 1020 && !state.overtimeOffered) {
        state.overtimeOffered = true;
        if (state.queue.length > 0 && screen === 'shop') {
          offerOvertime();
        } else if (state.queue.length === 0 && screen === 'shop') {
          toast('Pukul 17:00 — toko siap ditutup!', 'ok');
        }
      }

      if (!state.overtime && state.minutes >= 1080) {
        finishDay();
      } else if (state.overtime && state.minutes >= 1260) {
        toast('Pukul 21:00 — batas lembur berakhir!', 'warn');
        finishDay();
      }

      autosaveTimer += dt;
      if (autosaveTimer >= 12) {
        autosaveTimer = 0;
        saveGame(state);
      }

      renderHUD();
      if (screen === 'workbench') $('wb-clock').textContent = FORMAT_CLOCK(state.minutes);
    }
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
      // Staff finishes the job automatically with ~0.86 quality!
      const q = sid === 'teknisi_slamet' ? 0.94 : sid === 'teknisi_dimas' ? 0.87 : 0.82;
      completeJob(job, q, job.steps.map((s) => ({ type: s.type, grade: q >= 0.92 ? 'perfect' : 'good', score: q })), true);
    }
  }
  renderQueueDock();
}

// ============ HUD & QUEUE RENDERING ============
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
    const daysLeft = due.dueDay - state.day;
    $('hud-loan-label').textContent = daysLeft <= 0 ? 'JATUH TEMPO!' : `CICILAN H${due.dueDay}`;
    $('hud-loan-amount').textContent = FORMAT_RP_SHORT(due.amount);
    loanChip.classList.toggle('urgent', daysLeft <= 2);
    loanChip.classList.remove('paid');
  } else {
    $('hud-loan-label').textContent = 'KOPERASI';
    $('hud-loan-amount').textContent = 'LUNAS!';
    loanChip.classList.remove('urgent');
    loanChip.classList.add('paid');
  }

  $('hud-speed-label').textContent = timeSpeed === 0 ? 'II' : `${timeSpeed}x`;
  $('btn-speed-toggle').classList.toggle('paused', timeSpeed === 0);

  // Close early button when queue empty (or after 16:45)
  const closeEarlyBtn = $('btn-close-early');
  if (state.queue.length === 0 && !state.waitingCustomer) {
    closeEarlyBtn.classList.remove('hidden');
  } else {
    closeEarlyBtn.classList.add('hidden');
  }

  $('power-cut-banner').classList.toggle('hidden', !(state.powerCutActive && !state.powerCutFixed && screen === 'shop'));
}

function renderEventBanner() {
  const badge = $('hud-event-badge');
  const labels = {
    rain: '🌧️ Hujan Deras',
    price_surge: '📈 Harga Part +25%',
  };
  const txt = state.rivalActive && state.eventToday === 'normal'
    ? '⚔️ Toko Saingan Aktif'
    : labels[state.eventToday] || '';
  if (txt) {
    badge.textContent = txt;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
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
    const pct = j.assignedTo
      ? Math.round((j.staffProgress || 0) * 100)
      : Math.round((j.stepIdx / j.steps.length) * 100);
    const staffObj = j.assignedTo ? STAFF.find((s) => s.id === j.assignedTo) : null;
    return `
      <div class="queue-item">
        <div class="queue-item-top">
          <span class="queue-item-title">${j.device.short} &bull; ${escapeHtml(j.customerName)}</span>
          ${j.isRush ? '<span class="queue-item-tag rush">KILAT</span>' : staffObj ? `<span class="queue-item-tag staff">${staffObj.name}</span>` : `<span class="queue-item-tag">${FORMAT_RP_SHORT(j.agreedPrice)}</span>`}
        </div>
        <div class="queue-item-sub">${j.fault.complaint.length > 44 ? j.fault.complaint.slice(0, 44).trim() + '…' : j.fault.complaint}</div>
        <div class="queue-progress"><div style="width:${pct}%"></div></div>
        <div class="queue-item-actions">
          <span style="font-family:monospace;font-size:0.7rem;color:#6f6557">
            ${staffObj ? `Dikerjakan (${pct}%)` : `Langkah ${j.stepIdx}/${j.steps.length}`}
          </span>
          <button type="button" class="btn btn-primary btn-sm" data-work="${j.id}">
            ${staffObj ? 'Ambil Alih' : 'Kerjakan'}
          </button>
        </div>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-work]').forEach((b) => {
    b.onclick = () => {
      sound.click();
      openWorkbench(Number(b.dataset.work));
    };
  });
}

function updateCounterCallout() {
  const c = state?.waitingCustomer;
  const el = $('counter-callout');
  if (!c || screen !== 'shop') {
    el.classList.add('hidden');
    return;
  }
  el.classList.remove('hidden');
  $('callout-avatar').textContent = c.archetype.emoji;
  $('callout-name').textContent = c.name;
  $('callout-device').textContent = `${c.device.short} • ${c.isWarranty ? 'Klaim Garansi' : c.isRush ? 'Servis Kilat!' : (c.fault.complaint.length > 28 ? c.fault.complaint.slice(0, 28).trim() + '…' : c.fault.complaint)}`;
  const pct = Math.max(0, Math.min(100, (c.patience / c.maxPatience) * 100));
  const fill = $('callout-patience');
  fill.style.width = `${pct}%`;
  fill.style.background = pct > 50 ? 'var(--ok-green)' : pct > 25 ? 'var(--warn-orange)' : 'var(--err-red)';
}

// ============ COUNTER & HAGGLING ============
function openCustomerModal() {
  const c = state.waitingCustomer;
  if (!c) return;
  sound.click();
  $('cust-portrait').textContent = c.archetype.emoji;
  $('cust-modal-title').textContent = c.name;
  $('cust-archetype-hint').textContent = `${c.archetype.label} • ${c.archetype.hint}`;
  $('cust-device-preview').innerHTML = getDeviceSVG(c.device.id);
  $('cust-complaint').textContent = `"${c.fault.complaint}"`;
  $('cust-device-name').textContent = c.device.name;
  $('cust-est-time').textContent = `${c.fault.estMin} menit`;
  $('cust-difficulty-stars').textContent = '★'.repeat(c.fault.diff) + '☆'.repeat(5 - c.fault.diff);

  const partLabels = c.fault.parts.map((pid) => {
    const have = state.parts?.[pid] || 0;
    const nm = PARTS[pid]?.name || pid;
    return have > 0 ? `${nm} (${have})` : `<span style="color:#c53030">${nm} (0!)</span>`;
  });
  $('cust-parts-req').innerHTML = partLabels.join(', ') || 'Tanpa part';

  const badges = [];
  if (c.isRush) badges.push('<span class="badge rush">SERVIS KILAT (+30%)</span>');
  if (c.isWarranty) badges.push('<span class="badge warranty">KLAIM GARANSI</span>');
  $('cust-badges').innerHTML = badges.join('');

  const missingToolId = c.fault.reqTool && !(state.tools?.[c.fault.reqTool] > 0) ? c.fault.reqTool : null;
  const warnEl = $('cust-tool-warning');
  if (missingToolId) {
    warnEl.innerHTML = `Kamu belum punya <strong>${TOOLS[missingToolId].name}</strong>! Beli di Upgrade dulu, atau tolak tanpa penalti reputasi.`;
    warnEl.classList.remove('hidden');
  } else {
    warnEl.classList.add('hidden');
  }

  const wPanel = $('cust-warranty-panel');
  if (c.isWarranty) {
    wPanel.classList.remove('hidden');
    $('warranty-check-result').textContent = '';
    $('btn-check-warranty').disabled = false;
    $('btn-check-warranty').onclick = () => {
      c.warrantyChecked = true;
      $('btn-check-warranty').disabled = true;
      if (c.isFakeWarranty) {
        $('warranty-check-result').innerHTML = '<span style="color:#c53030">NOTA PALSU! Tolak gratis tanpa penalti!</span>';
        sound.miss();
      } else {
        $('warranty-check-result').innerHTML = '<span style="color:#1f9d55">Nota asli. Servis gratis (+reputasi)!</span>';
        sound.good();
      }
    };
  } else {
    wPanel.classList.add('hidden');
  }

  const cap = getQueueCap(state);
  const full = state.queue.length >= cap;
  $('cust-queue-note').textContent = full
    ? `Antrian penuh (${state.queue.length}/${cap})! Selesaikan dulu.`
    : `Slot antrian tersedia: ${cap - state.queue.length}`;

  const tiersEl = $('price-tiers');
  tiersEl.innerHTML = '';

  if (c.isWarranty) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tier-btn fair';
    btn.style.gridColumn = 'span 3';
    btn.disabled = full || !!missingToolId;
    btn.innerHTML = `<span class="tier-name">Terima Klaim Garansi</span><span class="tier-price">Rp0 (Gratis)</span><span class="tier-chance">Reputasi ×1,25</span>`;
    btn.onclick = () => acceptCustomer('warranty', 0);
    tiersEl.appendChild(btn);
  } else {
    const tiers = [
      { id: 'cheap', name: 'Murah', mult: 0.8, cls: 'cheap', note: '+0,4 Bintang' },
      { id: 'fair', name: 'Wajar', mult: 1.0, cls: 'fair', note: 'Seimbang' },
      { id: 'expensive', name: 'Mahal', mult: 1.3, cls: 'expensive', note: '-0,5 Bintang' },
    ];
    tiers.forEach((t) => {
      const price = Math.round((c.basePrice * t.mult * (c.isRush ? 1.3 : 1)) / 1000) * 1000;
      const chance = Math.round(computeAcceptChance(state, c.archetype, t.id) * 100);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tier-btn ${t.cls}`;
      btn.disabled = full || !!missingToolId;
      btn.innerHTML = `
        <span class="tier-name">${t.name}</span>
        <span class="tier-price">${FORMAT_RP(price)}</span>
        <span class="tier-chance">Peluang: ${chance}% &bull; ${t.note}</span>
      `;
      btn.onclick = () => {
        if (Math.random() * 100 <= chance) {
          acceptCustomer(t.id, price);
        } else {
          sound.miss();
          toast(`${c.name}: "Waduh kemahalan, Mas. Saya coba bengkel sebelah."`, 'warn');
          state.waitingCustomer = null;
          state.dailyStats.rejectedCount++;
          hideModal('customer-modal');
          updateCounterCallout();
        }
      };
      tiersEl.appendChild(btn);
    });
  }

  $('btn-reject-customer').onclick = () => {
    sound.click();
    const freeReject = !!missingToolId || (c.isWarranty && c.warrantyChecked && c.isFakeWarranty);
    if (!freeReject) {
      state.rep = Math.max(0, state.rep - 0.5);
    }
    if (c.isWarranty && c.warrantyChecked && c.isFakeWarranty) {
      state.rep += 1;
      toast('Klaim garansi palsu berhasil ditolak! +1 Reputasi.', 'ok');
    } else if (freeReject) {
      toast('Pelanggan ditolak tanpa penalti (alat belum ada).');
    } else {
      toast(`${c.name} pulang.`);
    }
    state.waitingCustomer = null;
    state.dailyStats.rejectedCount++;
    hideModal('customer-modal');
    updateCounterCallout();
  };

  showModal('customer-modal');
}

function acceptCustomer(tier, price) {
  const c = state.waitingCustomer;
  if (!c) return;
  sound.cash();
  const job = {
    id: state.nextJobId++,
    customerName: c.name,
    archetype: c.archetype,
    device: c.device,
    fault: c.fault,
    tier,
    agreedPrice: price,
    isRush: c.isRush,
    isWarranty: c.isWarranty,
    deadlineMin: c.isRush ? state.minutes + Math.max(55, c.fault.estMin + 25) : 1260,
    steps: c.fault.steps.map((s) => ({ ...s })),
    stepIdx: 0,
    results: [],
    assignedTo: null,
    staffProgress: 0,
  };
  state.queue.push(job);
  state.waitingCustomer = null;
  hideModal('customer-modal');
  updateCounterCallout();
  renderQueueDock();
  toast(`Diterima: ${c.device.short} (${tier === 'warranty' ? 'Garansi' : FORMAT_RP(price)})`, 'ok');
}

// ============ WORKBENCH & REPAIR ============
function openWorkbench(jobId) {
  const job = state.queue.find((j) => j.id === jobId);
  if (!job) return;
  job.assignedTo = null; // Player takes over
  activeJobId = jobId;
  screen = 'workbench';
  shop3d.setActive(false);
  workbench3d.setActive(true);
  $('workbench-screen').classList.remove('hidden');
  $('counter-callout').classList.add('hidden');
  $('cust-3d-bubble').classList.add('hidden');
  $('orbit-hint').classList.add('hidden');
  $('power-cut-banner').classList.add('hidden');
  renderWorkbenchStep(job);
}

function exitWorkbench() {
  if (cleanupMinigame) { cleanupMinigame(); cleanupMinigame = null; }
  activeJobId = null;
  screen = 'shop';
  workbench3d.setActive(false);
  shop3d.setActive(true);
  $('workbench-screen').classList.add('hidden');
  $('orbit-hint').classList.remove('hidden');
  renderQueueDock();
  renderHUD();
}

function renderWorkbenchStep(job) {
  if (cleanupMinigame) { cleanupMinigame(); cleanupMinigame = null; }

  $('wb-device-title').textContent = job.device.name;
  $('wb-complaint-sub').textContent = `${job.fault.complaint} • ${job.customerName}`;
  $('wb-clock').textContent = FORMAT_CLOCK(state.minutes);

  const avgQ = job.results.length
    ? Math.round((job.results.reduce((s, r) => s + r.score, 0) / job.results.length) * 100)
    : 100;
  $('wb-quality-pct').textContent = `${avgQ}%`;

  const strip = $('wb-step-strip');
  strip.innerHTML = job.steps.map((s, i) => {
    const meta = STEP_META[s.type] || { label: s.type };
    const cls = i < job.stepIdx ? 'done' : i === job.stepIdx ? 'active' : '';
    return `<span class="wb-step-chip ${cls}">${i + 1}. ${meta.label}</span>`;
  }).join('');

  if (job.stepIdx >= job.steps.length) {
    const quality = job.results.reduce((s, r) => s + r.score, 0) / Math.max(1, job.results.length);
    completeJob(job, quality, job.results, false);
    return;
  }

  const curStep = job.steps[job.stepIdx];
  const meta = STEP_META[curStep.type] || STEP_META.screws;
  const toolDef = TOOLS[meta.tool] || TOOLS.obeng;
  const toolLv = state.tools?.[meta.tool] || 1;

  // Update live 3D workbench device lid & active 3D tool mesh!
  const lidOpen = !(curStep.type === 'screws' && curStep.mode === 'open');
  workbench3d.setDevice(job.device.id, lidOpen);
  workbench3d.setTool(meta.tool);

  $('wb-active-tool-card').innerHTML = `
    <div class="active-tool-icon">${meta.icon}</div>
    <div class="active-tool-meta">
      <strong>${toolDef.name}</strong>
      <span>Level ${toolLv}</span>
    </div>
  `;
  $('wb-step-instruction').textContent = meta.desc;
  $('wb-stage-banner').innerHTML = `<span>Langkah ${job.stepIdx + 1}/${job.steps.length}: <strong>${meta.label.toUpperCase()}</strong></span><span>${job.device.short}</span>`;

  cleanupMinigame = mountMinigame($('wb-minigame-mount'), curStep, state, {
    showTip: (t) => { $('wb-guide-tip').textContent = t; },
    onOpenPos: () => openPosModal(),
    onMiss: (label) => flashFeedback(label, 'miss'),
    onComplete: (score, grade, label) => {
      flashFeedback(label, grade);
      job.results.push({ type: curStep.type, score, grade });
      job.stepIdx++;
      setTimeout(() => {
        if (activeJobId === job.id) renderWorkbenchStep(job);
      }, 520);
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
  const rawStars = 1 + 4 * quality;
  let stars = Math.round(rawStars * 2) / 2;
  if (job.tier === 'cheap') stars += 0.4;
  if (job.tier === 'expensive') stars -= 0.5;
  if (job.isRush) stars += state.minutes <= job.deadlineMin ? 0.5 : -1.5;
  stars = Math.max(1, Math.min(5, Math.round(stars * 2) / 2));

  const label =
    quality >= 0.92 ? 'SEMPURNA!' :
    quality >= 0.78 ? 'BAGUS!' :
    quality >= 0.55 ? 'LUMAYAN' :
    quality >= 0.35 ? 'KURANG RAPI' : 'GAGAL';

  const pay = quality < 0.3 ? 0 : job.agreedPrice;
  const tip = !job.isWarranty && stars >= 4.5 && Math.random() < 0.72
    ? Math.round((pay * (0.08 + Math.random() * 0.08)) / 1000) * 1000
    : 0;

  let repGain = (stars - 3) * 1.1;
  if (job.isWarranty) repGain *= 1.25;
  if (state.upgrades?.garansi_30) repGain *= 1.25;
  if (state.rep > 65 && repGain > 0) repGain *= 0.65;
  state.rep = Math.max(0, Math.min(100, state.rep + repGain));

  const prevLv = getLevelInfo(state.xp).level;
  let xpGain = Math.max(2, Math.round(8 * job.fault.diff * (0.6 + 0.8 * quality)));
  if (job.isWarranty) xpGain = Math.round(xpGain * 0.5);
  state.xp += xpGain;
  const newLv = getLevelInfo(state.xp).level;

  const scoreGain = Math.min(75, Math.round(job.fault.diff * 10 * (stars / 5)));
  state.careerScore += scoreGain;
  state.cash += pay + tip;
  state.dailyStats.incomeService += pay;
  state.dailyStats.incomeTips += tip;
  if (quality < 0.3) {
    state.dailyStats.failedCount++;
    state.totalJobsFailed++;
  } else {
    state.dailyStats.doneCount++;
    state.totalJobsDone++;
  }

  addLedger(state, `Servis ${job.device.short} (${job.customerName})`, pay + tip, 'in');
  saveGame(state);

  if (newLv > prevLv) {
    toast(`Naik ke Level ${newLv}! ${getLevelInfo(state.xp).title}`, 'ok');
  }

  if (byStaff) {
    toast(`${STAFF.find((s) => s.id === job.assignedTo)?.name || 'Staf'} menyelesaikan ${job.device.short}: +${FORMAT_RP(pay + tip)}`, 'ok');
    sound.cash();
    renderQueueDock();
    renderHUD();
    return;
  }

  // Exit workbench & show handover receipt
  exitWorkbench();
  sound.starFanfare(stars);

  $('handover-meta').textContent = `${job.device.name} • ${job.customerName}`;
  $('handover-label').textContent = label;
  const fullStars = Math.floor(stars);
  const half = stars % 1 >= 0.5;
  $('handover-stars').textContent = '★'.repeat(fullStars) + (half ? '⯪' : '') + '☆'.repeat(5 - fullStars - (half ? 1 : 0)) + ` (${stars.toFixed(1)})`;

  const qPool = stars >= 4.5 ? RATING_QUOTES.perfect : stars >= 3.5 ? RATING_QUOTES.good : stars >= 2.5 ? RATING_QUOTES.ok : RATING_QUOTES.bad;
  $('handover-quote').textContent = `"${qPool[Math.floor(Math.random() * qPool.length)]}"`;

  $('handover-lines').innerHTML = `
    <div class="receipt-row"><span>Mutu Kerja</span><span>${Math.round(quality * 100)}%</span></div>
    <div class="receipt-row"><span>Bayaran Servis (${job.tier})</span><span>${FORMAT_RP(pay)}</span></div>
    ${tip > 0 ? `<div class="receipt-row pos"><span>Tip Pelanggan</span><span>+${FORMAT_RP(tip)}</span></div>` : ''}
    <div class="receipt-row"><span>Reputasi</span><span>${repGain >= 0 ? '+' : ''}${repGain.toFixed(1)}</span></div>
    <div class="receipt-row"><span>XP / Skor Karier</span><span>+${xpGain} XP / +${scoreGain}</span></div>
    <div class="receipt-row total"><span>Total Diterima</span><span>${FORMAT_RP(pay + tip)}</span></div>
  `;
  $('handover-steps').innerHTML = results.map((r) => `<span class="step-pill ${r.grade}">${STEP_META[r.type]?.label || r.type}: ${r.grade.toUpperCase()}</span>`).join('');
  showModal('handover-modal');
}

// ============ LAPAK POS ============
function openPosModal() {
  sound.click();
  renderPos();
  showModal('pos-modal');
}

function renderPos() {
  $('pos-cash').textContent = FORMAT_RP(state.cash);
  $('pos-price-note').textContent = state.priceSurgeActive ? 'Peringatan: Harga naik +25% hari ini!' : 'Harga grosir normal';
  const box = $('pos-content');
  const diff = getDiff(state);

  if (currentPosTab === 'buy') {
    box.innerHTML = `<div class="catalog-grid">${Object.values(PARTS).map((p) => {
      const price = getPartPrice(state, p.id);
      const stock = state.parts?.[p.id] || 0;
      const canBuy = state.cash >= price;
      return `
        <div class="catalog-item">
          <div class="ci-info">
            <strong>${p.name}</strong>
            <small>${p.desc}</small>
            <span class="ci-stock ${stock === 0 ? 'low' : ''}">Stok laci: ${stock} biji</span>
          </div>
          <div class="ci-buy">
            <span class="ci-price">${FORMAT_RP(price)}</span>
            <button type="button" class="btn btn-primary btn-sm" data-buy-part="${p.id}" ${canBuy ? '' : 'disabled'}>Beli +${p.packQty}</button>
          </div>
        </div>
      `;
    }).join('')}</div>`;
    box.querySelectorAll('[data-buy-part]').forEach((b) => {
      b.onclick = () => {
        const pid = b.dataset.buyPart;
        const p = PARTS[pid];
        const price = getPartPrice(state, pid);
        if (state.cash < price) return;
        sound.cash();
        state.cash -= price;
        state.parts[pid] = (state.parts[pid] || 0) + p.packQty;
        state.dailyStats.spendParts += price;
        addLedger(state, `Beli ${p.name} (×${p.packQty})`, price, 'out');
        renderPos();
        renderHUD();
        // Refresh workbench install/solder step if player opened POS from workbench
        if (screen === 'workbench' && activeJobId) {
          const j = state.queue.find((x) => x.id === activeJobId);
          if (j) renderWorkbenchStep(j);
        }
      };
    });
  } else {
    if (diff.returnRate === 0) {
      box.innerHTML = `<p class="modal-text">Mode Mudah tidak menyediakan fitur retur part ke grosir.</p>`;
      return;
    }
    const rem = Math.max(0, diff.returnLimit - state.returnsUsedToday);
    box.innerHTML = `
      <p class="modal-sub" style="margin-bottom:10px">Retur dibayar <strong>${Math.round(diff.returnRate * 100)}%</strong> harga satuan. Sisa kuota hari ini: <strong>${rem}/${diff.returnLimit}</strong></p>
      <div class="catalog-grid">${Object.values(PARTS).map((p) => {
        const stock = state.parts?.[p.id] || 0;
        const unitSell = Math.round((p.packPrice / p.packQty) * diff.returnRate / 100) * 100;
        return `
          <div class="catalog-item">
            <div class="ci-info">
              <strong>${p.name}</strong>
              <span class="ci-stock">Stok laci: ${stock}</span>
            </div>
            <div class="ci-buy">
              <span class="ci-price">${FORMAT_RP(unitSell)}/bj</span>
              <button type="button" class="btn btn-amber btn-sm" data-ret-part="${p.id}" ${stock > 0 && rem > 0 ? '' : 'disabled'}>Retur 1</button>
            </div>
          </div>
        `;
      }).join('')}</div>
    `;
    box.querySelectorAll('[data-ret-part]').forEach((b) => {
      b.onclick = () => {
        const pid = b.dataset.retPart;
        const p = PARTS[pid];
        const unitSell = Math.round((p.packPrice / p.packQty) * diff.returnRate / 100) * 100;
        sound.cash();
        state.parts[pid]--;
        state.returnsUsedToday++;
        state.cash += unitSell;
        state.dailyStats.incomeOther += unitSell;
        addLedger(state, `Retur 1 ${p.name}`, unitSell, 'in');
        renderPos();
        renderHUD();
      };
    });
  }
}

// ============ UPGRADE, TOOLS & STAFF ============
function openUpgradeModal() {
  sound.click();
  renderUpgrades();
  showModal('upgrade-modal');
}

function renderUpgrades() {
  const lv = getLevelInfo(state.xp).level;
  $('upgrade-cash').textContent = FORMAT_RP(state.cash);
  $('upgrade-level').textContent = String(lv);
  const box = $('upgrade-content');

  if (currentUpgTab === 'tools') {
    box.innerHTML = `<div class="catalog-grid">${Object.values(TOOLS).map((t) => {
      const curLv = state.tools?.[t.id] || 0;
      const nextLv = t.levels.find((l) => l.lv === curLv + 1);
      return `
        <div class="catalog-item ${!nextLv ? 'owned' : ''}">
          <div class="ci-info">
            <strong>${t.icon} ${t.name} ${curLv > 0 ? `(Lv.${curLv})` : '(Belum Punya)'}</strong>
            <small>${t.desc}</small>
            <span class="ci-stock">${nextLv ? `Berikutnya: ${nextLv.name}` : 'Sudah Maksimal'}</span>
          </div>
          <div class="ci-buy">
            ${nextLv
              ? `<span class="ci-price">${FORMAT_RP(nextLv.price)}</span>
                 <button type="button" class="btn btn-primary btn-sm" data-upg-tool="${t.id}" ${state.cash >= nextLv.price ? '' : 'disabled'}>${curLv === 0 ? 'Beli' : 'Upgrade'}</button>`
              : `<span class="badge">MAKS</span>`
            }
          </div>
        </div>
      `;
    }).join('')}</div>`;
    box.querySelectorAll('[data-upg-tool]').forEach((b) => {
      b.onclick = () => {
        const tid = b.dataset.upgTool;
        const t = TOOLS[tid];
        const curLv = state.tools?.[tid] || 0;
        const nextLv = t.levels.find((l) => l.lv === curLv + 1);
        if (!nextLv || state.cash < nextLv.price) return;
        sound.cash();
        state.cash -= nextLv.price;
        state.tools[tid] = nextLv.lv;
        state.dailyStats.spendUpgrades += nextLv.price;
        addLedger(state, `Alat: ${nextLv.name}`, nextLv.price, 'out');
        toast(`${nextLv.name} siap dipakai!`, 'ok');
        renderUpgrades();
        renderHUD();
      };
    });
  } else if (currentUpgTab === 'shop') {
    box.innerHTML = `<div class="catalog-grid">${SHOP_UPGRADES.map((u) => {
      const owned = !!state.upgrades?.[u.id];
      const reqOk = !u.requires || !!state.upgrades?.[u.requires];
      const lvOk = lv >= u.minLevel;
      const canBuy = !owned && reqOk && lvOk && state.cash >= u.price;
      return `
        <div class="catalog-item ${owned ? 'owned' : (!lvOk || !reqOk) ? 'locked' : ''}">
          <div class="ci-info">
            <strong>${u.name}</strong>
            <small>${u.desc}</small>
            <span class="ci-stock">${owned ? 'Sudah Terpasang' : !lvOk ? `Butuh Level ${u.minLevel}` : !reqOk ? 'Butuh Sewa Ruko Sebelah' : 'Siap dibeli'}</span>
          </div>
          <div class="ci-buy">
            ${owned
              ? `<span class="badge">DIMILIKI</span>`
              : `<span class="ci-price">${FORMAT_RP(u.price)}</span>
                 <button type="button" class="btn btn-primary btn-sm" data-upg-shop="${u.id}" ${canBuy ? '' : 'disabled'}>Beli</button>`
            }
          </div>
        </div>
      `;
    }).join('')}</div>`;
    box.querySelectorAll('[data-upg-shop]').forEach((b) => {
      b.onclick = () => {
        const u = SHOP_UPGRADES.find((x) => x.id === b.dataset.upgShop);
        if (!u || state.cash < u.price) return;
        sound.cash();
        state.cash -= u.price;
        state.upgrades[u.id] = true;
        state.dailyStats.spendUpgrades += u.price;
        addLedger(state, `Upgrade: ${u.name}`, u.price, 'out');
        toast(u.id === 'ruko' ? 'Ruko sebelah resmi disewa! Bengkel diperluas!' : `${u.name} terpasang!`, 'ok');
        renderUpgrades();
        renderHUD();
        renderQueueDock();
      };
    });
  } else {
    box.innerHTML = `<div class="catalog-grid">${STAFF.map((s) => {
      const hired = !!state.staff?.[s.id];
      const lvOk = lv >= s.minLevel;
      return `
        <div class="catalog-item ${hired ? 'owned' : !lvOk ? 'locked' : ''}">
          <div class="ci-info">
            <strong>${s.icon} ${s.name} &bull; ${s.role}</strong>
            <small>${s.desc}</small>
            <span class="ci-stock">${hired ? 'Aktif Bekerja' : `Terbuka di Level ${s.minLevel}`}</span>
          </div>
          <div class="ci-buy">
            <span class="ci-price">${FORMAT_RP(s.wage)}/hari</span>
            ${hired
              ? `<button type="button" class="btn btn-danger-ghost btn-sm" data-fire-staff="${s.id}">Berhentikan</button>`
              : `<button type="button" class="btn btn-primary btn-sm" data-hire-staff="${s.id}" ${lvOk ? '' : 'disabled'}>Rekrut</button>`
            }
          </div>
        </div>
      `;
    }).join('')}</div>`;
    box.querySelectorAll('[data-hire-staff]').forEach((b) => {
      b.onclick = () => {
        const s = STAFF.find((x) => x.id === b.dataset.hireStaff);
        if (!s) return;
        sound.good();
        state.staff[s.id] = true;
        toast(`${s.name} (${s.role}) bergabung ke bengkel!`, 'ok');
        renderUpgrades();
      };
    });
    box.querySelectorAll('[data-fire-staff]').forEach((b) => {
      b.onclick = () => {
        const sid = b.dataset.fireStaff;
        delete state.staff[sid];
        state.queue.forEach((j) => { if (j.assignedTo === sid) j.assignedTo = null; });
        toast('Staf diberhentikan.');
        renderUpgrades();
        renderQueueDock();
      };
    });
  }
}

// ============ LEDGER & CO-OP LOAN ============
function openLedgerModal() {
  sound.click();
  renderLedger();
  showModal('ledger-modal');
}

function renderLedger() {
  const ds = state.dailyStats;
  const rev = ds.incomeService + ds.incomeTips + ds.incomeOther;
  const exp = ds.spendParts + ds.spendUpgrades + ds.spendWages + ds.spendUtility + ds.spendOvertime + ds.spendLoan;
  const due = getNextDueInstallment(state);

  $('ledger-content').innerHTML = `
    <div class="ledger-summary-grid">
      <div class="ledger-stat"><span>Pemasukan Hari Ini</span><strong>${FORMAT_RP(rev)}</strong></div>
      <div class="ledger-stat"><span>Pengeluaran Hari Ini</span><strong>${FORMAT_RP(exp)}</strong></div>
      <div class="ledger-stat"><span>Biaya Harian (Listrik+Gaji)</span><strong>${FORMAT_RP(getDailyUtilityCost(state) + getDailyWages(state))}</strong></div>
    </div>
    <div class="loan-box">
      <h3>Cicilan Koperasi (4x tiap 7 hari)</h3>
      <div class="loan-slots">
        ${state.loanSchedule.map((l, i) => `
          <div class="loan-slot ${l.paid ? 'paid' : l.dueDay <= state.day ? 'due' : ''}">
            <strong>Ke-${i + 1} (H${l.dueDay})</strong><br/>
            ${FORMAT_RP(l.amount)}<br/>
            ${l.paid ? 'LUNAS' : l.missedCount ? `Tunggak ${l.missedCount}x` : 'Belum'}
          </div>
        `).join('')}
      </div>
      ${due
        ? `<button type="button" id="btn-pay-loan-early" class="btn btn-primary btn-sm" ${state.cash >= due.amount ? '' : 'disabled'}>Bayar Cicilan Ke-${due.idx + 1} (${FORMAT_RP(due.amount)})</button>`
        : `<strong style="color:#1f9d55">Selamat! Semua pinjaman koperasi sudah lunas!</strong>`
      }
    </div>
    <h3 style="margin:0 0 8px;font-size:0.95rem">Catatan Mutasi Kas</h3>
    <table class="ledger-table">
      <thead><tr><th>Hari</th><th>Keterangan</th><th>Jumlah</th></tr></thead>
      <tbody>
        ${state.ledger.slice(0, 20).map((e) => `
          <tr>
            <td>H${e.day}</td>
            <td>${escapeHtml(e.desc)}</td>
            <td style="color:${e.type === 'in' ? '#1f9d55' : '#c53030'};font-weight:700">${e.type === 'in' ? '+' : '-'}${FORMAT_RP(e.amount)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  const payBtn = $('btn-pay-loan-early');
  if (payBtn) {
    payBtn.onclick = () => {
      payInstallment(due);
      renderLedger();
      renderHUD();
    };
  }
}

function payInstallment(due) {
  if (!due || due.paid || state.cash < due.amount) return false;
  sound.cash();
  state.cash -= due.amount;
  due.paid = true;
  state.dailyStats.spendLoan += due.amount;
  addLedger(state, `Bayar cicilan koperasi ke-${due.idx + 1}`, due.amount, 'out');
  toast(`Cicilan ke-${due.idx + 1} LUNAS!`, 'ok');

  if (state.loanSchedule.every((l) => l.paid) && !state.victoryShown) {
    state.victoryShown = true;
    showEndGame(true);
  }
  return true;
}

// ============ EVENTS ============
function triggerMidDayEvent() {
  const card = $('event-toast-card');
  const titleEl = $('event-card-title');
  const descEl = $('event-card-desc');
  const acts = $('event-card-actions');
  acts.innerHTML = '';

  const roll = Math.random();
  if (roll < 0.34) {
    // Mati Listrik
    state.powerCutActive = true;
    state.powerCutFixed = false;
    sound.powerOut();
    toast('Mati listrik! Klik "Cek Sekring MCB" di atas.', 'warn');
    renderHUD();
  } else if (roll < 0.68) {
    // Preman / Tamu tak diundang
    titleEl.textContent = 'Tamu Tak Diundang';
    descEl.textContent = 'Ada preman kampung mampir minta "uang keamanan" Rp35.000.';
    const payBtn = document.createElement('button');
    payBtn.type = 'button';
    payBtn.className = 'btn btn-danger-ghost btn-sm';
    payBtn.textContent = 'Bayar Rp35.000';
    payBtn.onclick = () => {
      state.cash -= 35000;
      addLedger(state, 'Uang keamanan (preman)', 35000, 'out');
      card.classList.add('hidden');
      renderHUD();
    };
    acts.appendChild(payBtn);

    if (state.rep >= 45) {
      const rtBtn = document.createElement('button');
      rtBtn.type = 'button';
      rtBtn.className = 'btn btn-primary btn-sm';
      rtBtn.textContent = 'Lapor Pak RT (Gratis!)';
      rtBtn.onclick = () => {
        sound.good();
        state.rep = Math.min(100, state.rep + 2);
        toast('Pak RT datang membantu! Reputasi +2.', 'ok');
        card.classList.add('hidden');
      };
      acts.appendChild(rtBtn);
    } else {
      const refuseBtn = document.createElement('button');
      refuseBtn.type = 'button';
      refuseBtn.className = 'btn btn-ghost btn-sm';
      refuseBtn.textContent = 'Tolak (-3 Rep)';
      refuseBtn.onclick = () => {
        state.rep = Math.max(0, state.rep - 3);
        toast('Preman pergi sambil menggerutu.', 'warn');
        card.classList.add('hidden');
      };
      acts.appendChild(refuseBtn);
    }
    card.classList.remove('hidden');
  } else {
    // Wong Baim Ngevlog promo!
    titleEl.textContent = 'Wong Baim Ngevlog!';
    descEl.textContent = 'YouTuber lokal mampir merekam bengkelmu! Warga ramai datang dan ada saweran Rp65.000.';
    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'btn btn-amber btn-sm';
    okBtn.textContent = 'Terima Saweran +Rp65rb';
    okBtn.onclick = () => {
      sound.cash();
      state.cash += 65000;
      state.rep = Math.min(100, state.rep + 3);
      state.dailyStats.incomeOther += 65000;
      addLedger(state, 'Saweran vlog Wong Baim', 65000, 'in');
      card.classList.add('hidden');
      renderHUD();
    };
    acts.appendChild(okBtn);
    card.classList.remove('hidden');
  }
}

// ============ OVERTIME & END OF DAY ============
function offerOvertime() {
  const diff = getDiff(state);
  const otCost = Math.round((getDailyWages(state) + 30000) * 0.25 * diff.overtimeMult / 1000) * 1000;
  $('ot-desc').textContent = `Masih ada ${state.queue.length} servisan di antrian. Mau lembur sampai pukul 21:00 dengan biaya tambahan sekitar ${FORMAT_RP(otCost)}?`;
  $('btn-ot-yes').onclick = () => {
    sound.click();
    state.overtime = true;
    state.cash -= otCost;
    state.dailyStats.spendOvertime += otCost;
    addLedger(state, 'Biaya operasional lembur', otCost, 'out');
    hideModal('overtime-modal');
    toast('Lembur aktif hingga 21:00!', 'warn');
    renderHUD();
  };
  $('btn-ot-no').onclick = () => {
    hideModal('overtime-modal');
    finishDay();
  };
  showModal('overtime-modal');
}

function finishDay() {
  if (screen === 'workbench') exitWorkbench();
  sound.stopRain();

  const util = getDailyUtilityCost(state);
  const wages = getDailyWages(state);
  state.cash -= util + wages;
  state.dailyStats.spendUtility += util;
  state.dailyStats.spendWages += wages;
  if (util > 0) addLedger(state, 'Listrik & sewa harian', util, 'out');
  if (wages > 0) addLedger(state, 'Gaji harian staf', wages, 'out');

  // Check co-op loan due today
  const loanNotice = $('eod-loan-notice');
  loanNotice.classList.add('hidden');
  loanNotice.classList.remove('danger');
  const due = getNextDueInstallment(state);
  if (due && state.day >= due.dueDay) {
    if (state.cash >= due.amount) {
      payInstallment(due);
      loanNotice.textContent = `Cicilan koperasi ke-${due.idx + 1} (${FORMAT_RP(due.amount)}) otomatis terbayar!`;
      loanNotice.classList.remove('hidden');
    } else {
      due.missedCount++;
      loanNotice.classList.remove('hidden');
      loanNotice.classList.add('danger');
      if (due.missedCount >= 2) {
        loanNotice.textContent = `Gagal bayar cicilan ke-${due.idx + 1} untuk kedua kalinya! Koperasi menyita toko.`;
        state.gameOver = true;
      } else {
        loanNotice.textContent = `PERINGATAN: Saldo kurang untuk cicilan ke-${due.idx + 1} (${FORMAT_RP(due.amount)}). Gagal sekali lagi, toko disita!`;
      }
    }
  }

  const ds = state.dailyStats;
  const net = (ds.incomeService + ds.incomeTips + ds.incomeOther)
    - (ds.spendParts + ds.spendUpgrades + ds.spendWages + ds.spendUtility + ds.spendOvertime + ds.spendLoan);

  $('eod-title').textContent = `NOTA TUTUP TOKO • HARI ${state.day}`;
  $('eod-lines').innerHTML = `
    <div class="receipt-row"><span>Servis Selesai / Gagal / Tolak</span><span>${ds.doneCount} / ${ds.failedCount} / ${ds.rejectedCount}</span></div>
    <div class="receipt-row pos"><span>Pendapatan Servis</span><span>+${FORMAT_RP(ds.incomeService)}</span></div>
    <div class="receipt-row pos"><span>Tips &amp; Lainnya</span><span>+${FORMAT_RP(ds.incomeTips + ds.incomeOther)}</span></div>
    <div class="receipt-row neg"><span>Belanja Part &amp; Upgrade</span><span>-${FORMAT_RP(ds.spendParts + ds.spendUpgrades)}</span></div>
    <div class="receipt-row neg"><span>Listrik, Sewa &amp; Lembur</span><span>-${FORMAT_RP(ds.spendUtility + ds.spendOvertime)}</span></div>
    <div class="receipt-row neg"><span>Gaji Staf</span><span>-${FORMAT_RP(ds.spendWages)}</span></div>
    ${ds.spendLoan ? `<div class="receipt-row neg"><span>Cicilan Koperasi</span><span>-${FORMAT_RP(ds.spendLoan)}</span></div>` : ''}
    <div class="receipt-row total"><span>Arus Kas Bersih</span><span>${net >= 0 ? '+' : ''}${FORMAT_RP(net)}</span></div>
    <div class="receipt-row"><span>Saldo Akhir</span><span>${FORMAT_RP(state.cash)}</span></div>
  `;

  const stampEl = $('eod-stamp');
  stampEl.textContent = net >= 0 ? 'UNTUNG' : 'RUGI';
  stampEl.classList.toggle('loss', net < 0);

  saveGame(state);
  showModal('eod-modal');

  $('btn-next-day').textContent = state.gameOver ? 'Lihat Hasil Akhir' : `Buka Hari ${state.day + 1} (08:00)`;
  $('btn-next-day').onclick = () => {
    hideModal('eod-modal');
    if (state.gameOver) {
      showEndGame(false);
      return;
    }
    startNextDay();
  };
}

function startNextDay() {
  state.day++;
  state.minutes = 480;
  state.overtime = false;
  state.overtimeOffered = false;
  state.waitingCustomer = null;
  state.returnsUsedToday = 0;
  state.powerCutActive = false;
  state.powerCutFixed = false;
  state.eventFiredToday = false;
  state.dailyStats = freshDailyStats();
  state.rivalActive = state.day >= 5;

  // Roll daily weather/market event
  const r = Math.random();
  state.eventToday = r < 0.28 ? 'rain' : r < 0.42 && state.day >= 3 ? 'price_surge' : 'normal';
  state.priceSurgeActive = state.eventToday === 'price_surge';

  if (state.eventToday === 'rain') {
    sound.startRain();
    toast(`Hari ${state.day}: Hujan deras! Pelanggan lebih santai.`, 'warn');
  } else {
    sound.stopRain();
    if (state.priceSurgeActive) toast(`Hari ${state.day}: Harga part grosir naik +25%!`, 'warn');
    else if (state.day === 5) toast('Hari 5: Bengkel Seberang resmi buka! Perang harga dimulai.', 'warn');
    else toast(`Hari ${state.day} dimulai! Selamat bekerja.`, 'ok');
  }

  saveGame(state);
  renderEventBanner();
  renderQueueDock();
  renderHUD();
}

function showEndGame(isVictory) {
  $('endgame-title').textContent = isVictory ? 'SELAMAT! CICILAN LUNAS!' : 'TOKO DISITA KOPERASI';
  $('endgame-desc').textContent = isVictory
    ? `Luar biasa, ${state.playerName}! Seluruh pinjaman koperasi berhasil kamu lunasi. Bengkel Sinar Jaya kini benar-benar milikmu!`
    : 'Dua kali kurang bayar pada cicilan koperasi yang sama membuat toko terpaksa disita. Coba strategi baru di percobaan berikutnya!';
  $('endgame-stats').innerHTML = `
    Hari Dicapai: ${state.day}<br/>
    Level: ${getLevelInfo(state.xp).level} (${getLevelInfo(state.xp).title})<br/>
    Total Servis Selesai: ${state.totalJobsDone}<br/>
    Reputasi: ${Math.round(state.rep)}<br/>
    Skor Karier: ${state.careerScore}
  `;
  $('btn-endgame-keep').classList.toggle('hidden', !isVictory);
  $('btn-endgame-keep').onclick = () => hideModal('endgame-modal');
  $('btn-endgame-menu').onclick = returnToTitle;
  showModal('endgame-modal');
}

// ============ EVENT LISTENERS & SHORTCUTS ============
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

$('btn-confirm-new-game').onclick = () => {
  sound.click();
  const nm = $('player-name-input').value.trim() || 'Mas Raka';
  state = createNewGame(selectedSlotForNew, selectedDifficulty, nm);
  hideModal('new-game-modal');
  enterShop();
};

$('btn-audio-title').onclick = () => { sound.toggleMute(); updateMuteLabels(); };
$('btn-mute').onclick = () => { sound.toggleMute(); updateMuteLabels(); };
$('btn-speed-toggle').onclick = () => {
  sound.click();
  speedIdx = (speedIdx + 1) % speedBtnOptions.length;
  timeSpeed = speedBtnOptions[speedIdx];
  renderHUD();
};
$('btn-greet-customer').onclick = () => openCustomerModal();
$('btn-open-pos').onclick = () => openPosModal();
$('btn-wb-pos').onclick = () => openPosModal();
$('btn-open-upgrade').onclick = () => openUpgradeModal();
$('btn-open-ledger').onclick = () => openLedgerModal();
$('btn-wb-back').onclick = () => { sound.click(); exitWorkbench(); };
$('btn-handover-ok').onclick = () => { sound.click(); hideModal('handover-modal'); };
$('btn-close-early').onclick = () => { sound.click(); finishDay(); };
$('btn-fix-mcb').onclick = () => {
  sound.powerOn();
  state.powerCutFixed = true;
  toast('Sekring MCB kembali normal! Lampu menyala.', 'ok');
  renderHUD();
};

$('btn-pause').onclick = () => { sound.click(); showModal('pause-modal'); };
$('btn-resume-game').onclick = () => { sound.click(); hideModal('pause-modal'); };
$('btn-pause-save').onclick = () => { saveGame(state); toast('Permainan tersimpan!', 'ok'); };
$('btn-pause-help').onclick = () => { hideModal('pause-modal'); showModal('help-modal'); };
$('btn-pause-title').onclick = returnToTitle;

document.querySelectorAll('[data-close-modal]').forEach((b) => {
  b.onclick = () => { sound.click(); hideModal(b.dataset.closeModal); };
});

document.querySelectorAll('[data-pos-tab]').forEach((b) => {
  b.onclick = () => {
    sound.click();
    currentPosTab = b.dataset.posTab;
    document.querySelectorAll('[data-pos-tab]').forEach((x) => x.classList.toggle('active', x === b));
    renderPos();
  };
});

document.querySelectorAll('[data-upg-tab]').forEach((b) => {
  b.onclick = () => {
    sound.click();
    currentUpgTab = b.dataset.upgTab;
    document.querySelectorAll('[data-upg-tab]').forEach((x) => x.classList.toggle('active', x === b));
    renderUpgrades();
  };
});

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  if (!state || screen === 'title') return;
  if (e.code === 'Space') {
    e.preventDefault();
    timeSpeed = timeSpeed === 0 ? 1 : 0;
    renderHUD();
  } else if (e.key === 'p' || e.key === 'P') {
    openPosModal();
  } else if (e.key === 'u' || e.key === 'U') {
    openUpgradeModal();
  } else if (e.key === 'Escape') {
    const openOne = ['help-modal', 'pos-modal', 'upgrade-modal', 'ledger-modal', 'customer-modal', 'pause-modal']
      .find((id) => !$(id).classList.contains('hidden'));
    if (openOne) hideModal(openOne);
    else showModal('pause-modal');
  }
});

// Boot
updateMuteLabels();
renderSaveSlots();
