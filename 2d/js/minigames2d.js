import { PARTS, STEP_META, FORMAT_RP } from '../../js/data.js';
import { getToleranceBonus, getToolSpeed, getPartPrice, getDiff } from '../../js/state.js';
import { sound } from '../../js/audio.js';
import { mountMinigame as mountFallback } from '../../js/minigames.js';

function gradeZone(val, greenStart, greenEnd) {
  const center = (greenStart + greenEnd) / 2;
  const half = (greenEnd - greenStart) / 2;
  const dist = Math.abs(val - center);
  if (dist <= half * 0.48) return { grade: 'perfect', score: 1.0, label: 'PAS! PERFECT' };
  if (dist <= half) return { grade: 'good', score: 0.85, label: 'HIJAU! BAGUS' };
  if (dist <= half * 1.48) return { grade: 'ok', score: 0.65, label: 'LUMAYAN' };
  return { grade: 'miss', score: 0.0, label: val < greenStart ? 'KURANG!' : 'KELEWAT!' };
}

export function mountMinigameHD(container, step, state, deviceId, callbacks) {
  container.innerHTML = '';
  const cleanups = [];
  const addCleanup = (fn) => cleanups.push(fn);

  const meta = STEP_META[step.type] || STEP_META.screws;
  const tol = getToleranceBonus(state, meta.tool);
  const spd = getToolSpeed(state, meta.tool);
  const finish = (res) => {
    if (res.grade === 'miss') {
      sound.miss();
      callbacks.onMiss(res.label || 'MISS!');
    } else {
      if (res.grade === 'perfect') sound.perfect();
      else sound.good();
      callbacks.onComplete(res.score, res.grade, res.label);
    }
  };

  // Upgraded HD illustrated minigames layered right over real generated WebP art!
  if (step.type === 'screws') {
    buildScrewsHD(container, step, deviceId, tol, spd, finish, addCleanup, callbacks);
  } else if (step.type === 'solder') {
    buildSolderHD(container, step, state, tol, spd, finish, addCleanup, callbacks);
  } else if (step.type === 'clean') {
    buildCleanHD(container, tol, spd, finish, callbacks, addCleanup);
  } else if (step.type === 'probe') {
    buildProbeHD(container, spd, finish, addCleanup, callbacks);
  } else if (step.type === 'heat' || step.type === 'seal' || step.type === 'pulltab') {
    // Show real HD smartphone chassis beneath HP steps!
    if (deviceId === 'hp') {
      const wrap = document.createElement('div');
      wrap.className = 'hd-mg-surface';
      wrap.innerHTML = `<img class="hd-plate" src="./assets/hp_open.webp" alt="Smartphone interior" />`;
      const overlay = document.createElement('div');
      overlay.style.cssText = 'position:relative;z-index:3;width:100%;display:flex;justify-content:center;align-items:center;padding:12px;';
      wrap.appendChild(overlay);
      container.appendChild(wrap);
      const subClean = mountFallback(overlay, step, state, callbacks);
      addCleanup(subClean);
    } else {
      addCleanup(mountFallback(container, step, state, callbacks));
    }
  } else {
    addCleanup(mountFallback(container, step, state, callbacks));
  }

  return () => cleanups.forEach((fn) => { try { fn(); } catch (_) {} });
}

