import { PARTS, STEP_META, FORMAT_RP } from './data.js';
import { getToleranceBonus, getToolSpeed, getPartPrice, getDiff } from './state.js';
import { sound } from './audio.js';

// Helper to grade a target-zone hit (returns 'perfect' | 'good' | 'ok' | 'miss')
function gradeZone(val, greenStart, greenEnd) {
  const center = (greenStart + greenEnd) / 2;
  const half = (greenEnd - greenStart) / 2;
  const dist = Math.abs(val - center);
  if (dist <= half * 0.48) return { grade: 'perfect', score: 1.0, label: 'PAS! PERFECT' };
  if (dist <= half) return { grade: 'good', score: 0.85, label: 'HIJAU! BAGUS' };
  if (dist <= half * 1.48) return { grade: 'ok', score: 0.65, label: 'LUMAYAN' };
  return { grade: 'miss', score: 0.0, label: val < greenStart ? 'KURANG!' : 'KELEWAT!' };
}

export function mountMinigame(container, step, state, callbacks) {
  // callbacks: { onComplete(score, grade, label), onMiss(label), onOpenPos(), showTip(text) }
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

  switch (step.type) {
    case 'screws':
      buildScrews(container, step, tol, spd, finish, addCleanup, callbacks);
      break;
    case 'solder':
      buildSolder(container, step, state, tol, spd, finish, addCleanup, callbacks);
      break;
    case 'clean':
      buildClean(container, tol, spd, finish, callbacks);
      break;
    case 'probe':
      buildProbe(container, state, spd, finish, addCleanup, callbacks);
      break;
    case 'quiz':
      buildQuiz(container, state, finish, callbacks);
      break;
    case 'install':
      buildInstall(container, step, state, finish, callbacks);
      break;
    case 'heat':
    case 'seal':
      buildEdgeTrace(container, step.type, tol, spd, finish, addCleanup, callbacks);
      break;
    case 'pry':
      buildPry(container, tol, spd, finish, addCleanup, callbacks);
      break;
    case 'pulltab':
      buildPullTab(container, tol, spd, finish, addCleanup, callbacks);
      break;
    case 'scope':
      buildScope(container, state, tol, finish, addCleanup, callbacks);
      break;
    case 'wind':
      buildWind(container, state, tol, spd, finish, addCleanup, callbacks);
      break;
    case 'strip':
      buildStrip(container, tol, finish, addCleanup, callbacks);
      break;
    case 'repaste':
      buildRepaste(container, tol, finish, addCleanup, callbacks);
      break;
    case 'thermo':
      buildThermo(container, state, tol, finish, addCleanup, callbacks);
      break;
    default:
      buildScrews(container, { n: 4, mode: 'open' }, tol, spd, finish, addCleanup, callbacks);
  }

  return () => {
    cleanups.forEach((fn) => {
      try { fn(); } catch (_) {}
    });
  };
}

// 1. SCREWS (Obeng)
function buildScrews(el, step, tol, spd, finish, addCleanup, cb) {
  const count = step.n || 4;
  const isClose = step.mode === 'close';
  cb.showTip(isClose ? 'Kencangkan kembali semua sekrup di zona hijau!' : 'Lepas semua sekrup. Tahan sampai jarum masuk zona hijau lalu lepas!');

  const gStart = Math.max(0.42, 0.58 - tol * 0.45);
  const gEnd = Math.min(0.92, 0.78 + tol * 0.45);

  el.innerHTML = `
    <div class="mg-casing">
      <div class="mg-sub-label">${isClose ? 'PASANG TUTUP CASING' : 'BUKA TUTUP CASING'} &bull; <span id="scr-done">0</span>/${count}</div>
      <div class="screw-grid" style="${count === 2 ? 'grid-template-columns: repeat(2, 120px); gap: 20px 80px;' : count === 3 ? 'grid-template-columns: repeat(3, 95px); gap: 20px 30px;' : ''}">
        ${Array.from({ length: count }, (_, i) => `<button type="button" class="screw-node" data-idx="${i}" aria-label="Sekrup ${i + 1}"></button>`).join('')}
      </div>
      <div class="gauge-wrap">
        <div class="gauge-track">
          <div class="gauge-zone" style="left:${gStart * 100}%;width:${(gEnd - gStart) * 100}%"></div>
          <div class="gauge-zone-warn" style="left:${gEnd * 100}%;right:0"></div>
          <div class="gauge-needle" id="scr-needle" style="left:0%"></div>
        </div>
        <div class="gauge-labels" style="color:#463e34;position:relative;height:14px">
          <span>SLEK</span>
          <span style="position:absolute;left:${((gStart + gEnd) / 2) * 100}%;transform:translateX(-50%);font-weight:700;color:#15803d">HIJAU PAS</span>
          <span>DOL!</span>
        </div>
      </div>
    </div>
  `;

  const needle = el.querySelector('#scr-needle');
  const doneTxt = el.querySelector('#scr-done');
  const nodes = [...el.querySelectorAll('.screw-node')];
  const scores = [];
  let activeIdx = -1;
  let val = 0;
  let raf = null;
  let lastT = 0;
  let tickAcc = 0;
  const speed = 0.62 * spd;

  const stopLoop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  };
  addCleanup(stopLoop);

  const release = () => {
    if (activeIdx === -1) return;
    stopLoop();
    const btn = nodes[activeIdx];
    const res = gradeZone(val, gStart, gEnd);
    const idx = activeIdx;
    activeIdx = -1;
    btn.classList.remove('active');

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
        const grade = avg >= 0.92 ? 'perfect' : avg >= 0.78 ? 'good' : 'ok';
        finish({ score: avg, grade, label: grade === 'perfect' ? 'SEKRUP RAPI!' : 'SEKRUP SELESAI' });
      }
    }
    val = 0;
    needle.style.left = '0%';
  };

  nodes.forEach((btn, i) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (btn.dataset.done || activeIdx !== -1) return;
      activeIdx = i;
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
        if (val >= 1.02) {
          release();
          return;
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
  });

  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  addCleanup(() => {
    window.removeEventListener('pointerup', release);
    window.removeEventListener('pointercancel', release);
  });
}

