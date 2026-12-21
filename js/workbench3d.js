import * as THREE from '../vendor/three.module.min.js';

function makeWoodMatTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  // Warm tan/ochre wooden desk surface
  ctx.fillStyle = '#c99361';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(90, 48, 18, 0.08)' : 'rgba(255, 224, 182, 0.08)';
    ctx.fillRect(0, y, 512, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCuttingMatTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#145848';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = 'rgba(215, 245, 232, 0.25)';
  ctx.lineWidth = 1.5;
  for (let x = 24; x < 500; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, 302); ctx.stroke();
  }
  for (let y = 18; y < 305; y += 32) {
    ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(488, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(248, 222, 174, 0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 14, 472, 292);
  // Ruler ticks
  ctx.fillStyle = 'rgba(248, 222, 174, 0.72)';
  ctx.font = 'bold 12px monospace';
  for (let i = 0; i <= 14; i++) {
    ctx.fillText(String(i), 22 + i * 32, 302);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePcbTexture(isCream = false) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isCream ? '#d9c8a0' : '#16653d';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = isCream ? '#8f7245' : '#35a66a';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(16, 22 + i * 20);
    ctx.lineTo(90 + (i % 3) * 28, 22 + i * 20);
    ctx.lineTo(130 + (i % 3) * 20, 38 + i * 16);
    ctx.lineTo(240, 38 + i * 16);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8bc55';
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.arc(32 + (i * 41) % 200, 30 + (i * 37) % 140, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function mFlat(color, roughness = 0.72, metalness = 0.08) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true });
}

function mBox(w, h, d, mat, cast = true, recv = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof mat === 'string' ? mFlat(mat) : mat);
  m.castShadow = cast;
  m.receiveShadow = recv;
  return m;
}

