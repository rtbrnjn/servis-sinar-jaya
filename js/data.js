// Core data catalog inspired by Indonesian neighborhood electronics repair workshops

export const FORMAT_RP = (n) => {
  const neg = n < 0;
  const val = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${neg ? '-' : ''}Rp${val}`;
};

export const FORMAT_RP_SHORT = (n) => {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}Rp${(abs / 1_000_000).toFixed(1).replace('.0', '')}jt`;
  if (abs >= 1_000) return `${sign}Rp${Math.round(abs / 1_000)}rb`;
  return `${sign}Rp${Math.round(abs)}`;
};

export const FORMAT_CLOCK = (mins) => {
  const m = Math.floor(mins);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
};

export const DIFFICULTIES = {
  mudah: {
    id: 'mudah',
    name: 'Mudah',
    tagClass: 'mudah',
    desc: 'Modal longgar, panduan langkah jelas, toleransi minigame lebar. Cocok untuk santai.',
    startCash: 600000,
    priceMult: 0.85,
    partMult: 1.0,
    dailyCostMult: 0.8,
    loanMult: 0.75,
    patienceMult: 1.25,
    toleranceMult: 1.25,
    overtimeMult: 1.25,
    returnRate: 0,
    returnLimit: 0,
    quizHintAllowed: true,
    startParts: { resistor: 10, timah: 10, kapasitor: 4, sekring: 4, speaker: 1 },
  },
  sedang: {
    id: 'sedang',
    name: 'Sedang',
    tagClass: 'sedang',
    desc: 'Pengalaman seimbang seperti bengkel kampung asli. Stok awal secukupnya.',
    startCash: 450000,
    priceMult: 1.0,
    partMult: 1.0,
    dailyCostMult: 1.0,
    loanMult: 1.0,
    patienceMult: 1.0,
    toleranceMult: 1.0,
    overtimeMult: 1.5,
    returnRate: 0.5,
    returnLimit: 10,
    quizHintAllowed: true,
    startParts: { resistor: 5, timah: 5, kapasitor: 2, sekring: 2 },
  },
  wni: {
    id: 'wni',
    name: 'WNI',
    tagClass: 'wni',
    desc: 'Modal tipis, Laci Part KOSONG, pelanggan tak sabaran, tapi bayaran lebih tinggi!',
    startCash: 300000,
    priceMult: 1.25,
    partMult: 1.15,
    dailyCostMult: 1.2,
    loanMult: 1.25,
    patienceMult: 0.85,
    toleranceMult: 0.8,
    overtimeMult: 1.75,
    returnRate: 0.3,
    returnLimit: 5,
    quizHintAllowed: false,
    startParts: {},
  },
};

export const LEVELS = [
  { level: 1, xp: 0, title: 'Bengkel Rintisan', unlockNote: 'Radio Transistor & Kipas Angin' },
  { level: 2, xp: 40, title: 'Tukang Servis Kampung', unlockNote: 'HP Android & Setrika Listrik' },
  { level: 3, xp: 140, title: 'Langganan Warga', unlockNote: 'Rice Cooker, Radio Tape & Garansi' },
  { level: 4, xp: 340, title: 'Teknisi Andalan', unlockNote: 'TV Tabung (butuh Ruko) & Sewa Ruko' },
  { level: 5, xp: 700, title: 'Bengkel Terpercaya', unlockNote: 'Konsol Game & Teknisi Dimas' },
  { level: 6, xp: 1300, title: 'Jagoan Elektronik', unlockNote: 'Laptop & order kelas atas' },
  { level: 7, xp: 2400, title: 'Legenda Servis Kota', unlockNote: 'Teknisi Pak Slamet & prestasi penuh' },
];

