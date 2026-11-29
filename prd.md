# Product Requirements Document (PRD)
**Nama Produk:** KampusKu (Manajemen Kuliah, Absensi GPS & Pengeluaran)  
**Versi:** 1.0 (MVP)  
**Tipe Aplikasi:** Progressive Web App (PWA) / Responsive Web App (Mobile-First)  
**Target Pengguna:** Mahasiswa Komuter (Pengguna Commuter Line / KRL)  
**Tanggal Dokumen:** 29 November 2026  

---

## 1. Ringkasan Eksekutif & Tujuan Produk
**KampusKu** adalah aplikasi berbasis web yang dirancang untuk menyatukan manajemen jadwal perkuliahan, sistem presensi mandiri berbasis lokasi (*geofencing*) dan swafoto, penjadwalan rutinitas harian otomatis sebelum berangkat kuliah, serta pencatatan pengeluaran harian (*expense tracker*) dalam satu platform terpadu.

### Tujuan Utama:
1. **Otomatisasi Kedisiplinan Waktu:** Menghitung mundur waktu tidur, makan, mandi, persiapan, dan keberangkatan KRL secara otomatis berdasarkan jam mulai kelas pertama setiap harinya.
2. **Validasi Presensi Mandiri yang Akurat:** Memastikan pengguna melakukan presensi mandiri hanya ketika berada di radius gedung perkuliahan dengan verifikasi swafoto langsung (*real-time*).
3. **Fleksibilitas Perubahan Jadwal:** Mengakomodasi dinamika perkuliahan (kelas kosong/libur atau kelas pengganti) tanpa merusak perhitungan persentase kehadiran.
4. **Kontrol Pengeluaran Harian:** Memudahkan pencatatan dan pemantauan pengeluaran harian khusus mahasiswa (transportasi, makan, kebutuhan kuliah, dll.).

---

## 2. Alur Logika Rutinitas Otomatis (*Reverse-Time Scheduler*)
Sistem memiliki mesin penjadwalan mundur (*reverse-time scheduler*) yang secara otomatis menyusun agenda harian berdasarkan **Jam Mulai Kelas Pertama** pada hari tersebut.

### Aturan Perhitungan Mundur:
Jika kelas pertama dimulai pada pukul $T$:
* **Tiba di Kampus & Siap Absen:** $T$
* **Berangkat dari Rumah (Perjalanan Commuter Line 1 Jam):** $T - 1\text{ jam}$
* **Mulai Persiapan Berangkat (1 Jam sebelum berangkat):** $T - 2\text{ jam}$
* **Mulai Mandi (1 Jam sebelum persiapan):** $T - 3\text{ jam}$
* **Mulai Makan (1 Jam sebelum mandi):** $T - 4\text{ jam}$
* **Batas Maksimal Mulai Tidur (Minimal durasi tidur 6 Jam):** $T - 10\text{ jam}$

### Contoh Simulasi Jadwal (Kelas Pertama Pukul 08:00):
* **22:00 (H-1):** Batas maksimal tidur (durasi 6 jam menuju bangun)
* **04:00:** Bangun & Makan (1 jam)
* **05:00:** Mandi (1 jam)
* **06:00:** Persiapan berangkat kuliah (1 jam)
* **07:00:** Berangkat dari rumah menuju kampus naik Commuter Line (1 jam)
* **08:00:** Tiba di gedung kampus & kelas dimulai

> **Catatan Logika Dinamis:** Jika kelas pertama pada hari tersebut berstatus **"Kelas Kosong / Ditiadakan"**, sistem akan otomatis menghitung ulang jadwal rutinitas mundur berdasarkan jam mulai kelas berikutnya yang aktif. Jika seluruh kelas kosong, jadwal rutinitas keberangkatan dinonaktifkan.

---

## 3. Spesifikasi Fitur & Persyaratan Fungsional