// 1. HD SCREWS aligned directly into the 4 recessed holes of radio_back.webp!
function buildScrewsHD(el, step, deviceId, tol, spd, finish, addCleanup, cb) {
  const count = step.n || 4;
  const isClose = step.mode === 'close';
  cb.showTip(isClose ? 'Pasang kembali sekrup di lubang casing! Lepas saat jarum masuk hijau.' : 'Tahan tiap sekrup di sudut casing sampai putaran masuk zona hijau!');

  const gStart = Math.max(0.42, 0.58 - tol * 0.45);
  const gEnd = Math.min(0.92, 0.78 + tol * 0.45);

  const coords = count === 2
    ? [{ x: 20, y: 26 }, { x: 80, y: 74 }]
    : count === 3
    ? [{ x: 18, y: 26 }, { x: 82, y: 26 }, { x: 50, y: 75 }]
    : [{ x: 16.4, y: 24.9 }, { x: 83.4, y: 24.2 }, { x: 16.8, y: 74.9 }, { x: 83.6, y: 75.6 }];

  const plate = deviceId === 'hp' ? './assets/hp_open.webp' : './assets/radio_back.webp';

  el.innerHTML = `
    <div class="hd-mg-surface">
      <img class="hd-plate" src="${plate}" alt="Casing perangkat HD" />
      ${coords.map((c, i) => `<button type="button" class="hd-screw-pin" data-idx="${i}" style="left:${c.x}%;top:${c.y}%" aria-label="Sekrup ${i + 1}"></button>`).join('')}
    </div>
    <div class="hd-gauge-dock">
      <div style="font-family:var(--font-mono);font-size:0.76rem;font-weight:700;color:#113a36">${isClose ? 'PASANG TUTUP CASING' : 'BUKA TUTUP CASING'} &bull; <span id="hds-done">0</span>/${count}</div>
      <div class="gauge-wrap">
        <div class="gauge-track">
          <div class="gauge-zone" style="left:${gStart * 100}%;width:${(gEnd - gStart) * 100}%"></div>
          <div class="gauge-zone-warn" style="left:${gEnd * 100}%;right:0"></div>
          <div class="gauge-needle" id="hds-needle" style="left:0%"></div>
        </div>
        <div class="gauge-labels" style="color:#463e34;position:relative;height:14px">
          <span>SLEK</span>
          <span style="position:absolute;left:${((gStart + gEnd) / 2) * 100}%;transform:translateX(-50%);font-weight:700;color:#15803d">HIJAU PAS</span>
          <span>DOL!</span>
        </div>
      </div>
    </div>
  `;

  const needle = el.querySelector('#hds-needle');
  const doneTxt = el.querySelector('#hds-done');
  const pins = [...el.querySelectorAll('.hd-screw-pin')];
  const scores = [];
  let active = -1;
  let val = 0;
  let raf = null;
  let lastT = 0;
  let tickAcc = 0;
  const speed = 0.62 * spd;

  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = null; };
  addCleanup(stop);

  const release = () => {
    if (active === -1) return;
    stop();
    const btn = pins[active];
    active = -1;
    btn.classList.remove('active');
    const res = gradeZone(val, gStart, gEnd);
    if (res.grade === 'miss') {
      sound.miss();
      btn.classList.add('bad');
      cb.onMiss(val < gStart ? 'SLEK! Kurang lama' : 'DOL! Kelewatan');
      setTimeout(() => btn.classList.remove('bad'), 450);
    } else {
      sound.good();
      btn.classList.add('done');
      btn.dataset.done = '1';
      scores.push(res.score);
      doneTxt.textContent = String(scores.length);
      if (scores.length === count) {
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        finish({ score: avg, grade: avg >= 0.92 ? 'perfect' : avg >= 0.78 ? 'good' : 'ok', label: avg >= 0.92 ? 'SEKRUP RAPI!' : 'SEKRUP SELESAI' });
      }
    }
    val = 0;
    needle.style.left = '0%';
  };

  pins.forEach((btn, i) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (btn.dataset.done || active !== -1) return;
      active = i;
      val = 0;
      lastT = performance.now();
      btn.classList.add('active');
      const loop = (now) => {
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;
        val += dt * speed;
        tickAcc += dt;
        if (tickAcc > 0.12) { sound.screwTick(); tickAcc = 0; }
        needle.style.left = `${Math.min(100, val * 100)}%`;
        btn.style.setProperty('--spin', `${val * 540}deg`);
        if (val >= 1.02) { release(); return; }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
  });

  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  addCleanup(() => { window.removeEventListener('pointerup', release); window.removeEventListener('pointercancel', release); });
}

