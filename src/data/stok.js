import { cariProduk as cariProdukLokal } from './produk'
import { bulat2 } from '../utils/format'

// Lama Pre-Order untuk varian marinasi (hari, dihitung setelah LUNAS)
export const LAMA_PO_HARI = 1

// Batas jumlah pesanan per produk (kg). Boleh desimal kelipatan 0,5 kg.
export const MIN_KG = 1
export const MAKS_KG = 500

// Fallback pengelompokan sumber stok hanya saat mode offline (tanpa BE_V2)
const SUMBER_LOKAL = {
  'nila-merah-fresh': 'nila',
  'nila-marinasi-original': 'nila',
  'nila-marinasi-pedas-gurih': 'nila',
  'gurame-fresh': 'gurame',
  'lele-fresh': 'lele',
}

function cariDiDaftar(slug, produkList) {
  if (Array.isArray(produkList) && produkList.length > 0) {
    return produkList.find((p) => p.slug === slug) ?? cariProdukLokal(slug)
  }
  return cariProdukLokal(slug)
}

export function sumberStok(slug, produkList) {
  const p = cariDiDaftar(slug, produkList)
  if (p?.id_produk_sumber) return `src-${p.id_produk_sumber}`
  if (p?.id_produk) return `src-${p.id_produk}`
  return SUMBER_LOKAL[slug] ?? slug
}

export function isMarinasi(slug, produkList) {
  const p = cariDiDaftar(slug, produkList)
  return p?.varian === 'MARINASI' || p?.kategori === 'marinasi'
}

export function adaPreorder(items, produkList) {
  return items.some((i) => isMarinasi(i.slug, produkList))
}

function sisaStokSumber(slug, produkList) {
  const p = cariDiDaftar(slug, produkList)
  if (p && p.stok_tersedia_kg != null && Number.isFinite(Number(p.stok_tersedia_kg))) {
    return Number(p.stok_tersedia_kg)
  }
  if (p?.status && p.status !== 'tersedia') return 0
  return Number.POSITIVE_INFINITY
}

// Mengecek stok gabungan (segar + marinasi satu sumber) memakai stok real dari BE_V2.
export function cekStok(items, produkList = []) {
  const perSumber = {}
  const sisaMap = {}
  for (const i of items) {
    const s = sumberStok(i.slug, produkList)
    perSumber[s] = bulat2((perSumber[s] ?? 0) + Number(i.kg))
    if (sisaMap[s] === undefined) sisaMap[s] = sisaStokSumber(i.slug, produkList)
  }
  const masalah = Object.entries(perSumber)
    .filter(([s, kg]) => kg > sisaMap[s])
    .map(([s, kg]) => ({ sumber: s, diminta: kg, sisaKg: sisaMap[s] }))
  return { valid: masalah.length === 0, masalah }
}

export function kgMaksimal(slug, itemsLain, produkList = []) {
  const s = sumberStok(slug, produkList)
  const sisa = sisaStokSumber(slug, produkList)
  if (!Number.isFinite(sisa)) return MAKS_KG
  const dipakai = itemsLain
    .filter((i) => sumberStok(i.slug, produkList) === s)
    .reduce((jumlah, i) => jumlah + Number(i.kg), 0)
  return Math.max(MIN_KG, bulat2(sisa - dipakai))
}
