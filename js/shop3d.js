import * as THREE from '../vendor/three.module.min.js';

// Procedural canvas textures so zero external image files are needed
function makeTileTexture(c1, c2, grout, repeatX = 6, repeatY = 6) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 2; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? c1 : c2;
      ctx.fillRect(col * 64 + 2, r * 64 + 2, 60, 60);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(col * 64 + 2, r * 64 + 2, 60, 8);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBrickTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8bfb2';
  ctx.fillRect(0, 0, 256, 256);
  const shades = ['#a64429', '#b84f31', '#943a21', '#bd5737', '#8c371f'];
  const bh = 32, bw = 64;
  for (let r = 0; r < 8; r++) {
    const off = (r % 2) * (bw / 2);
    for (let col = -1; col < 5; col++) {
      ctx.fillStyle = shades[(r * 7 + col * 3 + 10) % shades.length];
      ctx.fillRect(col * bw + off + 3, r * bh + 3, bw - 6, bh - 6);
      ctx.fillStyle = 'rgba(255,220,180,0.08)';
      ctx.fillRect(col * bw + off + 3, r * bh + 3, bw - 6, 5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 1.4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSignTexture(title, sub, bg = '#184e49', fg = '#fcf7ec', accent = '#f6c83b') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 140;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 140);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 124);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.font = '900 44px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 256, 72);
  ctx.fillStyle = accent;
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.fillText(sub, 256, 110);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePosterTexture(word, bg, accent) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 176;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6ecd7';
  ctx.fillRect(0, 0, 128, 176);
  ctx.fillStyle = bg;
  ctx.fillRect(8, 8, 112, 120);
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.arc(64, 68, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(64, 68, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1f1b16';
  ctx.textAlign = 'center';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText(word, 64, 158);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeChalkboardTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1f3d2b';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.fillText('TARIF SERVIS', 22, 34);
  ctx.fillStyle = '#fde68a';
  ctx.font = '15px ui-monospace, monospace';
  ctx.fillText('Radio / Kipas  45rb', 22, 66);
  ctx.fillText('Setrika / RC   50rb', 22, 92);
  ctx.fillText('HP / LCD       95rb', 22, 118);
  ctx.fillText('TV / Laptop   145rb+', 22, 144);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8bdab';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#9f9482';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function matFlat(color, roughness = 0.85, metalness = 0.05) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true });
}

function boxMesh(w, h, d, colorOrMat, cast = true, recv = true) {
  const mat = typeof colorOrMat === 'number' || typeof colorOrMat === 'string' ? matFlat(colorOrMat) : colorOrMat;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = cast;
  m.receiveShadow = recv;
  return m;
}

// Build a charming faceted low-poly Indonesian character
function buildCharacter({ shirt = '#2563eb', pants = '#27303f', skin = '#d79f78', hair = '#1c1917', overalls = false, hijab = false, cap = null }) {
  const g = new THREE.Group();
  // Legs
  const lLeg = boxMesh(0.24, 0.62, 0.24, pants); lLeg.position.set(-0.15, 0.31, 0); g.add(lLeg);
  const rLeg = boxMesh(0.24, 0.62, 0.24, pants); rLeg.position.set(0.15, 0.31, 0); g.add(rLeg);
  // Shoes
  const lShoe = boxMesh(0.26, 0.14, 0.34, '#1f1b16'); lShoe.position.set(-0.15, 0.07, 0.05); g.add(lShoe);
  const rShoe = boxMesh(0.26, 0.14, 0.34, '#1f1b16'); rShoe.position.set(0.15, 0.07, 0.05); g.add(rShoe);
  // Torso
  const torso = boxMesh(0.62, 0.72, 0.34, overalls ? '#2c5d8f' : shirt); torso.position.set(0, 0.96, 0); g.add(torso);
  if (overalls) {
    const collar = boxMesh(0.54, 0.16, 0.36, shirt); collar.position.set(0, 1.24, 0); g.add(collar);
    const pocket = boxMesh(0.26, 0.2, 0.05, '#234a73'); pocket.position.set(0, 1.0, 0.18); g.add(pocket);
  }
  // Arms
  const lArm = boxMesh(0.2, 0.62, 0.2, shirt); lArm.position.set(-0.42, 0.96, 0); g.add(lArm);
  const rArm = boxMesh(0.2, 0.62, 0.2, shirt); rArm.position.set(0.42, 0.96, 0); g.add(rArm);
  // Hands
  const lHand = boxMesh(0.17, 0.16, 0.17, skin); lHand.position.set(-0.42, 0.62, 0); g.add(lHand);
  const rHand = boxMesh(0.17, 0.16, 0.17, skin); rHand.position.set(0.42, 0.62, 0); g.add(rHand);
  // Head
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.27, 0), matFlat(skin, 0.8));
  head.position.set(0, 1.6, 0);
  head.castShadow = true;
  g.add(head);
  // Eyes
  const eyeM = matFlat('#111827', 0.4);
  const eL = boxMesh(0.055, 0.055, 0.04, eyeM, false, false); eL.position.set(-0.09, 1.62, 0.24); g.add(eL);
  const eR = boxMesh(0.055, 0.055, 0.04, eyeM, false, false); eR.position.set(0.09, 1.62, 0.24); g.add(eR);

  if (hijab) {
    const hMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.31, 0), matFlat('#0f766e'));
    hMesh.position.set(0, 1.62, -0.04); hMesh.castShadow = true; g.add(hMesh);
    const drape = boxMesh(0.56, 0.26, 0.36, '#0f766e'); drape.position.set(0, 1.38, -0.01); g.add(drape);
  } else {
    const hairMesh = boxMesh(0.54, 0.22, 0.5, hair); hairMesh.position.set(0, 1.78, -0.02); g.add(hairMesh);
    if (cap) {
      const capTop = boxMesh(0.56, 0.16, 0.54, cap); capTop.position.set(0, 1.84, 0); g.add(capTop);
      const brim = boxMesh(0.46, 0.06, 0.26, cap); brim.position.set(0, 1.78, 0.31); g.add(brim);
    }
  }
  g.userData.lArm = lArm;
  g.userData.rArm = rArm;
  return g;
}