export class Workbench3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.active = false;
    this.time = 0;
    this.pointerX = 0;
    this.pointerY = 0;
    this.currentTool = 'obeng';
    this.lidOpen = false;
    this.isToolBusy = false;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#1d242e');

    this.camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.2, 40);
    this.camera.position.set(-0.55, 5.85, 4.95);
    this.camera.lookAt(-0.55, 0.05, 0.15);

    // Lighting
    this.scene.add(new THREE.HemisphereLight('#f2f8ff', '#5c422c', 0.95));
    const key = new THREE.DirectionalLight('#fff5e0', 1.9);
    key.position.set(-3.2, 6.5, 2.8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -4.5;
    key.shadow.camera.right = 4.5;
    key.shadow.camera.top = 4.5;
    key.shadow.camera.bottom = -4.5;
    this.scene.add(key);

    this.glowLight = new THREE.PointLight('#ff9d33', 0, 4);
    this.glowLight.position.set(0, 0.9, 0);
    this.scene.add(this.glowLight);

    this.buildDeskAndProps();
    this.buildTools();
    this.buildSmoke();

    this.deviceRoot = new THREE.Group();
    this.scene.add(this.deviceRoot);
    this.lidMesh = null;

    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointermove', (e) => {
      if (!this.active) return;
      this.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    });
    this.resize();
  }

  buildDeskAndProps() {
    // Warm wooden desk top
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(11, 0.4, 7),
      new THREE.MeshStandardMaterial({ map: makeWoodMatTexture(), roughness: 0.78 })
    );
    desk.position.set(0, -0.22, 0);
    desk.receiveShadow = true;
    this.scene.add(desk);

    // Gridded cutting mat center
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.04, 3.0),
      new THREE.MeshStandardMaterial({ map: makeCuttingMatTexture(), roughness: 0.85 })
    );
    mat.position.set(0, 0.01, 0.15);
    mat.receiveShadow = true;
    this.scene.add(mat);

    // Translucent 6-compartment parts organizer box (top-center-left)
    const org = new THREE.Group();
    org.position.set(-1.35, 0.15, -1.78);
    org.add(mBox(2.2, 0.24, 0.92, new THREE.MeshStandardMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.55, roughness: 0.25 })));
    ['#d97706', '#2563eb', '#dc2626', '#16a34a', '#475569', '#eab308'].forEach((col, i) => {
      const chip = mBox(0.24, 0.1, 0.28, col);
      chip.position.set(-0.78 + (i % 3) * 0.65, 0.0, i < 3 ? -0.18 : 0.2);
      org.add(chip);
    });
    this.scene.add(org);

    // Chunky Yellow Digital Multimeter (right side)
    const mm = new THREE.Group();
    mm.position.set(3.05, 0.14, 0.1);
    mm.rotation.y = -0.22;
    mm.add(mBox(0.95, 0.24, 1.55, '#facc15'));
    const mmBezel = mBox(0.76, 0.06, 0.42, '#1e293b', false); mmBezel.position.set(0, 0.13, -0.42); mm.add(mmBezel);
    const mmLcd = mBox(0.64, 0.065, 0.3, '#8fb89d', false); mmLcd.position.set(0, 0.135, -0.42); mm.add(mmLcd);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.08, 12), mFlat('#1f2937'));
    dial.position.set(0, 0.15, 0.12); mm.add(dial);
    const dialBar = mBox(0.08, 0.1, 0.42, '#f8fafc'); dialBar.position.set(0, 0.17, 0.12); dialBar.rotation.y = 0.5; mm.add(dialBar);
    this.scene.add(mm);

    // Red portable toolbox (left side)
    const tb = new THREE.Group();
    tb.position.set(-2.72, 0.32, -0.35);
    tb.rotation.y = 0.22;
    tb.add(mBox(1.15, 0.72, 1.9, '#b91c1c'));
    const tbHandle = mBox(0.18, 0.14, 0.8, '#1f1b16'); tbHandle.position.set(0, 0.42, 0); tb.add(tbHandle);
    const latch1 = mBox(0.08, 0.18, 0.14, '#cbd5e1'); latch1.position.set(0.58, 0.18, 0.48); tb.add(latch1);
    const latch2 = latch1.clone(); latch2.position.z = -0.48; tb.add(latch2);
    this.scene.add(tb);

    // Solder wire spool (top-right)
    const sp = new THREE.Group();
    sp.position.set(1.9, 0.22, -1.78);
    const flangeB = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 16), mFlat('#1f2937')); flangeB.position.y = -0.14; sp.add(flangeB);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16), mFlat('#cbd5e1', 0.35, 0.7)); sp.add(wire);
    const flangeT = flangeB.clone(); flangeT.position.y = 0.14; sp.add(flangeT);
    this.scene.add(sp);

    // White LED lamp bar along upper frame
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.12, 0.18),
      new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#e0f2fe', emissiveIntensity: 1.9 })
    );
    bar.position.set(0, 2.75, -2.55);
    this.scene.add(bar);
  }

  buildTools() {
    this.toolAnchor = new THREE.Group();
    this.toolAnchor.position.set(0.9, 0.9, 0.8);
    this.scene.add(this.toolAnchor);
    this.toolMeshes = {};

    // Obeng (screwdriver)
    const scr = new THREE.Group();
    const sHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.9, 8), mFlat('#2563eb'));
    sHandle.position.y = 0.6; sHandle.castShadow = true; scr.add(sHandle);
    const sShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), mFlat('#e2e8f0', 0.3, 0.8));
    sShaft.position.y = -0.25; sShaft.castShadow = true; scr.add(sShaft);
    scr.rotation.z = 0.25; scr.rotation.x = 0.35;
    this.toolAnchor.add(scr); this.toolMeshes.obeng = scr;

    // Soldering iron
    const sol = new THREE.Group();
    const solGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 1.0, 8), mFlat('#facc15'));
    solGrip.position.y = 0.55; solGrip.castShadow = true; sol.add(solGrip);
    const solNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.035, 0.85, 8), mFlat('#64748b', 0.3, 0.85));
    solNeck.position.y = -0.3; sol.add(solNeck);
    const solTip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 8), new THREE.MeshStandardMaterial({ color: '#ff7b00', emissive: '#ff5500', emissiveIntensity: 1.5 }));
    solTip.rotation.x = Math.PI; solTip.position.y = -0.78; sol.add(solTip);
    sol.rotation.z = -0.5; sol.rotation.x = 0.45;
    this.toolAnchor.add(sol); this.toolMeshes.solder = sol;

    // Kuas brush
    const br = new THREE.Group();
    const brH = mBox(0.18, 0.85, 0.08, '#9a663d'); brH.position.set(0, 0.5, 0); br.add(brH);
    const brF = mBox(0.32, 0.12, 0.1, '#cbd5e1'); brF.position.set(0, 0.02, 0); br.add(brF);
    const brB = mBox(0.34, 0.32, 0.08, '#e5d3b3'); brB.position.set(0, -0.18, 0); br.add(brB);
    br.rotation.z = -0.25; br.rotation.x = 0.3;
    this.toolAnchor.add(br); this.toolMeshes.kuas = br;

    // Heat gun
    const hg = new THREE.Group();
    const hgBody = mBox(0.34, 0.42, 0.95, '#eab308'); hgBody.position.set(0, 0.3, 0.2); hg.add(hgBody);
    const hgGrip = mBox(0.24, 0.7, 0.28, '#1f2937'); hgGrip.position.set(0, -0.18, 0.35); hgGrip.rotation.x = -0.2; hg.add(hgGrip);
    const hgNoz = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.52, 10), mFlat('#cbd5e1', 0.3, 0.85));
    hgNoz.rotation.x = Math.PI / 2; hgNoz.position.set(0, 0.3, -0.5); hg.add(hgNoz);
    hg.rotation.y = 0.3; hg.rotation.x = 0.4;
    this.toolAnchor.add(hg); this.toolMeshes.heatgun = hg;

    // Multimeter probe (red)
    const pr = new THREE.Group();
    const pBody = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.95, 8), mFlat('#dc2626'));
    pBody.position.y = 0.45; pBody.castShadow = true; pr.add(pBody);
    const pTip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.008, 0.55, 6), mFlat('#e2e8f0', 0.2, 0.9));
    pTip.position.y = -0.28; pr.add(pTip);
    pr.rotation.z = -0.35; pr.rotation.x = 0.35;
    this.toolAnchor.add(pr); this.toolMeshes.multimeter = pr;

    // Precision tweezers
    const tw = new THREE.Group();
    const twA = mBox(0.04, 1.0, 0.04, '#cbd5e1'); twA.position.set(-0.04, 0.25, 0); twA.rotation.z = -0.05; tw.add(twA);
    const twB = mBox(0.04, 1.0, 0.04, '#cbd5e1'); twB.position.set(0.04, 0.25, 0); twB.rotation.z = 0.05; tw.add(twB);
    tw.rotation.z = -0.35; tw.rotation.x = 0.4;
    this.toolAnchor.add(tw); this.toolMeshes.pinset = tw;

    this.setTool('obeng');
  }

  buildSmoke() {
    this.smokeParticles = [];
    const geo = new THREE.SphereGeometry(0.07, 6, 6);
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0 });
      const m = new THREE.Mesh(geo, mat);
      m.visible = false;
      this.scene.add(m);
      this.smokeParticles.push({ mesh: m, life: 0, vx: 0, vy: 0, vz: 0 });
    }
  }

  spawnSmoke(x, y, z) {
    const p = this.smokeParticles.find((s) => s.life <= 0);
    if (!p) return;
    p.life = 1.0;
    p.mesh.visible = true;
    p.mesh.position.set(x, y, z);
    p.vx = (Math.random() - 0.5) * 0.25;
    p.vy = 0.75 + Math.random() * 0.45;
    p.vz = (Math.random() - 0.5) * 0.25;
    p.mesh.scale.setScalar(0.5);
  }

  setDevice(deviceId, lidOpen = false) {
    this.lidOpen = lidOpen;
    this.deviceRoot.clear();
    this.lidMesh = null;

    const sizes = {
      radio: { w: 2.5, h: 0.55, d: 1.75, col: '#9e6224', creamPcb: true },
      kipas: { w: 2.2, h: 0.5, d: 2.0, col: '#0e7490', creamPcb: false },
      setrika: { w: 2.4, h: 0.42, d: 1.45, col: '#64748b', creamPcb: true },
      hp: { w: 1.5, h: 0.22, d: 2.65, col: '#1e293b', creamPcb: false },
      ricecooker: { w: 2.2, h: 0.65, d: 2.0, col: '#b91c1c', creamPcb: true },
      boombox: { w: 3.1, h: 0.62, d: 1.65, col: '#334155', creamPcb: true },
      tv: { w: 2.9, h: 0.72, d: 2.1, col: '#57534e', creamPcb: false },
      konsol: { w: 2.75, h: 0.5, d: 1.9, col: '#312e81', creamPcb: false },
      laptop: { w: 3.15, h: 0.34, d: 2.15, col: '#374151', creamPcb: false },
    };
    const cfg = sizes[deviceId] || sizes.radio;

    // Outer bottom shell tray
    const tray = mBox(cfg.w, cfg.h, cfg.d, cfg.col);
    tray.position.y = cfg.h / 2 + 0.03;
    this.deviceRoot.add(tray);

    // Inner PCB board
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(cfg.w - 0.32, 0.06, cfg.d - 0.32),
      new THREE.MeshStandardMaterial({ map: makePcbTexture(cfg.creamPcb), roughness: 0.55 })
    );
    pcb.position.y = cfg.h + 0.035;
    pcb.receiveShadow = true;
    this.deviceRoot.add(pcb);

    // Electronic components on PCB (capacitors, IC chip, resistors, speaker/battery)
    const ic = mBox(0.55, 0.1, 0.45, '#1e293b'); ic.position.set(0.2, cfg.h + 0.09, 0); this.deviceRoot.add(ic);
    [[-0.55, -0.32], [-0.28, -0.38], [0.68, 0.35]].forEach(([cx, cz]) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 10), mFlat('#1e3a8a'));
      cap.position.set(cx, cfg.h + 0.13, cz); cap.castShadow = true; this.deviceRoot.add(cap);
    });
    const res = mBox(0.36, 0.07, 0.09, '#d8c6a2'); res.position.set(-0.35, cfg.h + 0.08, 0.35); this.deviceRoot.add(res);
    if (deviceId === 'radio' || deviceId === 'boombox') {
      const spk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.1, 16), mFlat('#18181b'));
      spk.position.set(-cfg.w * 0.26, cfg.h + 0.08, 0.05); this.deviceRoot.add(spk);
    } else if (deviceId === 'hp') {
      const batt = mBox(0.95, 0.09, 1.55, '#475569'); batt.position.set(0, cfg.h + 0.09, 0.15); this.deviceRoot.add(batt);
    }

    // Removable outer cover lid with crisp outer details
    const lid = new THREE.Group();
    const lidPlate = mBox(cfg.w - 0.06, 0.1, cfg.d - 0.06, cfg.col);
    lid.add(lidPlate);
    // Decorative vent slots / speaker grille / screen panel on lid
    if (deviceId === 'radio' || deviceId === 'boombox') {
      for (let i = 0; i < 4; i++) {
        const slot = mBox(0.9, 0.025, 0.1, '#4a2e10', false, false);
        slot.position.set(-cfg.w * 0.22, 0.055, -0.35 + i * 0.23);
        lid.add(slot);
      }
      const badge = mBox(0.55, 0.03, 0.28, '#fef3c7', false, false);
      badge.position.set(cfg.w * 0.22, 0.055, -0.25);
      lid.add(badge);
    } else {
      const vent = mBox(cfg.w * 0.45, 0.025, cfg.d * 0.3, '#27272a', false, false);
      vent.position.set(0, 0.055, 0);
      lid.add(vent);
    }
    // 4 Corner screws on cover
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 8), mFlat('#e2e8f0', 0.25, 0.85));
      sc.position.set(sx * (cfg.w / 2 - 0.26), 0.065, sz * (cfg.d / 2 - 0.26));
      lid.add(sc);
    });
    if (lidOpen) {
      lid.position.set(0, 0.14, -cfg.d * 0.92);
      lid.rotation.y = 0.08;
    } else {
      lid.position.set(0, cfg.h + 0.28, 0);
    }
    this.lidMesh = lid;
    this.deviceRoot.add(lid);
  }

  setLidOpen(isOpen) {
    this.lidOpen = isOpen;
  }

  setTool(toolId) {
    this.currentTool = this.toolMeshes[toolId] ? toolId : 'obeng';
    Object.entries(this.toolMeshes).forEach(([id, mesh]) => {
      mesh.visible = id === this.currentTool;
    });
  }

  setActive(isActive) {
    this.active = isActive;
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  renderFrame(dt) {
    if (!this.active) return;
    this.time += dt;

    // Gentle camera parallax following mouse pointer
    const targetCamX = -0.55 + this.pointerX * 0.55;
    const targetCamZ = 4.95 + this.pointerY * 0.3;
    this.camera.position.x += (targetCamX - this.camera.position.x) * Math.min(1, dt * 4);
    this.camera.position.z += (targetCamZ - this.camera.position.z) * Math.min(1, dt * 4);
    this.camera.lookAt(-0.55, 0.05, 0.05);

    // Move active 3D tool toward pointer gently
    const tx = THREE.MathUtils.clamp(this.pointerX * 1.9, -2.0, 2.0) + 0.45;
    const tz = THREE.MathUtils.clamp(this.pointerY * 1.4, -1.2, 1.3) + 0.35;
    this.toolAnchor.position.x += (tx - this.toolAnchor.position.x) * Math.min(1, dt * 8);
    this.toolAnchor.position.z += (tz - this.toolAnchor.position.z) * Math.min(1, dt * 8);
    this.toolAnchor.position.y = 0.92 + Math.sin(this.time * 3.5) * 0.05;

    if (this.currentTool === 'solder' && Math.random() < 0.2) {
      this.spawnSmoke(this.toolAnchor.position.x - 0.35, 0.45, this.toolAnchor.position.z - 0.15);
      this.glowLight.intensity = 1.4 + Math.sin(this.time * 18) * 0.3;
      this.glowLight.position.set(this.toolAnchor.position.x - 0.35, 0.6, this.toolAnchor.position.z - 0.15);
    } else if (this.currentTool === 'heatgun') {
      this.glowLight.intensity = 1.8;
      this.glowLight.position.set(this.toolAnchor.position.x, 0.7, this.toolAnchor.position.z);
    } else {
      this.glowLight.intensity = 0;
    }

    // Smoke update
    for (const p of this.smokeParticles) {
      if (p.life <= 0) continue;
      p.life -= dt * 0.95;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.addScalar(dt * 1.1);
      p.mesh.material.opacity = Math.max(0, p.life * 0.45);
      if (p.life <= 0) p.mesh.visible = false;
    }

    this.renderer.render(this.scene, this.camera);
  }
}