// 2. HD SOLDER directly over gleaming gold pads of pcb.webp!
function buildSolderHD(el, step, state, tol, spd, finish, addCleanup, cb) {
  const count = step.n || 3;
  if ((state.parts?.timah || 0) <= 0) {
    el.innerHTML = `<div class="mg-board"><div class="mg-sub-label">STOK TIMAH SOLDER HABIS!</div><button type="button" class="btn btn-amber" id="hd-buy-tin">Beli Timah di POS</button></div>`;
    el.querySelector('#hd-buy-tin').onclick = () => cb.onOpenPos();
    return;
  }
  cb.showTip('Tahan pad solder berkedip di PCB HD sampai jarum tepat di zona hijau mengilap!');
  const gStart = Math.max(0.45, 0.56 - tol * 0.42);
  const gEnd = Math.min(0.92, 0.77 + tol * 0.42);
  const spots = [{ x: 22, y: 24 }, { x: 76, y: 28 }, { x: 26, y: 74 }, { x: 74, y: 72 }, { x: 50, y: 50 }].slice(0, count);

  el.innerHTML = `
    <div class="hd-mg-surface">
      <img class="hd-plate" src="./assets/pcb.webp" alt="Papan PCB HD" />
      ${spots.map((s, i) => `<button type="button" class="hd-hotspot ${i === 0 ? 'active' : ''}" data-idx="${i}" style="left:${s.x}%;top:${s.y}%">PAD ${i + 1}</button>`).join('')}
    </div>
    <div class="hd-gauge-dock">
      <div style="font-family:var(--font-mono);font-size:0.76rem;font-weight:700;color:#113a36">TITIK SOLDER: <span id="hdsol-n">0</span>/${count}</div>
      <div class="gauge-wrap">
        <div class="gauge-track">
          <div class="gauge-zone" style="left:${gStart * 100}%;width:${(gEnd - gStart) * 100}%"></div>
          <div class="gauge-zone-warn" style="left:${gEnd * 100}%;right:0"></div>
          <div class="gauge-needle" id="hdsol-needle" style="left:0%"></div>
        </div>
        <div class="gauge-labels" style="color:#463e34;position:relative;height:14px">
          <span>DINGIN</span>
          <span style="position:absolute;left:${((gStart + gEnd) / 2) * 100}%;transform:translateX(-50%);font-weight:700;color:#15803d">PAS MENGILAP</span>
          <span>GOSONG!</span>
        </div>
      </div>
    </div>
  `;

  const needle = el.querySelector('#hdsol-needle');
  const doneTxt = el.querySelector('#hdsol-n');
  const pads = [...el.querySelectorAll('.hd-hotspot')];
  let cur = 0, val = 0, holding = false, raf = null, lastT = 0, sizzleAcc = 0;
  const scores = [];
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = null; holding = false; };
  addCleanup(stop);

  const release = () => {
    if (!holding) return;
    stop();
    const res = gradeZone(val, gStart, gEnd);
    if (res.grade === 'miss') {
      cb.onMiss(val < gStart ? 'SOLDER DINGIN!' : 'GOSONG!');
      sound.miss();
    } else {
      sound.good();
      pads[cur].classList.remove('active');
      pads[cur].classList.add('done');
      pads[cur].textContent = 'OK';
      scores.push(res.score);
      cur++;
      doneTxt.textContent = String(cur);
      if (cur >= count) {
        if (state.parts.timah > 0) state.parts.timah--;
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        finish({ score: avg, grade: avg >= 0.92 ? 'perfect' : 'good', label: 'SOLDERAN MENGILAP!' });
      } else pads[cur].classList.add('active');
    }
    val = 0; needle.style.left = '0%';
  };

  pads.forEach((p, idx) => {
    p.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (idx !== cur || holding) return;
      holding = true; val = 0; lastT = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
        val += dt * 0.58 * spd;
        sizzleAcc += dt;
        if (sizzleAcc > 0.16) { sound.solderSizzle(); sizzleAcc = 0; }
        needle.style.left = `${Math.min(100, val * 100)}%`;
        if (val >= 1.02) { release(); return; }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
  });

  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  addCleanup(() => { window.removeEventListener('pointerup', release); window.removeEventListener('pointercancel', release); });
}