// 2. SOLDER
function buildSolder(el, step, state, tol, spd, finish, addCleanup, cb) {
  const count = step.n || 3;
  const hasTin = (state.parts?.timah || 0) > 0;
  cb.showTip('Tahan pad solder sampai indikator panas tepat di zona hijau, lalu angkat solder!');

  if (!hasTin) {
    el.innerHTML = `<div class="mg-board">
      <div class="mg-sub-label">STOK TIMAH SOLDER HABIS!</div>
      <p style="text-align:center;max-width:340px;font-size:0.9rem;">Kamu butuh minimal 1 batang Timah Solder di laci untuk menyolder papan ini.</p>
      <button type="button" class="btn btn-amber" id="btn-go-pos-tin">Beli Timah di Lapak POS</button>
    </div>`;
    el.querySelector('#btn-go-pos-tin').onclick = () => cb.onOpenPos();
    return;
  }

  const gStart = Math.max(0.45, 0.56 - tol * 0.42);
  const gEnd = Math.min(0.92, 0.77 + tol * 0.42);

  el.innerHTML = `
    <div class="mg-board">
      <div class="mg-sub-label">TITIK SOLDER: <span id="sol-done">0</span>/${count}</div>
      <div class="solder-pad-row">
        ${Array.from({ length: count }, (_, i) => `<button type="button" class="solder-pad ${i === 0 ? 'active' : ''}" data-idx="${i}">PAD ${i + 1}</button>`).join('')}
      </div>
      <div class="gauge-wrap">
        <div class="gauge-track">
          <div class="gauge-zone" style="left:${gStart * 100}%;width:${(gEnd - gStart) * 100}%"></div>
          <div class="gauge-zone-warn" style="left:${gEnd * 100}%;right:0"></div>
          <div class="gauge-needle" id="sol-needle" style="left:0%"></div>
        </div>
        <div class="gauge-labels"><span>DINGIN</span><span>PAS MENGILAP</span><span>GOSONG!</span></div>
      </div>
    </div>
  `;

  const needle = el.querySelector('#sol-needle');
  const doneTxt = el.querySelector('#sol-done');
  const pads = [...el.querySelectorAll('.solder-pad')];
  let cur = 0;
  let val = 0;
  let holding = false;
  let raf = null;
  let lastT = 0;
  let sizzleAcc = 0;
  const scores = [];
  const speed = 0.58 * spd;

  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = null; holding = false; };
  addCleanup(stop);

  const release = () => {
    if (!holding) return;
    stop();
    const res = gradeZone(val, gStart, gEnd);
    if (res.grade === 'miss') {
      cb.onMiss(val < gStart ? 'SOLDER DINGIN!' : 'GOSONG! Terlalu lama');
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
        // Consume 1 solder tin at end of solder step
        if (state.parts.timah > 0) state.parts.timah--;
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        const grade = avg >= 0.92 ? 'perfect' : avg >= 0.78 ? 'good' : 'ok';
        finish({ score: avg, grade, label: grade === 'perfect' ? 'SOLDERAN MENGILAP!' : 'SOLDER SELESAI' });
      } else {
        pads[cur].classList.add('active');
      }
    }
    val = 0;
    needle.style.left = '0%';
  };

  pads.forEach((p, idx) => {
    p.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (idx !== cur || holding) return;
      holding = true;
      val = 0;
      lastT = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;
        val += dt * speed;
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
  addCleanup(() => {
    window.removeEventListener('pointerup', release);
    window.removeEventListener('pointercancel', release);
  });
}

// 3. CLEAN (Kuas PCB Canvas)
function buildClean(el, tol, spd, finish, cb) {
  cb.showTip('Tahan tombol mouse/jari lalu sapukan kuas merata ke bercak debu di PCB!');
  el.innerHTML = `
    <div class="mg-board">
      <div class="mg-sub-label">KEBERSIHAN: <span id="cln-pct">0</span>%</div>
      <canvas id="cln-canvas" class="clean-canvas" width="480" height="210"></canvas>
      <div style="display:flex;gap:10px">
        <button type="button" id="cln-done-btn" class="btn btn-primary btn-sm" disabled>Selesai Bersihkan</button>
      </div>
    </div>
  `;

  const canvas = el.querySelector('#cln-canvas');
  const ctx = canvas.getContext('2d');
  const pctTxt = el.querySelector('#cln-pct');
  const doneBtn = el.querySelector('#cln-done-btn');

  // Generate dusty spots
  const spots = [];
  for (let i = 0; i < 42; i++) {
    spots.push({
      x: 42 + Math.random() * 396,
      y: 28 + Math.random() * 154,
      r: 14 + Math.random() * 16,
      alpha: 0.78 + Math.random() * 0.2,
    });
  }

  const draw = () => {
    // PCB base
    ctx.fillStyle = '#155436';
    ctx.fillRect(0, 0, 480, 210);
    // Traces
    ctx.strokeStyle = '#248354';
    ctx.lineWidth = 3;
    for (let y = 30; y < 200; y += 34) {
      ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(460, y); ctx.stroke();
    }
    // Chips & caps
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(190, 68, 92, 68);
    ctx.strokeStyle = '#e8bc55'; ctx.lineWidth = 2; ctx.strokeRect(190, 68, 92, 68);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('IC-AMP', 212, 107);
    // Dust spots
    for (const s of spots) {
      if (s.alpha <= 0.05) continue;
      ctx.fillStyle = `rgba(148, 128, 96, ${s.alpha})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
  };
  draw();

  let brushing = false;
  let lastSnd = 0;
  const brushR = 30 * (1 + tol * 0.2) * spd;

  const scrub = (e) => {
    if (!brushing) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (480 / rect.width);
    const my = (e.clientY - rect.top) * (210 / rect.height);
    let cleaned = 0;
    for (const s of spots) {
      if (s.alpha <= 0.05) continue;
      const d = Math.hypot(s.x - mx, s.y - my);
      if (d < brushR + s.r * 0.5) {
        s.alpha = Math.max(0, s.alpha - 0.19 * spd);
        cleaned++;
      }
    }
    if (cleaned && performance.now() - lastSnd > 110) {
      sound.brushSweep();
      lastSnd = performance.now();
    }
    const rem = spots.reduce((a, s) => a + s.alpha, 0);
    const init = spots.length * 0.88;
    const pct = Math.min(100, Math.round((1 - rem / init) * 100));
    pctTxt.textContent = String(Math.max(0, pct));
    if (pct >= 72) doneBtn.disabled = false;
    draw();
    if (pct >= 96) {
      brushing = false;
      finish({ score: 1.0, grade: 'perfect', label: 'PAPAN MENGILAP!' });
    }
  };

  const onUp = () => { brushing = false; };
  canvas.addEventListener('pointerdown', (e) => { brushing = true; scrub(e); });
  canvas.addEventListener('pointermove', scrub);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  addCleanup(() => {
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  });

  doneBtn.onclick = () => {
    const pct = Number(pctTxt.textContent);
    if (pct >= 90) finish({ score: 1.0, grade: 'perfect', label: 'BERSIH TOTAL!' });
    else if (pct >= 78) finish({ score: 0.85, grade: 'good', label: 'CUKUP BERSIH' });
    else finish({ score: 0.65, grade: 'ok', label: 'LUMAYAN BERSIH' });
  };
}

// 4. PROBE (Multimeter TP1–TP6)
function buildProbe(el, state, spd, finish, addCleanup, cb) {
  cb.showTip('Klik tiap titik uji TP1–TP6, tunggu angka stabil, lalu tandai titik yang menyimpang >8% dari skema!');
  const baseVolts = [5.0, 12.0, 3.3, 9.0, 15.0, 1.8];
  const badIdx = Math.floor(Math.random() * 6);

  const points = baseVolts.map((exp, i) => {
    const isBad = i === badIdx;
    const measured = isBad
      ? Number((exp * (Math.random() < 0.5 ? 0.58 : 1.38)).toFixed(2))
      : Number((exp * (1 + (Math.random() - 0.5) * 0.05)).toFixed(2));
    return { id: `TP${i + 1}`, exp, val: measured, done: false, isBad };
  });

  el.innerHTML = `
    <div class="mg-board">
      <div class="meter-screen">
        <div>
          <div style="font-size:0.65rem;color:#94a3b8">MULTIMETER DC (V)</div>
          <div class="meter-val" id="pb-val">--.--</div>
        </div>
        <div class="meter-exp" id="pb-exp">Pilih titik uji<br/>untuk mengukur</div>
      </div>
      <div class="probe-grid">
        ${points.map((p, i) => `<button type="button" class="tp-btn" data-idx="${i}"><strong>${p.id}</strong><span>Skema: ${p.exp.toFixed(1)}V</span></button>`).join('')}
      </div>
      <button type="button" id="pb-mark" class="btn btn-amber" disabled>Tandai Titik Ini Rusak</button>
    </div>
  `;

  const valEl = el.querySelector('#pb-val');
  const expEl = el.querySelector('#pb-exp');
  const markBtn = el.querySelector('#pb-mark');
  const btns = [...el.querySelectorAll('.tp-btn')];
  let selected = -1;
  let stable = false;
  let timer = null;
  let wrongTries = 0;

  addCleanup(() => clearInterval(timer));

  btns.forEach((b, i) => {
    b.onclick = () => {
      clearInterval(timer);
      btns.forEach((x) => x.classList.remove('selected'));
      b.classList.add('selected');
      selected = i;
      stable = false;
      markBtn.disabled = true;
      valEl.classList.remove('bad');
      const p = points[i];
      expEl.innerHTML = `Skema ${p.id}:<br/><strong>${p.exp.toFixed(2)} V</strong>`;
      let ticks = 0;
      const steps = Math.max(4, Math.round(9 / spd));
      timer = setInterval(() => {
        ticks++;
        if (ticks < steps) {
          valEl.textContent = (p.val + (Math.random() - 0.5) * 2.4).toFixed(2);
        } else {
          clearInterval(timer);
          stable = true;
          b.classList.add('measured');
          b.querySelector('span').textContent = `Hasil: ${p.val.toFixed(2)}V`;
          valEl.textContent = p.val.toFixed(2);
          const dev = Math.abs(p.val - p.exp) / p.exp;
          valEl.classList.toggle('bad', dev > 0.08);
          sound.probeBeep(dev > 0.08);
          markBtn.disabled = false;
        }
      }, 65);
    };
  });

  markBtn.onclick = () => {
    if (selected === -1 || !stable) return;
    if (points[selected].isBad) {
      const grade = wrongTries === 0 ? 'perfect' : wrongTries === 1 ? 'good' : 'ok';
      const score = wrongTries === 0 ? 1.0 : wrongTries === 1 ? 0.85 : 0.65;
      finish({ score, grade, label: 'TITIK RUSAK KETEMU!' });
    } else {
      wrongTries++;
      cb.onMiss('Titik ini normal! Cek deviasi >8%');
      sound.miss();
    }
  };
}

// 5. QUIZ (Resistor Color Bands)
function buildQuiz(el, state, finish, cb) {
  const diff = getDiff(state);
  const colors = [
    { name: 'Hitam', hex: '#111827', d: 0 },
    { name: 'Coklat', hex: '#78350f', d: 1 },
    { name: 'Merah', hex: '#dc2626', d: 2 },
    { name: 'Oranye', hex: '#f97316', d: 3 },
    { name: 'Kuning', hex: '#facc15', d: 4 },
    { name: 'Hijau', hex: '#16a34a', d: 5 },
    { name: 'Biru', hex: '#2563eb', d: 6 },
    { name: 'Ungu', hex: '#7c3aed', d: 7 },
  ];
  const d1 = 1 + Math.floor(Math.random() * 6);
  const d2 = Math.floor(Math.random() * 7);
  const multPow = 1 + Math.floor(Math.random() * 3); // x10, x100, x1k
  const ohms = (d1 * 10 + d2) * Math.pow(10, multPow);
  const fmtOhm = (v) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)} kΩ` : `${v} Ω`);
  const correctLabel = fmtOhm(ohms);

  const optsSet = new Set([correctLabel]);
  while (optsSet.size < 4) {
    const fake = (10 + Math.floor(Math.random() * 80)) * Math.pow(10, 1 + Math.floor(Math.random() * 3));
    optsSet.add(fmtOhm(fake));
  }
  const opts = [...optsSet].sort(() => Math.random() - 0.5);

  cb.showTip('Hitung: (Gelang 1)(Gelang 2) × 10^(Gelang 3).');

  el.innerHTML = `
    <div class="mg-board">
      <div class="mg-sub-label">BACA NILAI RESISTOR (${colors[d1].name} - ${colors[d2].name} - ${colors[multPow].name} - Emas)</div>
      <div class="resistor-display">
        <div class="res-band" style="background:${colors[d1].hex}"></div>
        <div class="res-band" style="background:${colors[d2].hex}"></div>
        <div class="res-band" style="background:${colors[multPow].hex}"></div>
        <div class="res-band" style="background:#eab308"></div>
      </div>
      <div class="quiz-options">
        ${opts.map((o) => `<button type="button" class="btn btn-ghost quiz-opt" data-val="${o}">${o}</button>`).join('')}
      </div>
      ${diff.quizHintAllowed ? `
        <div class="color-legend">
          ${colors.map((c) => `<span class="legend-dot"><i style="background:${c.hex}"></i>${c.d}=${c.name}</span>`).join('')}
        </div>` : `<div class="mg-sub-label" style="background:#7f1d1d">Mode WNI: Tanpa contekan warna!</div>`
      }
    </div>
  `;

  let tries = 0;
  el.querySelectorAll('.quiz-opt').forEach((btn) => {
    btn.onclick = () => {
      if (btn.dataset.val === correctLabel) {
        finish({ score: tries === 0 ? 1.0 : 0.72, grade: tries === 0 ? 'perfect' : 'ok', label: 'KODE BENAR!' });
      } else {
        tries++;
        btn.disabled = true;
        btn.style.opacity = '0.35';
        sound.miss();
        cb.onMiss('Nilai resistor salah!');
      }
    };
  });
}

// 6. INSTALL (Swap part from inventory)
function buildInstall(el, step, state, finish, cb) {
  const pid = step.part || 'resistor';
  const part = PARTS[pid] || PARTS.resistor;
  const stock = state.parts?.[pid] || 0;
  cb.showTip(`Ganti ${part.name}: lepas yang rusak, pasang yang baru dari laci, lalu kunci klipnya!`);

  if (stock <= 0) {
    const price = getPartPrice(state, pid);
    el.innerHTML = `<div class="mg-board">
      <div class="mg-sub-label" style="background:#7f1d1d">STOK KOSONG: ${part.name.toUpperCase()}</div>
      <p style="text-align:center;max-width:340px;font-size:0.9rem;">Kamu tidak punya ${part.name} di laci. Beli paket isi ${part.packQty} seharga <strong>${FORMAT_RP(price)}</strong> di Lapak POS.</p>
      <button type="button" class="btn btn-amber" id="btn-go-pos">Buka Lapak POS</button>
    </div>`;
    el.querySelector('#btn-go-pos').onclick = () => cb.onOpenPos();
    return;
  }

  let stage = 0; // 0 remove old, 1 place new, 2 lock clip
  const render = () => {
    const statusText =
      stage === 0 ? `${part.name} Lama (GOSONG)` :
      stage === 1 ? 'Slot Kosong — Pasang Baru!' :
      `${part.name} Baru — Kunci Klip!`;
    const btnText =
      stage === 0 ? '1. Lepas Komponen Rusak' :
      stage === 1 ? `2. Pasang ${part.name} Baru (Stok: ${stock})` :
      '3. Tekan Konektor Sampai KLIK!';
    const cls = stage === 0 ? 'old' : stage === 2 ? 'ready' : '';
    el.innerHTML = `
      <div class="mg-board">
        <div class="mg-sub-label">GANTI PART: ${part.name.toUpperCase()}</div>
        <div class="install-stage-box">
          <div class="part-slot ${cls}">
            <span style="font-size:2rem">${stage === 0 ? '💨' : stage === 1 ? '⬜' : '✨'}</span>
            <strong>${statusText}</strong>
          </div>
          <button type="button" id="inst-act-btn" class="btn btn-amber btn-lg">${btnText}</button>
        </div>
      </div>
    `;
    el.querySelector('#inst-act-btn').onclick = () => {
      sound.click();
      if (stage < 2) {
        stage++;
        render();
      } else {
        if (state.parts[pid] > 0) state.parts[pid]--;
        finish({ score: 1.0, grade: 'perfect', label: 'KLIK! TERPASANG' });
      }
    };
  };
  render();
}

// 7 & 8. HEAT / SEAL (Trace 4 bezel segments within PAS zone)
function buildEdgeTrace(el, mode, tol, spd, finish, addCleanup, cb) {
  const isHeat = mode === 'heat';
  cb.showTip(isHeat
    ? 'Tahan pada tiap sisi casing HP sampai suhu masuk zona PAS (kuning-hijau).'
    : 'Oleskan lem merata di tiap sisi casing dengan kecepatan PAS!');

  const gStart = Math.max(0.35, 0.5 - tol * 0.42);
  const gEnd = Math.min(0.9, 0.78 + tol * 0.42);
  const sides = ['Atas', 'Kanan', 'Bawah', 'Kiri'];
  let cur = 0;
  let val = 0;
  let holding = false;
  let raf = null;
  let lastT = 0;
  const scores = [];
  const speed = (isHeat ? 0.56 : 0.62) * spd;

  el.innerHTML = `
    <div class="mg-casing">
      <div class="mg-sub-label">${isHeat ? 'PANASKAN LEM CASING HP' : 'OLES LEM PENUTUP HP'}</div>
      <div class="edge-grid">
        ${sides.map((s, i) => `<button type="button" class="edge-seg ${i === 0 ? 'active' : ''}" data-i="${i}">${s}</button>`).join('')}
      </div>
      <div class="gauge-wrap">
        <div class="gauge-track">
          <div class="gauge-zone" style="left:${gStart * 100}%;width:${(gEnd - gStart) * 100}%"></div>
          <div class="gauge-zone-warn" style="left:${gEnd * 100}%;right:0"></div>
          <div class="gauge-needle" id="edg-needle" style="left:0%"></div>
        </div>
        <div class="gauge-labels" style="color:#463e34"><span>${isHeat ? 'DINGIN' : 'PUTUS'}</span><span>PAS</span><span>${isHeat ? 'GOSONG' : 'MELUBER'}</span></div>
      </div>
    </div>
  `;

  const needle = el.querySelector('#edg-needle');
  const segs = [...el.querySelectorAll('.edge-seg')];
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = null; holding = false; };
  addCleanup(stop);

  const release = () => {
    if (!holding) return;
    stop();
    const res = gradeZone(val, gStart, gEnd);
    if (res.grade === 'miss') {
      cb.onMiss(isHeat ? 'Suhu tidak pas!' : 'Kecepatan lem meleset!');
      sound.miss();
    } else {
      sound.good();
      segs[cur].classList.remove('active');
      segs[cur].classList.add('done');
      scores.push(res.score);
      cur++;
      if (cur >= sides.length) {
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        finish({ score: avg, grade: avg >= 0.9 ? 'perfect' : 'good', label: isHeat ? 'LEM MELUNAK!' : 'TERSEGEL RAPI!' });
      } else {
        segs[cur].classList.add('active');
      }
    }
    val = 0;
    needle.style.left = '0%';
  };

  segs.forEach((s, i) => {
    s.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (i !== cur || holding) return;
      holding = true;
      val = 0;
      lastT = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;
        val += dt * speed;
        needle.style.left = `${Math.min(100, val * 100)}%`;
        if (val >= 1.02) { release(); return; }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
  });

  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  addCleanup(() => {
    window.removeEventListener('pointerup', release);
    window.removeEventListener('pointercancel', release);
  });
}

// 9. PRY (Suction Cup + 6 Clips)
function buildPry(el, tol, spd, finish, addCleanup, cb) {
  cb.showTip('Tahan tarik Suction Cup sampai celah hijau, lalu klik cepat semua pengait!');
  const gStart = Math.max(0.45, 0.56 - tol * 0.4);
  const gEnd = Math.min(0.92, 0.8 + tol * 0.4);
  let phase = 'pull';
  let val = 0;
  let raf = null;
  let lastT = 0;
  let pullScore = 1.0;

  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = null; };
  addCleanup(stop);

  const renderClips = () => {
    let popped = 0;
    el.innerHTML = `
      <div class="mg-casing">
        <div class="mg-sub-label">CONGKEL 6 PENGAIT: <span id="clp-n">0</span>/6</div>
        <div class="edge-grid" style="grid-template-columns: repeat(3, 1fr)">
          ${Array.from({ length: 6 }, (_, i) => `<button type="button" class="edge-seg active" data-i="${i}">Klip ${i + 1}</button>`).join('')}
        </div>
      </div>
    `;
    el.querySelectorAll('.edge-seg').forEach((b) => {
      b.onclick = () => {
        if (b.dataset.done) return;
        b.dataset.done = '1';
        b.classList.remove('active');
        b.classList.add('done');
        sound.click();
        popped++;
        el.querySelector('#clp-n').textContent = String(popped);
        if (popped === 6) {
          finish({ score: pullScore, grade: pullScore >= 0.9 ? 'perfect' : 'good', label: 'LAYAR TERBUKA!' });
        }
      };
    });
  };

  el.innerHTML = `
    <div class="mg-casing">
      <div class="mg-sub-label">TAHAN TARIK SUCTION CUP</div>
      <div class="gauge-wrap">
        <div class="gauge-track">
          <div class="gauge-zone" style="left:${gStart * 100}%;width:${(gEnd - gStart) * 100}%"></div>
          <div class="gauge-zone-warn" style="left:${gEnd * 100}%;right:0"></div>
          <div class="gauge-needle" id="pry-needle" style="left:0%"></div>
        </div>
        <div class="gauge-labels" style="color:#463e34"><span>RAPAT</span><span>CELAH PAS</span><span>RETAK!</span></div>
      </div>
      <button type="button" id="pry-hold" class="hold-pad-btn">Tahan &amp; Tarik Cup</button>
    </div>
  `;

  const needle = el.querySelector('#pry-needle');
  const btn = el.querySelector('#pry-hold');
  let holding = false;

  const release = () => {
    if (phase !== 'pull' || !holding) return;
    holding = false;
    stop();
    const res = gradeZone(val, gStart, gEnd);
    if (res.grade === 'miss') {
      cb.onMiss(val < gStart ? 'Celah belum terbuka!' : 'Terlalu kuat! Coba lagi');
      sound.miss();
      val = 0;
      needle.style.left = '0%';
    } else {
      pullScore = res.score;
      sound.good();
      phase = 'clips';
      renderClips();
    }
  };

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (phase !== 'pull') return;
    holding = true;
    val = 0;
    lastT = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      val += dt * 0.56 * spd;
      needle.style.left = `${Math.min(100, val * 100)}%`;
      if (val >= 1.02) { release(); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  });

  window.addEventListener('pointerup', release);
  addCleanup(() => window.removeEventListener('pointerup', release));
}