### Modul 1: Manajemen Jadwal Kuliah & Rutinitas
| ID Fitur | Nama Fitur | Deskripsi & Aturan Bisnis |
| :--- | :--- | :--- |
| **SCH-01** | **Input Jadwal Master** | Pengguna dapat menginput jadwal kuliah mingguan meliputi: Nama Mata Kuliah, Hari, Jam Mulai, Jam Selesai, Nama Gedung/Ruangan, dan Titik Koordinat GPS Gedung (`latitude`, `longitude`). |
| **SCH-02** | **Timeline Rutinitas Harian** | Menampilkan kartu *timeline* interaktif dari jam tidur (H-1) hingga jam berangkat berdasarkan kelas paling awal di hari tersebut. Dilengkapi *checklist* penyelesaian tiap tahapan. |
| **SCH-03** | **Manajemen Kelas Kosong** | Pengguna dapat menandai suatu sesi mata kuliah sebagai **"Kelas Kosong / Ditiadakan"**. Sesi ini **tidak** mewajibkan absen, **tidak** dihitung bolos, dan **tidak** mengurangi persentase kehadiran. |
| **SCH-04** | **Tambah Kelas Pengganti** | Pengguna dapat menambahkan jadwal kuliah pengganti pada tanggal tertentu (insidental) beserta jam dan gedungnya tanpa mengubah jadwal master mingguan. |

### Modul 2: Presensi Mandiri (*Geofencing* & *Selfie*)
| ID Fitur | Nama Fitur | Deskripsi & Aturan Bisnis |
| :--- | :--- | :--- |
| **ATT-01** | **Validasi Radius Lokasi (Geofencing)** | Menggunakan HTML5 Geolocation API dan rumus *Haversine*. Pengguna hanya dapat menekan tombol **"Absen Hadir"** apabila jarak lokasi pengguna saat ini berada dalam radius yang ditentukan (misal: $\le 100\text{ meter}$) dari titik koordinat gedung kuliah. |
| **ATT-02** | **Swafoto Real-Time (Selfie)** | Setelah validasi GPS berhasil, sistem membuka kamera depan perangkat secara langsung (`getUserMedia`). Pengguna wajib mengambil foto selfie sebagai bukti kehadiran (tidak diperbolehkan unggah file dari galeri). Foto otomatis diberi *watermark* tanggal, jam, nama matkul, dan koordinat. |
| **ATT-03** | **Pilihan Status Kehadiran** | Setiap sesi pertemuan memiliki opsi status:<br>• **Hadir:** Tervalidasi GPS + Selfie.<br>• **Tidak Hadir / Bolos:** Diisi manual oleh pengguna atau otomatis jika melewati batas waktu kelas tanpa absen.<br>• **Izin / Sakit:** Tidak hadir dengan keterangan (opsional).<br>• **Kelas Kosong:** Ditiadakan dosen (netral). |
| **ATT-04** | **Kalkulator Persentase Kehadiran** | Menghitung persentase kehadiran per mata kuliah secara *real-time*:<br>$$\text{Persentase} = \left( \frac{\text{Jumlah Hadir}}{\text{Total Sesi Aktif (Hadir + Bolos + Izin)}} \right) \times 100\%$$ |

### Modul 3: *Daily Expense Tracker* (Pencatat Pengeluaran)
| ID Fitur | Nama Fitur | Deskripsi & Aturan Bisnis |
| :--- | :--- | :--- |
| **EXP-01** | **Pencatatan Pengeluaran Harian** | Formulir input cepat untuk mencatat pengeluaran berisi: Nominal (Rp), Kategori, Catatan/Deskripsi singkat, dan Tanggal/Waktu transaksi. |
| **EXP-02** | **Kategori Pengeluaran** | Kategori terstruktur untuk mahasiswa:<br>• **Transportasi:** Tiket KRL, ojek *online*, angkot, parkir.<br>• **Makan & Minum:** Sarapan, makan siang, kopi, air mineral.<br>• **Akademik & Kuliah:** Print tugas, fotokopi, buku, alat tulis.<br>• **Lain-lain:** Kebutuhan mendadak atau hiburan. |
| **EXP-03** | **Ringkasan & Riwayat Keuangan** | Menampilkan total pengeluaran hari ini, total pengeluaran bulan berjalan, rincian persentase per kategori, serta daftar riwayat transaksi harian yang dapat difilter berdasarkan tanggal. |

---

## 4. Kebutuhan Non-Fungsional & Arsitektur Teknis

### 4.1 Kebutuhan Non-Fungsional
1. **Akses Perangkat Keras (Hardware Permissions):** Aplikasi wajib meminta izin akses **Lokasi (GPS)** dengan akurasi tinggi (`enableHighAccuracy: true`) dan **Kamera** pada browser pengguna.
2. **Responsivitas & PWA:** Antarmuka dirancang *mobile-first* agar nyaman digunakan dengan satu tangan saat di stasiun atau di dalam KRL, serta mendukung instalasi ke layar utama (*Add to Home Screen*).
3. **Keamanan Data:** Foto selfie absensi dan data koordinat disimpan secara aman dan hanya dapat diakses oleh pemilik akun.

