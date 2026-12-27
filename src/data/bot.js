import { daftarProduk as produkDefault } from './produk'
import { rupiah } from '../utils/format'

export const menuBot = [
  { no: 1, label: 'Produk & Harga', emoji: '🐟' },
  { no: 2, label: 'Cara Pesan & Pembayaran', emoji: '🧾' },
  { no: 3, label: 'Pengiriman & Jadwal Panen', emoji: '🚚' },
  { no: 4, label: 'Lacak Pesanan', emoji: '📦' },
  { no: 5, label: 'Kemitraan & Grosir', emoji: '🤝' },
  { no: 6, label: 'Tentang Sistem Bioflok', emoji: '🌊' },
  { no: 7, label: 'Minta Dihubungi Admin', emoji: '💬' },
]

export const pesanAwal = {
  teks: 'Halo! 👋 Selamat datang di Ratna Farm. Saya asisten otomatis.\n\nBalas dengan angka (atau ketuk menu) kapan saja untuk mendapatkan informasi:',
  menu: true,
}

function jawaban(no, daftarProduk) {
  switch (no) {
    case 1: {
      if (!Array.isArray(daftarProduk) || daftarProduk.length === 0) {
        return {
          teks: 'Katalog produk sedang diperbarui. Silakan hubungi admin untuk info stok terbaru.',
          tautan: [{ label: 'Buka Katalog Produk', to: '/produk' }],
          topik: 'Produk & Harga',
          tindakLanjut: true,
        }
      }
      const daftar = daftarProduk
        .map((p) =>
          p.status === 'tersedia'
            ? `• ${p.nama}: ${rupiah(p.harga)} ${p.satuan || '/ kg'}`
            : `• ${p.nama}: stok sedang habis`,
        )
        .join('\n')
      return {
        teks: `Produk Ratna Farm saat ini:\n\n${daftar}`,
        tautan: [{ label: 'Buka Katalog Produk', to: '/produk' }],
        topik: 'Produk & Harga',
        tindakLanjut: true,
      }
    }
    case 2:
      return {
        teks: `Cara memesan:\n1. Pilih produk di katalog, tentukan berat, lalu tambahkan ke keranjang.\n2. Isi data penerima di halaman checkout (tanpa registrasi akun), lalu tekan Buat Pesanan.\n3. Bayar lewat QRIS. Status pembayaran terverifikasi otomatis.`,
        tautan: [{ label: 'Mulai Pesan', to: '/produk' }],
        topik: 'Cara Pesan & Pembayaran',
        tindakLanjut: true,
      }
    case 3:
      return {
        teks: `Pengiriman & jadwal panen:\n• Diantar (khusus Jabodetabek): ongkos kirim dihitung otomatis berdasarkan jarak dan berat saat checkout.\n• Ambil sendiri di kolam: gratis (Sentra Agribisnis Terpadu).\n• Jadwal panen: Pagi 07:00 - 09:00 WIB dan Siang 14:00 - 16:00 WIB.`,
        topik: 'Pengiriman & Jadwal Panen',
        tindakLanjut: true,
      }
    case 4:
      return {
        teks: `Untuk melacak pesanan, masukkan kode pesanan Anda di halaman Lacak Pesanan. Anda bisa melihat status persiapan panen, penimbangan, dan kurir berpendingin.`,
        tautan: [{ label: 'Buka Lacak Pesanan', to: '/lacak-pesanan' }],
        topik: 'Lacak Pesanan',
        tindakLanjut: true,
      }
    case 5:
      return {
        teks: `Kemitraan & grosir untuk restoran, katering, dan agen:\n• Harga khusus grosir (skema B2B untuk pemesanan rutin atau di atas 100 KG)\n• Kontrak pasokan terjamin\n• Pengiriman tepat waktu\n• MOQ fleksibel mulai 25 KG / kirim`,
        tautan: [{ label: 'Lihat Peluang Kemitraan', to: '/kemitraan' }],
        topik: 'Kemitraan & Grosir',
        tindakLanjut: true,
      }
    case 6:
      return {
        teks: `Ikan nila Ratna Farm dibudidayakan di 7 kolam bioflok terpal bundar dengan aerasi mikro 24/7 dan probiotik alami. Tanpa dasar lumpur, sehingga daging tebal, gurih, dan bebas bau tanah. Panen dilakukan rutin setiap minggu.`,
        tautan: [{ label: 'Pelajari Sistem Bioflok', to: '/tentang-bioflok' }],
        topik: 'Tentang Sistem Bioflok',
        tindakLanjut: true,
      }
    default:
      return { teruskan: 'MINTA_DIHUBUNGI' }
  }
}