export const PARTS = {
  timah: { id: 'timah', name: 'Timah Solder', packQty: 5, packPrice: 18000, desc: 'Dipakai hampir semua solderan (isi 5 batang).' },
  resistor: { id: 'resistor', name: 'Resistor Set', packQty: 5, packPrice: 12000, desc: 'Komponen pengatur arus/audio (isi 5 biji).' },
  kapasitor: { id: 'kapasitor', name: 'Kapasitor Elko', packQty: 3, packPrice: 22000, desc: 'Filter daya & sinyal vertikal (isi 3 biji).' },
  sekring: { id: 'sekring', name: 'Sekring & Termal', packQty: 4, packPrice: 16000, desc: 'Pengaman jalur catu daya/panas (isi 4 biji).' },
  transistor: { id: 'transistor', name: 'Transistor Regulator', packQty: 2, packPrice: 24000, desc: 'Penguat & regulator tegangan (isi 2 biji).' },
  ic: { id: 'ic', name: 'IC Audio / Power', packQty: 1, packPrice: 32000, desc: 'Chip utama TV, konsol, dan laptop.' },
  speaker: { id: 'speaker', name: 'Speaker Mini', packQty: 1, packPrice: 28000, desc: 'Pengganti konus speaker sobek.' },
  baterai: { id: 'baterai', name: 'Baterai HP', packQty: 1, packPrice: 55000, desc: 'Baterai Li-ion untuk HP kembung.' },
  lcd: { id: 'lcd', name: 'Modul LCD HP', packQty: 1, packPrice: 95000, desc: 'Layar pengganti smartphone retak/mati.' },
  port_usb: { id: 'port_usb', name: 'Port Cas USB-C', packQty: 2, packPrice: 26000, desc: 'Konektor cas longgar/berkarat (isi 2).' },
  kawat: { id: 'kawat', name: 'Kawat Email Tembaga', packQty: 2, packPrice: 28000, desc: 'Bahan gulung ulang dinamo kipas (isi 2).' },
  termostat: { id: 'termostat', name: 'Termostat Magnet', packQty: 1, packPrice: 22000, desc: 'Sensor cetrek rice cooker.' },
  pasta: { id: 'pasta', name: 'Pasta Termal', packQty: 2, packPrice: 24000, desc: 'Pendingin prosesor laptop (isi 2 tube).' },
};