// 3. HD CLEAN (wipe real dust layer directly off HD pcb.webp!)
function buildCleanHD(el, tol, spd, finish, cb, addCleanup) {
  cb.showTip('Tahan & sapukan kuas untuk menghapus debu di atas papan PCB HD!');
  el.innerHTML = `
    <div class="hd-mg-surface">
      <img class="hd-plate" src="./assets/pcb.webp" alt="Papan PCB HD" />
      <canvas id="hdcln-cvs" width="580" height="435" style="position:absolute;inset:0;width:100%;height:100%;cursor:crosshair;touch-action:none"></canvas>
    </div>
    <div class="hd-gauge-dock" style="flex-direction:row;justify-content:space-between">
      <strong style="font-family:var(--font-mono);font-size:0.84rem;color:#113a36">KEBERSIHAN: <span id="hdcln-pct">0</span>%</strong>
      <button type="button" id="hdcln-done" class="btn btn-primary btn-sm" disabled>Selesai Bersihkan</button>
    </div>
  `;

  const canvas = el.querySelector('#hdcln-cvs');
  const ctx = canvas.getContext('2d');
  const pctEl = el.querySelector('#hdcln-pct');
  const doneBtn = el.querySelector('#hdcln-done');
  const spots = Array.from({ length: 48 }, () => ({
    x: 45 + Math.random() * 490,
    y: 40 + Math.random() * 355,
    r: 24 + Math.random() * 26,
    alpha: 0.72 + Math.random() * 0.22,
  }));

  const draw = () => {
    ctx.clearRect(0, 0, 580, 435);
    for (const s of spots) {
      if (s.alpha <= 0.04) continue;
      const g = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, s.r);
      g.addColorStop(0, `rgba(138, 114, 78, ${s.alpha})`);
      g.addColorStop(1, `rgba(138, 114, 78, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
  };
  draw();

  let brushing = false, lastSnd = 0;
  const brushR = 44 * (1 + tol * 0.2) * spd;
  const scrub = (e) => {
    if (!brushing) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (580 / rect.width);
    const my = (e.clientY - rect.top) * (435 / rect.height);
    let hit = 0;
    for (const s of spots) {
      if (s.alpha <= 0.04) continue;
      if (Math.hypot(s.x - mx, s.y - my) < brushR + s.r * 0.4) {
        s.alpha = Math.max(0, s.alpha - 0.18 * spd);
        hit++;
      }
    }
    if (hit && performance.now() - lastSnd > 100) { sound.brushSweep(); lastSnd = performance.now(); }
    const pct = Math.min(100, Math.round((1 - spots.reduce((a, s) => a + s.alpha, 0) / (spots.length * 0.83)) * 100));
    pctEl.textContent = String(Math.max(0, pct));
    if (pct >= 72) doneBtn.disabled = false;
    draw();
    if (pct >= 95) { brushing = false; finish({ score: 1.0, grade: 'perfect', label: 'PCB MENGILAP!' }); }
  };

  const onUp = () => { brushing = false; };
  canvas.addEventListener('pointerdown', (e) => { brushing = true; scrub(e); });
  canvas.addEventListener('pointermove', scrub);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  addCleanup(() => { window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); });

  doneBtn.onclick = () => {
    const pct = Number(pctEl.textContent);
    finish({ score: pct >= 90 ? 1.0 : pct >= 78 ? 0.85 : 0.65, grade: pct >= 90 ? 'perfect' : pct >= 78 ? 'good' : 'ok', label: 'PCB BERSIH!' });
  };
}

// 4. HD PROBE (TP1–TP6 hotspots right over pcb.webp!)
function buildProbeHD(el, spd, finish, addCleanup, cb) {
  cb.showTip('Ukur titik uji TP1–TP6 langsung pada PCB HD, lalu tandai titik menyimpang >8%!');
  const baseVolts = [5.0, 12.0, 3.3, 9.0, 15.0, 1.8];
  const badIdx = Math.floor(Math.random() * 6);
  const pos = [{ x: 20, y: 24 }, { x: 50, y: 20 }, { x: 80, y: 26 }, { x: 18, y: 74 }, { x: 52, y: 78 }, { x: 82, y: 72 }];
  const points = baseVolts.map((exp, i) => ({
    id: `TP${i + 1}`, exp, ...pos[i], isBad: i === badIdx,
    val: Number((exp * (i === badIdx ? (Math.random() < 0.5 ? 0.55 : 1.42) : (1 + (Math.random() - 0.5) * 0.05))).toFixed(2)),
  }));

  el.innerHTML = `
    <div class="hd-mg-surface">
      <img class="hd-plate" src="./assets/pcb.webp" alt="Papan PCB HD" />
      ${points.map((p, i) => `<button type="button" class="hd-hotspot" data-i="${i}" style="left:${p.x}%;top:${p.y}%">${p.id}</button>`).join('')}
    </div>
    <div class="hd-gauge-dock" style="flex-direction:row;justify-content:space-between;flex-wrap:wrap;gap:10px">
      <div style="font-family:var(--font-mono)">
        <div style="font-size:0.65rem;color:#6f6557">MULTIMETER DC</div>
        <strong id="hdpb-val" style="font-size:1.35rem;color:#113a36">--.-- V</strong>
        <span id="hdpb-exp" style="font-size:0.75rem;color:#6f6557;margin-left:8px">Pilih titik uji</span>
      </div>
      <button type="button" id="hdpb-mark" class="btn btn-amber btn-sm" disabled>Tandai Titik Rusak</button>
    </div>
  `;

  const valEl = el.querySelector('#hdpb-val');
  const expEl = el.querySelector('#hdpb-exp');
  const markBtn = el.querySelector('#hdpb-mark');
  const btns = [...el.querySelectorAll('.hd-hotspot')];
  let sel = -1, stable = false, timer = null, wrong = 0;
  addCleanup(() => clearInterval(timer));

  btns.forEach((b, i) => {
    b.onclick = () => {
      clearInterval(timer);
      btns.forEach((x) => x.classList.remove('selected'));
      b.classList.add('selected');
      sel = i; stable = false; markBtn.disabled = true;
      const p = points[i];
      expEl.textContent = `(Skema: ${p.exp.toFixed(1)}V)`;
      let ticks = 0;
      const steps = Math.max(4, Math.round(9 / spd));
      timer = setInterval(() => {
        ticks++;
        if (ticks < steps) {
          valEl.textContent = `${(p.val + (Math.random() - 0.5) * 2.2).toFixed(2)} V`;
        } else {
          clearInterval(timer);
          stable = true;
          b.classList.add('measured');
          valEl.textContent = `${p.val.toFixed(2)} V`;
          const bad = Math.abs(p.val - p.exp) / p.exp > 0.08;
          valEl.style.color = bad ? '#c53030' : '#15803d';
          sound.probeBeep(bad);
          markBtn.disabled = false;
        }
      }, 65);
    };
  });

  markBtn.onclick = () => {
    if (sel === -1 || !stable) return;
    if (points[sel].isBad) {
      finish({ score: wrong === 0 ? 1.0 : 0.85, grade: wrong === 0 ? 'perfect' : 'good', label: 'TITIK RUSAK KETEMU!' });
    } else {
      wrong++;
      sound.miss();
      cb.onMiss('Titik normal! Cari deviasi >8%');
    }
  };
}
