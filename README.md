# Servis Sinar Jaya — Bengkel Elektronik Simulator Web

Game simulasi bengkel servis elektronik Indonesia berbasis web dalam **2 mode visual** — **3D WebGL (`Three.js`)** dan **2D HD Ilustrasi (`./2d/`)** — terinspirasi dari **Servis Jaya**. Bisa dimainkan langsung di browser desktop maupun HP tanpa instalasi dan tanpa server backend (progres tersimpan otomatis di `localStorage`).

- **Versi 3D WebGL**: `/` (`https://rtbrnjn.github.io/servis-sinar-jaya/`)
- **Versi 2D HD Ilustrasi**: `/2d/` (`https://rtbrnjn.github.io/servis-sinar-jaya/2d/`)

## Fitur Utama

- **Edisi 2D HD Ilustrasi (`./2d/`)**: Latar bengkel *hand-painted* beresolusi tinggi dengan paralaks pointer, perubahan pencahayaan pagi–sore–malam, hujan deras, mati listrik + lampu darurat, 8 potret karakter & 9 sprite perangkat HD transparan, serta meja kerja kayu + *cutting mat* + PCB hijau HD + casing radio/HP detail!

- **Bengkel Diorama 3D Isometrik Interaktif (`Three.js WebGL`)**: Potongan ruangan *low-poly* dengan lantai keramik, dinding bata terakota, trotoar berjalur kuning, pintu kaca, papan tarif hijau, pegboard alat, jam dinding analog 3D real-time, cuaca hujan 3D, mati listrik + lampu darurat, spanduk toko saingan Hari 5+, ekspansi **Sewa Ruko Sebelah**, serta **seret untuk putar kamera 3D & scroll untuk zoom**.
- **Meja Kerja 3D POV (`workbench3d.js`)**: Meja kayu dengan cutting mat bergaris, organizer komponen transparan, multimeter digital kuning, toolbox merah, gulungan timah, perangkat 3D yang bisa dibuka tutupnya, dan alat 3D animasi (obeng, solder berasap, kuas, heat gun, probe, pinset).
- **3 Slot Simpanan & 3 Tingkat Kesulitan**:
  - **Mudah**: Modal Rp600.000, stok part awal melimpah, panduan & contekan warna resistor aktif, toleransi minigame lebar.
  - **Sedang**: Modal Rp450.000, pengalaman seimbang dengan stok awal secukupnya.
  - **WNI**: Modal Rp300.000, **laci part kosong**, pelanggan lebih tak sabaran, tanpa contekan warna resistor, tetapi bayaran lebih tinggi.
- **7 Tipe Pelanggan & Tawar Harga**: Kakek, Bapak Bertopi, Bapak Batik, Ibu Berhijab, Pemuda, Mbak, dan Pelajar dengan kesabaran, budget, dan perangkat favorit berbeda. Pilih harga **Murah / Wajar / Mahal**, tangani **Servis Kilat**, dan periksa keaslian **Klaim Garansi**.
- **9 Perangkat & 28 Kasus Kerusakan**: Radio Transistor, Kipas Angin, Setrika Listrik, Smartphone Android, Rice Cooker, Radio Tape, TV Tabung 14", Konsol Game, dan Laptop.
- **15 Minigame Meja Kerja Interaktif**:
  1. Buka & pasang sekrup (`Obeng`)
  2. Solder pad (`Solder`)
  3. Bersihkan debu PCB (`Kuas`)
  4. Lacak titik uji `TP1–TP6` (`Multimeter`)
  5. Baca gelang warna resistor (`Quiz`)
  6. Ganti komponen & kunci klip (`Pinset`)
  7. Panaskan lem casing HP (`Heat Gun`)
  8. Tarik suction cup & congkel klip (`Pry`)
  9. Tarik perekat baterai (`Pull-Tab`)
  10. Oles lem penutup HP (`Seal`)
  11. Cocokkan bentuk gelombang (`Osiloskop CRT`)
  12. Gulung ulang dinamo kipas (`Alat Gulung`)
  13. Potong & kupas kabel gosong (`Strip`)
  14. Bersihkan & takar pasta termal laptop (`Repaste`)
  15. Setel suhu loncat cetrek rice cooker (`Termometer`)
- **Ekonomi Bengkel Lengkap**:
  - **Lapak POS**: Beli paket komponen & retur part ke grosir.
  - **Upgrade Alat, Perabot & Ekspansi Ruko**: Obeng/Multimeter/Solder Lv.2–3, Osiloskop, Lampu LED, Kursi Tunggu, AC, Garansi 30 Hari, Sewa Ruko Sebelah.
  - **Staf Bengkel**: Rekrut Sari (Kasir), Yoga (Asisten), Dimas (Teknisi), dan Pak Slamet (Teknisi Senior) yang otomatis membantu antrian.
  - **Buku Kas & Cicilan Koperasi**: 4 cicilan (tiap 7 hari). Lunas semua = menang & bebas lanjut main!
- **Efek Suara Prosedural (Web Audio API)**: Bel pintu, obeng, desis solder, bip multimeter, mesin kasir, hujan deras, tanpa file audio eksternal.

## Cara Menjalankan Lokal

Karena game memakai ES Modules (`<script type="module">`), jalankan lewat server HTTP lokal sederhana:

```bash
# Dengan Python 3
python3 -m http.server 8080
```

Lalu buka `http://localhost:8080` di browser.

## Deploy ke GitHub Pages

Proyek ini 100% statis (tanpa proses build):
1. Push repository ini ke GitHub.
2. Buka **Settings → Pages**.
3. Di bagian **Build and deployment**, pilih **Deploy from a branch** → branch `main` → folder `/ (root)`.
4. Tunggu beberapa saat, game siap dimainkan langsung dari tautan `https://<username>.github.io/<repo>/`.

## Pintasan Keyboard

- `Spasi`: Jeda / lanjutkan waktu toko
- `P`: Buka Lapak POS (belanja & retur part)
- `U`: Buka panel Upgrade, Alat & Staf
- `Esc`: Tutup modal / menu jeda

## Lisensi

Dirilis di bawah [MIT License](./LICENSE).