### 4.2 Rekomendasi Tech Stack
* **Frontend:** React.js / Next.js + Tailwind CSS (untuk antarmuka modern dan responsif).
* **Backend & Database:** Supabase (PostgreSQL) atau Firebase (Firestore).
* **Penyimpanan Media (Selfie):** Supabase Storage / Firebase Storage / Cloudinary.
* **Kalkulasi Jarak:** Rumus **Haversine** untuk menghitung jarak akurat dalam satuan meter antara koordinat pengguna $(\phi_1, \lambda_1)$ dan koordinat gedung $(\phi_2, \lambda_2)$:
  $$d = 2r \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right)}\right)$$

---

## 5. Desain Skema Database (Konseptual)

### 1. Tabel `courses` (Jadwal Kuliah Master)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | UUID (PK) | ID unik mata kuliah |
| `name` | VARCHAR | Nama mata kuliah |
| `day_of_week` | INT | Hari kuliah (1 = Senin, ..., 7 = Minggu) |
| `start_time` | TIME | Jam mulai kelas |
| `end_time` | TIME | Jam selesai kelas |
| `building_name` | VARCHAR | Nama gedung / ruang kelas |
| `latitude` | DECIMAL | Koordinat lintang gedung |
| `longitude` | DECIMAL | Koordinat bujur gedung |
| `radius_meters` | INT | Batas radius absen (default: `100`) |

### 2. Tabel `class_sessions` (Log Pertemuan, Absensi & Kelas Pengganti)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | UUID (PK) | ID unik sesi pertemuan |
| `course_id` | UUID (FK) | Relasi ke `courses` |
| `session_date` | DATE | Tanggal pelaksanaan kelas |
| `start_time` | TIME | Jam mulai (bisa berbeda jika kelas pengganti) |
| `end_time` | TIME | Jam selesai |
| `is_replacement` | BOOLEAN | `true` jika ini adalah jadwal pengganti |
| `status` | ENUM | `scheduled`, `attended`, `absent`, `excused`, `empty_class` |
| `checkin_time` | TIMESTAMP | Waktu aktual pengguna melakukan absen |
| `checkin_lat` | DECIMAL | Lokasi lintang pengguna saat absen |
| `checkin_lng` | DECIMAL | Lokasi bujur pengguna saat absen |
| `selfie_url` | TEXT | URL file foto selfie bukti kehadiran |

### 3. Tabel `expenses` (Catatan Pengeluaran Harian)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | UUID (PK) | ID unik transaksi |
| `amount` | DECIMAL | Nominal pengeluaran |
| `category` | VARCHAR | Kategori (`Transport`, `Makan`, `Kuliah`, `Lainnya`) |
| `description` | TEXT | Catatan detail pengeluaran |
| `expense_date` | DATE | Tanggal pengeluaran |
| `created_at` | TIMESTAMP | Waktu pencatatan |

---

## 6. Alur Pengguna Utama (*User Flow*)

1. **Setup Awal:** Pengguna memasukkan daftar mata kuliah semester ini beserta titik koordinat gedungnya (bisa dipilih melalui peta interaktif atau titik lokasi saat sedang di kampus).
2. **Malam Sebelum Kuliah:** Pengguna membuka aplikasi untuk melihat jam berapa maksimal harus tidur berdasarkan jadwal kelas pertama besok.
3. **Hari H (Sebelum Berangkat):** Pengguna mengikuti *timeline* rutinitas (Makan $\rightarrow$ Mandi $\rightarrow$ Persiapan $\rightarrow$ Berangkat naik Commuter Line).
4. **Tiba di Kampus (Presensi):**
   * Pengguna membuka sesi kelas hari ini.
   * Sistem mengecek koordinat GPS pengguna terhadap koordinat gedung.
   * Jika berada di dalam radius, tombol **"Absen Hadir"** aktif $\rightarrow$ Pengguna mengambil foto selfie $\rightarrow$ Status berubah menjadi **Hadir**.
   * Jika dosen menginfokan kelas kosong, pengguna mengubah status sesi menjadi **"Kelas Kosong"** (aman dari hitungan bolos). Jika ada jadwal pengganti, pengguna menekan **"Tambah Kelas Pengganti"**.
5. **Sepanjang Hari (Keuangan):** Setiap kali mengeluarkan uang (tap KRL, beli makan siang, jajan), pengguna mencatat nominal dan kategorinya di tab Pengeluaran.