// 10. PULLTAB (Steady tension pull)
function buildPullTab(el, tol, spd, finish, addCleanup, cb) {
  cb.showTip('Tahan tarik untuk melepas lem baterai. Jika tegangan tinggi, lepas sebentar — jangan sampai putus!');
  let progress = 0;
  let tension = 0;
  let holding = false;
  let lastT = performance.now();
  let raf = null;

  el.innerHTML = `
    <div class="mg-casing">
      <div class="mg-sub-label">TARIK PULL-TAB: <span id="pt-pct">0</span>%</div>
      <div class="gauge-wrap">
        <div style="font-size:0.72rem;font-weight:700;color:#463e34">TEGANGAN KARET</div>
        <div class="gauge-track">
          <div class="gauge-zone" style="left:15%;width:${Math.min(70, 56 + tol * 20)}%"></div>
          <div class="gauge-zone-warn" style="left:${Math.min(86, 72 + tol * 20)}%;right:0"></div>
          <div class="gauge-needle" id="pt-ten" style="left:0%"></div>
        </div>
      </div>
      <div class="gauge-wrap">
        <div style="font-size:0.72rem;font-weight:700;color:#463e34">PROGRES TARIKAN</div>
        <div class="gauge-track" style="height:18px">
          <div id="pt-bar" style="height:100%;width:0%;background:#1f9d55"></div>
        </div>
      </div>
      <button type="button" id="pt-btn" class="hold-pad-btn">Tahan untuk Tarik</button>
    </div>
  `;

  const tenEl = el.querySelector('#pt-ten');
  const barEl = el.querySelector('#pt-bar');
  const pctEl = el.querySelector('#pt-pct');
  const btn = el.querySelector('#pt-btn');
  const dangerLine = Math.min(0.95, 0.8 + tol * 0.14);

  const loop = (now) => {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    if (holding) {
      tension = Math.min(1.05, tension + dt * 0.56);
      if (tension > 0.18 && tension < dangerLine) {
        progress = Math.min(100, progress + dt * 42 * spd);
      }
      if (tension >= dangerLine + 0.12) {
        holding = false;
        tension = 0;
        progress = Math.max(0, progress - 22);
        sound.miss();
        cb.onMiss('Karet hampir putus! Kendurkan!');
      }
    } else {
      tension = Math.max(0, tension - dt * 0.85);
    }
    tenEl.style.left = `${Math.min(100, tension * 100)}%`;
    barEl.style.width = `${progress}%`;
    pctEl.textContent = String(Math.round(progress));
    if (progress >= 100) {
      finish({ score: 1.0, grade: 'perfect', label: 'BATERAI LEPAS RAPI!' });
      return;
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  addCleanup(() => cancelAnimationFrame(raf));

  const onUp = () => { holding = false; };
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); holding = true; });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  addCleanup(() => {
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  });
}

