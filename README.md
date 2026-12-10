# Pengacak Pertanyaan Debat: Pemilihan Ketua ITS TV 2027

Layar panggung untuk mengacak pertanyaan debat, plus CMS bank pertanyaan untuk panitia.

## Menjalankan

```bash
npm install
cp .env.example .env   # lalu isi ADMIN_PASSWORD
npm run dev            # http://localhost:3000
```

- Layar panggung: `/`
- CMS panitia: `/admin` (login dengan `ADMIN_PASSWORD` dari `.env`)
- Layar panggung `/` juga dikunci: login dengan `STAGE_PASSWORD`, atau `ADMIN_PASSWORD` bila `STAGE_PASSWORD` kosong. Password admin selalu bisa membuka panggung.

Data tersimpan di `data/db.json`, yang dibuat otomatis dari `src/lib/seed-data.json` (12 pertanyaan dalam 4 babak) saat pertama kali diakses.
Jalankan `npm run seed` untuk mengembalikan data ke contoh awal. **Perintah ini menghapus semua perubahan.**

Setiap pertanyaan punya babak, teks, nama panelis/sumber, durasi bicara (opsional; kosong berarti memakai durasi default di Pengaturan), dan catatan untuk panelis yang hanya tampil di CMS.
Saat pertanyaan keluar, timer di layar panggung otomatis memakai durasi bicara pertanyaan tersebut.

## Pintasan keyboard (layar panggung)

| Tombol        | Fungsi                                 |
| ------------- | -------------------------------------- |
| Spasi / Enter | Acak pertanyaan                        |
| 0             | Pilih "Semua Babak"                    |
| 1–9           | Pilih babak sesuai urutan di tab Babak |
| S             | Mulai / jeda timer                     |
| R             | Reset timer                            |
| T             | Tampilkan / sembunyikan timer          |
| F             | Layar penuh (Esc untuk keluar)         |

## Format impor

- **Tempel teks:** satu pertanyaan per baris. Format opsional: `Pertanyaan? | Nama panelis | durasi detik`.
- **CSV:** kolom `pertanyaan,kategori,panelis,durasi,catatan` (pemisah `,` atau `;`). Babak yang belum ada dibuat otomatis.
- **JSON:** array teks, atau array objek `{ "pertanyaan": "...", "kategori": "...", "panelis": "...", "durasi": 120, "catatan": "..." }`.