const kataKunci = [
  [4, ['lacak', 'status', 'resi', 'kode pesanan']],
  [7, ['admin', 'whatsapp', 'wa', 'cs', 'operator', 'manusia']],
  [5, ['mitra', 'kemitraan', 'grosir', 'resto', 'katering', 'agen']],
  [3, ['kirim', 'pengiriman', 'antar', 'ongkir', 'jadwal', 'panen', 'ambil']],
  [2, ['bayar', 'pembayaran', 'pesan', 'qris', 'transfer', 'checkout', 'beli']],
  [1, ['produk', 'harga', 'nila', 'ikan', 'marinasi', 'katalog']],
  [6, ['bioflok', 'kolam', 'tentang', 'bau']],
]
const salam = ['halo', 'hai', 'hi', 'hello', 'menu', 'mulai', 'selamat', 'p']

function cocok(teks, kata) {
  if (kata.length <= 3) return teks.split(/[^a-z0-9]+/).includes(kata)
  return teks.includes(kata)
}

const kataDetailMitra = [
  'modal', 'biaya', 'syarat', 'kontrak', 'investasi', 'bagi hasil', 'keuntungan',
  'untung', 'bep', 'survei', 'survey', 'perjanjian', 'legal',
]

export const pesanLagi = {
  teks: 'Silakan tulis pertanyaan Anda, atau pilih menu:',
  menu: true,
}

export const pesanSelesai = {
  teks: 'Terima kasih sudah menghubungi Ratna Farm 🙏\nKetik apa saja kapan pun Anda ingin bertanya lagi.',
}

export function pesanTeruskan(alasan) {
  const pembuka =
    alasan === 'MINTA_DIHUBUNGI'
      ? 'Baik, permintaan Anda akan diteruskan ke admin Ratna Farm.'
      : 'Maaf, pertanyaan ini belum bisa saya jawab otomatis. Pertanyaan Anda akan diteruskan ke admin Ratna Farm.'
  return {
    teks: `${pembuka}\n\nSupaya admin bisa menghubungi Anda lewat WhatsApp, boleh tahu nama Anda?\n(Ketik "batal" untuk membatalkan.)`,
  }
}

export function pesanMintaWa(nama) {
  return { teks: `Terima kasih, ${nama}. Nomor WhatsApp Anda yang bisa dihubungi admin? (contoh: 081234567890)` }
}

export const pesanWaSalah = {
  teks: 'Nomor WhatsApp sepertinya belum benar. Tulis nomor HP Anda, contoh: 081234567890.\n(Ketik "batal" untuk membatalkan.)',
}

export const pesanBatal = {
  teks: 'Baik, dibatalkan. Ada yang bisa saya bantu lagi?',
  menu: true,
}

export function pesanTerkirim({ nama, whatsapp, pertanyaan, waTerkirim }) {
  const infoWa = waTerkirim
    ? 'Bot kami sudah mengirim pesan sapaan ke WhatsApp Anda — silakan cek WA untuk lanjut ngobrol langsung dengan admin.'
    : 'Admin akan menghubungi Anda lewat WhatsApp untuk melanjutkan pembicaraan.'
  return {
    teks: `✅ Permintaan Anda sudah diteruskan ke admin Ratna Farm.\n\nRingkasan:\n• Nama: ${nama}\n• WhatsApp: ${whatsapp}\n• Topik: ${pertanyaan}\n\n${infoWa}`,
    tindakLanjut: 'tanpa-admin',
  }
}

export function balasBot(masukan, daftarProduk = produkDefault) {
  const teks = masukan.toLowerCase().trim()

  const angka = teks.match(/^([1-7])[.)]?$/)
  if (angka) return jawaban(Number(angka[1]), daftarProduk)

  const soalMitra = ['mitra', 'kemitraan', 'grosir', 'resto', 'katering', 'agen'].some((k) => cocok(teks, k))
  if (soalMitra && kataDetailMitra.some((k) => cocok(teks, k))) {
    return { teruskan: 'TIDAK_TERJAWAB' }
  }

  for (const [no, kata] of kataKunci) {
    if (kata.some((k) => cocok(teks, k))) return jawaban(no, daftarProduk)
  }

  if (salam.some((k) => cocok(teks, k))) return pesanAwal

  if (['terima kasih', 'makasih', 'thanks', 'thank you', 'oke', 'ok', 'sip', 'siap'].some((k) => cocok(teks, k))) {
    return pesanSelesai
  }

  return { teruskan: 'TIDAK_TERJAWAB' }
}