// 11. SCOPE (Oscilloscope CRT Matching)
function buildScope(el, state, tol, finish, addCleanup, cb) {
  const waves = ['sine', 'saw', 'square'];
  const waveNames = { sine: 'Sinus', saw: 'Gigi Gergaji', square: 'Kotak' };
  const targetWave = waves[Math.floor(Math.random() * waves.length)];
  const targetAmp = 1.6 + Math.random() * 1.1; // target peak around 1.6–2.7 div
  const targetCycles = 2.4 + Math.random() * 1.8;

  const hasAuto = (state.tools?.osiloskop || 1) >= 2 || state.difficulty === 'mudah';
  cb.showTip('Samakan bentuk gelombang, Volt/Div, dan Time/Div hingga kurva hijau menumpuk garis putus-putus!');

  el.innerHTML = `
    <div class="mg-board">
      <div class="mg-sub-label">TARGET: ${waveNames[targetWave].toUpperCase()} &bull; COCOKKAN KURVA</div>
      <canvas id="sc-cvs" class="scope-crt" width="460" height="175"></canvas>
      <div class="scope-controls">
        <label>Bentuk
          <select id="sc-wave">
            <option value="sine">Sinus</option>
            <option value="saw">Gigi Gergaji</option>
            <option value="square">Kotak</option>
          </select>
        </label>
        <label>Volt/Div
          <input id="sc-amp" type="range" min="0.6" max="3.6" step="0.1" value="1.0" />
        </label>
        <label>Time/Div
          <input id="sc-cyc" type="range" min="1.0" max="6.0" step="0.2" value="5.2" />
        </label>
        ${hasAuto ? '<button type="button" id="sc-auto" class="btn btn-ghost btn-sm">AUTO</button>' : ''}
        <button type="button" id="sc-ok" class="btn btn-amber btn-sm">Konfirmasi</button>
      </div>
    </div>
  `;

  const cvs = el.querySelector('#sc-cvs');
  const ctx = cvs.getContext('2d');
  const wSel = el.querySelector('#sc-wave');
  const aInp = el.querySelector('#sc-amp');
  const cInp = el.querySelector('#sc-cyc');
  wSel.value = waves[(waves.indexOf(targetWave) + 1) % 3];

  const sample = (type, phase) => {
    const p = phase - Math.floor(phase);
    if (type === 'sine') return Math.sin(p * Math.PI * 2);
    if (type === 'square') return p < 0.5 ? 1 : -1;
    return 2 * p - 1; // saw
  };

  let raf = null;
  let t = 0;
  const draw = () => {
    t += 0.016;
    ctx.fillStyle = '#051a11';
    ctx.fillRect(0, 0, 460, 175);
    // Grid
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 460; x += 46) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 175); ctx.stroke(); }
    for (let y = 0; y <= 175; y += 35) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(460, y); ctx.stroke(); }

    const mid = 87.5;
    // Target ghost wave
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= 460; x += 2) {
      const y = mid - sample(targetWave, (x / 460) * targetCycles + t * 0.22) * targetAmp * 22;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // Player live wave
    const curAmp = Number(aInp.value);
    const curCyc = Number(cInp.value);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let x = 0; x <= 460; x += 2) {
      const y = mid - sample(wSel.value, (x / 460) * curCyc + t * 0.22) * curAmp * 22;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    raf = requestAnimationFrame(draw);
  };
  draw();
  addCleanup(() => cancelAnimationFrame(raf));

  const autoBtn = el.querySelector('#sc-auto');
  if (autoBtn) {
    autoBtn.onclick = () => {
      cInp.value = targetCycles.toFixed(1);
      sound.click();
    };
  }

  el.querySelector('#sc-ok').onclick = () => {
    const waveOk = wSel.value === targetWave;
    const ampErr = Math.abs(Number(aInp.value) - targetAmp);
    const cycErr = Math.abs(Number(cInp.value) - targetCycles);
    const lim = 0.48 + tol * 0.55;
    if (!waveOk) {
      sound.miss();
      cb.onMiss('Bentuk gelombang salah!');
      return;
    }
    if (ampErr <= lim && cycErr <= lim * 1.45) {
      const score = ampErr < lim * 0.5 && cycErr < lim * 0.7 ? 1.0 : 0.85;
      finish({ score, grade: score === 1 ? 'perfect' : 'good', label: 'SINYAL SINKRON!' });
    } else {
      sound.miss();
      cb.onMiss('Atur ulang Volt/Div & Time/Div!');
    }
  };
}