// Build a miniature 3D device for shelves/workbench
function buildMiniDevice(kind) {
  const g = new THREE.Group();
  if (kind === 'tv') {
    const body = boxMesh(0.76, 0.62, 0.58, '#57534e'); body.position.y = 0.31; g.add(body);
    const scr = boxMesh(0.52, 0.42, 0.05, '#111827', false, false); scr.position.set(-0.06, 0.33, 0.28); g.add(scr);
    const knob = boxMesh(0.08, 0.08, 0.06, '#d6d3d1', false, false); knob.position.set(0.28, 0.42, 0.28); g.add(knob);
  } else if (kind === 'radio') {
    const body = boxMesh(0.56, 0.34, 0.24, '#a16207'); body.position.y = 0.17; g.add(body);
    const grille = boxMesh(0.26, 0.22, 0.04, '#451a03', false, false); grille.position.set(-0.11, 0.17, 0.11); g.add(grille);
    const dial = boxMesh(0.16, 0.08, 0.04, '#fef3c7', false, false); dial.position.set(0.14, 0.22, 0.11); g.add(dial);
  } else if (kind === 'boombox') {
    const body = boxMesh(0.72, 0.34, 0.26, '#334155'); body.position.y = 0.17; g.add(body);
    const spL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 10), matFlat('#0f172a'));
    spL.rotation.x = Math.PI / 2; spL.position.set(-0.22, 0.17, 0.12); g.add(spL);
    const spR = spL.clone(); spR.position.x = 0.22; g.add(spR);
  } else if (kind === 'ricecooker') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.34, 12), matFlat('#b91c1c'));
    body.position.y = 0.17; body.castShadow = true; g.add(body);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.09, 12), matFlat('#f1f5f9'));
    lid.position.y = 0.36; g.add(lid);
  } else if (kind === 'kipas') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.06, 10), matFlat('#0e7490'));
    base.position.y = 0.03; g.add(base);
    const pole = boxMesh(0.08, 0.35, 0.08, '#cbd5e1'); pole.position.y = 0.2; g.add(pole);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 12), matFlat('#e0f2fe'));
    head.rotation.x = Math.PI / 2; head.position.set(0, 0.44, 0.03); g.add(head);
  } else if (kind === 'laptop') {
    const base = boxMesh(0.56, 0.05, 0.4, '#94a3b8'); base.position.y = 0.025; g.add(base);
    const lid = boxMesh(0.56, 0.38, 0.04, '#1e293b'); lid.position.set(0, 0.21, -0.18); lid.rotation.x = -0.15; g.add(lid);
  } else if (kind === 'hp') {
    const body = boxMesh(0.2, 0.03, 0.38, '#1e293b'); body.position.y = 0.02; g.add(body);
    const scr = boxMesh(0.17, 0.01, 0.32, '#0ea5e9', false, false); scr.position.y = 0.04; g.add(scr);
  } else {
    const body = boxMesh(0.46, 0.26, 0.32, '#475569'); body.position.y = 0.13; g.add(body);
  }
  return g;
}

export class Shop3D {
  constructor(canvas, getState, onCounterClick) {
    this.canvas = canvas;
    this.getState = getState;
    this.onCounterClick = onCounterClick;
    this.active = true;
    this.time = 0;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#202631');
    this.scene.fog = new THREE.Fog('#202631', 26, 52);

    // Low-FOV isometric camera
    this.camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.5, 90);
    this.orbitYaw = 0.72; // ~41°
    this.orbitPitch = 0.58; // ~33°
    this.orbitDist = 18.8;
    this.target = new THREE.Vector3(0.4, 1.3, 0.3);
    this.updateCamera();

    // Drag to orbit + wheel zoom + click raycast customer
    this.dragging = false;
    this.dragMoved = false;
    this.lastX = 0; this.lastY = 0;
    this.raycaster = new THREE.Raycaster();
    this.mouseNDC = new THREE.Vector2();

