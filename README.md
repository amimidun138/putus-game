# PUTUS! versi website

Game kejar layangan. Main solo atau tanding online sampai 8 orang per room. Pemain cukup buka link, tanpa akun.

## Naikin ke internet (Render, paket gratis)

1. Ekstrak zip ini. Bikin akun di github.com dan render.com kalau belum punya.
2. Di GitHub: **New repository**, kasih nama `putus-game`, terus **uploading an existing file**. Seret semua berkas hasil ekstrak (bukan zip-nya), lalu **Commit changes**.
3. Di Render: **New > Web Service**, sambungin GitHub, pilih repo `putus-game`.
4. Isi pengaturannya:
   - Language: `Node`
   - Region: `Singapore`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: `Free`
5. Pencet **Deploy**. Kalau udah selesai, link gamenya muncul di atas halaman, bentuknya `https://nama-lo.onrender.com`.

Nama tombol di GitHub atau Render bisa sedikit beda kalau mereka ganti tampilan.

## Coba di laptop dulu

Butuh Node.js 20 ke atas. Buka terminal di folder ini:

    npm install
    npm start

Buka http://localhost:3000 di dua tab buat ngetes tanding.

## Isi folder

- `index.html`: gamenya (gambar, suara, aturan, skor)
- `net.js`: sambungan pemain ke server
- `server.js`: server yang nyajiin game dan nerusin posisi serta skor
- `package.json`, `render.yaml`: pengaturan buat hosting

## Yang perlu diketahui

- Paket gratis Render tidur setelah 15 menit nggak ada yang buka. Pembuka pertama nunggu sekitar satu menit.
- Jalanin satu server aja. Room disimpan di memori, jadi dua server nggak bisa saling lihat.
- Skor dihitung di HP masing-masing pemain. Aman buat main sama temen, tapi orang yang ngerti kode bisa curang. Jangan dipakai buat lomba berhadiah.
- Server nggak nyimpen data pemain. Rekor dan album ada di browser masing-masing.
- Jumlah pemain bisa dilihat di `alamat-game-lo/statistik`. Isinya cuma angka total, dan balik ke nol kalau server restart atau tidur.