// 12. WIND (Dinamo Coil Winding)
function buildWind(el, state, tol, spd, finish, addCleanup, cb) {
  const hasWire = (state.parts?.kawat || 0) > 0;
  if (!hasWire) {
    el.innerHTML = `<div class="mg-board"><div class="mg-sub-label">STOK KAWAT EMAIL HABIS!</div><button type="button" class="btn btn-amber" id="go-pos-w">Beli Kawat Email di POS</button></div>`;
    el.querySelector('#go-pos-w').onclick = () => cb.onOpenPos();
    return;
  }
  cb.showTip('Tahan putar crank untuk menggulung kawat tembaga di kecepatan zona hijau!');
  let turns = 0;
  let rpm = 0;
  let holding = false;
  let raf = null;
  let lastT = performance.now();

  el.innerHTML = `
    <div class="mg-board">
      <div class="mg-sub-label">LILITAN DINAMO: <span id="wd-pct">0</span>%</div>
      <div style="font-size:3rem;transition:transform 0.05s" id="wd-spool">🌀</div>
      <div class="gauge-wrap">
        <div class="gauge-track">
          <div class="gauge-zone" style="left:32%;width:${Math.min(54, 40 + tol * 25)}%"></div>
          <div class="gauge-zone-warn" style="left:${Math.min(86, 74 + tol * 20)}%;right:0"></div>
          <div class="gauge-needle" id="wd-rpm" style="left:0%"></div>
        </div>
        <div class="gauge-labels"><span>PELAN</span><span>KECEPATAN PAS</span><span>PUTUS!</span></div>
      </div>
      <button type="button" id="wd-btn" class="hold-pad-btn">Tahan Gulung Kawat</button>
    </div>
  `;

  const spool = el.querySelector('#wd-spool');
  const rpmEl = el.querySelector('#wd-rpm');
  const pctEl = el.querySelector('#wd-pct');
  const btn = el.querySelector('#wd-btn');
  let angle = 0;

  const loop = (now) => {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    if (holding) {
      rpm = Math.min(1.05, rpm + dt * 0.58);
    } else {
      rpm = Math.max(0, rpm - dt * 0.52);
    }
    if (rpm > 0.92) {
      holding = false;
      rpm = 0.2;
      turns = Math.max(0, turns - 15);
      sound.miss();
      cb.onMiss('Terlalu cepat! Kawat selip');
    } else if (rpm >= 0.28) {
      turns = Math.min(100, turns + dt * 36 * spd);
      angle += dt * rpm * 720;
    }
    spool.style.transform = `rotate(${angle}deg)`;
    rpmEl.style.left = `${Math.min(100, rpm * 100)}%`;
    pctEl.textContent = String(Math.round(turns));
    if (turns >= 100) {
      if (state.parts.kawat > 0) state.parts.kawat--;
      finish({ score: 1.0, grade: 'perfect', label: 'DINAMO RAPI!' });
      return;
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  addCleanup(() => cancelAnimationFrame(raf));

  const onUp = () => { holding = false; };
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); holding = true; });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  addCleanup(() => {
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  });
}