    this.setupLights();
    this.buildShop();
    this.buildRain();
    this.bindEvents();
    this.resize();
  }

  setupLights() {
    this.hemi = new THREE.HemisphereLight('#d6e6f2', '#4a3d31', 0.85);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#fff2d6', 1.65);
    this.sun.position.set(-10, 16, 10);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 42;
    const sc = 11;
    this.sun.shadow.camera.left = -sc;
    this.sun.shadow.camera.right = sc;
    this.sun.shadow.camera.top = sc;
    this.sun.shadow.camera.bottom = -sc;
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.sun);

    // Overhead shop fluorescent tube fill lights
    this.tubeLight1 = new THREE.PointLight('#eef8ff', 1.6, 14, 1.3);
    this.tubeLight1.position.set(-1.5, 4.1, -1.2);
    this.scene.add(this.tubeLight1);

    this.tubeLight2 = new THREE.PointLight('#fff4d6', 1.8, 14, 1.3);
    this.tubeLight2.position.set(2.4, 4.1, -1.2);
    this.scene.add(this.tubeLight2);

    // Emergency lantern light (for power cuts!)
    this.lanternLight = new THREE.PointLight('#ffaa44', 0, 11, 1.4);
    this.lanternLight.position.set(2.4, 2.2, -1.8);
    this.scene.add(this.lanternLight);

    // Optional LED desk light upgrade
    this.ledLight = new THREE.PointLight('#e8faff', 0, 6, 1.5);
    this.ledLight.position.set(2.3, 2.6, -2.1);
    this.scene.add(this.ledLight);
  }

  buildShop() {
    this.root = new THREE.Group();
    this.scene.add(this.root);

    // Base plinth slab (dark concrete cutaway base)
    const plinth = boxMesh(11.4, 0.55, 8.2, '#3a3f47', false, true);
    plinth.position.set(0.4, -0.28, 0.2);
    this.root.add(plinth);

    // Interior ceramic tile floor
    const floorTex = makeTileTexture('#9ea3a6', '#92989b', '#6d7378', 5, 4);
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.14, 7.6),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.05 })
    );
    floor.position.set(0.95, 0.07, 0.1);
    floor.receiveShadow = true;
    this.root.add(floor);

    // Sidewalk (*trotoar*) along outer left wall with yellow tactile strip!
    const swTex = makeSidewalkTexture();
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.22, 8.2),
      new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.9 })
    );
    sidewalk.position.set(-4.62, 0.11, 0.2);
    sidewalk.receiveShadow = true;
    this.root.add(sidewalk);

    // Yellow tactile guiding blocks on sidewalk
    const tactile = boxMesh(0.28, 0.04, 7.6, '#e5b82e', false, true);
    tactile.position.set(-4.72, 0.23, 0.2);
    this.root.add(tactile);

    // Metal drain grate outside door
    const grate = boxMesh(0.6, 0.03, 0.6, '#334155', false, true);
    grate.position.set(-4.15, 0.23, 2.7);
    this.root.add(grate);

    // Reddish-brown entrance doormat
    const mat = boxMesh(1.3, 0.03, 0.8, '#7c3424', false, true);
    mat.position.set(-3.0, 0.155, 1.55);
    this.root.add(mat);

    // ===== WALLS (Cutaway diorama style!) =====
    const plasterMat = matFlat('#736f66', 0.92);
    const capMat = matFlat('#dfd4bf', 0.85);
    const brickTex = makeBrickTexture();
    const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9 });

    // Back wall left half (plaster)
    const backLeft = boxMesh(4.9, 4.1, 0.28, plasterMat);
    backLeft.position.set(-1.35, 2.1, -3.56);
    this.root.add(backLeft);
    const backLeftCap = boxMesh(4.9, 0.12, 0.34, capMat, false, false);
    backLeftCap.position.set(-1.35, 4.2, -3.56);
    this.root.add(backLeftCap);

    // Back wall right half (exposed terracotta brick!)
    const backRight = boxMesh(4.8, 4.1, 0.28, brickMat);
    backRight.position.set(3.45, 2.1, -3.56);
    this.root.add(backRight);
    const backRightCap = boxMesh(4.8, 0.12, 0.34, capMat, false, false);
    backRightCap.position.set(3.45, 4.2, -3.56);
    this.root.add(backRightCap);

    // Left perimeter wall with window & door openings
    const lwBack = boxMesh(0.28, 4.1, 1.4, plasterMat); lwBack.position.set(-3.75, 2.1, -2.95); this.root.add(lwBack);
    const lwWinLow = boxMesh(0.28, 1.2, 2.8, plasterMat); lwWinLow.position.set(-3.75, 0.65, -0.85); this.root.add(lwWinLow);
    const lwWinTop = boxMesh(0.28, 0.8, 2.8, plasterMat); lwWinTop.position.set(-3.75, 3.75, -0.85); this.root.add(lwWinTop);
    const lwMid = boxMesh(0.28, 4.1, 0.55, plasterMat); lwMid.position.set(-3.75, 2.1, 0.78); this.root.add(lwMid);
    const lwDoorTop = boxMesh(0.28, 1.15, 1.45, plasterMat); lwDoorTop.position.set(-3.75, 3.55, 1.78); this.root.add(lwDoorTop);
    const lwFront = boxMesh(0.28, 4.1, 1.4, plasterMat); lwFront.position.set(-3.75, 2.1, 3.2); this.root.add(lwFront);
    const lwCap = boxMesh(0.34, 0.12, 7.6, capMat, false, false); lwCap.position.set(-3.75, 4.2, 0.12); this.root.add(lwCap);

    // Glass casement window pane & mullions
    const winGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 2.1, 2.7),
      new THREE.MeshStandardMaterial({ color: '#9cd0e6', transparent: true, opacity: 0.36, roughness: 0.15, metalness: 0.1 })
    );
    winGlass.position.set(-3.75, 2.3, -0.85);
    this.root.add(winGlass);
    const mulV = boxMesh(0.12, 2.1, 0.08, '#eae3d5'); mulV.position.set(-3.75, 2.3, -0.85); this.root.add(mulV);
    const mulH = boxMesh(0.12, 0.08, 2.7, '#eae3d5'); mulH.position.set(-3.75, 2.3, -0.85); this.root.add(mulH);

    // White glass-paned swing door
    const doorFrame = boxMesh(0.14, 2.9, 1.38, '#f1ece2'); doorFrame.position.set(-3.75, 1.5, 1.78); this.root.add(doorFrame);
    const doorGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 1.75, 0.96),
      new THREE.MeshStandardMaterial({ color: '#8ac2d9', transparent: true, opacity: 0.45, roughness: 0.12 })
    );
    doorGlass.position.set(-3.75, 1.9, 1.78);
    this.root.add(doorGlass);
    const handle = boxMesh(0.24, 0.07, 0.18, '#d97706'); handle.position.set(-3.75, 1.3, 2.2); this.root.add(handle);

    // Front & right ankle-height cutaway knee walls
    const frontKnee = boxMesh(9.75, 0.48, 0.24, '#5a5751'); frontKnee.position.set(1.0, 0.35, 3.85); this.root.add(frontKnee);
    const frontCap = boxMesh(9.75, 0.08, 0.3, capMat, false, false); frontCap.position.set(1.0, 0.62, 3.85); this.root.add(frontCap);
    const rightKnee = boxMesh(0.24, 0.48, 7.6, '#5a5751'); rightKnee.position.set(5.78, 0.35, 0.15); this.root.add(rightKnee);
    const rightCap = boxMesh(0.3, 0.08, 7.6, capMat, false, false); rightCap.position.set(5.78, 0.62, 0.15); this.root.add(rightCap);

    // Overhead projecting lightbox signboard on outer left wall
    const signArm = boxMesh(1.0, 0.1, 0.1, '#1f1b16'); signArm.position.set(-4.35, 3.55, 1.0); this.root.add(signArm);
    const signBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.72, 0.18),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('SINAR JAYA', 'SERVIS ELEKTRONIK'), emissive: '#fff4cf', emissiveIntensity: 0.25 })
    );
    signBox.position.set(-4.5, 3.16, 1.0);
    signBox.castShadow = true;
    this.root.add(signBox);

    // Interior fascia banner on back wall
    const wallSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.5, 0.96),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('SERVIS SINAR JAYA', 'BENGKEL ELEKTRONIK • EST. 1998') })
    );
    wallSign.position.set(-1.3, 3.35, -3.39);
    this.root.add(wallSign);

    // Chalkboard on back wall behind counter
    const cbFrame = boxMesh(2.05, 1.32, 0.08, '#7a4e2d'); cbFrame.position.set(-1.4, 2.1, -3.39); this.root.add(cbFrame);
    const cbFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.88, 1.16),
      new THREE.MeshStandardMaterial({ map: makeChalkboardTexture(), roughness: 0.95 })
    );
    cbFace.position.set(-1.4, 2.1, -3.34);
    this.root.add(cbFace);

    // Indonesian vintage posters
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.94), new THREE.MeshStandardMaterial({ map: makePosterTexture('RADIO', '#0f766e', '#f59e0b') }));
    p1.position.set(0.35, 2.3, -3.39); this.root.add(p1);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.94), new THREE.MeshStandardMaterial({ map: makePosterTexture('KASET', '#991b1b', '#fde047') }));
    p2.position.set(4.9, 2.45, -3.39); this.root.add(p2);

    // Tool pegboard on terracotta brick wall above workbench
    const peg = boxMesh(2.3, 1.2, 0.08, '#f1ece2'); peg.position.set(2.45, 2.25, -3.38); this.root.add(peg);
    const pegColors = ['#e59322', '#2563eb', '#dc2626', '#475569', '#0f766e'];
    for (let i = 0; i < 7; i++) {
      const toolProp = boxMesh(0.1, 0.55 - (i % 2) * 0.14, 0.06, pegColors[i % pegColors.length]);
      toolProp.position.set(1.55 + i * 0.28, 2.25, -3.3);
      this.root.add(toolProp);
    }

    // Working 3D analog wall clock
    const clkRim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 18), matFlat('#1f1b16'));
    clkRim.rotation.x = Math.PI / 2; clkRim.position.set(0.35, 3.35, -3.39); this.root.add(clkRim);
    const clkFace = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.09, 18), matFlat('#fcf7ec'));
    clkFace.rotation.x = Math.PI / 2; clkFace.position.set(0.35, 3.35, -3.385); this.root.add(clkFace);
    this.clockHourHand = boxMesh(0.035, 0.16, 0.02, '#1f1b16', false, false);
    this.clockHourHand.position.set(0.35, 3.35, -3.32);
    this.root.add(this.clockHourHand);
    this.clockMinHand = boxMesh(0.025, 0.24, 0.02, '#c53030', false, false);
    this.clockMinHand.position.set(0.35, 3.35, -3.31);
    this.root.add(this.clockMinHand);

    // Overhead fluorescent tube fixtures (positioned forward over workspace so back-wall signboard is unobstructed)
    this.tubeMeshes = [];
    [-1.4, 2.5].forEach((tx) => {
      const housing = boxMesh(1.9, 0.1, 0.22, '#475569', false, false);
      housing.position.set(tx, 4.18, -0.35);
      this.root.add(housing);
      const tube = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.06, 0.12),
        new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e0f2fe', emissiveIntensity: 1.5 })
      );
      tube.position.set(tx, 4.1, -0.35);
      this.root.add(tube);
      this.tubeMeshes.push(tube);
    });

    // ===== FURNITURE =====
    // Front Cash & Glass Vitrine Counter
    const counter = new THREE.Group();
    counter.position.set(-1.3, 0.14, 0.1);
    const cBase = boxMesh(2.5, 0.96, 0.85, '#7a4e2d'); cBase.position.y = 0.48; counter.add(cBase);
    const cTop = boxMesh(2.62, 0.1, 0.98, '#9a663d'); cTop.position.y = 1.01; counter.add(cTop);
    const cGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.46, 0.06),
      new THREE.MeshStandardMaterial({ color: '#bfe6f5', transparent: true, opacity: 0.45, roughness: 0.1 })
    );
    cGlass.position.set(0, 0.62, 0.42);
    counter.add(cGlass);
    // Cash register / POS terminal on counter
    const posBase = boxMesh(0.55, 0.26, 0.42, '#e5dcc8'); posBase.position.set(-0.7, 1.19, 0); counter.add(posBase);
    const posScr = boxMesh(0.42, 0.28, 0.05, '#0f172a'); posScr.position.set(-0.7, 1.42, -0.08); posScr.rotation.x = -0.2; counter.add(posScr);
    this.root.add(counter);

    // Main Steel-Framed Repair Workbench (against brick wall)
    const wb = new THREE.Group();
    wb.position.set(2.45, 0.14, -2.5);
    const wbTop = boxMesh(2.8, 0.12, 1.45, '#b8bdc2'); wbTop.position.y = 0.98; wb.add(wbTop);
    const wbMat = boxMesh(1.9, 0.03, 0.95, '#197046', false, true); wbMat.position.set(-0.15, 1.055, 0.05); wb.add(wbMat);
    const wbPedL = boxMesh(0.62, 0.94, 1.25, '#64748b'); wbPedL.position.set(-1.02, 0.47, 0); wb.add(wbPedL);
    const wbPedR = boxMesh(0.62, 0.94, 1.25, '#64748b'); wbPedR.position.set(1.02, 0.47, 0); wb.add(wbPedR);
    // Props on bench: yellow multimeter, red toolbox, solder spool
    const mm = boxMesh(0.28, 0.08, 0.42, '#facc15'); mm.position.set(0.92, 1.08, 0.15); wb.add(mm);
    const tbox = boxMesh(0.42, 0.26, 0.28, '#c53030'); tbox.position.set(-1.05, 1.18, -0.35); wb.add(tbox);
    const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 10), matFlat('#cbd5e1'));
    spool.position.set(0.55, 1.12, -0.45); wb.add(spool);
    this.benchDeviceGroup = new THREE.Group();
    this.benchDeviceGroup.position.set(-0.15, 1.07, 0.08);
    wb.add(this.benchDeviceGroup);
    this.root.add(wb);

    // Steel Industrial Storage Rack (right wall) showing queued electronics!
    const rack = new THREE.Group();
    rack.position.set(4.85, 0.14, -1.6);
    [[-0.55, -0.4], [0.55, -0.4], [-0.55, 0.4], [0.55, 0.4]].forEach(([px, pz]) => {
      const post = boxMesh(0.08, 2.75, 0.08, '#64748b'); post.position.set(px, 1.375, pz); rack.add(post);
    });
    [0.55, 1.35, 2.15, 2.72].forEach((sy) => {
      const shelf = boxMesh(1.22, 0.06, 0.92, '#8b9095'); shelf.position.y = sy; rack.add(shelf);
    });
    // Static parts bins on bottom shelf
    const binB = boxMesh(0.32, 0.26, 0.45, '#2563eb'); binB.position.set(-0.3, 0.71, 0.05); rack.add(binB);
    const binR = boxMesh(0.32, 0.26, 0.45, '#dc2626'); binR.position.set(0.08, 0.71, 0.05); rack.add(binR);
    const boxC = boxMesh(0.38, 0.34, 0.45, '#b0895c'); boxC.position.set(0.38, 0.75, -0.1); rack.add(boxC);
    this.rackDevicesGroup = new THREE.Group();
    rack.add(this.rackDevicesGroup);
    this.root.add(rack);

    // Terracotta pot with *lidah mertua* (snake plant) near waiting area
    const pot = new THREE.Group();
    pot.position.set(-2.95, 0.14, -2.65);
    const potMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 0.56, 10), matFlat('#b55532'));
    potMesh.position.y = 0.28; potMesh.castShadow = true; pot.add(potMesh);
    for (let i = 0; i < 6; i++) {
      const leaf = boxMesh(0.11, 0.92 + (i % 2) * 0.22, 0.04, i % 2 === 0 ? '#2f7d4d' : '#3d9960');
      leaf.position.set(Math.cos(i * 1.1) * 0.12, 0.85, Math.sin(i * 1.1) * 0.12);
      leaf.rotation.z = (i - 2.5) * 0.09;
      leaf.rotation.y = i * 0.8;
      pot.add(leaf);
    }
    this.root.add(pot);

    // Water dispenser (*galon air*)
    const galon = new THREE.Group();
    galon.position.set(-0.05, 0.14, -2.85);
    const stand = boxMesh(0.52, 0.95, 0.52, '#f1f5f9'); stand.position.y = 0.475; galon.add(stand);
    const jug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.55, 12),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', transparent: true, opacity: 0.72, roughness: 0.2 })
    );
    jug.position.y = 1.22; jug.castShadow = true; galon.add(jug);
    this.root.add(galon);

    // Green trash bin
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.58, 10), matFlat('#1f6f4a'));
    bin.position.set(0.62, 0.43, -2.8); bin.castShadow = true; this.root.add(bin);

    // Linked waiting chair (always 1 bench; upgrades add more!)
    this.root.add(this.makeChair(-2.1, 0.14, 2.5));

    // ===== UPGRADEABLE 3D PROPS =====
    this.upgMeshes = {};

    // Papan Promo A-frame outside on sidewalk
    const promo = new THREE.Group();
    promo.position.set(-4.65, 0.22, 2.85);
    const pBoard = boxMesh(0.58, 0.82, 0.08, '#f8deae'); pBoard.position.y = 0.42; pBoard.rotation.x = -0.15; promo.add(pBoard);
    const pStripe = boxMesh(0.46, 0.24, 0.09, '#b91c1c'); pStripe.position.set(0, 0.62, 0.02); pStripe.rotation.x = -0.15; promo.add(pStripe);
    promo.visible = false;
    this.root.add(promo);
    this.upgMeshes.papan_promo = promo;

    // Extra waiting chairs
    const extraChairs = new THREE.Group();
    extraChairs.add(this.makeChair(-1.2, 0.14, 2.5));
    extraChairs.add(this.makeChair(-0.3, 0.14, 2.5));
    extraChairs.visible = false;
    this.root.add(extraChairs);
    this.upgMeshes.kursi_tunggu = extraChairs;

    // Standing fan with rotating blades!
    const fan = new THREE.Group();
    fan.position.set(3.55, 0.14, 2.4);
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.09, 10), matFlat('#475569')); fBase.position.y = 0.045; fan.add(fBase);
    const fPole = boxMesh(0.09, 1.35, 0.09, '#cbd5e1'); fPole.position.y = 0.72; fan.add(fPole);
    this.fanBlades = new THREE.Group();
    this.fanBlades.position.set(0, 1.4, -0.05);
    for (let i = 0; i < 3; i++) {
      const blade = boxMesh(0.16, 0.56, 0.04, '#0ea5e9');
      blade.rotation.z = (i * Math.PI * 2) / 3;
      this.fanBlades.add(blade);
    }
    const cage = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 6, 16), matFlat('#e2e8f0'));
    cage.position.set(0, 1.4, -0.05); fan.add(cage);
    fan.add(this.fanBlades);
    fan.visible = false;
    this.root.add(fan);
    this.upgMeshes.kipas_toko = fan;

    // AC 1 PK on back wall
    const ac = new THREE.Group();
    ac.position.set(4.5, 3.62, -3.28);
    ac.add(boxMesh(1.42, 0.4, 0.36, '#f8fafc'));
    const acVent = boxMesh(1.22, 0.08, 0.38, '#94a3b8'); acVent.position.set(0, -0.1, 0.01); ac.add(acVent);
    ac.visible = false;
    this.root.add(ac);
    this.upgMeshes.ac_ruko = ac;

    // Lampu LED bar above workbench
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.09, 0.14),
      new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e0f2fe', emissiveIntensity: 2.2 })
    );
    led.position.set(2.3, 2.75, -2.55);
    led.visible = false;
    this.root.add(led);
    this.upgMeshes.lampu_led = led;

    // Ruko Expansion Wing (visible once player rents next door!)
    const ruko = new THREE.Group();
    const rFloor = boxMesh(
      4.4, 0.14, 7.6,
      new THREE.MeshStandardMaterial({ map: makeTileTexture('#b8c7ce', '#a8b9c2', '#7d9099', 2, 4), roughness: 0.72, metalness: 0.05 }),
      false, true
    );
    rFloor.position.set(7.95, 0.07, 0.1); ruko.add(rFloor);
    const rBack = boxMesh(4.4, 4.1, 0.28, '#cbd5e1'); rBack.position.set(7.95, 2.1, -3.56); ruko.add(rBack);
    const rBackCap = boxMesh(4.4, 0.12, 0.34, capMat, false, false); rBackCap.position.set(7.95, 4.2, -3.56); ruko.add(rBackCap);
    const rWall = boxMesh(0.28, 4.1, 7.6, '#cbd5e1'); rWall.position.set(10.0, 2.1, 0.1); ruko.add(rWall);
    const rBench = boxMesh(2.6, 0.96, 1.35, '#475569'); rBench.position.set(7.9, 0.62, -2.4); ruko.add(rBench);
    const rMat = boxMesh(1.9, 0.04, 0.95, '#0f766e', false, true); rMat.position.set(7.9, 1.12, -2.4); ruko.add(rMat);
    const rPlinth = boxMesh(4.5, 0.55, 8.2, '#3a3f47', false, true); rPlinth.position.set(7.95, -0.28, 0.2); ruko.add(rPlinth);
    ruko.visible = false;
    this.root.add(ruko);
    this.upgMeshes.ruko = ruko;

    // Rival shop sign outside front-left
    const rival = new THREE.Group();
    const rPost = boxMesh(0.14, 2.6, 0.14, '#1f1b16'); rPost.position.set(-4.65, 1.4, -2.8); rival.add(rPost);
    const rBanner = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.95, 2.5),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('BENGKEL SEBERANG', 'DISKON SERVIS 20%!', '#7f1d1d', '#fef08a', '#f87171') })
    );
    rBanner.position.set(-4.65, 2.4, -2.0);
    rival.add(rBanner);
    rival.visible = false;
    this.root.add(rival);
    this.rivalMesh = rival;

    // ===== CHARACTERS =====
    this.playerChar = buildCharacter({ shirt: '#fef3c7', overalls: true, hair: '#1e1b18' });
    this.playerChar.position.set(2.3, 0.14, -1.35);
    this.playerChar.rotation.y = Math.PI; // facing workbench!
    this.root.add(this.playerChar);

    const sari = buildCharacter({ shirt: '#be185d', hijab: true }); sari.position.set(-1.3, 0.14, -0.78); sari.visible = false;
    const yoga = buildCharacter({ shirt: '#2563eb', overalls: true }); yoga.position.set(3.45, 0.14, -1.25); yoga.rotation.y = Math.PI; yoga.visible = false;
    const dimas = buildCharacter({ shirt: '#0f766e', cap: '#1e293b' }); dimas.position.set(4.5, 0.14, -0.2); dimas.visible = false;
    const slamet = buildCharacter({ shirt: '#9a3412', hair: '#cbd5e1' }); slamet.position.set(7.9, 0.14, -1.3); slamet.rotation.y = Math.PI; slamet.visible = false;
    this.staffChars = { kasir_sari: sari, asisten_yoga: yoga, teknisi_dimas: dimas, teknisi_slamet: slamet };
    Object.values(this.staffChars).forEach((c) => this.root.add(c));

    // Customer container
    this.customerMesh = null;
    this.customerWalkZ = 3.2;
    this.lastCustomerId = null;
    this.lastQueueSignature = '';
  }

  makeChair(x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const seat = boxMesh(0.7, 0.08, 0.65, '#0f766e'); seat.position.set(0, 0.45, 0); g.add(seat);
    const back = boxMesh(0.7, 0.56, 0.08, '#0f766e'); back.position.set(0, 0.72, -0.28); g.add(back);
    [[-0.28, -0.24], [0.28, -0.24], [-0.28, 0.24], [0.28, 0.24]].forEach(([lx, lz]) => {
      const leg = boxMesh(0.06, 0.45, 0.06, '#334155'); leg.position.set(lx, 0.225, lz); g.add(leg);
    });
    return g;
  }

  buildRain() {
    const count = 240;
    const pos = new Float32Array(count * 6);
    this.rainSeeds = [];
    for (let i = 0; i < count; i++) {
      const x = -8 + Math.random() * 18;
      const y = Math.random() * 9;
      const z = -6 + Math.random() * 13;
      this.rainSeeds.push({ x, y, z, spd: 9 + Math.random() * 5 });
      pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z;
      pos[i * 6 + 3] = x - 0.12; pos[i * 6 + 4] = y - 0.65; pos[i * 6 + 5] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainLines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#c7e3f5', transparent: true, opacity: 0.55 }));
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);
  }

  bindEvents() {
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);

    this.onPointerDown = (e) => {
      this.dragging = true;
      this.dragMoved = false;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    };
    this.onPointerMove = (e) => {
      if (!this.dragging || !this.active) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.orbitYaw -= dx * 0.006;
      this.orbitPitch = Math.max(0.28, Math.min(1.08, this.orbitPitch + dy * 0.005));
      this.updateCamera();
    };
    this.onPointerUp = (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      if (!this.dragMoved && this.customerMesh && this.active) {
        const rect = this.canvas.getBoundingClientRect();
        this.mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.mouseNDC, this.camera);
        if (this.raycaster.intersectObject(this.customerMesh, true).length > 0) {
          this.onCounterClick?.();
        }
      }
    };
    this.onWheel = (e) => {
      if (!this.active) return;
      this.orbitDist = Math.max(10.5, Math.min(28, this.orbitDist + e.deltaY * 0.012));
      this.updateCamera();
    };

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: true });
  }

  updateCamera() {
    const x = this.target.x + Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
    const y = this.target.y + Math.sin(this.orbitPitch) * this.orbitDist;
    const z = this.target.z + Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(this.target);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  setActive(isActive) {
    this.active = isActive;
  }

  // Returns screen-space {x,y} directly above waiting customer's head for crisp floating label
  getCustomerBubblePos() {
    if (!this.customerMesh) return null;
    const v = new THREE.Vector3();
    this.customerMesh.getWorldPosition(v);
    v.y += 2.4;
    v.project(this.camera);
    if (v.z > 1) return null;
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight,
    };
  }

  renderFrame(dt) {
    if (!this.active) return;
    this.time += dt;
    const st = this.getState();

    // Update analog wall clock hands
    const mins = st ? st.minutes : 570;
    const hrAngle = -((mins / 60) % 12) / 12 * Math.PI * 2;
    const minAngle = -(mins % 60) / 60 * Math.PI * 2;
    this.clockHourHand.rotation.z = hrAngle;
    this.clockMinHand.rotation.z = minAngle;

    // Sync upgrades visibility
    Object.entries(this.upgMeshes).forEach(([id, mesh]) => {
      mesh.visible = !!st?.upgrades?.[id];
    });
    this.ledLight.intensity = st?.upgrades?.lampu_led ? 2.4 : 0;
    if (this.fanBlades && st?.upgrades?.kipas_toko) {
      this.fanBlades.rotation.z += dt * 11;
    }

    // Center camera slightly rightward when Ruko expansion is unlocked
    const targetX = st?.upgrades?.ruko ? 2.5 : 0.4;
    this.target.x += (targetX - this.target.x) * Math.min(1, dt * 3);
    this.updateCamera();

    // Sync rival shop sign
    this.rivalMesh.visible = !!st?.rivalActive;

    // Sync staff characters
    Object.entries(this.staffChars).forEach(([id, ch]) => {
      ch.visible = !!st?.staff?.[id];
      if (ch.visible) {
        ch.position.y = 0.14 + Math.abs(Math.sin(this.time * 3 + ch.position.x)) * 0.03;
      }
    });

    // Subtle idle bob on Mas Raka
    this.playerChar.position.y = 0.14 + Math.sin(this.time * 2.5) * 0.02;
    if (this.playerChar.userData.rArm) {
      this.playerChar.userData.rArm.rotation.x = Math.sin(this.time * 4) * 0.25 - 0.5;
    }

    // Sync queue devices on rack & workbench
    const qSig = (st?.queue || []).map((j) => j.id + ':' + j.device.id).join(',');
    if (qSig !== this.lastQueueSignature) {
      this.lastQueueSignature = qSig;
      this.rackDevicesGroup.clear();
      this.benchDeviceGroup.clear();
      const q = st?.queue || [];
      if (q.length > 0) {
        this.benchDeviceGroup.add(buildMiniDevice(q[0].device.id));
      }
      q.slice(0, 6).forEach((job, i) => {
        const md = buildMiniDevice(job.device.id);
        const row = i < 2 ? 1.38 : i < 4 ? 2.18 : 2.75;
        const col = i % 2 === 0 ? -0.3 : 0.3;
        md.scale.setScalar(0.68);
        md.position.set(col, row, 0);
        this.rackDevicesGroup.add(md);
      });
    }

    // Sync waiting customer 3D walk-in!
    const wc = st?.waitingCustomer;
    if (wc && wc.id !== this.lastCustomerId) {
      if (this.customerMesh) this.root.remove(this.customerMesh);
      this.lastCustomerId = wc.id;
      this.customerMesh = buildCharacter({
        shirt: wc.archetype.shirt,
        hijab: wc.archetype.hat === 'hijab',
        cap: wc.archetype.hat && wc.archetype.hat !== 'hijab' ? wc.archetype.hat : null,
      });
      this.customerMesh.position.set(-2.95, 0.14, 1.75);
      this.customerMesh.rotation.y = Math.PI * 0.65;
      this.customerWalkZ = 0;
      this.root.add(this.customerMesh);
    } else if (!wc && this.customerMesh) {
      this.root.remove(this.customerMesh);
      this.customerMesh = null;
      this.lastCustomerId = null;
    }

    if (this.customerMesh) {
      // Smoothly walk from entrance to counter
      this.customerWalkZ = Math.min(1, this.customerWalkZ + dt * 1.1);
      const t = this.customerWalkZ;
      this.customerMesh.position.x = THREE.MathUtils.lerp(-3.0, -1.3, t);
      this.customerMesh.position.z = THREE.MathUtils.lerp(1.7, 1.12, t);
      this.customerMesh.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.55, Math.PI, t);
      this.customerMesh.position.y = 0.14 + Math.abs(Math.sin(this.time * (t < 1 ? 10 : 2.8))) * (t < 1 ? 0.08 : 0.02);
    }

    // Atmosphere: Daylight / Golden hour / Evening / Rain / Power Cut!
    const isEvening = mins >= 1020;
    const isRaining = st?.eventToday === 'rain';
    const powerOut = st?.powerCutActive && !st?.powerCutFixed;

    if (powerOut) {
      this.sun.intensity = 0.15;
      this.hemi.intensity = 0.25;
      this.tubeLight1.intensity = 0;
      this.tubeLight2.intensity = 0;
      this.lanternLight.intensity = 2.8 + Math.sin(this.time * 16) * 0.45;
      this.tubeMeshes.forEach((m) => { m.material.emissiveIntensity = 0.05; });
    } else if (isEvening) {
      this.sun.intensity = 0.28;
      this.sun.color.set('#a8b8e0');
      this.hemi.intensity = 0.45;
      this.tubeLight1.intensity = 2.2;
      this.tubeLight2.intensity = 2.5;
      this.lanternLight.intensity = 0;
      this.tubeMeshes.forEach((m) => { m.material.emissiveIntensity = 1.8; });
    } else if (isRaining) {
      this.sun.intensity = 0.72;
      this.sun.color.set('#b9ccd6');
      this.hemi.intensity = 0.75;
      this.tubeLight1.intensity = 1.9;
      this.tubeLight2.intensity = 2.1;
      this.lanternLight.intensity = 0;
      this.tubeMeshes.forEach((m) => { m.material.emissiveIntensity = 1.6; });
    } else {
      const golden = Math.max(0, (mins - 840) / 200);
      this.sun.color.lerpColors(new THREE.Color('#fff4dc'), new THREE.Color('#ffba78'), golden);
      this.sun.intensity = 1.65 - golden * 0.35;
      this.hemi.intensity = 0.88;
      this.tubeLight1.intensity = 1.5;
      this.tubeLight2.intensity = 1.7;
      this.lanternLight.intensity = 0;
      this.tubeMeshes.forEach((m) => { m.material.emissiveIntensity = 1.4; });
    }

    // Rain particle update
    this.rainLines.visible = isRaining;
    if (isRaining) {
      const arr = this.rainLines.geometry.attributes.position.array;
      for (let i = 0; i < this.rainSeeds.length; i++) {
        const s = this.rainSeeds[i];
        s.y -= s.spd * dt;
        s.x -= 1.2 * dt;
        if (s.y < -0.5) { s.y = 8.5; s.x = -8 + Math.random() * 18; }
        arr[i * 6] = s.x; arr[i * 6 + 1] = s.y; arr[i * 6 + 2] = s.z;
        arr[i * 6 + 3] = s.x - 0.12; arr[i * 6 + 4] = s.y - 0.65; arr[i * 6 + 5] = s.z;
      }
      this.rainLines.geometry.attributes.position.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
  }
}
