// Rich animated 2.5D Indonesian electronics repair kiosk scene

export class ShopCanvas {
  constructor(canvas, getState, onCounterClick) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.getState = getState;
    this.onCounterClick = onCounterClick;
    this.time = 0;
    this.raf = null;
    this.rainDrops = Array.from({ length: 75 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 14 + Math.random() * 14,
      spd: 0.75 + Math.random() * 0.55,
    }));
    this.motes = Array.from({ length: 18 }, () => ({
      x: 0.15 + Math.random() * 0.7,
      y: 0.25 + Math.random() * 0.5,
      r: 1.5 + Math.random() * 2,
      spd: 0.015 + Math.random() * 0.02,
      phase: Math.random() * Math.PI * 2,
    }));
    this.scooterX = -0.2;
    this.customerHitbox = null;

    this.handleResize = this.resize.bind(this);
    window.addEventListener('resize', this.handleResize);
    this.resize();

    this.canvas.addEventListener('click', (e) => {
      if (!this.customerHitbox) return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const hb = this.customerHitbox;
      if (mx >= hb.x && mx <= hb.x + hb.w && my >= hb.y && my <= hb.y + hb.h) {
        this.onCounterClick?.();
      }
    });
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  start() {
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.time += dt;
      this.draw(dt);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.handleResize);
  }

  draw(dt) {
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;
    const st = this.getState();

    const mins = st ? st.minutes : 570; // 09:30 ambient on title screen
    const isEvening = mins >= 1020; // >= 17:00
    const isRaining = st?.eventToday === 'rain';
    const powerOut = st?.powerCutActive && !st?.powerCutFixed;
    const hasRuko = !!st?.upgrades?.ruko;

    ctx.clearRect(0, 0, W, H);

    // 1. Exterior sky / street top strip
    const dayRatio = Math.max(0, Math.min(1, (mins - 480) / 540));
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.34);
    if (isEvening) {
      skyGrad.addColorStop(0, '#1e293b');
      skyGrad.addColorStop(1, '#43304f');
    } else if (isRaining) {
      skyGrad.addColorStop(0, '#5a6b73');
      skyGrad.addColorStop(1, '#8ea1a8');
    } else if (dayRatio > 0.72) {
      skyGrad.addColorStop(0, '#7a5c61');
      skyGrad.addColorStop(1, '#e89d6b');
    } else {
      skyGrad.addColorStop(0, '#62a4b8');
      skyGrad.addColorStop(1, '#d7ebf0');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H * 0.36);

    // Road backdrop far background
    ctx.fillStyle = isEvening ? '#2b2d34' : '#6c6e6a';
    ctx.fillRect(0, H * 0.25, W, H * 0.14);

    // Rival shop banner across the street (Day 5+)
    if (st?.rivalActive) {
      const rw = Math.min(200, W * 0.24);
      const rx = W * 0.12;
      const ry = H * 0.11;
      ctx.fillStyle = '#7f1d1d';
      ctx.strokeStyle = '#1f1b16';
      ctx.lineWidth = 2.5;
      roundRect(ctx, rx, ry, rw, 50, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BENGKEL SEBERANG', rx + rw / 2, ry + 20);
      ctx.fillStyle = '#fecaca';
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.fillText('DISKON SERVIS 20%!', rx + rw / 2, ry + 38);
    }

    // Passing scooter silhouette in street
    this.scooterX += dt * 0.11;
    if (this.scooterX > 1.2) this.scooterX = -0.25;
    this.drawScooter(ctx, W * this.scooterX, H * 0.265, isEvening);

    // 2. Shop room bounding box (expands with Ruko!)
    const shopW = Math.min(W * (hasRuko ? 0.92 : 0.78), hasRuko ? 1120 : 880);
    const shopH = Math.min(H * 0.72, 540);
    const shopX = (W - shopW) / 2;
    const shopY = Math.max(H * 0.18, H - shopH - Math.max(26, H * 0.05));

    // Outer shop drop shadow & sidewalk plinth
    ctx.fillStyle = isEvening ? '#3c3932' : '#c6bba7';
    roundRect(ctx, shopX - 24, shopY + shopH - 8, shopW + 48, 34, 8);
    ctx.fill();
    ctx.strokeStyle = '#2a241c';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Papan Promo A-frame outside
    if (st?.upgrades?.papan_promo) {
      this.drawPromoBoard(ctx, shopX - 18, shopY + shopH - 58);
    }

    // 3. Back Wall & Teal Wainscoting
    const wallH = shopH * 0.5;
    ctx.fillStyle = '#f2e8d5';
    ctx.fillRect(shopX, shopY, shopW, shopH);

    // Lower painted teal band
    ctx.fillStyle = '#1f645d';
    ctx.fillRect(shopX, shopY + wallH * 0.58, shopW, wallH * 0.42);
    ctx.fillStyle = '#e59322';
    ctx.fillRect(shopX, shopY + wallH * 0.56, shopW, 5);

    // Ruko expansion wall seam / newer blue-teal wing
    if (hasRuko) {
      const splitX = shopX + shopW * 0.63;
      ctx.fillStyle = '#e5edf0';
      ctx.fillRect(splitX, shopY, shopX + shopW - splitX, wallH);
      ctx.fillStyle = '#1e4e5f';
      ctx.fillRect(splitX, shopY + wallH * 0.58, shopX + shopW - splitX, wallH * 0.42);
      // Arch pillar between original kiosk & ruko
      ctx.fillStyle = '#c8baa2';
      ctx.fillRect(splitX - 8, shopY, 16, shopH);
      ctx.strokeStyle = '#2a241c';
      ctx.lineWidth = 2;
      ctx.strokeRect(splitX - 8, shopY, 16, wallH);
    }

    // 4. Kampung Checkered Floor
    const floorY = shopY + wallH;
    const floorH = shopH - wallH;
    const tileCols = hasRuko ? 16 : 12;
    const tileRows = 6;
    const tw = shopW / tileCols;
    const th = floorH / tileRows;
    for (let r = 0; r < tileRows; r++) {
      for (let c = 0; c < tileCols; c++) {
        const alt = (r + c) % 2 === 0;
        if (hasRuko && c >= Math.floor(tileCols * 0.63)) {
          ctx.fillStyle = alt ? '#d7e3e7' : '#c0d2d8';
        } else {
          ctx.fillStyle = alt ? '#efe4cf' : '#dccfb6';
        }
        ctx.fillRect(shopX + c * tw, floorY + r * th, tw + 0.5, th + 0.5);
      }
    }

    // Room frame border + top rolling shutter canopy
    ctx.strokeStyle = '#211c16';
    ctx.lineWidth = 4;
    ctx.strokeRect(shopX, shopY, shopW, shopH);

    // Striped canopy awning
    const awningH = 28;
    const stripes = 14;
    const sw = (shopW + 24) / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#184e49' : '#f4ece0';
      ctx.fillRect(shopX - 12 + i * sw, shopY - awningH, sw + 0.5, awningH);
    }
    ctx.strokeStyle = '#1f1b16';
    ctx.lineWidth = 3;
    ctx.strokeRect(shopX - 12, shopY - awningH, shopW + 24, awningH);

    // 5. Wall Fixtures: Signboard, Window, Parts Shelf, Clock, AC
    const signW = Math.min(280, shopW * 0.34);
    const signX = shopX + 26;
    const signY = shopY + 20;
    ctx.fillStyle = '#113a36';
    roundRect(ctx, signX, signY, signW, 48, 6);
    ctx.fill();
    ctx.strokeStyle = '#e8bc55';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#fcf7ec';
    ctx.font = `900 ${Math.max(13, Math.floor(signW * 0.072))}px "Archivo Black", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('SERVIS SINAR JAYA', signX + signW / 2, signY + 25);
    ctx.fillStyle = '#f8deae';
    ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
    ctx.fillText(`BENGKEL ELEKTRONIK • ${(st?.playerName || 'Mas Raka').toUpperCase()}`, signX + signW / 2, signY + 40);

    // Analog wall clock
    this.drawWallClock(ctx, signX + signW + 46, shopY + 44, 24, mins);

    // Parts drawer rack on back wall
    this.drawPartsShelf(ctx, shopX + 28, shopY + 86, Math.min(185, shopW * 0.23), 92);

    // Back window looking out to street/rain
    const winX = shopX + shopW * (hasRuko ? 0.34 : 0.44);
    const winW = Math.min(165, shopW * 0.2);
    const winY = shopY + 86;
    const winH = 82;
    ctx.fillStyle = isEvening ? '#1f2937' : isRaining ? '#73858e' : '#bfe3ec';
    ctx.fillRect(winX, winY, winW, winH);
    if (isRaining) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(winX, winY, winW, winH);
      ctx.clip();
      ctx.strokeStyle = 'rgba(220,240,255,0.65)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 14; i++) {
        const rx = winX + ((i * 19 + this.time * 40) % winW);
        const ry = winY + ((i * 23 + this.time * 160) % winH);
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 14); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 4;
    ctx.strokeRect(winX, winY, winW, winH);
    ctx.beginPath();
    ctx.moveTo(winX + winW / 2, winY); ctx.lineTo(winX + winW / 2, winY + winH);
    ctx.moveTo(winX, winY + winH / 2); ctx.lineTo(winX + winW, winY + winH / 2);
    ctx.stroke();

    // AC 1 PK if bought
    if (st?.upgrades?.ac_ruko) {
      const acX = shopX + shopW - 140;
      const acY = shopY + 24;
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      roundRect(ctx, acX, acY, 108, 30, 5);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(acX + 8, acY + 20, 92, 4);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(acX + 94, acY + 10, 2.5, 0, Math.PI * 2); ctx.fill();
      // Subtle breeze lines
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        const off = (this.time * 28 + i * 16) % 45;
        ctx.beginPath();
        ctx.moveTo(acX + 20 + i * 28, acY + 34 + off * 0.6);
        ctx.lineTo(acX + 24 + i * 28, acY + 46 + off * 0.6);
        ctx.stroke();
      }
    }

    // Queue Rack (extra shelves with waiting devices!)
    const qCount = st?.queue?.length || 0;
    const rackX = shopX + shopW * (hasRuko ? 0.68 : 0.75);
    const rackY = floorY - 76;
    this.drawQueueRack(ctx, rackX, rackY, 96, 104, st?.upgrades?.rak_antrian ? 6 : 4, qCount);

    // Waiting plastic stools (Kursi Tunggu)
    const stoolCount = st?.upgrades?.kursi_tunggu ? 3 : 1;
    for (let i = 0; i < stoolCount; i++) {
      this.drawStool(ctx, shopX + 54 + i * 44, floorY + floorH * 0.68);
    }

    // Standing fan (Kipas Angin)
    if (st?.upgrades?.kipas_toko) {
      this.drawStandingFan(ctx, shopX + shopW - 56, floorY + 18);
    }

    // 6. Staff / Player behind benches
    const benchX = shopX + 34;
    const benchY = floorY + 18;
    const benchW = Math.min(265, shopW * 0.31);

    // Technician Mas Raka
    this.drawPerson(ctx, benchX + benchW * 0.45, benchY - 12, {
      shirt: '#1f645d', skin: '#d8a47f', hair: '#1e1b18', bob: Math.sin(this.time * 2.4) * 2.2, label: st?.playerName || 'Mas Raka',
    });

    // Hired Assistant / Technicians
    if (st?.staff?.asisten_yoga) {
      this.drawPerson(ctx, benchX + benchW * 0.85, benchY - 10, {
        shirt: '#2563eb', skin: '#d5a07a', hair: '#18181b', bob: Math.sin(this.time * 3.1 + 1) * 2, label: 'Yoga',
      });
    }
    if (st?.staff?.teknisi_dimas) {
      this.drawPerson(ctx, rackX - 58, floorY + 8, {
        shirt: '#0f766e', skin: '#cf9770', hair: '#1f1b16', bob: Math.sin(this.time * 2.6 + 2) * 2, label: 'Dimas',
      });
    }
    if (st?.staff?.teknisi_slamet && hasRuko) {
      this.drawPerson(ctx, shopX + shopW * 0.83, floorY + 10, {
        shirt: '#7c2d12', skin: '#c8926d', hair: '#cbd5e1', bob: Math.sin(this.time * 2 + 3) * 1.5, label: 'Pak Slamet',
      });
    }

    // 7. Main Teak Repair Workbench
    this.drawWorkbench(ctx, benchX, benchY, benchW, 68, !!st?.upgrades?.lampu_led, st?.queue?.length > 0);

    // Kasir Sari behind counter
    const counterX = shopX + shopW * (hasRuko ? 0.37 : 0.43);
    const counterW = Math.min(200, shopW * 0.25);
    const counterY = floorY + floorH * 0.22;
    if (st?.staff?.kasir_sari) {
      this.drawPerson(ctx, counterX + counterW * 0.36, counterY - 10, {
        shirt: '#be185d', skin: '#e0af8b', hair: 'hijab', bob: Math.sin(this.time * 2.2) * 1.8, label: 'Sari',
      });
    }

    // Front Cash Counter
    this.drawCounter(ctx, counterX, counterY, counterW, 62);

    // 8. Waiting Customer at Counter!
    this.customerHitbox = null;
    if (st?.waitingCustomer) {
      const c = st.waitingCustomer;
      const cx = counterX + counterW * 0.56;
      const cy = counterY + 74;
      const bob = Math.sin(this.time * 4.2) * 2.8;
      this.drawPerson(ctx, cx, cy, {
        shirt: c.archetype.shirt,
        skin: '#d9a57e',
        hair: c.archetype.hat || '#1f1b16',
        bob,
        label: null,
        isCustomer: true,
      });

      // Speech bubble with device & patience indicator
      const bx = cx - 64;
      const by = cy - 92 + bob;
      ctx.fillStyle = '#fcf7ec';
      ctx.strokeStyle = '#1f1b16';
      ctx.lineWidth = 2.5;
      roundRect(ctx, bx, by, 128, 38, 10);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#1f1b16';
      ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.device.short + ' • Klik!', bx + 64, by + 16);

      // Patience bar inside bubble
      const pct = Math.max(0, Math.min(1, c.patience / c.maxPatience));
      ctx.fillStyle = '#d9cfc0';
      roundRect(ctx, bx + 12, by + 24, 104, 7, 4);
      ctx.fill();
      ctx.fillStyle = pct > 0.5 ? '#1f9d55' : pct > 0.25 ? '#d97706' : '#c53030';
      roundRect(ctx, bx + 12, by + 24, 104 * pct, 7, 4);
      ctx.fill();

      this.customerHitbox = { x: bx - 10, y: by - 10, w: 148, h: 132 };
    }

    // 9. Warm Sunbeam dust motes (daytime only)
    if (!isEvening && !isRaining && !powerOut) {
      ctx.fillStyle = 'rgba(255, 245, 200, 0.25)';
      for (const m of this.motes) {
        const mx = shopX + m.x * shopW + Math.sin(this.time * 0.7 + m.phase) * 14;
        const my = shopY + m.y * shopH + Math.cos(this.time * 0.5 + m.phase) * 10;
        ctx.beginPath(); ctx.arc(mx, my, m.r, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 10. Exterior Heavy Rain Overlay
    if (isRaining) {
      ctx.strokeStyle = 'rgba(205, 232, 245, 0.5)';
      ctx.lineWidth = 1.6;
      for (const d of this.rainDrops) {
        d.y += d.spd * dt * 1.4;
        d.x -= d.spd * dt * 0.22;
        if (d.y > 1.05) { d.y = -0.05; d.x = Math.random() * 1.2; }
        const rx = d.x * W;
        const ry = d.y * H;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + d.len); ctx.stroke();
      }
    }

    // 11. Evening Tint or Power Outage Emergency Lantern
    if (powerOut) {
      ctx.fillStyle = 'rgba(10, 12, 16, 0.68)';
      ctx.fillRect(0, 0, W, H);
      const lx = benchX + benchW * 0.5;
      const ly = benchY + 12;
      const flicker = 0.92 + Math.sin(this.time * 18) * 0.08;
      const glow = ctx.createRadialGradient(lx, ly, 16, lx, ly, 230 * flicker);
      glow.addColorStop(0, 'rgba(255, 198, 92, 0.55)');
      glow.addColorStop(0.55, 'rgba(255, 160, 50, 0.16)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    } else if (isEvening) {
      ctx.fillStyle = 'rgba(18, 22, 42, 0.28)';
      ctx.fillRect(0, 0, W, H);
      // Overhead warm lamp glow over workbench
      const lampGlow = ctx.createRadialGradient(benchX + benchW * 0.5, benchY, 10, benchX + benchW * 0.5, benchY, 240);
      lampGlow.addColorStop(0, 'rgba(255, 220, 140, 0.34)');
      lampGlow.addColorStop(1, 'rgba(255, 200, 110, 0)');
      ctx.fillStyle = lampGlow;
      ctx.fillRect(0, 0, W, H);
    }
  }

  drawWallClock(ctx, cx, cy, r, mins) {
    ctx.fillStyle = '#fcf7ec';
    ctx.strokeStyle = '#2a241c';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#6f6557';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
      ctx.lineTo(cx + Math.cos(a) * (r - 2.5), cy + Math.sin(a) * (r - 2.5));
      ctx.stroke();
    }
    const h = (mins / 60) % 12;
    const m = mins % 60;
    const ha = (h / 12) * Math.PI * 2 - Math.PI / 2;
    const ma = (m / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#1f1b16';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * r * 0.5, cy + Math.sin(ha) * r * 0.5); ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#b91c1c';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ma) * r * 0.72, cy + Math.sin(ma) * r * 0.72); ctx.stroke();
    ctx.fillStyle = '#1f1b16';
    ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); ctx.fill();
  }

  drawPartsShelf(ctx, x, y, w, h) {
    ctx.fillStyle = '#7c4727';
    ctx.strokeStyle = '#2a241c';
    ctx.lineWidth = 2.5;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    const colors = ['#d97706', '#2563eb', '#dc2626', '#16a34a', '#475569'];
    for (let r = 0; r < 3; r++) {
      const sy = y + 8 + r * 28;
      ctx.fillStyle = '#4f2c17';
      ctx.fillRect(x + 6, sy + 18, w - 12, 4);
      const bins = 4;
      const bw = (w - 22) / bins;
      for (let c = 0; c < bins; c++) {
        ctx.fillStyle = colors[(r * 3 + c) % colors.length];
        roundRect(ctx, x + 8 + c * (bw + 2), sy, bw - 2, 18, 3);
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(x + 12 + c * (bw + 2), sy + 6, bw - 10, 4);
      }
    }
  }

  drawQueueRack(ctx, x, y, w, h, cap, filled) {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#1f1b16';
    ctx.lineWidth = 2.5;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    const levels = cap > 4 ? 3 : 2;
    const devColors = ['#a16207', '#0e7490', '#b91c1c', '#334155', '#1e293b', '#57534e'];
    for (let i = 0; i < levels; i++) {
      const sy = y + 28 + i * ((h - 14) / levels);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + 4, sy, w - 8, 5);
    }
    for (let i = 0; i < Math.min(filled, cap); i++) {
      const row = Math.floor(i / 2);
      const col = i % 2;
      const dx = x + 12 + col * 38;
      const dy = y + 10 + row * ((h - 14) / levels);
      ctx.fillStyle = devColors[i % devColors.length];
      roundRect(ctx, dx, dy, 30, 18, 3);
      ctx.fill();
      ctx.strokeStyle = '#1f1b16'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }

  drawWorkbench(ctx, x, y, w, h, hasLed, hasJob) {
    // Legs
    ctx.fillStyle = '#422514';
    ctx.fillRect(x + 10, y + h - 8, 12, 34);
    ctx.fillRect(x + w - 22, y + h - 8, 12, 34);
    // Wooden tabletop
    ctx.fillStyle = '#8c522d';
    ctx.strokeStyle = '#2a241c';
    ctx.lineWidth = 2.5;
    roundRect(ctx, x, y, w, h * 0.56, 5);
    ctx.fill(); ctx.stroke();
    // Front apron
    ctx.fillStyle = '#6e3f23';
    ctx.fillRect(x + 4, y + h * 0.52, w - 8, h * 0.48);
    ctx.strokeRect(x + 4, y + h * 0.52, w - 8, h * 0.48);
    // Anti-static green mat
    ctx.fillStyle = '#185e3c';
    roundRect(ctx, x + 24, y + 6, w * 0.56, h * 0.36, 4);
    ctx.fill();
    // LED Work Lamp glow
    if (hasLed) {
      ctx.fillStyle = 'rgba(255, 248, 200, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.4, y + 18, w * 0.38, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Soldering iron & multimeter props
    ctx.fillStyle = '#e59322';
    roundRect(ctx, x + w - 58, y + 7, 26, 20, 3);
    ctx.fill(); ctx.strokeStyle = '#1f1b16'; ctx.lineWidth = 1.5; ctx.stroke();
    // Device being repaired on mat
    if (hasJob) {
      ctx.fillStyle = '#334155';
      roundRect(ctx, x + 56, y + 10, 44, 18, 3);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(x + 64, y + 14, 16, 8);
    }
  }

  drawCounter(ctx, x, y, w, h) {
    ctx.fillStyle = '#a46437';
    ctx.strokeStyle = '#2a241c';
    ctx.lineWidth = 2.5;
    roundRect(ctx, x, y, w, 24, 4);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#184e49';
    ctx.fillRect(x + 4, y + 24, w - 8, h - 24);
    ctx.strokeRect(x + 4, y + 24, w - 8, h - 24);
    // Vintage glass display accent
    ctx.fillStyle = 'rgba(215, 235, 240, 0.5)';
    ctx.fillRect(x + 14, y + 32, w - 28, h - 40);
    // Cash register
    ctx.fillStyle = '#d9cfc0';
    roundRect(ctx, x + 16, y - 14, 34, 20, 3);
    ctx.fill(); ctx.strokeStyle = '#1f1b16'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#1f1b16';
    ctx.fillRect(x + 22, y - 10, 18, 6);
  }

  drawStool(ctx, x, y) {
    ctx.fillStyle = '#0f766e';
    ctx.strokeStyle = '#1f1b16';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, 16, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#115e59';
    ctx.fillRect(x - 10, y + 4, 4, 18);
    ctx.fillRect(x + 6, y + 4, 4, 18);
  }

  drawStandingFan(ctx, x, y) {
    ctx.strokeStyle = '#1f1b16';
    ctx.fillStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.fillRect(x - 3, y, 6, 48);
    ctx.beginPath(); ctx.ellipse(x, y + 48, 16, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.time * 7);
    ctx.fillStyle = '#0e7490';
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.beginPath(); ctx.ellipse(0, -9, 4, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  drawPromoBoard(ctx, x, y) {
    ctx.fillStyle = '#f8deae';
    ctx.strokeStyle = '#1f1b16';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, 36, 48, 4);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BUKA', x + 18, y + 18);
    ctx.fillStyle = '#184e49';
    ctx.fillText('SERVIS', x + 18, y + 30);
    ctx.fillText('CEPAT', x + 18, y + 40);
  }

  drawPerson(ctx, x, y, { shirt, skin, hair, bob = 0, label = null }) {
    const py = y + bob;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(x, y + 28, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Body
    ctx.fillStyle = shirt;
    ctx.strokeStyle = '#1f1b16';
    ctx.lineWidth = 2;
    roundRect(ctx, x - 14, py - 4, 28, 30, 8);
    ctx.fill(); ctx.stroke();
    // Head
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(x, py - 18, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Hair / Hat / Hijab
    if (hair === 'hijab') {
      ctx.fillStyle = '#0f766e';
      ctx.beginPath(); ctx.arc(x, py - 18, 15, Math.PI * 0.9, Math.PI * 2.1); ctx.fill(); ctx.stroke();
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(x, py - 17, 10, 0, Math.PI * 2); ctx.fill();
    } else if (hair) {
      ctx.fillStyle = hair;
      ctx.beginPath(); ctx.arc(x, py - 22, 13, Math.PI, Math.PI * 2); ctx.fill();
    }
    // Eyes
    ctx.fillStyle = '#1f1b16';
    ctx.beginPath(); ctx.arc(x - 4, py - 17, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4, py - 17, 1.8, 0, Math.PI * 2); ctx.fill();
    // Name tag
    if (label) {
      ctx.font = 'bold 9.5px "Plus Jakarta Sans", sans-serif';
      const tw = ctx.measureText(label).width + 10;
      ctx.fillStyle = 'rgba(252,247,236,0.9)';
      ctx.strokeStyle = '#2a241c';
      ctx.lineWidth = 1.2;
      roundRect(ctx, x - tw / 2, py - 48, tw, 15, 4);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1f1b16';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, py - 37.5);
    }
  }

  drawScooter(ctx, x, y, evening) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = evening ? '#0f172a' : '#334155';
    roundRect(ctx, -20, 0, 36, 12, 5); ctx.fill();
    ctx.beginPath(); ctx.arc(-14, 14, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, 14, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-6, -16, 12, 18);
    ctx.beginPath(); ctx.arc(0, -21, 6, 0, Math.PI * 2); ctx.fill();
    if (evening) {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
      ctx.beginPath(); ctx.moveTo(16, 4); ctx.lineTo(70, -10); ctx.lineTo(70, 22); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