export const TOOLS = {
  obeng: {
    id: 'obeng', name: 'Obeng', icon: '🪛', desc: 'Membuka & mengencangkan sekrup lebih cepat dan lebar zona hijau.',
    levels: [
      { lv: 1, name: 'Obeng Presisi', price: 0, tolBonus: 0, speed: 1.0 },
      { lv: 2, name: 'Obeng Magnetik', price: 150000, tolBonus: 0.08, speed: 1.25 },
      { lv: 3, name: 'Obeng Elektrik Mini', price: 550000, tolBonus: 0.16, speed: 1.55 },
    ],
  },
  multimeter: {
    id: 'multimeter', name: 'Multimeter', icon: '🎛️', desc: 'Melacak titik uji lebih cepat & akurat.',
    levels: [
      { lv: 1, name: 'Multimeter Analog', price: 0, tolBonus: 0, speed: 1.0 },
      { lv: 2, name: 'Multimeter Digital', price: 200000, tolBonus: 0.1, speed: 1.4 },
      { lv: 3, name: 'Multimeter Auto-Range', price: 480000, tolBonus: 0.18, speed: 1.9 },
    ],
  },
  solder: {
    id: 'solder', name: 'Solder', icon: '🔥', desc: 'Zona panas hijau makin lebar dan tidak gampang gosong.',
    levels: [
      { lv: 1, name: 'Solder 30W', price: 0, tolBonus: 0, speed: 1.0 },
      { lv: 2, name: 'Solder Station 60W', price: 250000, tolBonus: 0.09, speed: 1.25 },
      { lv: 3, name: 'Solder Digital', price: 680000, tolBonus: 0.18, speed: 1.5 },
    ],
  },
  pinset: {
    id: 'pinset', name: 'Pinset', icon: '🥢', desc: 'Memasang part halus & pull-tab baterai lebih stabil.',
    levels: [
      { lv: 1, name: 'Pinset Biasa', price: 0, tolBonus: 0, speed: 1.0 },
      { lv: 2, name: 'Pinset Anti-Statis', price: 120000, tolBonus: 0.08, speed: 1.2 },
    ],
  },
  kuas: {
    id: 'kuas', name: 'Kuas Pembersih', icon: '🖌️', desc: 'Membersihkan debu PCB lebih cepat.',
    levels: [
      { lv: 1, name: 'Kuas Anti-Statis', price: 0, tolBonus: 0, speed: 1.0 },
      { lv: 2, name: 'Kuas + Mini Blower', price: 110000, tolBonus: 0.1, speed: 1.6 },
    ],
  },
  heatgun: {
    id: 'heatgun', name: 'Heat Gun', icon: '💨', desc: 'Melepas lem HP tanpa casing gosong.',
    levels: [
      { lv: 1, name: 'Heat Gun Standar', price: 0, tolBonus: 0, speed: 1.0 },
      { lv: 2, name: 'Heat Gun 2 Mode', price: 260000, tolBonus: 0.12, speed: 1.35 },
    ],
  },
  gulung: {
    id: 'gulung', name: 'Alat Gulung Dinamo', icon: '🌀', desc: 'Wajib untuk servis dinamo kipas terbakar.',
    ownedByDefault: false,
    levels: [
      { lv: 1, name: 'Gulung Manual', price: 280000, tolBonus: 0, speed: 1.0 },
      { lv: 2, name: 'Mesin Gulung Semi-Otomatis', price: 520000, tolBonus: 0.15, speed: 1.4 },
    ],
  },
  termometer: {
    id: 'termometer', name: 'Termometer Termokopel', icon: '🌡️', desc: 'Wajib untuk setel cetrek rice cooker nasi mentah.',
    ownedByDefault: false,
    levels: [
      { lv: 1, name: 'Termokopel Standar', price: 240000, tolBonus: 0, speed: 1.0 },
      { lv: 2, name: 'Termokopel Presisi', price: 420000, tolBonus: 0.15, speed: 1.3 },
    ],
  },
  osiloskop: {
    id: 'osiloskop', name: 'Osiloskop', icon: '📈', desc: 'Wajib untuk sinyal Radio Tape, TV Tabung, Konsol & Laptop.',
    ownedByDefault: false,
    levels: [
      { lv: 1, name: 'Osiloskop CRT', price: 950000, tolBonus: 0, speed: 1.0 },
      { lv: 2, name: 'Osiloskop Digital AUTO', price: 1500000, tolBonus: 0.2, speed: 1.5 },
    ],
  },
};

export const SHOP_UPGRADES = [
  { id: 'lampu_led', name: 'Lampu Kerja LED', price: 160000, minLevel: 1, desc: 'Terang & tajam! +8% toleransi di semua minigame.' },
  { id: 'kursi_tunggu', name: 'Kursi Tunggu Tambahan', price: 190000, minLevel: 2, desc: 'Pelanggan lebih sabar menunggu (+22% kesabaran).' },
  { id: 'papan_promo', name: 'Papan Promo Pinggir Jalan', price: 220000, minLevel: 2, desc: 'Lebih ramai pelanggan datang setiap hari.' },
  { id: 'kipas_toko', name: 'Kipas Angin Berdiri', price: 180000, minLevel: 2, desc: 'Bengkel adem! Mengurangi efek capek & +5% kesabaran.' },
  { id: 'garansi_30', name: 'Program Garansi 30 Hari', price: 300000, minLevel: 3, desc: 'Reputasi masuk ×1,25! Hati-hati klaim garansi palsu.' },
  { id: 'ruko', name: 'Sewa Ruko Sebelah', price: 1800000, minLevel: 4, desc: 'Ekspansi bengkel 2x lebih luas! Membuka TV Tabung, Konsol & Laptop.' },
  { id: 'rak_antrian', name: 'Rak Antrian Tambahan', price: 350000, minLevel: 3, requires: 'ruko', desc: 'Kapasitas antrian servis naik dari 4 menjadi 6.' },
  { id: 'ac_ruko', name: 'AC 1 PK', price: 750000, minLevel: 4, requires: 'ruko', desc: 'Suasana super nyaman! +15% kesabaran & +5% harga Mahal.' },
  { id: 'iklan_radio', name: 'Iklan Radio Kampung', price: 420000, minLevel: 3, desc: 'Menambah arus pelanggan & +10% peluang harga Mahal.' },
];