// 13. STRIP (Cut & Strip Cord)
function buildStrip(el, tol, finish, addCleanup, cb) {
  cb.showTip('Geser pisau potong melewati bagian kabel gosong lalu potong tepat di garis kuning!');
  const target = 62;
  el.innerHTML = `
    <div class="mg-casing">
      <div class="mg-sub-label">POTONG &amp; KUPAS KABEL SETRIKA</div>
      <div style="width:min(420px,95%);position:relative;height:40px;background:#334155;border-radius:8px;border:2.5px solid #1f1b16;overflow:hidden">
        <div style="position:absolute;left:0;top:0;bottom:0;width:45%;background:#1f1b16;display:flex;align-items:center;justify-content:center;color:#f87171;font-family:monospace;font-size:0.7rem">GOSONG</div>
        <div style="position:absolute;left:${target}%;top:0;bottom:0;width:8px;background:#facc15;transform:translateX(-50%)"></div>
      </div>
      <input id="str-range" type="range" min="10" max="95" value="25" style="width:min(420px,95%)" />
      <div style="font-family:monospace;font-size:0.84rem">Posisi Tang: <strong id="str-pos">25</strong>%</div>
      <button type="button" id="str-cut" class="btn btn-amber">Potong &amp; Kupas</button>
    </div>
  `;
  const range = el.querySelector('#str-range');
  const posEl = el.querySelector('#str-pos');
  range.oninput = () => { posEl.textContent = range.value; };
  el.querySelector('#str-cut').onclick = () => {
    const v = Number(range.value);
    const err = Math.abs(v - target);
    const win = 8 + tol * 18;
    if (v < 46) {
      sound.miss();
      cb.onMiss('Masih di bagian gosong!');
    } else if (err <= win * 0.5) {
      finish({ score: 1.0, grade: 'perfect', label: 'POTONGAN PAS!' });
    } else if (err <= win * 1.3) {
      finish({ score: 0.85, grade: 'good', label: 'KUPASAN RAPI' });
    } else {
      sound.miss();
      cb.onMiss('Terlalu jauh! Geser ke garis kuning');
    }
  };
}

