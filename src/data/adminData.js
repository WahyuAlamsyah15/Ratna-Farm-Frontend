import { daftarProduk } from './produk'
import { resolveFotoUrl } from '../utils/api'

// ===== Label & warna status (mengikuti enum di class diagram) =====
export const ALUR_STATUS = ['BARU', 'DIPROSES', 'DIKIRIM_SIAP_DIAMBIL', 'SELESAI']

export const STATUS_PESANAN_LABEL = {
  BARU: 'Baru',
  DIPROSES: 'Diproses',
  DIKIRIM_SIAP_DIAMBIL: 'Dikirim / Siap Diambil',
  SELESAI: 'Selesai',
  DIBATALKAN: 'Dibatalkan',
}
export const STATUS_BAYAR_LABEL = {
  BELUM_DIBAYAR: 'Belum Dibayar',
  TERBAYAR: 'Terbayar',
  GAGAL: 'Gagal',
  DIKEMBALIKAN: 'Dikembalikan',
}
export const METODE_TERIMA_LABEL = { DIANTAR: 'Diantar', AMBIL_SENDIRI: 'Ambil Sendiri' }
export const ALASAN_ALERT_LABEL = { TIDAK_TERJAWAB: 'Pertanyaan tidak terjawab', MINTA_DIHUBUNGI: 'Minta dihubungi admin' }

// tone dipakai komponen Lencana
export const NADA_STATUS_PESANAN = {
  BARU: 'biru',
  DIPROSES: 'kuning',
  DIKIRIM_SIAP_DIAMBIL: 'toska',
  SELESAI: 'hijau',
  DIBATALKAN: 'merah',
}
export const NADA_STATUS_BAYAR = {
  BELUM_DIBAYAR: 'kuning',
  TERBAYAR: 'hijau',
  GAGAL: 'merah',
  DIKEMBALIKAN: 'abu',
}

// Ambang stok menipis (kg) untuk peringatan di dashboard
export const STOK_MENIPIS_KG = 20

// Foto: pakai URL/upload dari backend kalau ada, kalau tidak pakai foto bawaan katalog berdasarkan slug
export function fotoProduk(produk) {
  if (produk.foto_url) return resolveFotoUrl(produk.foto_url)
  return daftarProduk.find((p) => p.slug === produk.slug)?.image ?? ''
}