export const STAFF = [
  { id: 'kasir_sari', name: 'Sari', role: 'Kasir', wage: 45000, minLevel: 3, icon: '👩', desc: 'Menahan kesabaran pelanggan di konter (+20%) & bantu transaksi cepat.' },
  { id: 'asisten_yoga', name: 'Yoga', role: 'Asisten', wage: 55000, minLevel: 4, icon: '🧑', desc: 'Otomatis membantu servis ringan (Radio, Kipas, Setrika) dari antrian.' },
  { id: 'teknisi_dimas', name: 'Dimas', role: 'Teknisi', wage: 85000, minLevel: 5, icon: '👨‍🔧', desc: 'Mengerjakan otomatis perangkat sampai Rice Cooker & HP di meja sebelah.' },
  { id: 'teknisi_slamet', name: 'Pak Slamet', role: 'Teknisi Senior', wage: 130000, minLevel: 7, icon: '🧓', desc: 'Senior berpengalaman! Bisa membereskan semua jenis perangkat termasuk TV & Laptop.' },
];

export const CUSTOMERS = [
  { id: 'kakek', label: 'Kakek', names: ['Kakek Harun', 'Mbah Karno', 'Kakek Salim', 'Pak Darto'], emoji: '👴', shirt: '#7c6a56', hat: '#4a3b2c', patience: 1.3, budget: 0.9, weight: 1.0, hint: 'Sabar • Hemat', fav: { radio: 2.5, tv: 1.8, kipas: 1.3 } },
  { id: 'bapak_topi', label: 'Bapak Bertopi', names: ['Pak Joko', 'Pak Hendra', 'Pak Suryo', 'Pak Udin'], emoji: '🧔', shirt: '#3f6212', hat: '#1e3a8a', patience: 1.0, budget: 1.0, weight: 1.0, hint: 'Standar • Santai', fav: { boombox: 1.7, radio: 1.5, tv: 1.5 } },
  { id: 'bapak_batik', label: 'Bapak Batik', names: ['Pak Darmawan', 'Pak Bambang', 'Pak Hartono'], emoji: '👨‍💼', shirt: '#9a3412', hat: null, patience: 0.9, budget: 1.3, weight: 0.85, hint: 'Agak buru-buru • Royal', fav: { tv: 1.6, laptop: 1.6, hp: 1.2 } },
  { id: 'ibu_hijab', label: 'Ibu Berhijab', names: ['Bu Aminah', 'Bu Rina', 'Bu Wati', 'Bu Lastri'], emoji: '🧕', shirt: '#0f766e', hat: 'hijab', patience: 1.0, budget: 0.82, weight: 1.15, hint: 'Ramah • Teliti harga', fav: { ricecooker: 3.0, setrika: 2.2, kipas: 1.8, hp: 1.2 } },
  { id: 'pemuda', label: 'Pemuda', names: ['Mas Dimas', 'Bang Fajar', 'Mas Rizal', 'Agung'], emoji: '🧑', shirt: '#1d4ed8', hat: '#0f172a', patience: 0.8, budget: 1.0, weight: 1.0, hint: 'Cepat bosan • Moderat', fav: { hp: 2.2, konsol: 2.0, laptop: 1.6 } },
  { id: 'mbak', label: 'Mbak', names: ['Mbak Dinda', 'Mbak Sari', 'Kak Nadia', 'Mbak Ayu'], emoji: '👩', shirt: '#be123c', hat: null, patience: 0.9, budget: 1.1, weight: 1.0, hint: 'Cukup royal • Ingin rapi', fav: { hp: 2.4, laptop: 1.7, setrika: 1.3, ricecooker: 1.2 } },
  { id: 'pelajar', label: 'Pelajar', names: ['Dito', 'Bagas', 'Reno', 'Zaki'], emoji: '🧑‍🎓', shirt: '#475569', hat: null, patience: 0.8, budget: 0.72, weight: 0.65, hint: 'Tak sabaran • Uang jajan pas', fav: { konsol: 2.4, hp: 2.0 } },
];