// 14. REPASTE (Laptop thermal paste)
function buildRepaste(el, tol, finish, addCleanup, cb) {
  cb.showTip('Lap pasta kering sampai bersih, lalu tahan tuang pasta baru tepat di cincin target!');
  let phase = 'wipe';
  let val = 0;
  let raf = null;
  let lastT = 0;
  const gStart = Math.max(0.45, 0.56 - tol * 0.4);
  const gEnd = Math.min(0.88, 0.74 + tol * 0.4);

  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = null; };
  addCleanup(stop);

  const renderPaste = () => {
    el.innerHTML = `
      <div class="mg-board">
        <div class="mg-sub-label">TAKAR PASTA TERMAL BARU</div>
        <div class="gauge-wrap">
          <div class="gauge-track">
            <div class="gauge-zone" style="left:${gStart * 100}%;width:${(gEnd - gStart) * 100}%"></div>
            <div class="gauge-zone-warn" style="left:${gEnd * 100}%;right:0"></div>
            <div class="gauge-needle" id="rp-n" style="left:0%"></div>
          </div>
          <div class="gauge-labels"><span>KURANG</span><span>PAS</span><span>MELUBER!</span></div>
        </div>
        <button type="button" id="rp-btn" class="hold-pad-btn">Tahan Tuang Pasta</button>
      </div>
    `;
    const nEl = el.querySelector('#rp-n');
    const btn = el.querySelector('#rp-btn');
    let holding = false;
    const rel = () => {
      if (!holding) return;
      holding = false;
      stop();
      const res = gradeZone(val, gStart, gEnd);
      if (res.grade === 'miss') {
        cb.onMiss(val < gStart ? 'Terlalu sedikit!' : 'Meluber! Ulangi');
        sound.miss();
        val = 0; nEl.style.left = '0%';
      } else {
        finish({ score: res.score, grade: res.grade, label: 'PASTA TERMAL PAS!' });
      }
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      holding = true;
      val = 0;
      lastT = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;
        val += dt * 0.52;
        nEl.style.left = `${Math.min(100, val * 100)}%`;
        if (val >= 1.02) { rel(); return; }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
    window.addEventListener('pointerup', rel);
    addCleanup(() => window.removeEventListener('pointerup', rel));
  };

  let wipes = 0;
  el.innerHTML = `
    <div class="mg-board">
      <div class="mg-sub-label">BERSIHKAN PASTA KERING (<span id="wp-c">0</span>/5)</div>
      <button type="button" id="wp-chip" class="part-slot old" style="width:180px;height:110px;cursor:pointer;color:#fff">
        <span style="font-size:2rem">🧼</span>
        <strong>Klik / Gosok Chip</strong>
      </button>
    </div>
  `;
  el.querySelector('#wp-chip').onclick = () => {
    wipes++;
    sound.brushSweep();
    el.querySelector('#wp-c').textContent = String(wipes);
    if (wipes >= 5 && phase === 'wipe') {
      phase = 'paste';
      renderPaste();
    }
  };
}