export const DEVICES = {
  radio: { id: 'radio', name: 'Radio Transistor', short: 'Radio', basePrice: 50000, unlockLevel: 1, weight: 1.25, needsRuko: false, color: '#a16207' },
  kipas: { id: 'kipas', name: 'Kipas Angin', short: 'Kipas', basePrice: 45000, unlockLevel: 1, weight: 1.05, needsRuko: false, color: '#0e7490' },
  setrika: { id: 'setrika', name: 'Setrika Listrik', short: 'Setrika', basePrice: 40000, unlockLevel: 2, weight: 1.0, needsRuko: false, color: '#475569' },
  hp: { id: 'hp', name: 'Smartphone Android', short: 'HP', basePrice: 95000, unlockLevel: 2, weight: 1.55, needsRuko: false, color: '#1e293b' },
  ricecooker: { id: 'ricecooker', name: 'Rice Cooker', short: 'Rice Cooker', basePrice: 60000, unlockLevel: 3, weight: 0.95, needsRuko: false, color: '#b91c1c' },
  boombox: { id: 'boombox', name: 'Radio Tape', short: 'Tape', basePrice: 85000, unlockLevel: 3, weight: 0.85, needsRuko: false, color: '#334155' },
  tv: { id: 'tv', name: 'TV Tabung 14"', short: 'TV', basePrice: 145000, unlockLevel: 4, weight: 0.95, needsRuko: true, color: '#57534e' },
  konsol: { id: 'konsol', name: 'Konsol Game', short: 'Konsol', basePrice: 130000, unlockLevel: 5, weight: 0.8, needsRuko: true, color: '#1e1b4b' },
  laptop: { id: 'laptop', name: 'Laptop', short: 'Laptop', basePrice: 240000, unlockLevel: 6, weight: 0.72, needsRuko: true, color: '#374151' },
};

export const STEP_META = {
  screws: { label: 'Sekrup', tool: 'obeng', icon: '🪛', desc: 'Tahan tiap kepala sekrup sampai putaran masuk zona hijau, lalu lepas.' },
  clean: { label: 'Bersihkan', tool: 'kuas', icon: '🖌️', desc: 'Tahan & sapukan kuas ke seluruh bercak debu di PCB sampai bersih.' },
  probe: { label: 'Multimeter', tool: 'multimeter', icon: '🎛️', desc: 'Ukur titik uji TP1–TP6, tunggu stabil, lalu tandai titik yang menyimpang >8%.' },
  quiz: { label: 'Kode Resistor', tool: 'multimeter', icon: '🎨', desc: 'Baca gelang warna resistor dan pilih nilai resistansi yang tepat.' },
  install: { label: 'Ganti Part', tool: 'pinset', icon: '🥢', desc: 'Lepas komponen rusak, pasang komponen baru dari laci, lalu kunci.' },
  solder: { label: 'Solder', tool: 'solder', icon: '🔥', desc: 'Tahan ujung solder pada tiap pad sampai suhu tepat di zona hijau.' },
  heat: { label: 'Heat Gun', tool: 'heatgun', icon: '💨', desc: 'Panaskan setiap sisi lem casing HP dan jaga suhu di zona PAS.' },
  pry: { label: 'Buka Casing', tool: 'heatgun', icon: '🧲', desc: 'Tarik suction cup sampai celah hijau, lalu congkel semua pengait.' },
  pulltab: { label: 'Pull-Tab', tool: 'pinset', icon: '🩹', desc: 'Tahan dan tarik perekat baterai; jangan sampai jarum lewat merah!' },
  seal: { label: 'Lem Ulang', tool: 'heatgun', icon: '🧪', desc: 'Oleskan lem di tiap sisi casing dengan kecepatan PAS lalu tekan rapat.' },
  scope: { label: 'Osiloskop', tool: 'osiloskop', icon: '📈', desc: 'Cocokkan bentuk gelombang, atur Volt/Div & Time/Div sampai pas!' },
  wind: { label: 'Gulung Dinamo', tool: 'gulung', icon: '🌀', desc: 'Tahan putaran gulung kawat di kecepatan zona hijau hingga lilitan penuh.' },
  strip: { label: 'Kupas Kabel', tool: 'obeng', icon: '✂️', desc: 'Potong kabel melewati bagian gosong tepat di garis kuning, lalu kupas!' },
  repaste: { label: 'Pasta Termal', tool: 'obeng', icon: '🧴', desc: 'Lap pasta kering sampai mengilap, lalu takar pasta baru ke cincin target.' },
  thermo: { label: 'Setel Cetrek', tool: 'termometer', icon: '🌡️', desc: 'Atur tuas termostat, tekan COOK, dan pas-kan suhu loncat cetrek!' },
};