// 15. THERMO (Rice Cooker Setel Cetrek)
function buildThermo(el, state, tol, finish, addCleanup, cb) {
  const targetTemp = 103; // ideal rice cooker snap temp
  const secretOffset = Math.floor(Math.random() * 11) - 5; // dial shift
  const idealDial = 5 + secretOffset * 0.4;
  cb.showTip('Geser setelan tuas lalu tekan COOK. Target loncat cetrek: 101°C – 105°C!');

  el.innerHTML = `
    <div class="mg-casing">
      <div class="mg-sub-label">SETEL CETREK TERMOSTAT &bull; TARGET 103°C</div>
      <div class="meter-screen" style="margin:auto">
        <div>
          <div style="font-size:0.65rem;color:#94a3b8">TERMOMETER PELAT</div>
          <div class="meter-val" id="th-temp">-- °C</div>
        </div>
        <div class="meter-exp" id="th-hint">Atur dial lalu<br/>tekan COOK</div>
      </div>
      <div style="display:flex;align-items:center;gap:12px;width:min(380px,95%)">
        <span style="font-family:monospace;font-weight:700">Dial</span>
        <input id="th-dial" type="range" min="1" max="9" step="0.5" value="5" style="flex:1" />
        <strong id="th-dval" style="font-family:monospace">5.0</strong>
      </div>
      <button type="button" id="th-cook" class="btn btn-amber">Tekan COOK &amp; Uji</button>
    </div>
  `;
  const dial = el.querySelector('#th-dial');
  const dVal = el.querySelector('#th-dval');
  const tempEl = el.querySelector('#th-temp');
  const hintEl = el.querySelector('#th-hint');
  dial.oninput = () => { dVal.textContent = Number(dial.value).toFixed(1); };

  el.querySelector('#th-cook').onclick = () => {
    const val = Number(dial.value);
    const popTemp = Math.round(targetTemp + (val - idealDial) * 5.2);
    tempEl.textContent = `${popTemp} °C`;
    const err = Math.abs(popTemp - targetTemp);
    const win = 2.5 + tol * 5;
    if (err <= win) {
      finish({ score: err <= 1.2 ? 1.0 : 0.85, grade: err <= 1.2 ? 'perfect' : 'good', label: `CETREK PAS ${popTemp}°C!` });
    } else if (popTemp < targetTemp) {
      sound.miss();
      hintEl.innerHTML = `<span style="color:#f87171">Terlalu cepat!</span><br/>Naikkan dial.`;
      cb.onMiss('Nasi masih mentah!');
    } else {
      sound.miss();
      hintEl.innerHTML = `<span style="color:#f87171">Terlalu lama!</span><br/>Turunkan dial.`;
      cb.onMiss('Nasi berkerak gosong!');
    }
  };
}