// Fault library (27 cases spanning all 9 devices & 15 minigames)
export const FAULTS = [
  // Radio (L1)
  { id: 'rad_small', device: 'radio', complaint: 'Suaranya kecil banget padahal volume sudah mentok.', parts: ['resistor', 'timah'], diff: 1, estMin: 25, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'quiz' }, { type: 'install', part: 'resistor' }, { type: 'solder', n: 2 }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'rad_dead', device: 'radio', complaint: 'Mati total, nggak ada lampu indikator sama sekali.', parts: ['sekring'], diff: 1, estMin: 25, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'probe' }, { type: 'install', part: 'sekring' }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'rad_crackle', device: 'radio', complaint: 'Suaranya kresek-kresek kalau digoyang sedikit.', parts: ['timah'], diff: 1, estMin: 25, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'clean' }, { type: 'solder', n: 3 }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'rad_torn', device: 'radio', complaint: 'Suaranya pecah sember, kayak kertas sobek.', parts: ['speaker', 'timah'], diff: 1, estMin: 28, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'install', part: 'speaker' }, { type: 'solder', n: 2 }, { type: 'screws', n: 4, mode: 'close' }] },

  // Kipas Angin (L1)
  { id: 'fan_nostart', device: 'kipas', complaint: 'Baling-baling nggak mau muter, cuma dengung pelan.', parts: ['kapasitor'], diff: 1, estMin: 25, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'probe' }, { type: 'install', part: 'kapasitor' }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'fan_weak', device: 'kipas', complaint: 'Putarannya lemah banget walau nomor 3.', parts: ['timah'], diff: 1, estMin: 22, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'solder', n: 2 }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'fan_coil', device: 'kipas', complaint: 'Tadi bau hangus lalu mati. Kayaknya dinamonya kebakar.', parts: ['kawat', 'timah'], diff: 2, estMin: 38, reqTool: 'gulung', steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'probe' }, { type: 'wind' }, { type: 'solder', n: 2 }, { type: 'screws', n: 4, mode: 'close' }] },

  // Setrika (L2)
  { id: 'iron_cold', device: 'setrika', complaint: 'Dicolokin nggak mau panas sama sekali.', parts: ['sekring'], diff: 1, estMin: 22, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'probe' }, { type: 'install', part: 'sekring' }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'iron_intermittent', device: 'setrika', complaint: 'Kadang panas kadang dingin kalau kabelnya nekuk.', parts: ['timah'], diff: 1, estMin: 20, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'solder', n: 2 }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'iron_cord', device: 'setrika', complaint: 'Kabelnya putus & gosong di pangkal setrika.', parts: ['timah'], diff: 2, estMin: 28, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'strip' }, { type: 'solder', n: 2 }, { type: 'screws', n: 4, mode: 'close' }] },

  // HP Android (L2)
  { id: 'hp_batt', device: 'hp', complaint: 'Baterainya kembung sampai layar keangkat sedikit.', parts: ['baterai'], diff: 3, estMin: 40, steps: [{ type: 'heat' }, { type: 'pry' }, { type: 'pulltab' }, { type: 'install', part: 'baterai' }, { type: 'seal' }] },
  { id: 'hp_lcd', device: 'hp', complaint: 'Layarnya gelap retak habis jatuh dari motor.', parts: ['lcd'], diff: 3, estMin: 45, steps: [{ type: 'heat' }, { type: 'pry' }, { type: 'screws', n: 2, mode: 'open' }, { type: 'install', part: 'lcd' }, { type: 'screws', n: 2, mode: 'close' }, { type: 'seal' }] },
  { id: 'hp_usb', device: 'hp', complaint: 'Nggak bisa dicas, harus diganjel dulu kabelnya.', parts: ['port_usb'], diff: 2, estMin: 35, steps: [{ type: 'heat' }, { type: 'pry' }, { type: 'install', part: 'port_usb' }, { type: 'seal' }] },

  // Rice Cooker (L3)
  { id: 'rc_cold', device: 'ricecooker', complaint: 'Lampu mati, nggak mau masak nasi.', parts: ['sekring'], diff: 2, estMin: 26, steps: [{ type: 'screws', n: 3, mode: 'open' }, { type: 'probe' }, { type: 'install', part: 'sekring' }, { type: 'screws', n: 3, mode: 'close' }] },
  { id: 'rc_warm', device: 'ricecooker', complaint: 'Nggak pindah ke warm, nasi bagian bawah gosong.', parts: ['resistor', 'timah'], diff: 2, estMin: 30, steps: [{ type: 'screws', n: 3, mode: 'open' }, { type: 'quiz' }, { type: 'install', part: 'resistor' }, { type: 'solder', n: 2 }, { type: 'screws', n: 3, mode: 'close' }] },
  { id: 'rc_raw', device: 'ricecooker', complaint: 'Cepet banget cetrek, nasinya masih mentah!', parts: ['termostat'], diff: 2, estMin: 32, reqTool: 'termometer', steps: [{ type: 'screws', n: 3, mode: 'open' }, { type: 'install', part: 'termostat' }, { type: 'thermo' }, { type: 'screws', n: 3, mode: 'close' }] },

  // Radio Tape (L3)
  { id: 'bb_harsh', device: 'boombox', complaint: 'Suara sember dan dalamnya berdebu banget.', parts: ['resistor', 'timah'], diff: 2, estMin: 35, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'clean' }, { type: 'quiz' }, { type: 'install', part: 'resistor' }, { type: 'solder', n: 3 }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'bb_dead', device: 'boombox', complaint: 'Mati total setelah listrik kemarin naik-turun.', parts: ['transistor', 'timah'], diff: 3, estMin: 40, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'probe' }, { type: 'install', part: 'transistor' }, { type: 'solder', n: 3 }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'bb_hum', device: 'boombox', complaint: 'Ada dengungan aneh dari speaker.', parts: ['kapasitor', 'timah'], diff: 3, estMin: 42, reqTool: 'osiloskop', steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'scope' }, { type: 'install', part: 'kapasitor' }, { type: 'solder', n: 3 }, { type: 'screws', n: 4, mode: 'close' }] },

  // TV Tabung (L4 + Ruko)
  { id: 'tv_lines', device: 'tv', complaint: 'Gambarnya bergaris putih horizontal di tengah layar.', parts: ['kapasitor', 'timah'], diff: 4, estMin: 55, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'clean' }, { type: 'probe' }, { type: 'install', part: 'kapasitor' }, { type: 'solder', n: 3 }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'tv_dead', device: 'tv', complaint: 'TV mati total, bunyi tek-tek saja.', parts: ['sekring', 'resistor', 'timah'], diff: 4, estMin: 60, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'probe' }, { type: 'install', part: 'sekring' }, { type: 'quiz' }, { type: 'install', part: 'resistor' }, { type: 'solder', n: 3 }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'tv_roll', device: 'tv', complaint: 'Gambarnya menggulung ke atas terus!', parts: ['kapasitor', 'timah'], diff: 4, estMin: 58, reqTool: 'osiloskop', steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'clean' }, { type: 'scope' }, { type: 'install', part: 'kapasitor' }, { type: 'solder', n: 3 }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'tv_nosound', device: 'tv', complaint: 'Gambar bagus, tapi nggak keluar suara sama sekali.', parts: ['ic', 'timah'], diff: 5, estMin: 62, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'probe' }, { type: 'install', part: 'ic' }, { type: 'solder', n: 4 }, { type: 'screws', n: 4, mode: 'close' }] },

  // Konsol Game (L5 + Ruko)
  { id: 'con_dead', device: 'konsol', complaint: 'Nggak mau nyala waktu ditekan tombol power.', parts: ['sekring', 'timah'], diff: 3, estMin: 45, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'probe' }, { type: 'install', part: 'sekring' }, { type: 'solder', n: 2 }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'con_flicker', device: 'konsol', complaint: 'Gambar di TV kedip-kedip dan sering pecah.', parts: ['kapasitor', 'timah'], diff: 3, estMin: 48, reqTool: 'osiloskop', steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'clean' }, { type: 'scope' }, { type: 'install', part: 'kapasitor' }, { type: 'solder', n: 3 }, { type: 'screws', n: 4, mode: 'close' }] },

  // Laptop (L6 + Ruko)
  { id: 'lap_hot', device: 'laptop', complaint: 'Cepat panas banget, kipas bunyi keras lalu mati sendiri.', parts: ['pasta'], diff: 4, estMin: 55, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'clean' }, { type: 'repaste' }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'lap_dead', device: 'laptop', complaint: 'Mati total, charger dicolokin lampu nggak nyala.', parts: ['ic', 'timah'], diff: 5, estMin: 70, steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'clean' }, { type: 'probe' }, { type: 'install', part: 'ic' }, { type: 'solder', n: 4 }, { type: 'screws', n: 4, mode: 'close' }] },
  { id: 'lap_screen', device: 'laptop', complaint: 'Layar laptop berkedip tiap pindah halaman.', parts: ['ic', 'timah'], diff: 5, estMin: 72, reqTool: 'osiloskop', steps: [{ type: 'screws', n: 4, mode: 'open' }, { type: 'clean' }, { type: 'scope' }, { type: 'install', part: 'ic' }, { type: 'solder', n: 4 }, { type: 'screws', n: 4, mode: 'close' }] },
];

export const RATING_QUOTES = {
  perfect: [
    'Mantap betul, Mas! Kayak baru lagi dari toko!',
    'Rapi banget kerjaannya. Ini ada lebihnya buat beli kopi!',
    'Nggak salah langganan di Sinar Jaya!',
  ],
  good: [
    'Sip, langsung nyala normal. Makasih ya, Mas!',
    'Lumayan cepat dan hasilnya bagus.',
    'Oke banget, nanti saya kabarin tetangga juga.',
  ],
  ok: [
    'Ya sudah, yang penting bisa dipakai lagi.',
    'Agak kurang rapi dikit, tapi fungsi aman.',
  ],
  bad: [
    'Lho kok hasilnya kurang memuaskan ya...',
    'Lain kali tolong lebih teliti ya, Mas.',
  ],
};

export const LOAN_BASE_INSTALLMENTS = [350000, 450000, 550000, 650000];
